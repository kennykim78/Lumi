<?php
/**
 * LUMI — 공유 레이트리밋 include (T2). DB 고정창(fixed-window) 카운터.
 *
 * 얇은 백엔드 원칙: 엔진 로직 0. 방·저장·리포트 엔드포인트가 최상단(cors + 입력파싱
 * 이후, 무거운 DB/변조 이전)에서 rate_limit() 을 호출해 IP 단위 남용을 막는다.
 * ★ Redis 없음(Cafe24 공유호스팅) → MySQL 한 행의 원자적 upsert 로 카운트.
 *   INSERT ... ON DUPLICATE KEY UPDATE count=count+1 이 행 단위로 원자적이라
 *   동시 요청이 증분을 잃지 않는다(TOCTOU-safe, 별도 락/FOR UPDATE 불필요).
 *
 * edurun RateLimit.php(FOR UPDATE 고정창 · proxy-aware IP) 패턴 이식·간소화:
 *   - 창 버킷 window_start = floor(time()/windowSec)*windowSec (epoch 초).
 *   - rl_key = "ip:<ip>:<action>". 카운트 증분 후 count > limit → 429 rate_limited.
 *   - lazy cleanup: 이따금 window_start < now-2*windowSec 행 삭제(테이블 비대 방지).
 *
 * ★ 테이블은 lumi_rate_limits (NOT rate_limits) — 공유 DB 의 edurun rate_limits 와 충돌 회피.
 * ★ IP 는 오직 레이트 버킷 키로만 쓴다. 인증·권한 등 어떤 신뢰에도 쓰지 않는다(XFF spoofable).
 * ★ 전 SQL prepared(q() 헬퍼). 문자열 보간 0. config 로드는 poll_ms() 처럼 관용(부재→기본, no fatal).
 * 참조: edurun app/Middleware/RateLimit.php · migrations/003_ip_rate_limits.sql · db.php.
 */

declare(strict_types=1);

/**
 * 액션별 레이트리밋 기본값(limit=창당 허용 요청 수, window=창 길이 초).
 * config.local.php 의 'ratelimit'(assoc) 로 액션 단위 오버라이드 가능.
 */
const RATELIMIT_DEFAULTS = [
    'report_create' => ['limit' => 5,   'window' => 3600],
    'room_create'   => ['limit' => 10,  'window' => 3600],
    'room_join'     => ['limit' => 30,  'window' => 3600],
    // save.php(best-effort 백업 seam) — 429 여도 클라가 localStorage 폴백. 넉넉한 한도.
    'save_create'   => ['limit' => 60,  'window' => 3600],
    'save_invite'   => ['limit' => 20,  'window' => 3600],
    'save_upgrade'  => ['limit' => 20,  'window' => 3600],
    'save_delete'   => ['limit' => 60,  'window' => 3600],
    'save_list'     => ['limit' => 120, 'window' => 3600], // 읽기지만 폴링 남용 방지 — 관대.
];

/**
 * 액션의 [limit, window] 설정을 반환. config.local.php 의 'ratelimit'[action] 이
 * 유효(양의 정수 limit/window)하면 그 값, 아니면 호출자가 넘긴 기본값(그것도 없으면
 * RATELIMIT_DEFAULTS). ★관용: config 부재·타입불량은 무시하고 기본값으로 폴백(no fatal).
 * poll_ms()/app_env() 와 동일한 tolerant config 패턴.
 *
 * @return array{limit:int, window:int}
 */
function ratelimit_config(string $action, int $defaultLimit, int $defaultWindow): array
{
    static $cfgCache = null;

    // 호출자 기본값(없으면 상수 테이블) 확정.
    $limit  = $defaultLimit  > 0 ? $defaultLimit  : (RATELIMIT_DEFAULTS[$action]['limit']  ?? 0);
    $window = $defaultWindow > 0 ? $defaultWindow : (RATELIMIT_DEFAULTS[$action]['window'] ?? 0);

    if ($cfgCache === null) {
        $cfgCache = [];
        // lumi_config_path() 는 db.php 가 제공(이 파일보다 먼저 require 됨). 없으면 스킵(관용).
        if (function_exists('lumi_config_path')) {
            $path = lumi_config_path();
            if (is_file($path)) {
                $c = require $path;
                if (is_array($c) && isset($c['ratelimit']) && is_array($c['ratelimit'])) {
                    $cfgCache = $c['ratelimit'];
                }
            }
        }
    }

    if (isset($cfgCache[$action]) && is_array($cfgCache[$action])) {
        $ov = $cfgCache[$action];
        if (isset($ov['limit'])  && is_int($ov['limit'])  && $ov['limit']  > 0) { $limit  = $ov['limit']; }
        if (isset($ov['window']) && is_int($ov['window']) && $ov['window'] > 0) { $window = $ov['window']; }
    }

    // 마지막 안전 클램프: 값이 끝내 0/음수면 상수 테이블 → 그래도 없으면 보수적 기본.
    if ($limit  <= 0) { $limit  = RATELIMIT_DEFAULTS[$action]['limit']  ?? 30; }
    if ($window <= 0) { $window = RATELIMIT_DEFAULTS[$action]['window'] ?? 3600; }

    return ['limit' => $limit, 'window' => $window];
}

