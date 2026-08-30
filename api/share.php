<?php
/**
 * LUMI — 공유 코드 백엔드 (6i "공유 시트" · 딥링크 yeona.app/c/<code>).
 * ?action=create|get
 *
 * ★ 얇은 백엔드: 엔진 로직 0. 점수·등급·표시명은 **클라(engine JS)가 이미 계산한 표시값**을
 *   그대로 보관·재서빙하는 우편함일 뿐이다. 여기서 궁합/운세/보드 계산 금지.
 *
 * ★ 프라이버시 계약(6i 컴프 고지문 = 서버 계약):
 *   "링크를 열면 '나도 우리 케미 보기' 화면으로 이어져요. 리포트 본문·생년월일·상세 점수는
 *    담기지 않고, 상대는 표시명·점수·등급만 봐요."
 *   → 저장/수신 허용 필드는 **정확히 4개**: nameA · nameB · score · tier.
 *   → ★ 저장 금지(수신해도 무시): birth(생년월일)·birthHour(생시)·gender(성별)·실명/이름·
 *     원시 id(personId/anonId/ownerId)·리포트 본문(reportBody 등)·축별 상세 점수(axes·breakdown)·
 *     roomId·pairKey. 아래 create() 는 input() 으로 **화이트리스트 4키만** 읽는다 —
 *     body 에 다른 키가 오더라도 읽지도, 바인딩하지도, INSERT 하지도 않는다(DB 컬럼도 없음).
 *
 * ★ 익명·무로그인: 소유자 개념 없음(수정/삭제 API 없음 — 링크는 발급 후 불변, TTL 로만 소멸).
 * ★ TTL: SHARE_TTL_DAYS(7일 · 0122 에서 30 → 7) — 무기한 보관 금지. get 은 lazy 만료(만료 행 = not_found),
 *   create 경로의 확률적 lazy DELETE + cron/cleanup.php cleanup_expired_shares() 가 실제 삭제.
 *   (프로덕션 Cafe24 는 php CLI/crontab 부재 → cron 에만 의존하면 만료 행이 잔존한다.)
 * ★ 테이블은 lumi_shares (NOT shares) — 공유 MariaDB 의 edurun 테이블과 충돌 회피(lumi_ 접두 규칙).
 * ★ 전 SQL 은 db.php q() prepared(문자열 보간 0). 응답 JSON UTF-8 · no-store · nosniff.
 * ★ 레이트리밋: api/ratelimit.php rate_limit() 재사용(share_create 보수적 · share_get 넉넉).
 *
 * ── API 계약(프론트) ────────────────────────────────────────────────
 *   POST api/share.php?action=create
 *     ★ Content-Type: application/json 필수(JSON 바디만 수용 — form-encoded 단순요청으로
 *       임의 사이트가 방문자 브라우저를 통해 레코드를 만드는 drive-by 생성 차단).
 *     body(JSON): { nameA: string, nameB: string, score: int 0..100, tier: string }  (최대 4096바이트)
 *     200 → { code: "a7k2f9xq" }            // 딥링크 = /c/<code> (base32 8자)
 *     400 → { error: 'invalid_score' | 'invalid_tier' | 'invalid_name' | 'body_too_large' }
 *     405 → { error: 'method_not_allowed' } // create 는 POST 전용
 *     415 → { error: 'unsupported_media_type' }
 *     429 → { error: 'rate_limited' }
 *
 *   GET  api/share.php?action=get&code=a7k2f9xq
 *     200 → { nameA: string|null, nameB: string|null, score: int, tier: string }
 *     404 → { error: 'not_found' }          // 부재·만료·형식불량 코드 동일 취급
 * ────────────────────────────────────────────────────────────────────
 */

declare(strict_types=1);

require_once __DIR__ . '/cors.php'; // 하이브리드 CORS(Vercel↔Cafe24) — db·출력 이전 최상단.
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/ratelimit.php';

