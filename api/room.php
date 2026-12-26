<?php
/**
 * LUMI — 파티 방 API (B1). ?action=create|join|get
 * 얇은 백엔드: 방·로스터만. ★운세/궁합/보드 계산 없음(클라 engine JS).
 * 응답 JSON shape = engine Room/Person(lumi-plan-v2.md §2):
 *   { id, code, hostId, members:[{id,nickname,birth}], country, locale, createdAt, ttl, closeFriends }
 *   closeFriends(bool): 친한친구 모드(매운맛/villain 게이트). 서버는 플래그만 동기화(정책 게이트는 클라).
 * 익명·무로그인. get 은 방 1개만 조회(전체 스캔 금지) + lazy cleanup.
 * 참조: §1.2(B 파티 폴링)·§9 B1.
 */

declare(strict_types=1);

require_once __DIR__ . '/cors.php'; // 하이브리드 CORS(Vercel↔Cafe24) — db/cleanup·출력 이전 최상단.
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/ratelimit.php'; // T2 DB 고정창 레이트리밋(create/join 남용 차단).
require_once __DIR__ . '/../cron/cleanup.php';
require_once __DIR__ . '/push.php';

const ROOM_TTL_SECONDS = 21600; // 6시간 — 모임 1회 수명(프라이버시: 짧게)
const PARTY_MAX_MEMBERS = 12;   // party 방 멤버 상한(호스트 포함). 보드 엔진은 n≤11 게스트 상정 — 안전판.
const PAIR_MAX_MEMBERS  = 2;    // pair 방(소프트잠금 2인 페어) 상한 — 3번째 join → room_full (W7-1).
const ROOM_MAX_MEMBERS  = PARTY_MAX_MEMBERS; // 하위호환 별칭(기본 party 상한).
/* 0364 DB 정규식(시 · 음력 메타 · 방의 날) — 원문 = 목 MOCK_CAL_RE · MOCK_DAY_RE(PC7) · 전부 `D`(PC8).
 * ⚠️★**여기(switch 앞)에 둔다** — PHP 의 파일 머리 `const` 는 실행이 그 줄에 닿을 때 정의된다.
 *   아래 함수 블록에 두었더니 switch 가 먼저 room_create() 를 불러 「Undefined constant」 500 이 났다
 *   (하네스 실측 · `_workspace/0364/DB/run2` · 정적 시험은 PHP 를 안 돌려 못 봤다). */
const ROOM_CAL_RE  = '/^lunar:(?:19|20)\d{2}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|30):(?:leap|normal|unknown)$/D';
const ROOM_DAY_RE  = '/^\d{4}-\d{2}-\d{2}$/D';
const ROOM_HOUR_RE = '/^\d{1,2}$/D';

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'create':
        room_create();
        break;
    case 'join':
        room_join();
        break;
    case 'get':
        room_get();
        break;
    case 'update':
        room_update();
        break;
    case 'resolve': // 0364 §18 DB4 — code → roomId 읽기 길(쓰기 0). 파일 끝.
        room_resolve();
        break;
    case 'pick': // 12-S — 두 사람 방 「골랐다」 한 비트(0→1 한 방향 · 몸 {roomId, memberId} 만). room_update 뒤.
        room_pick();
        break;
    default:
        json_out(['error' => 'unknown_action', 'message' => 'action 은 create|join|get|update'], 400);
}

/** 입력 읽기: JSON body 우선, 없으면 폼/쿼리. */
function input(string $key): ?string
{
    static $body = null;
    if ($body === null) {
        $raw = file_get_contents('php://input');
        $decoded = $raw ? json_decode($raw, true) : null;
        $body = is_array($decoded) ? $decoded : [];
        // input_bool() 이 원시 타입(실제 bool/int)을 직접 판정할 수 있게 노출.
        $GLOBALS['__lumi_body'] = $body;
    }
    if (array_key_exists($key, $body)) {
        return is_scalar($body[$key]) ? (string) $body[$key] : null;
    }
    $v = $_POST[$key] ?? $_GET[$key] ?? null;
    return is_scalar($v) ? (string) $v : null;
}

/**
 * 불리언 입력 읽기: JSON body 의 실제 bool(true/false)·정수(0/1)·문자열('true'/'1'/'0'/'false')
 * 모두 수용. body 에 키 있으면 우선(JSON false 가 input() 의 (string)false=''로 뭉개지는 문제 회피).
 * 미존재/파싱불가 → null.
 */
function input_bool(string $key): ?bool
{
    // input() 과 동일한 body 파싱을 재사용하되, 원시 값을 직접 판정.
    $raw = input($key);        // 부수효과로 body 정적 캐시 채움
    // body 에 실제 bool/int 로 들어온 경우를 먼저 처리.
    $bodyVal = $GLOBALS['__lumi_body'][$key] ?? null;
    if (is_bool($bodyVal)) {
        return $bodyVal;
    }
    if ($raw === null) {
        return null;
    }
    $v = filter_var($raw, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
    return $v; // null 가능(파싱 실패)
}

/**
 * birth 서버 검증: YYYY-MM-DD 형식 + 실제 유효일(checkdate) + 연도 합리범위.
 * 엔진(zodiacIndex/elementOf)이 파싱하는 입력 오염을 서버에서 차단.
 */
function valid_birth(string $s): bool
{
    // ★`D`(0364 §9-4 덧 ⑤): `$` 만이면 끝 줄바꿈("1995-01-01\n")이 통과한다 — 끝에서만 닫는다.
    if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/D', $s, $m)) {
        return false;
    }
    [$_, $y, $mo, $d] = $m;
    $y = (int) $y;
    if ($y < 1900 || $y > (int) date('Y')) {
        return false;
    }
    return checkdate((int) $mo, (int) $d, $y);
}

