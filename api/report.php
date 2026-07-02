<?php
/**
 * LUMI — 유료 관계 리포트 + 결제 골격 (B5 · Cafe24 PG).
 * ?action=create|callback|get|price
 *
 * ★ 얇은 백엔드: 리포트 계산·엔진 로직 0(실집필·궁합 심화는 B6, engine JS 소유).
 *   PHP 는 주문·결제 상태·멱등만 다룬다.
 * ★ 가격은 서버 정본(REPORT_PRICE_KRW). 클라가 보낸 amount 는 무시(위조 방지).
 * ★ 전 SQL q() prepared(문자열 보간 0). 익명·무로그인. order_id 는 gen_id() 로 추측불가.
 * ★ 소유권: create 가 claim_token(평문 1회 반환) 발급, DB 엔 sha256 해시만 저장.
 *   get/멱등재사용/dev콜백은 claim_token 대조로 소유 검증(order_id ≠ 열람권한).
 * ★ paid 승격: 프로덕션은 실 PG 서명 검증 seam(미배선이면 거부), dev(app_env='dev') 만
 *   mock=1 + claim_token 으로 승격. 프로덕션 기본은 mock 무시(무료해금 차단).
 * ★ M1 해소(T2): create 레이트리밋(IP 고정창) 배선 — api/ratelimit.php rate_limit('report_create').
 *   무한 pending 생성 남용을 IP·시간창 캡으로 차단(기본 5/시간, config.local.php 'ratelimit' 오버라이드).
 *   보완: M2 TTL cleanup 이 pending/failed 를 정리(paid 만 보존).
 * 참조: lumi-plan-v2.md §6(수익=관계 리포트 via Cafe24 PG)·§9 B5.
 */

declare(strict_types=1);

require_once __DIR__ . '/cors.php'; // 하이브리드 CORS(Vercel↔Cafe24) — db·출력 이전 최상단.
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/ratelimit.php'; // T2 DB 고정창 레이트리밋(create 남용 차단).

// ── 서버 정본 가격표 ────────────────────────────────────────────────
// 클라가 전송한 금액은 절대 신뢰하지 않는다. 이 상수만이 과금 근거.
// TODO(B8): VND 등 로케일별 정본 가격 — 통화별 상수/테이블로 확장(클라 금액 무시 원칙 유지).
const REPORT_PRICE_KRW = 3900;   // 유료 관계 리포트 1건(정수 KRW)
const REPORT_CURRENCY  = 'KRW';

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'create':
        report_create();
        break;
    case 'callback':
        report_callback();
        break;
    case 'get':
        report_get();
        break;
    case 'price':
        report_price();
        break;
    default:
        json_out(['error' => 'unknown_action', 'message' => 'action 은 create|callback|get|price'], 400);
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
 * pair_key 검증: 정렬 페어의 해시(hex). ★원시 생년월일이 아니어야 한다.
 * 클라(engine)가 정렬 페어 → hashSeed 로 만든 hex 문자열만 허용(형식 가드).
 */
function valid_pair_key(string $s): bool
{
    return (bool) preg_match('/^[0-9a-f]{8,64}$/', $s);
}

/**
 * claim_token 발급: 추측불가 비밀 소유권 토큰(order_id 와 분리).
 *   응답에 평문 1회만 반환하고, DB 에는 sha256 해시만 저장한다.
 */
function gen_claim_token(): string
{
    return bin2hex(random_bytes(24)); // 48 hex — 추측불가
}

/** claim_token → 저장/대조용 해시(hex). 상수시간 비교는 hash_equals 로. */
function claim_hash(string $token): string
{
    return hash('sha256', $token); // 64 hex
}

