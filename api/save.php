<?php
/**
 * LUMI — 사람 저장 백엔드 (B6-3). ?action=create|clear|list|delete|invite|upgrade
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
require_once __DIR__ . '/ratelimit.php'; // 공유 레이트리밋(room/report 와 동일 패턴) — 남용 완화.
require_once __DIR__ . '/../cron/cleanup.php'; // 1년 지난 저장한 사람 삭제(create·list 때 lazy).
require_once __DIR__ . '/push.php';

// relation 화이트리스트 = analytics.js trackPersonSave / schema.sql ENUM 과 일치.
const RELATION_WHITELIST = ['friend', 'partner', 'work', 'group'];
const INVITE_OPEN_MAX = 30; // unanswered invites per owner

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'create':
        save_create();
        break;
    case 'clear':
        save_clear();
        break;
    case 'list':
        save_list();
        break;
    case 'delete':
        save_delete();
        break;
    case 'invite':
        save_invite();
        break;
    case 'upgrade':
        save_upgrade();
        break;
    default:
        json_out(['error' => 'unknown_action', 'message' => 'action 은 create|clear|list|delete|invite|upgrade'], 400);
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

/**
 * 완성 초대 토큰 검증(★ W4-3). invite 가 발급하는 random_bytes(16)→hex(32자·소문자).
 * 형식·문자셋만 가드(SQL 은 prepared·주입 무관). VARCHAR(64) 여유로 32~64 수용.
 *   → 미인증/쓰레기 토큰은 여기서 400, 형식은 맞으나 미일치는 upgrade 에서 403.
 */