/* ── 0364 DB — 두 사람 방(v2) 칸 셋: members.hour · members.cal · rooms.day(추가만 · 앞뒤 호환) ──
 *   검증은 **모양만**(0362 §10-4 DB) — 계산 0(엔진은 클라).
 *   ★정규식 원문 = 목 백엔드(`tools/mock-api.mjs` MOCK_CAL_RE · MOCK_DAY_RE)와 같다(시험 PC7 이 글자로 잠근다).
 *   ★전부 `D` — 끝 줄바꿈 통과 금지(PC8). 정규식 상수는 파일 머리(switch 앞)에 있다 — 아래 주석. */

/** 몸(JSON) 원시값 — [있나, 값]. 폼/쿼리 폴백은 input() 과 같은 순서(문자열). input() 은 배열·bool 을 뭉갠다. */
function raw_input(string $key): array
{
    input($key); // 부수효과로 body 정적 캐시 채움
    $body = $GLOBALS['__lumi_body'] ?? [];
    if (array_key_exists($key, $body)) {
        return [true, $body[$key]];
    }
    $v = $_POST[$key] ?? $_GET[$key] ?? null;
    return [$v !== null, $v];
}

/** hour: 0..23 정수(또는 정수값 수 · 숫자 문자열) → int · 그 밖(bool 포함) → null. 400 없음(모르면 비운다). */
function input_hour(): array
{
    [$has, $v] = raw_input('hour');
    $h = null;
    if (is_int($v)) {
        $h = $v;
    } elseif (is_float($v)) {
        // ★(int) cast 앞에서 걸러낸다 — INF · 2^64 근처 · 1e20 의 (int) 는 정의되지 않았거나 0 으로 떨어진다(0364 §15 · qa-DB D1).
        if (is_finite($v) && $v >= 0 && $v <= 23 && floor($v) === $v) {
            $h = (int) $v;
        }
    } elseif (is_string($v) && preg_match(ROOM_HOUR_RE, $v)) {
        $h = (int) $v;
    }
    if ($h !== null && ($h < 0 || $h > 23)) {
        $h = null;
    }
    return [$has, $h];
}

/** cal 꼴 판정(응답 없음) — [있나, 값, 꼴 안인가]. 없음/null/'' → [.., null, true]. 트랜잭션 안에서 롤백 뒤 400 을 내려는 자리(join)가 쓴다. */
function cal_parse(): array
{
    [$has, $v] = raw_input('cal');
    if ($v === null || $v === '') {
        return [$has, null, true];
    }
    if (!is_string($v) || !preg_match(ROOM_CAL_RE, $v)) {
        return [$has, null, false];
    }
    return [$has, $v, true];
}

/** cal: 없음/null/'' → null · 꼴 밖(비문자열 포함) → 400 invalid_cal. ★두 사람 방(pair)에서만 부른다(0364 §16 D1 — 파티 방은 꼴 검사 전에 버림). */
function input_cal(): array
{
    [$has, $v, $ok] = cal_parse();
    if (!$ok) {
        json_out(['error' => 'invalid_cal'], 400);
    }
    return [$has, $v];
}

/**
 * day(create 만): 없음/null/'' → null · 꼴 ∧ 실재 날짜 ∧ DB 시계 기준 ±1 일 아니면 400 invalid_day.
 * ★±1 일 비교는 **DB 시계 하나**로(DATEDIFF · strtotime 0 — `room_join` 만료 비교와 같은 이유).
 */
function input_day(): ?string
{
    [, $v] = raw_input('day');
    if ($v === null || $v === '') {
        return null;
    }
    if (!is_string($v) || !preg_match(ROOM_DAY_RE, $v)
        || !checkdate((int) substr($v, 5, 2), (int) substr($v, 8, 2), (int) substr($v, 0, 4))) {
        json_out(['error' => 'invalid_day'], 400);
    }
    $diff = q('SELECT DATEDIFF(?, NOW()) AS d', [$v])->fetch();
    if (!$diff || $diff['d'] === null || abs((int) $diff['d']) > 1) {
        json_out(['error' => 'invalid_day'], 400);
    }
    return $v;
}

/** 칸 없음(Unknown column) 인가 — 앞뒤 호환 폴백은 **이 경우만**(그 밖 예외는 그대로 500). */
function is_missing_column(PDOException $e): bool
{
    return $e->getCode() === '42S22' || (int) ($e->errorInfo[1] ?? 0) === 1054;
}

/**
 * 새 칸을 싣는 쓰기 → 칸 없는 DB(42S22)면 옛 꼴로 다시. 반환 = 새 꼴이 먹었나.
 * ★q() 를 안 쓰고 PDO 로 직접 친다(q() 는 예외를 500 으로 바꿔 폴백 자리가 없다 · room_get opened_at 과 같은 꼴).
 */