/**
 * 클라이언트 IP 추정(proxy-aware). ★버킷 키 전용 — 신뢰 대상 아님.
 * 가정: Cafe24 는 단일 신뢰 리버스프록시(openresty)가 PHP 를 fronting 한다.
 *   → REMOTE_ADDR 은 클라가 아니라 그 프록시. 실제 클라 IP 는 신뢰 프록시가 XFF 에
 *     append 한 ★오른쪽(right-most) hop 이다. 공격자가 위조한 항목은 그 왼쪽에 쌓이므로
 *     오른쪽 hop 은 prepend 로 위조 불가.
 * ★ 왼쪽(left-most) XFF 는 client-spoofable(요청마다 회전 → 버킷 무한 생성 → 캡 우회) →
 *   무시한다. 여기선 오직 오른쪽 hop 만 채택(단일 신뢰 프록시 전제).
 *   (전체 trusted-proxy CIDR allowlist 는 범위 밖 — right-most-hop 휴리스틱으로 하드닝.)
 * 폴백: XFF 없음/파싱불가 → REMOTE_ADDR. REMOTE_ADDR 도 비면 '0.0.0.0'(공유 버킷·안전측).
 * IPv6 는 /64(앞 8바이트)로 버킷화(한 할당으로 캡을 우회 못 하게). 길이는 rl_key 상한 내로.
 */
function ratelimit_client_ip(): string
{
    // 1) 기본 버킷 IP = REMOTE_ADDR(신뢰 프록시의 주소일 수 있음).
    $ip  = (string) ($_SERVER['REMOTE_ADDR'] ?? '');

    // 2) XFF 있으면 ★오른쪽 hop(신뢰 프록시가 append) 채택 — 왼쪽(위조 가능)은 무시.
    $xff = (string) ($_SERVER['HTTP_X_FORWARDED_FOR'] ?? '');
    if ($xff !== '') {
        $hops = explode(',', $xff);
        $candidate = trim($hops[count($hops) - 1]); // right-most
        // 3) 유효 IP 만 채택. 아니면 REMOTE_ADDR 폴백(위 $ip 유지).
        if ($candidate !== '' && filter_var($candidate, FILTER_VALIDATE_IP) !== false) {
            $ip = $candidate;
        }
    }
    // 3-b) 최종 폴백: 어느 쪽도 유효하지 않으면 '0.0.0.0'(공유 버킷).
    if ($ip === '') {
        $ip = '0.0.0.0';
    }
    // IPv6 → /64 버킷(앞 8바이트 hex). 잘못된 형식이면 원문 유지.
    if (strpos($ip, ':') !== false) {
        $bin = @inet_pton($ip);
        if ($bin !== false && strlen($bin) === 16) {
            $ip = bin2hex(substr($bin, 0, 8));
        }
    }
    // rl_key VARCHAR(160) 안전: IP 부분을 넉넉히 자른다(정상 IP 는 훨씬 짧음).
    return substr($ip, 0, 100);
}

/**
 * 고정창 레이트리밋 강제. 한도 초과 시 429 {error:"rate_limited"} 로 응답 후 종료.
 *
 * @param string $action     레이트 액션명(예: 'report_create'). rl_key 와 config 키.
 * @param int    $limit      호출자 기본 한도(config 로 오버라이드 가능). <=0 이면 상수 폴백.
 * @param int    $windowSec  호출자 기본 창 길이(초, config 오버라이드 가능). <=0 이면 상수 폴백.
 */
function rate_limit(string $action, int $limit, int $windowSec): void
{
    $cfg     = ratelimit_config($action, $limit, $windowSec);
    $limit   = $cfg['limit'];
    $window  = $cfg['window'];

    $now         = time();
    $windowStart = (int) (floor($now / $window) * $window); // 창 버킷 시작 epoch(초)
    $ip          = ratelimit_client_ip();
    $rlKey       = 'ip:' . $ip . ':' . $action;

    // 원자적 증분(행 단위) — 동시 요청이 증분을 잃지 않는다. prepared, 보간 0.
    q(
        'INSERT INTO lumi_rate_limits (rl_key, window_start, count) VALUES (?, ?, 1)
         ON DUPLICATE KEY UPDATE count = count + 1',
        [$rlKey, $windowStart]
    );

    // 증분 결과 조회(같은 창 버킷). PK(rl_key, window_start) 단건.
    $count = (int) q(
        'SELECT count FROM lumi_rate_limits WHERE rl_key = ? AND window_start = ?',
        [$rlKey, $windowStart]
    )->fetch()['count'];

    if ($count > $limit) {
        // ★ 균일 에러 봉투 + HTTP 429(정확히).
        json_out(['error' => 'rate_limited'], 429);
    }

    // lazy cleanup: 확률적으로만(매 요청 삭제 스캔은 낭비) 오래된 창 정리.
    //   window_start < now - 2*window 인 행 삭제(현재 창·직전 창은 보존).
    if (random_int(1, 20) === 1) {
        q(
            'DELETE FROM lumi_rate_limits WHERE window_start < ?',
            [$now - (2 * $window)]
        );
    }
}
