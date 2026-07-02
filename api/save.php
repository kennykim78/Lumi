<?php
/**
 * LUMI — 사람 저장 백엔드 (B6-3). ?action=create|list|delete
 * ★ 프라이버시(PDPL·불변 #5): 로컬(localStorage)이 진실원 — 서버는 익명 owner 스코프
 *   백업 seam 일 뿐. best-effort(실패해도 클라 UX 무중단). 타인 조회 API 없음.
 *
 * 얇은 백엔드: 사람 CRUD 만. ★운세/궁합/보드 계산 없음(클라 engine JS).
 *   결과/궁합 값은 서버 저장 금지 — birth·nickname·relation 만 저장(궁합은 클라 재계산).
 *
 * owner 스코프 강제(IDOR 방어): 모든 CRUD 는 클라가 보낸 익명 owner_id 스코프로만.
 *   list/delete 는 owner_id 미일치 시 0건/거부 → 남의 데이터 접근 경로 0.
 *
 * 제3자 최소화: 저장되는 건 친구(제3자)의 생년 — owner 스코프+비공개로 정당화.
 *   birth 원문은 궁합 재계산 위해 필요(엔진이 파생). 응답에 당사자 노출 경로 없음.
 *
 * 전 SQL 은 db.php q() prepared — 문자열 보간 0. 참조: §9 B6 · lumi-plan-v2 §2.
 */

declare(strict_types=1);

require_once __DIR__ . '/cors.php'; // 하이브리드 CORS(Vercel↔Cafe24) — db·출력 이전 최상단.
require_once __DIR__ . '/db.php';

// relation 화이트리스트 = analytics.js trackPersonSave / schema.sql ENUM 과 일치.
const RELATION_WHITELIST = ['friend', 'partner', 'work', 'group'];

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'create':
        save_create();
        break;
    case 'list':
        save_list();
        break;
    case 'delete':
        save_delete();
        break;
    default:
        json_out(['error' => 'unknown_action', 'message' => 'action 은 create|list|delete'], 400);
}

/** 입력 읽기: JSON body 우선, 없으면 폼/쿼리(room.php 패턴 재사용). */
function input(string $key): ?string
{
    static $body = null;
    if ($body === null) {
        $raw = file_get_contents('php://input');
        $decoded = $raw ? json_decode($raw, true) : null;
        $body = is_array($decoded) ? $decoded : [];
    }
    if (array_key_exists($key, $body)) {
        return is_scalar($body[$key]) ? (string) $body[$key] : null;
    }
    $v = $_POST[$key] ?? $_GET[$key] ?? null;
    return is_scalar($v) ? (string) $v : null;
}

/**
 * birth 서버 검증: YYYY-MM-DD + 실제 유효일(checkdate) + 합리 연도.
 * room.php valid_birth 와 동일 규약(엔진 입력 오염 차단).
 */
function valid_birth(string $s): bool
{
    if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $s, $m)) {
        return false;
    }
    [$_, $y, $mo, $d] = $m;
    $y = (int) $y;
    if ($y < 1900 || $y > (int) date('Y')) {
        return false;
    }
    return checkdate((int) $mo, (int) $d, $y);
}

/**
 * owner_id 검증: 익명 클라 식별자. 형식·길이만 가드(쓰레기·과길이 → 400).
 * anon id 는 'anon_<uuid>'(≈41자) — 여유 있게 8~64, 안전 문자셋만.
 * DB owner_id 컬럼 VARCHAR(64) 와 정합.
 */
function valid_owner(?string $s): bool
{
    return $s !== null && (bool) preg_match('/^[A-Za-z0-9_\-]{8,64}$/', $s);
}

/**
 * 사람 id 검증(★ A: 클라 정본 id). 클라(web/savedPeople.js makeId)는 'p_<uuid v4>'.
 * 관대히 'p_' + hex/hyphen 36자(uuid 형태)를 수용 — 서버 gen_id(hex24) 폴백도 수용.
 *   → create 는 이 id 를 PK 로 INSERT, delete 는 같은 id 로 삭제(형식 불일치 400 제거).
 * VARCHAR(40) 정합('p_'+36=38자 이내). 안전 문자셋만(SQL·주입 무관, 바인딩은 prepared).
 */
function valid_person_id(?string $s): bool
{
    if ($s === null || $s === '') {
        return false;
    }
    // 클라 정본: 'p_' + uuid(관대: hex/하이픈 36) . 예 p_9f8a7b6c-1234-4a5b-8c9d-0123456789ab
    if (preg_match('/^p_[0-9a-fA-F-]{36}$/', $s)) {
        return true;
    }
    // 서버 gen_id 폴백(hex 24) 및 구 클라 호환.
    return (bool) preg_match('/^[a-f0-9]{8,32}$/', $s);
}

/** nickname 정규화: 트림 + 길이 상한(40, VARCHAR(40) 정합). 빈문자 → null. */
function norm_nickname(?string $s): ?string
{
    if ($s === null) {
        return null;
    }
    $s = trim($s);
    if ($s === '') {
        return null;
    }
    // mb_substr 로 유니코드 안전 절단(닉네임 40자 상한).
    return mb_substr($s, 0, 40, 'UTF-8');
}