function exec_compat(string $newSql, array $newParams, ?string $oldSql, array $oldParams): bool
{
    try {
        db()->prepare($newSql)->execute($newParams);
        return true;
    } catch (PDOException $e) {
        if (!is_missing_column($e)) {
            error_log('[lumi] db_error: ' . $e->getMessage());
            json_out(['error' => 'db_error'], 500);
        }
        if ($oldSql !== null) {
            q($oldSql, $oldParams);
        }
        return false;
    }
}

/** 6자리 합류 코드 발급(충돌 시 재시도). */
function fresh_code(): string
{
    for ($i = 0; $i < 8; $i++) {
        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $row = q('SELECT 1 FROM rooms WHERE code = ?', [$code])->fetch();
        if (!$row) {
            return $code;
        }
    }
    json_out(['error' => 'code_gen_failed'], 500);
}

/** create: 방 + 6자리 코드 + 호스트 멤버 1명. 반환 {roomId, code}. */
function room_create(): void
{
    $country = strtoupper(substr((string) (input('country') ?? 'KR'), 0, 2));
    $locale  = strtolower(substr((string) (input('locale') ?? 'ko'), 0, 5));
    $birth    = input('birth');    // 호스트 본인(선택)
    $nickname = input('nickname');
    if ($nickname !== null) $nickname = mb_substr($nickname, 0, 40, 'UTF-8');

    // 방 종류(W7-1): 화이트리스트 밖/미지정 → 'party' 폴백(기본·현행 회귀 0).
    $kind = input('kind');
    if ($kind !== 'pair' && $kind !== 'party') {
        $kind = 'party';
    }

    // 호스트 birth 는 선택이지만, 제공됐으면 join 과 동일하게 검증.
    if ($birth !== null && $birth !== '' && !valid_birth($birth)) {
        json_out(['error' => 'invalid_birth'], 400);
    }
    // 0364 DB — 새 검증은 valid_birth 와 같은 자리(레이트리밋 앞 · 잘못된 요청은 슬롯 소모 0).
    // ★0364 §16 D1 — 시 · 음력은 **두 사람 방(kind='pair')에만** 읽고 꼴 검사한다. 파티 방은 꼴 검사 **전에** 버린다(400 아니고 null · 7522425 와 같은 응답).
    $hour = null;
    $cal  = null;
    if ($kind === 'pair') {
        [, $hour] = input_hour();
        [, $cal]  = input_cal();
    }
    // ★파티 방 day = 400(0364 §9-4 덧 ⑥) — day 는 v2 두 사람 방의 표지(kind='pair' ∧ day). v1 클라는 day 를 안 보낸다.
    //   ★DATEDIFF **앞**에서 거절한다(0364 §15 LOW-2 — 질의 0 으로 거절).
    [, $rawDay] = raw_input('day');
    if ($kind !== 'pair' && $rawDay !== null && $rawDay !== '') {
        json_out(['error' => 'invalid_day'], 400);
    }
    $day = input_day();

    // ★ 레이트리밋(T2): 입력 검증 후 · cleanup·INSERT(무거운 DB) 이전.
    //   (join/report 와 동일 순서 — 잘못된 요청은 슬롯 소모 없이 400.)
    //   IP 고정창(기본 10/시간, config 오버라이드).
    rate_limit('room_create', 10, 3600);

    cleanup_expired_rooms(); // 만료방 정리 후 신규 발급

    $roomId  = gen_id();
    $hostId  = gen_id();
    $code    = fresh_code();

    // 0364 — 새 칸(day) 포함 시도 → 칸 없는 DB(42S22)면 옛 INSERT(앞뒤 호환 · 2026-07-08 rooms.kind 사고 꼴 방지).
    exec_compat(
        'INSERT INTO rooms (id, code, host_id, kind, country, locale, expires_at, day)
         VALUES (?, ?, ?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL ? SECOND), ?)',
        [$roomId, $code, $hostId, $kind, $country, $locale, ROOM_TTL_SECONDS, $day],
        'INSERT INTO rooms (id, code, host_id, kind, country, locale, expires_at)
         VALUES (?, ?, ?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL ? SECOND))',
        [$roomId, $code, $hostId, $kind, $country, $locale, ROOM_TTL_SECONDS]
    );

    // 호스트도 로스터 멤버로 등록(생년월일·닉네임 + 0364 시·음력 메타 — 방 TTL 로 같이 삭제).
    if ($birth !== null && $birth !== '') {
        exec_compat(
            'INSERT INTO members (id, room_id, birth, nickname, hour, cal) VALUES (?, ?, ?, ?, ?, ?)',
            [$hostId, $roomId, $birth, $nickname, $hour, $cal],
            'INSERT INTO members (id, room_id, birth, nickname) VALUES (?, ?, ?, ?)',
            [$hostId, $roomId, $birth, $nickname]
        );
    }

    json_out(['roomId' => $roomId, 'code' => $code]);
}

/**
 * join: code 또는 roomId(QR/딥링크) 로 방 조회 → member append(birth·nickname만).
 * 우선순위: code 있으면 code, 없고 roomId 있으면 roomId. 둘 다 없으면 400.
 * 상한 초과 시 409 room_full. 방 kind 로 상한 분기(pair≤2·party≤12, W7-1). 반환 {roomId, memberId}.
 */
