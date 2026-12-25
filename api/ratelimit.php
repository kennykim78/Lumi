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
    'save_clear'    => ['limit' => 60,  'window' => 3600],
    'save_list'     => ['limit' => 120, 'window' => 3600], // 읽기지만 폴링 남용 방지 — 관대.
    // share.php(6i 공유 코드) — 생성은 보수적(스팸 레코드 방지), 조회는 넉넉(랜딩 진입).
    'share_create'  => ['limit' => 20,  'window' => 3600],
    'share_get'     => ['limit' => 300, 'window' => 3600], // 코드 브루트포스 완화(32^8 공간)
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
 * 신뢰 프록시 목록(CIDR 또는 단일 IP 문자열) 로드.
 *   config.local.php 의 'trusted_proxies' => ['10.0.0.0/8', '1.2.3.4', ...]
 * ★ 기본값 = **빈 배열**(안전측). Cafe24 의 실제 프록시 CIDR 을 모르므로, 설정이 없으면
 *   XFF 를 아예 신뢰하지 않는다(= REMOTE_ADDR only). 나중에 프록시 대역을 알게 되면
 *   config 한 줄로 주입하면 된다(코드 수정 불요 seam).
 * ★ 관용 로드(poll_ms()/ratelimit_config() 와 동일): config 부재·타입불량 → 빈 배열, no fatal.
 *
 * @return string[]
 */
function ratelimit_trusted_proxies(): array
{
    static $cache = null;
    if ($cache !== null) {
        return $cache;
    }
    $cache = [];
    if (function_exists('lumi_config_path')) {
        $path = lumi_config_path();
        if (is_file($path)) {
            $c = require $path;
            if (is_array($c) && isset($c['trusted_proxies']) && is_array($c['trusted_proxies'])) {
                foreach ($c['trusted_proxies'] as $cidr) {
                    if (is_string($cidr) && $cidr !== '') {
                        $cache[] = $cidr;
                    }
                }
            }
        }
    }
    return $cache;
}

/**
 * IP 가 CIDR(또는 단일 IP)에 속하는지. IPv4/IPv6 모두 inet_pton 비트 비교.
 * 형식 불량(파싱 실패·패밀리 불일치)은 **불일치**로 취급(fail-closed).
 */
function ip_in_cidr(string $ip, string $cidr): bool
{
    $slash = strpos($cidr, '/');
    $net   = $slash === false ? $cidr : substr($cidr, 0, $slash);
    $bin   = @inet_pton($ip);
    $netB  = @inet_pton($net);
    if ($bin === false || $netB === false || strlen($bin) !== strlen($netB)) {
        return false; // 파싱 실패 또는 IPv4↔IPv6 혼합 → 불일치
    }
    $maxBits = strlen($bin) * 8;
    $bits    = $slash === false ? $maxBits : (int) substr($cidr, $slash + 1);
    if ($bits < 0 || $bits > $maxBits) {
        return false;
    }
    $fullBytes = intdiv($bits, 8);
    if ($fullBytes > 0 && strncmp($bin, $netB, $fullBytes) !== 0) {
        return false;
    }
    $remBits = $bits % 8;
    if ($remBits === 0) {
        return true;
    }
    $mask = ~((1 << (8 - $remBits)) - 1) & 0xFF;
    return (ord($bin[$fullBytes]) & $mask) === (ord($netB[$fullBytes]) & $mask);
}

/**
 * 클라이언트 IP 추정(proxy-aware). ★버킷 키 전용 — 신뢰 대상 아님.
 *
 * ★ H2 수정(레이트리밋 전면 우회 차단): 예전 구현은 REMOTE_ADDR 이 신뢰 프록시인지 검증
 *   없이 X-Forwarded-For 의 오른쪽 hop 을 그대로 버킷 키로 썼다. 프록시가 XFF 를 append/
 *   덮어쓰지 않는 구성(또는 PHP 가 직접 노출된 구성)에서는 공격자가 XFF 를 매 요청 회전시켜
 *   **버킷을 무한 생성** → share_* 뿐 아니라 report_create·room_create·save_* 전 액션의
 *   레이트리밋이 무력화된다.
 *
 * ★ 새 규칙(fail-closed):
 *   - REMOTE_ADDR ∈ trusted_proxies(config) 일 때만 XFF 를 본다.
 *     그때도 신뢰 프록시가 append 한 ★오른쪽(right-most) hop 만 채택(왼쪽은 client-spoofable).
 *   - trusted_proxies 미설정(=기본) → **XFF 완전 무시, REMOTE_ADDR only.**
 *     Cafe24 프록시 CIDR 이 확인되면 config.local.php 'trusted_proxies' 로 주입.
 *   - 정상 트래픽은 그대로 REMOTE_ADDR 로 버킷팅 → 기존 5액션 동작 회귀 0
 *     (프록시 뒤라면 다수 클라가 한 버킷을 공유해 **더 엄격**해질 뿐, 우회는 불가능).
 * 폴백: REMOTE_ADDR 이 비면 '0.0.0.0'(공유 버킷·안전측).
 * IPv6 는 /64(앞 8바이트)로 버킷화(한 할당으로 캡을 우회 못 하게). 길이는 rl_key 상한 내로.
 */
function ratelimit_client_ip(): string
{
    // 1) 버킷 IP = REMOTE_ADDR(위조 불가 — TCP peer 주소).
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '');

    // 2) REMOTE_ADDR 이 **신뢰 프록시**일 때만 XFF 오른쪽 hop 채택.
    $trusted = ratelimit_trusted_proxies();
    if ($ip !== '' && $trusted !== []) {
        $isTrusted = false;
        foreach ($trusted as $cidr) {
            if (ip_in_cidr($ip, $cidr)) {
                $isTrusted = true;
                break;
            }
        }
        if ($isTrusted) {
            $xff = (string) ($_SERVER['HTTP_X_FORWARDED_FOR'] ?? '');
            if ($xff !== '') {
                $hops      = explode(',', $xff);
                $candidate = trim($hops[count($hops) - 1]); // right-most = 신뢰 프록시가 append
                if ($candidate !== '' && filter_var($candidate, FILTER_VALIDATE_IP) !== false) {
                    $ip = $candidate;
                }
            }
        }
    }
    // 2-b) 최종 폴백: REMOTE_ADDR 부재 → '0.0.0.0'(공유 버킷).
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