/**
 * 공유 링크 수명(일). 정책상 무기한 보관 금지 — 방 TTL(6h)보다 길되 유한.
 *
 * ★2026-08-30(지시 `0122 §2ⓐ`) — **30 → 7.**
 *   실측(`0121`): 「내 데이터 삭제」는 이 링크를 **못 지운다**(`action` 은 `create|get` 뿐).
 *   ⇒ ★★**지울 수 없는 것은 짧게 살게 한다.** 삭제 API 를 만들면 **먼저 기억해야** 하고,
 *     그건 「기기에 이력을 안 남긴다」는 결정을 깬다(`0106 §3ⓐ`) — 그래서 수명을 줄인다.
 *   ⚠️30 에는 「무기한 금지」라는 근거가 있었지만 **왜 30인지의 근거는 없었다.**
 *     용도는 「보내고 상대가 본다」 — 한 주면 충분하다. 방(6h)과의 간극도 120배 → 28배로 준다.
 *   ⚠️★**이미 만든 행은 안 줄어든다** — `expires_at` 이 INSERT 시점에 박힌다(아래 create).
 *     실서버 미배포라 지금은 무해하다.
 */
const SHARE_TTL_DAYS = 7;

/**
 * 코드 알파벳 = Crockford 유사 base32 소문자(혼동 문자 i·l·o·u 제외).
 * ★ 8자 → 32^8 ≈ 1.1e12 (열거 방어를 산술적으로 종결 — share_get 레이트리밋과 곱해지면
 *   무의미한 공간. 6자(≈1.07e9)는 분산 스캔에 노출됐다.) UX 비용 ~0(여전히 짧음).
 * ★ random_bytes 기반(순차·추측 불가). 충돌 시 재시도, 반복 충돌 시 길이 확장.
 */
const SHARE_CODE_ALPHABET = '0123456789abcdefghjkmnpqrstvwxyz'; // 32자
const SHARE_CODE_LEN      = 8;

/** 요청 바디 상한(바이트). 표시 4필드 JSON 은 수백 바이트 — 그 이상은 남용/DoS. */
const SHARE_MAX_BODY = 4096;

// no-store: 공유 레코드 응답은 중간 캐시/브라우저 캐시에 남기지 않는다.
header('Cache-Control: no-store');
// nosniff: 응답을 브라우저가 다른 타입(HTML 등)으로 스니핑해 실행하지 못하게(XSS 심층방어).
header('X-Content-Type-Options: nosniff');

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'create':
        share_create();
        break;
    case 'get':
        share_get();
        break;
    default:
        json_out(['error' => 'unknown_action', 'message' => 'action 은 create|get'], 400);
}

/**
 * ★ create 입력 = **JSON 바디 전용**(M4). $_POST/$_GET 폴백 없음 —
 *   form-encoded/urlencoded 단순요청(preflight 불필요)으로 임의 사이트가 방문자 브라우저를
 *   통해 레코드를 생성하는 cross-origin drive-by 를 차단한다. application/json 은 non-simple
 *   → 브라우저가 preflight(OPTIONS) 를 강제하고, cors.php 화이트리스트가 그걸 막는다.
 * ★ 바디 상한 SHARE_MAX_BODY(M5) — 초과 시 파싱 전에 거부.
 * ★ 호출부가 **화이트리스트 키만** 호출한다 — 그 외 키는 읽히지 않는다(저장 경로 0).
 */
function body_val(string $key): ?string
{
    static $body = null;
    if ($body === null) {
        // Content-Type 게이트: application/json 만 수용(charset 파라미터 허용).
        $ct = strtolower(trim((string) ($_SERVER['CONTENT_TYPE'] ?? '')));
        if ($ct === '' || strpos($ct, 'application/json') !== 0) {
            json_out(['error' => 'unsupported_media_type', 'message' => 'Content-Type: application/json 필요'], 415);
        }
        // 선(先) 길이 가드: 헤더 → 실제 바이트 순으로 두 번 확인(헤더 위조 대비).
        $declared = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
        if ($declared > SHARE_MAX_BODY) {
            json_out(['error' => 'body_too_large'], 400);
        }
        $raw = (string) file_get_contents('php://input', false, null, 0, SHARE_MAX_BODY + 1);
        if (strlen($raw) > SHARE_MAX_BODY) {
            json_out(['error' => 'body_too_large'], 400);
        }
        $decoded = $raw !== '' ? json_decode($raw, true) : null;
        $body = is_array($decoded) ? $decoded : [];
    }
    if (array_key_exists($key, $body)) {
        return is_scalar($body[$key]) ? (string) $body[$key] : null;
    }
    return null;
}

/** get 입력 = 쿼리스트링 전용(읽기 · 부작용 없음). */
function query_val(string $key): ?string
{
    $v = $_GET[$key] ?? null;
    return is_scalar($v) ? (string) $v : null;
}