function room_join(): void
{
    $code     = input('code');
    $roomId   = input('roomId');
    $birth    = input('birth');
    $nickname = input('nickname');
    if ($nickname !== null) $nickname = mb_substr($nickname, 0, 40, 'UTF-8');

    if ($birth === null || $birth === '') {
        json_out(['error' => 'missing_fields', 'message' => 'birth 필요'], 400);
    }
    if (!valid_birth($birth)) {
        json_out(['error' => 'invalid_birth'], 400);
    }
    // 0364 DB — 합류는 day 를 안 받는다(방의 날 = 호스트 create).
    // ★시 · 음력의 읽기 · 꼴 검사는 **락 안 kind 를 본 뒤**(0364 §16 D1) — 파티 방은 꼴 밖 값도 버린다.
    //   즉 꼴 검사는 락 안 kind 뒤 = rate_limit · 404/410 뒤다(슬롯 소모 = 꼴 밖 값을 보내는 클라만 · 정상 클라 0).
    //   자리 옮김 0 — kind 를 락 밖에서 읽으면 TOCTOU(0364 §18-5 L3).
    if (($code === null || $code === '') && ($roomId === null || $roomId === '')) {
        json_out(['error' => 'missing_fields', 'message' => 'code 또는 roomId 필요'], 400);
    }

    // ★ 레이트리밋(T2): 입력 검증 후 · 방 조회/트랜잭션(무거운 DB·member INSERT) 이전.
    //   IP 고정창(기본 30/시간, config 오버라이드). code 브루트포스·스팸 join 완화.
    rate_limit('room_join', 30, 3600);

    // code 우선(있으면 code로 조회), 없으면 roomId로 조회. 방 1개만(전체 스캔 금지).
    //
    // ★★만료 판정은 **DB 시계 하나로** 한다(지시 `0126` 조건 1 · 실측이 시켰다).
    //   전에는 `strtotime($room['expires_at']) < time()` 이었다 — `expires_at` 은 **MySQL 벽시계**로
    //   적히는데 `strtotime` 은 **PHP 시간대**로 읽는다. 두 시간대가 다르면 그 차이만큼 **방이 더 산다**.
    //   실측(로컬 XAMPP · PHP `Europe/Berlin` ↔ MariaDB `Asia/Seoul`): **7시간 더 살았다** —
    //   만료 1분·2시간·6시간 지난 방에 **합류가 됐다**(8시간에야 막혔다).
    //   「이 방은 6시간 뒤 자동으로 사라져요」는 **화면 약속이자 방침 3-b 의 문장**이라 이건 **약속 위반**이다.
    //   ⇒ 비교를 **SQL 안에서** 한다. 이제 두 값이 **같은 시계**라 시간대 설정과 무관하다.
    //   ★같은 뿌리의 다른 자리(`createdAt`·`ttl`·`openedAt`)도 이제 DB 가 `UNIX_TIMESTAMP` 로 바꿔 준다.
    if ($code !== null && $code !== '') {
        $room = q('SELECT id, (expires_at < NOW()) AS is_expired FROM rooms WHERE code = ?', [$code])->fetch();
    } else {
        $room = q('SELECT id, (expires_at < NOW()) AS is_expired FROM rooms WHERE id = ?', [$roomId])->fetch();
    }
    if (!$room) {
        json_out(['error' => 'room_not_found'], 404);
    }
    if ((int) $room['is_expired'] === 1) {
        cleanup_expired_rooms();
        json_out(['error' => 'room_expired'], 410);
    }

    // 멤버 상한 가드(TOCTOU 방지): 방 행을 FOR UPDATE 로 잠근 뒤 COUNT→INSERT 를
    // 하나의 트랜잭션으로 직렬화. 동시 join 은 방 행 락 대기 → 순차 처리(≤12 보장).
    // InnoDB 전제. 예외 시 rollback 보장(try/finally).
    $memberId = gen_id();
    $pdo = pdo();
    $pdo->beginTransaction();
    try {
        // 방 행 잠금 — 같은 방 동시 join 을 이 지점에서 직렬화.
        // kind 도 락 안에서 읽어(TOCTOU) 상한 게이트에 사용.
        $locked = q('SELECT id, kind FROM rooms WHERE id = ? FOR UPDATE', [$room['id']])->fetch();
        if (!$locked) {
            // 잠금 대기 중 만료 cleanup 등으로 방이 사라진 경우.
            $pdo->rollBack();
            json_out(['error' => 'room_not_found'], 404);
        }

        // 방 kind 로 상한 분기(pair≤2·party≤12). 미지정/알수없는 kind → party 상한 폴백.
        $cap = ($locked['kind'] === 'pair') ? PAIR_MAX_MEMBERS : PARTY_MAX_MEMBERS;
        // ★시 · 음력은 두 사람 방에만 저장 — 락 안 kind(TOCTOU · cap 과 같은 자리). 파티 방은 버린다(0364 §15 MED-1 a).
        $hour = null;
        $cal  = null;
        if ($locked['kind'] === 'pair') {
            [, $hour] = input_hour();
            [, $cal, $calOk] = cal_parse();
            if (!$calOk) {
                $pdo->rollBack();
                json_out(['error' => 'invalid_cal'], 400);
            }
        }

        // ★ 멱등 재합류 불변(A3): 같은 방에 (birth, nickname) 동일 멤버가 이미 있으면
        //   새 행을 넣지 않고 기존 memberId 를 되돌린다. 게스트가 새로고침/재스캔해도
        //   로스터에 같은 사람이 2번 잡히지 않게(케미 보드 멤버십 왜곡 방지).
        //   ★ 이 조회는 방 행 FOR UPDATE 락 안에 있어 동시 이중 join 이 직렬화된다
        //     (한쪽이 INSERT 를 커밋하기 전엔 다른 쪽이 이 SELECT 를 지나가지 못함 → 경합 0).
        //   ★ nickname 은 NULL-safe 비교(<=>): 무명(NULL) 게스트도 NULL 끼리 매칭돼 dedup.
        //   ★ 이름은 바이트 그대로 비교한다(대소문자·악센트·끝 공백이 다르면 다른 사람 · 목 서버와 같음).
        //     COLLATE utf8mb4_bin 은 끝 공백을 무시하므로 쓰지 않는다.
        //     birth 는 NOT NULL. room_id 스코프(인덱스) — 전체 스캔 아님.
        $existing = q(
            'SELECT id FROM members WHERE room_id = ? AND birth = ? AND CAST(nickname AS BINARY) <=> CAST(? AS BINARY) LIMIT 1',
            [$room['id'], $birth, $nickname]
        )->fetch();
        if ($existing) {
            // 이미 로스터에 있는 멤버 — 상한(cap) 재검사 없이 그대로 반환(중복 카운트 아님).
            // ★0364 §15 MED-2(0362 갈림 G7 = A → C): **재합류는 쓰지 않는다.** dedup 키(room · birth · nickname)와 memberId 는
            //   get 으로 누구나 읽는다 ⇒ 재합류 UPDATE = 인증 없는 남의 행 쓰기(꽉 찬 방에서도 200). 첫 값이 남는다.
            //   (시를 바꾸려면 새 방 — 방 공유층 입력은 두 기기 모두 서버 get 값이라 R2 는 깨지지 않는다.)
            $pdo->commit();
            json_out(['roomId' => $room['id'], 'memberId' => $existing['id']]);
        }

        // 여기부터는 진짜 신규 멤버 append — cap 게이트는 이 경로에서만 적용.
        $count = (int) q(
            'SELECT COUNT(*) AS c FROM members WHERE room_id = ?',
            [$room['id']]
        )->fetch()['c'];
        if ($count >= $cap) {
            $pdo->rollBack();
            json_out(['error' => 'room_full', 'message' => '방 인원 상한(' . $cap . ') 초과'], 409);
        }

        exec_compat(
            'INSERT INTO members (id, room_id, birth, nickname, hour, cal) VALUES (?, ?, ?, ?, ?, ?)',
            [$memberId, $room['id'], $birth, $nickname, $hour, $cal],
            'INSERT INTO members (id, room_id, birth, nickname) VALUES (?, ?, ?, ?)',
            [$memberId, $room['id'], $birth, $nickname]
        );

        $pdo->commit();
    } catch (\Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $e; // set_exception_handler 가 JSON 500 으로 봉쇄.
    }

    push_joined($room['id']);
    json_out(['roomId' => $room['id'], 'memberId' => $memberId]);
}