/**
 * create: {ownerId, id, nickname?, birth, relation?} → saved_people upsert.
 * ★ A(id 통일): 클라 제공 id('p_<uuid>')를 PK 로 정본 사용 — 서버가 id 를 되돌려주므로
 *   클라 delete 가 같은 id 로 서버 행을 실제 삭제(PDPL 삭제권). id 누락 시 gen_id 폴백(구클라).
 * ★ B(무명 멱등): PK(id) 기준 upsert → nickname NULL(무명)도 같은 id 재요청은 1행 유지
 *   (예전 uniq_owner_person 이 NULL nickname 을 매번 유일 취급하던 무명 중복 회피 해소).
 *   보조로 (owner_id,nickname,birth) uniq 도 유지 — 닉네임 있는 중복은 여전히 병합.
 */
function save_create(): void
{
    $ownerId  = input('ownerId');
    $id       = input('id');
    $birth    = input('birth');
    $nickname = norm_nickname(input('nickname'));
    $relation = input('relation');

    if (!valid_owner($ownerId)) {
        json_out(['error' => 'invalid_owner'], 400);
    }
    // id: 제공되면 형식 검증(불일치 400). 누락/빈값이면 gen_id 폴백(구클라 호환).
    if ($id !== null && $id !== '') {
        if (!valid_person_id($id)) {
            json_out(['error' => 'invalid_id'], 400);
        }
    } else {
        $id = gen_id();
    }
    if ($birth === null || $birth === '' || !valid_birth($birth)) {
        json_out(['error' => 'invalid_birth'], 400);
    }
    if ($relation === null || $relation === '') {
        $relation = 'friend'; // 기본값(스키마 DEFAULT 와 일치)
    }
    if (!in_array($relation, RELATION_WHITELIST, true)) {
        json_out(['error' => 'invalid_relation'], 400);
    }

    // 정본 멱등 = PK(id). 동일 id 재요청은 relation 갱신(및 owner 스코프 방어) — 1행 유지.
    // owner_id 는 UPDATE 시 자기 스코프로만 재확정(다른 owner 의 id 탈취 방어):
    //   PK 충돌인데 owner 가 다르면 이 요청의 owner 로 덮지 않는다(owner_id = VALUES 제외).
    //   → 타인 소유 id 를 우연/의도로 보내도 그 소유권은 바뀌지 않음(IDOR 방어).
    // 원자적: INSERT ... ON DUPLICATE KEY UPDATE(prepared, 보간 0).
    q(
        'INSERT INTO saved_people (id, owner_id, birth, nickname, relation)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           birth    = IF(owner_id = VALUES(owner_id), VALUES(birth),    birth),
           nickname = IF(owner_id = VALUES(owner_id), VALUES(nickname), nickname),
           relation = IF(owner_id = VALUES(owner_id), VALUES(relation), relation)',
        [$id, $ownerId, $birth, $nickname, $relation]
    );

    // 반환 id = 이 owner 스코프에서 실제 존재하는 행의 id.
    // 정상 경로에선 방금 그 id. (owner_id,nickname,birth) uniq 로 다른 id 병합이 발생했다면
    // 그 canonical id 를 되짚어 반환(클라가 로컬 id 를 서버 canonical 로 수렴 가능).
    $row = q(
        'SELECT id FROM saved_people
         WHERE owner_id = ? AND (id = ? OR (birth = ? AND nickname <=> ?))
         ORDER BY (id = ?) DESC
         LIMIT 1',
        [$ownerId, $id, $birth, $nickname, $id]
    )->fetch();

    json_out(['id' => $row ? $row['id'] : $id]);
}

/**
 * list: {ownerId} → 그 owner 의 사람들만(id·nickname·birth·relation).
 * ★ owner 스코프 강제 — 타인 owner 조회 불가(전체 스캔 금지, idx_owner 사용).
 * 응답 shape = RawMember 호환({id, nickname, birth}) + relation.
 */
function save_list(): void
{
    $ownerId = input('ownerId');
    if (!valid_owner($ownerId)) {
        json_out(['error' => 'invalid_owner'], 400);
    }

    $rows = q(
        'SELECT id, nickname, birth, relation
         FROM saved_people WHERE owner_id = ? ORDER BY created_at DESC',
        [$ownerId]
    )->fetchAll();

    $people = array_map(static function (array $r): array {
        return [
            'id'       => $r['id'],
            'nickname' => $r['nickname'],
            'birth'    => $r['birth'],
            'relation' => $r['relation'],
        ];
    }, $rows);

    json_out(['people' => $people]);
}

/**
 * delete: {ownerId, id} → 그 owner 소유 확인 후 삭제.
 * ★ owner 스코프 강제 — WHERE 에 owner_id 동반 → 남의 것 삭제 불가(IDOR 방어).
 *   미소유/부재 시 삭제 0건 → deleted:false(존재 여부 누출 최소, 거부와 동일 취급).
 */
function save_delete(): void
{
    $ownerId = input('ownerId');
    $id      = input('id');

    if (!valid_owner($ownerId)) {
        json_out(['error' => 'invalid_owner'], 400);
    }
    // ★ A: delete 는 create 와 동일한 id 형식(클라 'p_<uuid>' 정본)을 수용해야 삭제 성립.
    if (!valid_person_id($id)) {
        json_out(['error' => 'invalid_id'], 400);
    }

    $stmt = q(
        'DELETE FROM saved_people WHERE id = ? AND owner_id = ?',
        [$id, $ownerId]
    );

    json_out(['deleted' => $stmt->rowCount() > 0]);
}