function valid_token(?string $s): bool
{
    return $s !== null && (bool) preg_match('/^[a-f0-9]{32,64}$/', $s);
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

    // ★ 레이트리밋: 입력 검증 후 · upsert(무거운 DB) 이전(room_create/join 과 동일 순서).
    //   IP 고정창(기본 60/시간). best-effort seam — 429 여도 클라 localStorage 폴백(관대).
    rate_limit('save_create', 60, 3600);
    cleanup_old_saved_people();

    // 정본 멱등 = PK(id). 동일 id 재요청은 relation 갱신(및 owner 스코프 방어) — 1행 유지.
    // owner_id 는 UPDATE 시 자기 스코프로만 재확정(다른 owner 의 id 탈취 방어):
    //   PK 충돌인데 owner 가 다르면 이 요청의 owner 로 덮지 않는다(owner_id = VALUES 제외).
    //   → 타인 소유 id 를 우연/의도로 보내도 그 소유권은 바뀌지 않음(IDOR 방어).
    // 원자적: INSERT ... ON DUPLICATE KEY UPDATE(prepared, 보간 0).
    q(
        'INSERT INTO saved_people (id, owner_id, birth, nickname, relation, updated_at)
         VALUES (?, ?, ?, ?, ?, NOW())
         ON DUPLICATE KEY UPDATE
           updated_at = IF(owner_id = VALUES(owner_id), NOW(), updated_at),
           birth    = IF(owner_id = VALUES(owner_id), VALUES(birth),    birth),
           nickname = IF(owner_id = VALUES(owner_id), VALUES(nickname), nickname),
           relation = IF(owner_id = VALUES(owner_id), VALUES(relation), relation),
           upgrade_token = IF(owner_id = VALUES(owner_id), NULL, upgrade_token)',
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
 * clear: {ownerId, id, nickname?, relation?} → 사용자가 지운 생일을 서버에서도 빈 값으로.
 * ★ 갱신·삭제만 — 행을 만들지 않는다(이름만 저장한 사람은 서버에 두지 않는 규칙 유지).
 * ★ owner 스코프 강제(IDOR): 두 문장 모두 owner_id 동반.
 * 두 단계인 이유: uniq_owner_person 이 같은 이름의 빈 생일 둘째 행을 거부한다(서버 비교는
 *   대소문자 무시). 그때 UPDATE IGNORE 는 행을 그대로 두므로, 옛 날짜가 남은 그 행을 지운다.
 */
function save_clear(): void
{
    $ownerId  = input('ownerId');
    $id       = input('id');
    $nickname = norm_nickname(input('nickname'));
    $relation = input('relation');

    if (!valid_owner($ownerId)) {
        json_out(['error' => 'invalid_owner'], 400);
    }
    if (!valid_person_id($id)) {
        json_out(['error' => 'invalid_id'], 400);
    }
    if ($relation === null || $relation === '') {
        $relation = 'friend';
    }
    if (!in_array($relation, RELATION_WHITELIST, true)) {
        json_out(['error' => 'invalid_relation'], 400);
    }

    rate_limit('save_clear', 60, 3600);

    $done = q(
        "UPDATE IGNORE saved_people
            SET birth = '', nickname = ?, relation = ?, upgrade_token = NULL, updated_at = NOW()
          WHERE id = ? AND owner_id = ?",
        [$nickname, $relation, $id, $ownerId]
    )->rowCount();
    $gone = q(
        "DELETE FROM saved_people WHERE id = ? AND owner_id = ? AND birth <> ''",
        [$id, $ownerId]
    )->rowCount();

    push_forget($id, $ownerId);
    json_out(['cleared' => $done + $gone > 0]);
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

    // ★ 레이트리밋: 읽기지만 폴링 남용 방지(기본 120/시간, 관대). 검증 후 · 조회 이전.
    rate_limit('save_list', 120, 3600);
    cleanup_old_saved_people(); // 조회 전에 지워 만료 행은 돌려주지 않는다.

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

    // ★ 레이트리밋: 검증 후 · DELETE 이전(기본 60/시간). best-effort — 클라 폴백 가능.
    rate_limit('save_delete', 60, 3600);

    $stmt = q(
        'DELETE FROM saved_people WHERE id = ? AND owner_id = ?',
        [$id, $ownerId]
    );

    json_out(['deleted' => $stmt->rowCount() > 0]);
}

/**
 * invite: {ownerId, personId} → 그 owner 소유의 person 행에 단발성 완성 토큰 발급·저장.
 * ★ owner 스코프 강제(IDOR): WHERE 에 owner_id 동반 → 자기 소유 person 에만 토큰 부여.
 * ★ 엔트로피: random_bytes(16) = 128bit → hex 32자(추측 불가·단발성).
 * ★ PDPL/데이터 최소화: 응답은 {token} 만 — birth·nickname·relation·제3자 PII 미포함.
 *   토큰은 응답 바디로만 반환하고 서버 로그에 남기지 않는다(error_log 미호출).
 * 행 없음 → 이름·생일 없는 빈 행을 만들어 토큰을 담는다. 남의 id → 404(아무 것도 안 쓴다).
 * 재발급: 같은 person 에 다시 invite → 토큰 회전(이전 토큰 무효). 항상 새 random 이라
 *   UPDATE affected rows ≥ 1(행 존재 시) → rowCount 로 존재 판정.
 */
function save_invite(): void
{
    $ownerId  = input('ownerId');
    $personId = input('personId');

    if (!valid_owner($ownerId)) {
        json_out(['error' => 'invalid_owner'], 400);
    }
    if (!valid_person_id($personId)) {
        json_out(['error' => 'invalid_id'], 400);
    }

    // ★ 레이트리밋: 검증 후 · 토큰 발급/UPDATE 이전(기본 20/시간). 초대 스팸 완화.
    rate_limit('save_invite', 20, 3600);

    cleanup_old_saved_people(); // closes invites older than 30 days before counting
    $open = q(
        'SELECT COUNT(*) AS n FROM saved_people WHERE owner_id = ? AND upgrade_token IS NOT NULL AND id <> ?',
        [$ownerId, $personId]
    )->fetch();
    if ((int) $open['n'] >= INVITE_OPEN_MAX) {
        // cut the oldest open invite(s) so the new one fits (Kenny 12/29)
        q('UPDATE saved_people SET upgrade_token = NULL, push_token = NULL WHERE owner_id = ? AND upgrade_token IS NOT NULL AND id <> ? ORDER BY invited_at LIMIT ' . ((int) $open['n'] - INVITE_OPEN_MAX + 1), [$ownerId, $personId]);
    }

    $token = bin2hex(random_bytes(16)); // 128-bit 엔트로피, hex 32자(소문자)

    // owner 스코프 UPDATE — 자기 소유 person 행에만 토큰 저장(prepared, 보간 0).
    // 다른 컬럼(birth/nickname/relation) 불변 — upgrade_token 과 발급 시각만 세팅.
    $stmt = q(
        'UPDATE saved_people SET upgrade_token = ?, invited_at = NOW() WHERE id = ? AND owner_id = ?',
        [$token, $personId, $ownerId]
    );

    if ($stmt->rowCount() < 1) {
        // A person without a full birth date was never sent here, so there is no row yet.
        // Make a blank one (no name, no birth; same blank birth as save_clear) to hold the token.
        // IGNORE: when the id belongs to another owner nothing is written, and the answer stays 404.
        $stmt = q(
            "INSERT IGNORE INTO saved_people (id, owner_id, birth, upgrade_token, invited_at) VALUES (?, ?, '', ?, NOW())",
            [$personId, $ownerId, $token]
        );
        if ($stmt->rowCount() < 1) {
            json_out(['error' => 'not_found'], 404);
        }
    }

    json_out(['token' => $token]);
}

/**
 * upgrade: {personId, token, birth} → 초대받은 당사자(비-owner)가 자기 생일 입력.
 * ★ 인증 = 토큰 일치(owner 세션 아님). 초대받은 사람은 다른 익명 사용자이므로 owner 스코프
 *   검증이 아니라, 딥링크 페이로드(personId·token)로 특정된 단일 행을 token 으로 인증.
 * ★ 프라이버시(HIGH 수정): ownerId 를 받지/요구하지 않는다. 초대 링크에서 ownerId 를 제거해
 *   링크 수신자가 그 ownerId 로 action=list 로 소유자의 전체 로스터(제3자 생일)를 열람하는
 *   deanonymization 벡터를 차단. id 가 PK(전역 유일)라 (id, upgrade_token) 만으로 단일 행 특정.
 * ★ 최소 권한: WHERE (id, upgrade_token) 2중 일치 → 정확히 1행. SET 은 birth + upgrade_token=NULL
 *   만 → nickname/relation/owner **불변**(birth 외 변조 불가).
 * ★ 단발성: upgrade_token=NULL 로 무효화 → 재사용 차단. 저장된 토큰이 NULL 이면
 *   `upgrade_token = ?` 가 NULL 비교(항상 non-true)라 매칭 실패 → 소진 토큰 재사용 방어.
 * 검증: token 형식(400) → 미일치/소진/부재는 UPDATE 0행 → 403(아무 것도 안 함).
 * ★ PDPL: 응답 {ok:true} 만 — birth/nickname 등 제3자 PII 에코 0. 로그에 token/birth 미기록.
 */
function save_upgrade(): void
{
    $personId = input('personId');
    $token    = input('token');
    $birth    = input('birth');

    if (!valid_person_id($personId)) {
        json_out(['error' => 'invalid_id'], 400);
    }
    if (!valid_token($token)) {
        json_out(['error' => 'invalid_token'], 400);
    }
    // create 와 동일한 birth 검증 재사용(YYYY-MM-DD·checkdate·합리 연도·미래 차단).
    if ($birth === null || $birth === '' || !valid_birth($birth)) {
        json_out(['error' => 'invalid_birth'], 400);
    }

    // ★ 레이트리밋: 검증 후 · UPDATE 이전(기본 20/시간). 토큰 브루트포스 완화.
    rate_limit('save_upgrade', 20, 3600);

    // 토큰 일치 시에만 birth 갱신 + 토큰 단발 무효화(prepared, 보간 0). id=PK + token 인증.
    // affected rows: birth 동일해도 upgrade_token→NULL 변경이 있어 매칭 시 항상 ≥ 1.
    $stmt = q(
        'UPDATE saved_people
            SET birth = ?, upgrade_token = NULL, updated_at = NOW()
          WHERE id = ? AND upgrade_token = ?
            AND (invited_at IS NULL OR invited_at >= NOW() - INTERVAL 30 DAY)',
        [$birth, $personId, $token]
    );

    if ($stmt->rowCount() < 1) {
        // 토큰 미일치/소진/행 부재 → 아무 것도 변경 안 됨(권한 없음).
        json_out(['error' => 'forbidden'], 403);
    }

    push_birthday($personId);
    json_out(['ok' => true]);
}