/**
 * get: roomId 1개만 조회 → 로스터. lazy cleanup 후 응답.
 * 응답 shape = engine Room/Person(§2).
 */
function room_get(): void
{
    cleanup_expired_rooms(); // 접근 시 lazy cleanup(프라이버시 즉시성)

    $roomId = input('roomId');
    if ($roomId === null || $roomId === '') {
        json_out(['error' => 'missing_roomId'], 400);
    }

    // ★ 방 1개만(전체 스캔 금지).
    /* ★★**앞뒤 호환 — 컬럼이 없는 DB 에서도 안 터진다**(지시 `0106` 조건 1ⓓ).
     *   `opened_at` 은 `sql/migrate-opened_at.sql` 로 들어가는데, **마이그레이션이 안 간 서버**가
     *   반드시 있다(실서버가 지금 그 상태다). 그런 DB 에 `SELECT … opened_at` 을 그냥 던지면
     *   `Unknown column`(42S22) → `q()` 가 **500 으로 끝낸다** → 폴링이 통째로 죽는다.
     *   ★그 사고가 이 리포에 이미 한 번 있었다(`rooms.kind` 미반영 → 방 만들기 전면 실패).
     *   ⇒ **`q()` 를 안 쓰고** PDO 로 직접 쳐서 예외를 여기서 받는다(`q()` 는 예외를 500 으로 바꾼다).
     *     정상 서버에서는 **질의 1회 그대로**다(폴링 hot path 라 질의를 늘리지 않는다). */
    /* ★0364 — 새 칸 `day` 도 같은 꼴로 받는다. 후보를 차례로 친다(정상 서버 = 첫 후보 1회 · 질의 안 늘어남).
     *   칸 이름은 **고정 상수 목록**에서만 온다(입력 보간 0). */
    $COLS = 'id, code, host_id, kind, country, locale, close_friends, UNIX_TIMESTAMP(created_at) AS created_unix, UNIX_TIMESTAMP(expires_at) AS expires_unix';
    $room = false;
    $hasOpenedAt = false;
    $hasDay = false;
    $found = false;
    foreach ([[true, true], [true, false], [false, true]] as [$wantOpened, $wantDay]) {
        $extra = ($wantOpened ? ', UNIX_TIMESTAMP(opened_at) AS opened_unix' : '') . ($wantDay ? ', day' : '');
        try {
            $st = db()->prepare("SELECT $COLS$extra FROM rooms WHERE id = ?");
            $st->execute([$roomId]);
            $room = $st->fetch();
            [$hasOpenedAt, $hasDay, $found] = [$wantOpened, $wantDay, true];
            break;
        } catch (PDOException $e) {
            // 마이그레이션 전 서버(Unknown column · 42S22) **일 때만** 다음 후보(옛 칸)로 다시 읽는다.
            // 그 밖 예외는 숨기지 않는다 — error_log + 500(exec_compat 과 같은 꼴 · 0364 §15 LOW-1).
            if (!is_missing_column($e)) {
                error_log('[lumi] db_error: ' . $e->getMessage());
                json_out(['error' => 'db_error'], 500);
            }
        }
    }
    if (!$found) {
        $room = q("SELECT $COLS FROM rooms WHERE id = ?", [$roomId])->fetch();
    }

    if (!$room) {
        json_out(['error' => 'room_not_found'], 404);
    }

    /* ★0364 §15 MED-1 c — 세 키(day · members[].hour · members[].cal)는 **두 사람 방(kind='pair')에만**.
     *   파티 방은 members 에서 hour · cal 을 읽지도 않는다 ⇒ 파티 get = 부모(7522425) 바이트(ttl 제외). */
    $isPair = ($room['kind'] === 'pair');
    $hasMemberCols = false;
    $hasPicked = false;
    $rows = null;
    if ($isPair) {
        try {
            $st = db()->prepare('SELECT id, nickname, birth, hour, cal, picked FROM members WHERE room_id = ? ORDER BY created_at ASC');
            $st->execute([$roomId]);
            $rows = $st->fetchAll();
            $hasMemberCols = true;
            $hasPicked = true;
        } catch (PDOException $e) {
            // members.picked(12-S) 만 없는 서버(42S22) → hour/cal 까지만 읽는다 — picked 키는 아예 안 싣는다(옛 서버 꼴).
            // 그 밖 예외는 error_log + 500. 정상 서버 = 질의 1회 그대로.
            if (!is_missing_column($e)) {
                error_log('[lumi] db_error: ' . $e->getMessage());
                json_out(['error' => 'db_error'], 500);
            }
            try {
                $st = db()->prepare('SELECT id, nickname, birth, hour, cal FROM members WHERE room_id = ? ORDER BY created_at ASC');
                $st->execute([$roomId]);
                $rows = $st->fetchAll();
                $hasMemberCols = true;
            } catch (PDOException $e) {
                // members.hour/cal 없는 서버(42S22) **일 때만** 옛 칸으로 — 그 밖 예외는 error_log + 500(0364 §15 LOW-1).
                if (!is_missing_column($e)) {
                    error_log('[lumi] db_error: ' . $e->getMessage());
                    json_out(['error' => 'db_error'], 500);
                }
            }
        }
    }
    if ($rows === null) {
        $rows = q(
            'SELECT id, nickname, birth FROM members WHERE room_id = ? ORDER BY created_at ASC',
            [$roomId]
        )->fetchAll();
    }
    /* ★세 키는 두 사람 방 ∧ rooms.day ∧ members 칸 둘 다 있을 때만 싣는다 —
     *   하나라도 없으면 셋 다 **아예 안 싣는다**(옛 꼴 · 클라 DR 은 pair 에서 키 부재 = 옛 서버로 읽는다 · 0364 DR 덧 ③⑨). */
    $hasPairCols = $isPair && $hasDay && $hasMemberCols;
    /* ★12-S — members[].picked 는 위 셋(두 사람 방 · day · hour/cal)이 다 있고 **picked 칸도 있을 때만**.
     *   하나라도 아니면 키 자체가 없다(null 도 아니다) — 클라는 키 부재를 「서버가 비트를 모른다」로 읽는다. 파티 방 get = 바이트 무변. */
    $withPicked = $hasPairCols && $hasPicked;

    // Person shape 의 PHP 소유 부분집합(zodiac·element 는 클라 engine 이 birth 에서 파생).
    $members = array_map(static function (array $m) use ($hasPairCols, $withPicked): array {
        $e = [
            'id'       => $m['id'],
            'nickname' => $m['nickname'],
            'birth'    => $m['birth'],
        ];
        if ($hasPairCols) {
            $e['hour'] = $m['hour'] === null ? null : (int) $m['hour'];
            $e['cal']  = $m['cal'];
        }
        if ($withPicked) {
            $e['picked'] = (bool) $m['picked'];
        }
        return $e;
    }, $rows);

    // DB 벽시계 → epoch 변환은 DB 가 한다(PHP 시간대와 달라도 어긋나지 않는다).
    $createdAt = (int) $room['created_unix'] * 1000;           // ms epoch
    $ttl = max(0, (int) $room['expires_unix'] - time());       // 남은 초

    // Room shape(§2): id·code·hostId·members·createdAt·ttl·country·locale.
    // + closeFriends(bool) append(회귀: 기존 8필드 불변). villain 게이트 동기화 — 정책은 클라.
    // + kind('pair'|'party'): 방 종류(W7-1) — join.js 가 분기 소비(상한·UI). append.
    // + nextPollMs(int): 서버 제어 폴링 간격(스로틀 밸브) — append(get 전용, create/join/update 미포함).
    $out = [
        'id'           => $room['id'],
        'code'         => $room['code'],
        'hostId'       => $room['host_id'],
        'kind'         => $room['kind'],
        'members'      => $members,
        'country'      => $room['country'],
        'locale'       => $room['locale'],
        'createdAt'    => $createdAt,
        'ttl'          => $ttl,
        'closeFriends' => (bool) $room['close_friends'],
        /* ★★`openedAt`(0104 §2ⓐ) — 호스트가 판을 연 시각(ms epoch) 또는 `null`.
         *   게스트 폴링이 이걸 보고 **스스로** 보드를 연다(`web/join.js`).
         *   ⚠️컬럼이 없는 서버에서는 `null` — 클라는 **지금까지와 똑같이** 동작한다(직접 연다). */
        'openedAt'     => ($hasOpenedAt && !empty($room['opened_unix']))
            ? (int) $room['opened_unix'] * 1000
            : null,
        'nextPollMs'   => poll_ms(),
    ];
    // + day(0364): 방의 날 또는 null(v1 방 · 파티) — 칸이 다 있을 때만 맨 뒤에 덧붙인다.
    if ($hasPairCols) {
        $out['day'] = $room['day'];
    }
    json_out($out);
}