/**
 * create: pair_key(+ctx) → 서버 정본 가격으로 pending 주문 INSERT.
 * ★소유권: 랜덤 claim_token 발급 → claim_token_hash 만 저장, 평문은 응답에 1회 반환.
 *   이후 get/재사용은 claim_token 대조로 소유 검증(order_id ≠ 열람권한).
 * ★멱등(소유 스코프): 같은 pair_key 의 pending 이 있어도, 요청에 claim_token 이
 *   제시되고 그 해시가 일치할 때만 기존 주문 재사용. 미제시/불일치면 남의 주문을
 *   회수할 수 없으므로 새 주문을 생성한다(H1 — 타 소유 order_id 유출 차단).
 * 반환 {orderId, claimToken, amount, currency, redirectUrl}. redirectUrl = PG 결제창 seam.
 */
function report_create(): void
{
    $userId  = input('userId') ?? gen_id();       // 익명 주문자(없으면 발급)
    $pairKey = input('pairKey');
    $claim   = input('claimToken');               // (선택) 기존 pending 재사용용

    if ($pairKey === null || $pairKey === '') {
        json_out(['error' => 'missing_fields', 'message' => 'pairKey 필요'], 400);
    }
    if (!valid_pair_key($pairKey)) {
        // 원시 생년월일 등 비해시 값 유입 차단(프라이버시·형식).
        json_out(['error' => 'invalid_pair_key'], 400);
    }

    // ★ 레이트리밋(T2): 입력 검증 후 · 무거운 DB(멱등 조회/INSERT) 이전. IP 고정창.
    //   ⚠️ M1 이월(무한 pending 남용) 해소 — create 당 IP 시간창 캡(기본 5/시간, config 오버라이드).
    rate_limit('report_create', 5, 3600);

    // ★ 가격은 서버 정본. 클라가 보낸 amount 는 읽지도 않는다(위조 무시).
    $amount   = REPORT_PRICE_KRW;
    $currency = REPORT_CURRENCY;

    // 멱등(소유 스코프): claim_token 이 제시된 경우에만 동일 pair_key 의 pending 재사용 시도.
    //   claim_token 없이는 재사용하지 않는다 → 남의 pending order_id 회수 불가.
    if ($claim !== null && $claim !== '') {
        $existing = q(
            'SELECT order_id, amount, currency, claim_token_hash FROM reports
             WHERE pair_key = ? AND status = ? ORDER BY created_at DESC LIMIT 1',
            [$pairKey, 'pending']
        )->fetch();

        if ($existing && hash_equals($existing['claim_token_hash'], claim_hash($claim))) {
            // 소유 확인된 재사용 — 새 claim_token 을 재발급하지 않는다(클라가 이미 보유).
            json_out([
                'orderId'     => $existing['order_id'],
                'amount'      => (int) $existing['amount'],
                'currency'    => $existing['currency'],
                'redirectUrl' => pg_redirect_url($existing['order_id'], (int) $existing['amount']),
                'reused'      => true,
            ]);
        }
        // 불일치/부재 → 재사용하지 않고 아래로 흘러 새 주문 생성.
    }

    $id         = gen_id();
    $orderId    = gen_id() . gen_id();   // 48 hex — 추측불가 주문번호
    $claimToken = gen_claim_token();     // 평문 — 응답에 1회 반환, DB 엔 해시만.

    q(
        'INSERT INTO reports (id, user_id, order_id, claim_token_hash, pair_key, amount, currency, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [$id, $userId, $orderId, claim_hash($claimToken), $pairKey, $amount, $currency, 'pending']
    );

    json_out([
        'orderId'     => $orderId,
        'claimToken'  => $claimToken,   // ★1회 반환 — 클라는 반드시 보관(get/재사용에 필요, 서버 재조회 불가).
        'amount'      => $amount,
        'currency'    => $currency,
        'redirectUrl' => pg_redirect_url($orderId, $amount),
    ]);
}

/**
 * PG 결제창 URL 생성 (seam — 실 연동은 사용자 자격증명 필요).
 * TODO(PG): Cafe24 PG 결제창 파라미터·상점ID(MID)·서명(해시키)로 실 URL 구성.
 *   MID·서명키는 api/config.local.php(커밋 금지)에서 로드. 금액·주문번호를 서명에 포함.
 *   실 PG 콜백은 PG 가 서버로 직접 POST(서명 포함) — 아래 mock URL 은 dev 전용.
 * 현재는 자체 콜백으로 되돌아오는 모의 URL(개발 스모크용, app_env='dev' 에서만 승격).
 */
