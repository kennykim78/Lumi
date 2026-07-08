<?php
/**
 * LUMI — 배포 마이그레이션 러너 (서버측 · 멱등 · 컬럼추가 전용).
 *
 * 왜 서버측인가: Cafe24 MariaDB 는 localhost 접속만 허용(원격 SQL 차단) →
 * 로컬/GitHub Actions 에서 직접 ALTER 를 못 친다. 그래서 배포 파이프라인이
 * 백엔드 파일을 FTP 로 올린 뒤 이 엔드포인트를 1회 호출하면, 서버 안에서
 * 누락 컬럼을 멱등하게 보정한다(schema.sql 의 CREATE TABLE IF NOT EXISTS no-op
 * 함정 → 기존 배포 테이블에 새 컬럼 미추가 문제를 자동 해소. sql/migrate.sql 참조).
 *
 * 보안(security-auditor 대상):
 *  - ★ 토큰 게이트: config.local.php 의 migrate_token 과 hash_equals(상수시간) 일치해야만 실행.
 *    미설정/빈값이면 fail-closed(403). 코드에 토큰 없음(불변 #2).
 *  - ★ 컬럼추가 전용 화이트리스트: Lumi 소유 테이블에 대한 `ADD COLUMN IF NOT EXISTS` 만 허용.
 *    edurun 공유 테이블(users·balances…)은 화이트리스트 alternation 밖 → 첫 토큰 매칭 불가.
 *    추가로 `;`(스택 쿼리)·파괴/변경 키워드(DROP·CHANGE·MODIFY·RENAME·TRUNCATE·DELETE·UPDATE·
 *    INSERT·CREATE·GRANT)를 포함하면 거부 → 쉼표/세미콜론 뒤에 얹은 파괴적 DDL 도 실행 불가.
 *  - ★ 멱등: IF NOT EXISTS → 매 배포 재호출해도 no-op(중복 안전). 파괴적 변경 0.
 *  - ★ POST 전용 + 토큰은 body 에서만(쿼리스트링 금지) → 접속로그·히스토리 토큰 유출 차단.
 *  - 응답에 접속정보·스택 미노출(db.php 예외 핸들러 + 여기서 메시지 최소화)·no-store.
 *
 * 호출: POST /api/migrate.php  body {"token":"..."}   (GET·쿼리스트링 토큰 불가)
 * 응답: {ok:true, applied:[...], skipped:[...]}  |  {error:...}
 */

declare(strict_types=1);

require_once __DIR__ . '/db.php'; // PDO·json_out·migrate_token. (CORS 불요: 서버-투-서버 curl)

/**
 * ★ 마이그레이션 목록 — 컬럼추가 전용·멱등. sql/migrate.sql 과 동일 내용을 유지.
 *   새 컬럼 추가 시 sql/migrate.sql 과 이 배열 **양쪽**에 append(둘 다 additive).
 *   각 문장은 아래 화이트리스트 정규식을 통과해야만 실행된다(방어심화).
 */
const LUMI_MIGRATIONS = [
    "ALTER TABLE rooms ADD COLUMN IF NOT EXISTS kind VARCHAR(8) NOT NULL DEFAULT 'party' AFTER host_id",
    "ALTER TABLE saved_people ADD COLUMN IF NOT EXISTS upgrade_token VARCHAR(64) DEFAULT NULL AFTER relation",
];

/**
 * 컬럼추가 전용 화이트리스트: Lumi 소유 테이블에 대한 ADD COLUMN IF NOT EXISTS 만 허용.
 * 방어심화(H1) — prefix 매칭만으로는 `; DROP...`·`ADD COLUMN x INT, DROP...` 같은 얹기가
 * 통과할 수 있으므로, (1) 세미콜론 금지(스택 쿼리 차단) (2) 파괴/변경 키워드 금지 를 함께 건다.
 * edurun 공유 테이블은 alternation 밖이라 첫 토큰으로도 매칭 불가.
 */
function migrate_is_additive(string $sql): bool
{
    $s = trim($sql);
    if (strpos($s, ';') !== false) {
        return false; // 스택 쿼리 차단
    }
    // 파괴/변경/권한 키워드가 하나라도 있으면 거부(쉼표·공백 뒤에 얹은 2차 액션 포함).
    if (preg_match('/\b(DROP|CHANGE|MODIFY|RENAME|TRUNCATE|DELETE|UPDATE|INSERT|CREATE|GRANT|REVOKE|REPLACE)\b/i', $s)) {
        return false;
    }
    // Lumi 테이블에 대한 ADD COLUMN IF NOT EXISTS 로 시작해야 함.
    return (bool) preg_match(
        '/^ALTER TABLE (rooms|members|saved_people|reports|lumi_rate_limits) ADD COLUMN IF NOT EXISTS /i',
        $s
    );
}

/** token 읽기: ★ POST body 에서만(JSON 우선, 폼 POST 폴백). 쿼리스트링($_GET) 불가 — 로그 유출 차단. */
function migrate_input_token(): string
{
    $raw = file_get_contents('php://input');
    $decoded = $raw ? json_decode($raw, true) : null;
    if (is_array($decoded) && isset($decoded['token']) && is_scalar($decoded['token'])) {
        return (string) $decoded['token'];
    }
    $v = $_POST['token'] ?? '';
    return is_scalar($v) ? (string) $v : '';
}

// ── POST 전용(H2) — GET·프리페치·주소창 트리거 및 쿼리스트링 토큰 유출 차단 ──────────
header('Cache-Control: no-store');
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    json_out(['error' => 'method_not_allowed'], 405);
}

// ── 토큰 게이트(fail-closed) ────────────────────────────────────────────
$expected = migrate_token();
$given = migrate_input_token();
if ($expected === '' || $given === '' || !hash_equals($expected, $given)) {
    json_out(['error' => 'forbidden'], 403);
}

// ── 실행: 화이트리스트 통과 문장만 exec(멱등). ──────────────────────────
$applied = [];
$skipped = [];
try {
    $pdo = pdo();
    foreach (LUMI_MIGRATIONS as $sql) {
        if (!migrate_is_additive($sql)) {
            $skipped[] = $sql; // 방어심화: 화이트리스트 밖은 절대 실행 안 함.
            continue;
        }
        $pdo->exec($sql); // DDL — IF NOT EXISTS 로 멱등(이미 있으면 no-op).
        $applied[] = $sql;
    }
} catch (\Throwable $e) {
    // 상세(컬럼/DB명)는 서버 로그만. 응답은 최소.
    error_log('[lumi] migrate_error: ' . $e->getMessage());
    json_out(['error' => 'migrate_failed'], 500);
}

json_out(['ok' => true, 'applied' => $applied, 'skipped' => $skipped]);