/**
 * update: 방 플래그 갱신(현재 closeFriends 만). {roomId, closeFriends} → close_friends 0/1.
 * 익명 파티 플래그·저위험 — hostId 강제는 안 하되 값은 0/1만 수용(불리언 정규화).
 * 미존재 roomId → 404. 반환 {roomId, closeFriends}. villain 정책 게이트는 클라 소관(서버는 플래그만).
 */
function room_update(): void
{
    $roomId = input('roomId');
    if ($roomId === null || $roomId === '') {
        json_out(['error' => 'missing_roomId'], 400);
    }

    // closeFriends 불리언 정규화(실제 bool·정수 0/1·문자열 'true'/'1'/'0'/'false' 모두 0/1 로).
    $cf = input_bool('closeFriends');
    if ($cf === null) {
        json_out(['error' => 'invalid_closeFriends', 'message' => 'closeFriends 는 불리언(0/1)만'], 400);
    }
    $flag = $cf ? 1 : 0;

    // 방 1개만(전체 스캔 금지). prepared UPDATE.
    $stmt = q('UPDATE rooms SET close_friends = ? WHERE id = ?', [$flag, $roomId]);

    // 영향행 0 = 존재하지 않는 방(값 동일로 인한 0행 방지: 존재 확인).
    if ($stmt->rowCount() === 0) {
        $exists = q('SELECT 1 FROM rooms WHERE id = ?', [$roomId])->fetch();
        if (!$exists) {
            json_out(['error' => 'room_not_found'], 404);
        }
    }

    /* ★★**개시 표시**(0104 §2ⓐ · 쓰기 1) — 호스트가 보드를 열 때 `opened: true` 로 온다.
     *   ⚠️**새 엔드포인트를 안 만든다** — 호스트는 개시 직전에 이미 이 `update` 를 한 번 부른다
     *     (closeFriends 최종 동기화). 그 한 번에 얹는다 → 폴링 판에서 요청이 안 는다.
     *   ★`COALESCE` — **첫 개시가 정본**이다. 다시 눌러도 시각이 안 바뀐다(게스트가 같은 판을 연다).
     *   ★앞뒤 호환 — 컬럼이 없는 서버에서는 **조용히 넘어간다**(예외를 여기서 받는다).
     *     못 남기면 게스트는 예전대로 직접 연다 — **퇴행이 아니라 폴백**이다. */
    $openedAtMs = null;
    if (input_bool('opened') === true) {
        try {
            db()->prepare('UPDATE rooms SET opened_at = COALESCE(opened_at, NOW()) WHERE id = ?')
                ->execute([$roomId]);
        } catch (PDOException $e) {
            error_log('[lumi] opened_at 미반영(마이그레이션 전 스키마로 보인다): ' . $e->getMessage());
        }
    }
    try {
        $st = db()->prepare('SELECT UNIX_TIMESTAMP(opened_at) FROM rooms WHERE id = ?');
        $st->execute([$roomId]);
        $v = $st->fetchColumn();
        $openedAtMs = $v ? (int) $v * 1000 : null;
    } catch (PDOException $e) {
        $openedAtMs = null; // 컬럼 없음 = 옛 서버 — 응답도 옛 모양(null)
    }

    json_out(['roomId' => $roomId, 'closeFriends' => (bool) $flag, 'openedAt' => $openedAtMs]);
}