/**
 * 표시명 정규화: 트림 + 40자 상한(VARCHAR(40) 정합, save.php norm_nickname 과 동일 규약).
 * 빈 문자열 → null(클라가 익명 폴백 라벨을 표시). ★ 실명 여부는 서버가 알 수 없다 —
 * 클라는 **이미 화면에 노출된 표시명만** 보낸다(계약). 서버는 저장 외 어떤 가공도 안 한다.
 *
 * ★ 스푸핑 방지(M7): 제어문자에 더해 **불가시·양방향 제어 코드포인트**도 제거한다 —
 *   U+200B..U+200F(zero-width·LRM/RLM) · U+202A..U+202E(bidi embedding/override, RLO 포함)
 *   · U+2066..U+2069(bidi isolate) · U+2028/U+2029(line/paragraph separator) · U+FEFF(BOM).
 *   이들이 남으면 공유 카드/랜딩 텍스트에서 이름을 거꾸로 보이게 하거나 다른 문자열로
 *   위장(예: "…gpj.exe" 역전)할 수 있다.
 */
function norm_share_name(?string $s): ?string
{
    if ($s === null) {
        return null;
    }
    $s = trim($s);
    if ($s === '') {
        return null;
    }
    // 1) ASCII 제어문자(개행 포함) 제거 — 카드 렌더·로그 오염 방지.
    $s = preg_replace('/[\x00-\x1F\x7F]/u', '', $s) ?? '';
    // 2) 유니코드 불가시/양방향 제어 제거(스푸핑 방지). /u 로 코드포인트 단위 매칭.
    $s = preg_replace('/[\x{200B}-\x{200F}\x{202A}-\x{202E}\x{2060}-\x{2064}\x{2066}-\x{2069}\x{2028}\x{2029}\x{FEFF}]/u', '', $s) ?? '';
    $s = trim($s);
    if ($s === '') {
        return null;
    }
    return mb_substr($s, 0, 40, 'UTF-8');
}

/** tier 검증: 등급 키/문자열(engine tier7 키 등). 안전 문자셋·짧은 길이만 허용. */
function valid_tier(?string $s): bool
{
    return $s !== null && (bool) preg_match('/^[A-Za-z0-9_.\-]{1,24}$/', $s);
}

/** code 형식 검증(조회 전 가드 — 알파벳 밖 문자·과길이 즉시 차단). */
function valid_share_code(?string $s): bool
{
    return $s !== null && (bool) preg_match('/^[0-9a-hjkmnp-tv-z]{4,12}$/', $s);
}

/**
 * 충돌 안전 공유코드 발급. random_bytes → 알파벳 매핑(rejection sampling · 아래 random_code).
 * 8회 시도(5회 이후 길이 +2 확장) 안에 미사용 코드 확보. 실패 시 500.
 * 조회는 UNIQUE 인덱스(uniq_share_code) 단건 — 전체 스캔 0.
 */
function fresh_share_code(): string
{
    for ($i = 0; $i < 8; $i++) {
        $len  = $i < 5 ? SHARE_CODE_LEN : SHARE_CODE_LEN + 2;
        $code = random_code($len);
        $row  = q('SELECT 1 FROM lumi_shares WHERE code = ?', [$code])->fetch();
        if (!$row) {
            return $code;
        }
    }
    json_out(['error' => 'code_gen_failed'], 500);
}

/**
 * 균등 랜덤 코드 — ★실제 rejection sampling(M6).
 * 현재 알파벳은 32자라 256 % 32 == 0(모듈로 편향 0)이지만, 알파벳 길이를 바꾸면 modulo 는
 * **조용히 편향**된다. 그래서 알파벳 길이와 무관하게 안전하도록, 256 을 넘지 않는 최대 배수
 * ($limit) 이상인 바이트는 **버리고 다시 뽑는다**(rejection).
 */
function random_code(int $len): string
{
    $n     = strlen(SHARE_CODE_ALPHABET);           // 알파벳 길이(현재 32)
    $limit = intdiv(256, $n) * $n;                  // 이 값 이상인 바이트는 편향 → 폐기
    $out   = '';
    while (strlen($out) < $len) {
        $bytes = random_bytes($len);                // 필요분 재요청(폐기 대비 넉넉히)
        for ($i = 0; $i < $len && strlen($out) < $len; $i++) {
            $b = ord($bytes[$i]);
            if ($b >= $limit) {
                continue;                           // reject → 다음 바이트
            }
            $out .= SHARE_CODE_ALPHABET[$b % $n];
        }
    }
    return $out;
}