function pg_redirect_url(string $orderId, int $amount): string
{
    // TODO(PG): 실제로는 Cafe24 PG 결제창 엔드포인트 + 서명된 파라미터.
    return 'report.php?action=callback&order_id=' . rawurlencode($orderId) . '&mock=1';
}

/**
 * callback: PG 콜백 seam → order_id 로 주문 조회 → 금액·서명 검증 → paid 기록.
 * ★멱등: 이미 paid 면 재기록 없이 OK 반환(중복 콜백 방지).
 * FOR UPDATE 로 주문 행 잠금 → 동시 콜백 이중처리 차단(TOCTOU).
 * 위조/불일치(주문 없음·금액 불일치·서명 실패) → 4xx.
 */
function report_callback(): void
{
    $orderId = input('order_id');
    $pgTid   = input('pg_tid');                 // PG 거래ID(실 연동 시 콜백 페이로드)
    $mock    = input('mock');                   // 개발 모의 플래그(app_env='dev' 에서만 유효)
    $claim   = input('claimToken');             // dev mock 소유 증명(prod 는 PG 서명이 대신)

    if ($orderId === null || $orderId === '') {
        json_out(['error' => 'missing_order_id'], 400);
    }

    $pdo = pdo();
    $pdo->beginTransaction();
    try {
        // 주문 행 잠금 — 동시 콜백을 이 지점에서 직렬화(이중 paid 방지).
        $row = q(
            'SELECT id, order_id, amount, currency, status, claim_token_hash FROM reports
             WHERE order_id = ? FOR UPDATE',
            [$orderId]
        )->fetch();

        if (!$row) {
            $pdo->rollBack();
            // 존재하지 않는 주문 콜백 = 위조 가능성.
            json_out(['error' => 'order_not_found'], 404);
        }

        // ★멱등: 이미 확정된 결제면 재기록 없이 성공 반환.
        if ($row['status'] === 'paid') {
            $pdo->commit();
            json_out(['orderId' => $orderId, 'status' => 'paid', 'idempotent' => true]);
        }

        // 이미 실패/취소된 주문에 대한 paid 콜백은 거부(재활성 금지).
        if ($row['status'] !== 'pending') {
            $pdo->rollBack();
            json_out(['error' => 'order_not_payable', 'status' => $row['status']], 409);
        }

        // ── SECURITY: paid 승격 게이트 — 두 경로만 존재(C1) ─────────────────────
        //  (A) 실 PG 콜백: Cafe24 PG 가 서버로 직접 POST 하는 서명(해시) 검증 + 콜백금액
        //      == DB $row['amount'] 대조. ★현재 미배선(seam) — 배선 전엔 절대 승격 금지.
        //  (B) dev mock: app_env='dev' 이고 mock=1 이며 claim_token(소유증명) 일치 시에만.
        //      프로덕션(기본·app_env 미설정)에서는 mock 을 완전 무시 → 무료 해금 차단.
        $signature_ok = false;
        $amount_ok    = false;

        if ($mock === '1') {
            // dev seam: 명시적 dev 환경 + 소유 토큰 대조. 프로덕션에선 이 분기 자체가 안 열림.
            if (app_env() !== 'dev') {
                $pdo->rollBack();
                // 프로덕션에서 mock 콜백 = 거부(무료해금 차단). 실 PG 서명 경로만 유효.
                json_out(['error' => 'mock_disabled'], 403);
            }
            if ($claim === null || $claim === '' || !hash_equals($row['claim_token_hash'], claim_hash($claim))) {
                $pdo->rollBack();
                // dev 라도 소유 토큰 없이는 승격 금지(남의 주문 임의 해금 차단).
                json_out(['error' => 'claim_invalid'], 403);
            }
            $signature_ok = true;   // dev mock: 소유 토큰이 서명을 대체.
            $amount_ok    = true;   // dev mock: 서버 정본 금액을 그대로 신뢰.
        } else {
            // TODO(SECURITY·PG): 실 Cafe24 PG 콜백 서명 검증 + payload 금액 == $row['amount'] 대조로
            //   $signature_ok / $amount_ok 를 설정. 미배선 상태에서는 둘 다 false → 아래에서 거부.
            //   실 자격증명·서명 규격 확보 후 security-auditor 가 이 분기를 실검증으로 채운다.
        }

        if (!$signature_ok) {
            $pdo->rollBack();
            json_out(['error' => 'signature_invalid'], 403);
        }
        if (!$amount_ok) {
            $pdo->rollBack();
            json_out(['error' => 'amount_mismatch'], 409);
        }

        // 검증 통과 → 결제 확정 기록.
        q(
            'UPDATE reports SET status = ?, pg_tid = ?, paid_at = NOW() WHERE order_id = ?',
            ['paid', $pgTid, $orderId]
        );

        $pdo->commit();
    } catch (\Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $e; // set_exception_handler 가 JSON 500 으로 봉쇄(경로 유출 0).
    }

    json_out(['orderId' => $orderId, 'status' => 'paid']);
}