/**
 * pick(12-S · 판정 0417 D3 · 설계 R3v2-design §2): 두 사람 방 「카드를 골랐다」 **한 비트**. 0→1 한 방향.
 * 몸 `{roomId, memberId}` **만** 읽는다(쿼리 · 폼 폴백 0 — 쿼리에 memberId 가 실리면 접근 로그 요청 줄에 남는다). 값(picked)은 몸에 없다 —
 *   쓰기는 **리터럴 1** 하나라 「0 으로 되돌리기」를 요청이 표현할 길이 없다. 시각 저장 0(칸도 없다) · 레이트리밋 통 0 · error_log 에 id 0.
 * 응답 = {roomId, members:[{id, picked}]} 정확히(생일 · 이름 · 시 · 음력 · 날 0 — 이미 get 으로 공개된 id 와 비트뿐).
 * 오류: 400 missing_fields → 404 room_not_found → 410 room_expired(SQL 시계) → 400 not_pair(★새 문자열 1) → 404 room_not_found(그 방에 그 memberId 없음)
 *   · members.picked 칸 없는 DB(42S22) → 400 unknown_action(옛 서버와 같은 응답 — 클라 갈래 하나).
 */
function room_pick(): void
{
    $raw = file_get_contents('php://input');
    $decoded = $raw ? json_decode($raw, true) : null;
    $body = is_array($decoded) ? $decoded : [];
    $scalar = static function ($v): ?string {
        return ((is_string($v) || is_int($v) || is_float($v)) && (string) $v !== '') ? (string) $v : null;
    };
    $roomId   = $scalar($body['roomId'] ?? null);
    $memberId = $scalar($body['memberId'] ?? null);
    if ($roomId === null || $memberId === null) {
        json_out(['error' => 'missing_fields'], 400);
    }

    // 만료 비교는 SQL 안(join 과 같은 꼴 · 시간대 사고 0126 — PHP 시계로 비교 금지).
    $room = q('SELECT id, kind, (expires_at < NOW()) AS is_expired FROM rooms WHERE id = ?', [$roomId])->fetch();
    if (!$room) {
        json_out(['error' => 'room_not_found'], 404);
    }
    if ((int) $room['is_expired'] === 1) {
        cleanup_expired_rooms();
        json_out(['error' => 'room_expired'], 410);
    }
    if ($room['kind'] !== 'pair') {
        json_out(['error' => 'not_pair'], 400);
    }

    try {
        $st = db()->prepare('UPDATE members SET picked = 1 WHERE id = ? AND room_id = ?');
        $st->execute([$memberId, $room['id']]);
        $first = $st->rowCount() > 0;
        if (!$first) {
            // 이미 1 이면 영향행 0 — 「없음(404)」과 「이미 참(200 멱등)」을 존재 확인으로 가른다(멤버 존재 여부를 따로 알리지 않는다).
            $has = q('SELECT 1 FROM members WHERE id = ? AND room_id = ?', [$memberId, $room['id']])->fetch();
            if (!$has) {
                json_out(['error' => 'room_not_found'], 404);
            }
        }
        $st = db()->prepare('SELECT id, picked FROM members WHERE room_id = ? ORDER BY created_at ASC');
        $st->execute([$room['id']]);
        $rows = $st->fetchAll();
    } catch (PDOException $e) {
        if (is_missing_column($e)) {
            json_out(['error' => 'unknown_action', 'message' => 'action 은 create|join|get|update'], 400);
        }
        error_log('[lumi] db_error: ' . $e->getMessage());
        json_out(['error' => 'db_error'], 500);
    }

    if ($first) {
        push_picked($room['id'], $memberId, count($rows) === PAIR_MAX_MEMBERS && !in_array(0, array_map('intval', array_column($rows, 'picked')), true));
    }
    json_out([
        'roomId'  => $room['id'],
        'members' => array_map(static fn (array $m): array => ['id' => $m['id'], 'picked' => (bool) $m['picked']], $rows),
    ]);
}