/**
 * create: {nameA, nameB, score, tier} → lumi_shares 1행 INSERT → {code}.
 * ★ 화이트리스트: 이 함수가 읽는 키는 nameA·nameB·score·tier **4개뿐**.
 *   body 에 birth·reportBody·axes·roomId·personId 등이 실려와도 body_val() 이 호출되지 않으므로
 *   변수로 존재하지도 않고, INSERT 컬럼에도 없다(lumi_shares 테이블에 해당 컬럼 부재).
 * ★ POST + application/json 전용(GET/폼 단순요청으로 레코드 생성 불가 — drive-by/CSRF 차단).
 */
function share_create(): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
        json_out(['error' => 'method_not_allowed', 'message' => 'create 는 POST'], 405);
    }

    // ── 허용 입력 4개(화이트리스트 · JSON 바디 전용) ────────────────
    $nameA    = norm_share_name(body_val('nameA'));
    $nameB    = norm_share_name(body_val('nameB'));
    $scoreRaw = body_val('score');
    $tier     = body_val('tier');
    // ────────────────────────────────────────────────────────────────

    if ($scoreRaw === null || !preg_match('/^\d{1,3}$/', $scoreRaw)) {
        json_out(['error' => 'invalid_score'], 400);
    }
    $score = (int) $scoreRaw;
    if ($score < 0 || $score > 100) {
        json_out(['error' => 'invalid_score'], 400);
    }
    if (!valid_tier($tier)) {
        json_out(['error' => 'invalid_tier'], 400);
    }
    // 표시명은 최소 한 쪽은 있어야 카드가 의미를 갖는다(둘 다 비면 거부).
    if ($nameA === null && $nameB === null) {
        json_out(['error' => 'invalid_name'], 400);
    }

    // ★ 레이트리밋: 입력 검증 후 · INSERT 이전(room_create 와 동일 순서). 보수적 한도.
    rate_limit('share_create', 20, 3600);

    // ★ TTL 실삭제(M2): 프로덕션 Cafe24 는 php CLI/crontab 이 없어 cron/cleanup.php 가 돌지
    //   않는다 → cron 에만 의존하면 만료 행이 무기한 잔존(PDPL 데이터 최소화 위반).
    //   rate_limit() 의 확률적 정리 패턴을 그대로 써서 create 경로에서 lazy 삭제한다
    //   (idx_share_expires 인덱스 사용 · 매 요청 스캔 아님 → 공유호스팅 비용 ~0).
    if (random_int(1, 20) === 1) {
        q('DELETE FROM lumi_shares WHERE expires_at < NOW()');
    }

    $id   = gen_id();          // 익명 내부 식별자(hex 24)
    $code = fresh_share_code();

    // prepared — 문자열 보간 0. 바인딩되는 값은 정확히 4개 표시 필드뿐.
    q(
        'INSERT INTO lumi_shares (id, code, name_a, name_b, score, tier, expires_at)
         VALUES (?, ?, ?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL ? DAY))',
        [$id, $code, $nameA, $nameB, $score, $tier, SHARE_TTL_DAYS]
    );

    json_out(['code' => $code]);
}

/**
 * get: ?code= → {nameA, nameB, score, tier}. 부재·만료·형식불량 → 404 {error:'not_found'}.
 * ★ 응답에 id·created_at·IP 등 어떤 부가 식별자도 포함하지 않는다(표시 4필드만).
 * ★ 만료는 SELECT 에서 lazy 판정(expires_at > NOW()) — cron 지연에도 즉시 비공개.
 * ★ 단건 조회(code = ? · UNIQUE 인덱스) — 전체 스캔 0.
 */
function share_get(): void
{
    $code = query_val('code');
    if (!valid_share_code($code)) {
        json_out(['error' => 'not_found'], 404); // 형식불량도 부재와 동일 취급(존재 여부 누출 최소)
    }

    // ★ 레이트리밋: 읽기(랜딩 진입) — 넉넉하되 코드 브루트포스 완화(기본 300/시간).
    rate_limit('share_get', 300, 3600);

    $row = q(
        'SELECT name_a, name_b, score, tier
           FROM lumi_shares
          WHERE code = ? AND expires_at > NOW()
          LIMIT 1',
        [$code]
    )->fetch();

    if (!$row) {
        json_out(['error' => 'not_found'], 404);
    }

    json_out([
        'nameA' => $row['name_a'],
        'nameB' => $row['name_b'],
        'score' => (int) $row['score'],
        'tier'  => $row['tier'],
    ]);
}