/**
 * get: order_id + claim_token → 상태 + (paid 면) 리포트 placeholder.
 * ★열람 게이트(H2): order_id 만으론 열람 불가. claim_token 해시 대조 실패 시 403.
 *   → order_id 유출/열거만으론 결제상태·리포트 접근 불가(order_id ≠ 열람권한).
 * ★pair_key 는 응답에서 제거(클라가 이미 보유, 서버가 되돌려줄 이유 없음 — 불필요 노출 차단).
 * ★실 리포트 본문은 B6(engine relationship 확장 + content/report.json). 여기선 placeholder.
 * 미결제(pending) → 402. failed/canceled → 상태 그대로 반환.
 */
function report_get(): void
{
    $orderId = input('order_id');
    $claim   = input('claimToken');
    if ($orderId === null || $orderId === '') {
        json_out(['error' => 'missing_order_id'], 400);
    }
    if ($claim === null || $claim === '') {
        json_out(['error' => 'missing_claim_token'], 403);
    }

    // ★ 주문 1개만(전체 스캔 금지). claim_token_hash 는 소유 대조용(응답엔 미포함).
    $row = q(
        'SELECT order_id, claim_token_hash, amount, currency, status, paid_at
         FROM reports WHERE order_id = ?',
        [$orderId]
    )->fetch();

    if (!$row) {
        json_out(['error' => 'order_not_found'], 404);
    }

    // ★소유 검증: claim_token 해시 불일치 → 403(존재 여부와 무관하게 열람 차단).
    if (!hash_equals($row['claim_token_hash'], claim_hash($claim))) {
        json_out(['error' => 'claim_invalid'], 403);
    }

    if ($row['status'] !== 'paid') {
        // 미결제 — 결제 필요(placeholder 리포트 노출 금지). pair_key 미포함.
        json_out([
            'orderId' => $row['order_id'],
            'status'  => $row['status'],
            'amount'  => (int) $row['amount'],
            'currency' => $row['currency'],
            'message' => 'payment_required',
        ], 402);
    }

    // paid — 리포트 placeholder(실 콘텐츠는 B6 에서 engine+content 로 채움).
    json_out([
        'orderId' => $row['order_id'],
        'status'  => 'paid',
        'paidAt'  => $row['paid_at'] ? strtotime($row['paid_at']) * 1000 : null,
        'report'  => [
            'placeholder' => true,   // TODO(B6): engine relationship 리포트 본문으로 대체.
            'sections'    => [],     // 갈등·대화스타일·피해야 할 말·이번 달 흐름(§6) — B6 집필.
        ],
    ]);
}

/** price: 서버 정본 가격 반환(클라 표시용. 정본은 서버 상수, 클라 금액 위조 무시). */
function report_price(): void
{
    json_out([
        'amount'   => REPORT_PRICE_KRW,
        'currency' => REPORT_CURRENCY,
    ]);
}