/**
 * resolve(0364 §18 DB4): 합류 코드 → roomId. **읽기 전용** — 멤버 행 0 · 방 행 불변(pair 자리를 빼앗지 않는다).
 * 응답 키 집합 = 정확히 [roomId] (kind · day · members · code 0 — 클라는 그 뒤 기존 get(roomId) 로 링크 길과 같은 갈래를 탄다).
 * 오류는 기존 문자열만: missing_fields 400 · room_not_found 404 · room_expired 410(만료는 SQL 시계 · join 과 같은 질의 꼴)
 *   · room_full 409(§21 DB5 — 410 뒤 · join 409 와 몸 바이트 같음).
 * 레이트리밋 = 새 통 room_resolve 30/3600 (room_join 통과 공유 0).
 * 쓰기 질의: 살아 있는 방 경로 0 (만료 경로의 cleanup_expired_rooms 는 join 과 같은 자리 · 레이트 카운터 제외).
 */
function room_resolve(): void
{
    $code = input('code');
    if ($code === null || $code === '') {
        json_out(['error' => 'missing_fields'], 400);
    }

    rate_limit('room_resolve', 30, 3600);

    $room = q('SELECT id, kind, (expires_at < NOW()) AS is_expired FROM rooms WHERE code = ?', [$code])->fetch();
    if (!$room) {
        json_out(['error' => 'room_not_found'], 404);
    }
    if ((int) $room['is_expired'] === 1) {
        cleanup_expired_rooms();
        json_out(['error' => 'room_expired'], 410);
    }

    // ★0364 §21 DB5(qa-DB4 F1): 가득 찬 방의 roomId 는 내주지 않는다 — join 과 **같은 cap · 같은 몸**(room_full 409).
    //   resolve 로 roomId 를 쥐면 get 으로 로스터(생일 · 이름 · 시 · 음력)를 읽는데, join 이었다면 자리가 없어 못 읽던 사람이다.
    //   읽기 전용(쓰기 0 · 락 0) — 판정 경계(resolve 와 join 경합)는 받은 잔여(OPEN-1 151). 이미 든 사람은 409 → 클라 폴백 join 이 멱등 200.
    $cap = ($room['kind'] === 'pair') ? PAIR_MAX_MEMBERS : PARTY_MAX_MEMBERS;
    $count = (int) q('SELECT COUNT(*) AS c FROM members WHERE room_id = ?', [$room['id']])->fetch()['c'];
    if ($count >= $cap) {
        json_out(['error' => 'room_full', 'message' => '방 인원 상한(' . $cap . ') 초과'], 409);
    }

    json_out(['roomId' => $room['id']]);
}
