<?php
/**
 * LUMI — 공유 CORS include (하이브리드 배포 이음매: Vercel 프론트 + Cafe24 API).
 *
 * 하이브리드에서 프론트(public·web·engine·i18n·content)는 Vercel(정적)에, 얇은 PHP(api)는
 * Cafe24에 올라간다 → api 호출은 cross-origin. Lumi 는 front controller 가 없어 CORS 를
 * 한 곳에서 못 건다 → 각 엔드포인트(room·save·report·content)가 최상단에서 이 파일을 include.
 *
 * 원칙(edurun Cors.php 이식·간소화):
 *  - 화이트리스트 매칭 시에만 Access-Control-Allow-Origin(요청 Origin echo) + Vary: Origin.
 *  - 절대 '*' 안 씀(핫링크·남용 억제). 화이트리스트 = baseline + config cors_allowed_origins.
 *  - Lumi 는 bearer/쿠키 없음(전 요청 익명 body only) → Allow-Credentials 안 보냄.
 *  - OPTIONS preflight → 200 + exit(라우팅/DB 이전 short-circuit). Lumi 클라는
 *    Content-Type: application/json(non-simple) 을 보내 preflight 발생 → OPTIONS 처리 필수.
 *
 * config.local.php 는 있으면 로드(DB 연결 불필요 — 배열만 require). 없으면 baseline 만.
 * ★ 이 파일은 config 부재에도 절대 fatal 나지 않아야(그럼 CORS 는 baseline 폴백).
 * 참조: architect 01_architect_hybrid_plan.md 결정 4 · B-1/B-2.
 */

declare(strict_types=1);

/** 항상 허용되는 baseline origin(로컬 웹 개발). Vercel 프로덕션 도메인은 config 에. */
const CORS_BASELINE_ORIGINS = [
    'https://localhost',
];

/**
 * config.local.php 경로 해석(webroot 밖 우선 → api/ 폴백).
 * db.php 와 동일 규칙을 쓰되 db.php 의존 없이 독립 동작(cors 를 db 보다 먼저 로드하므로).
 * db.php 를 이미 로드한 경우 lumi_config_path() 헬퍼가 있으면 그걸 재사용.
 */
$corsConfigPath = null;
if (function_exists('lumi_config_path')) {
    $corsConfigPath = lumi_config_path();
} else {
    $outside = __DIR__ . '/../../lumi_config/config.local.php'; // Cafe24: webroot 밖
    $inside  = __DIR__ . '/config.local.php';                   // 로컬/Docker: api/ 안
    if (is_file($outside)) {
        $corsConfigPath = $outside;
    } elseif (is_file($inside)) {
        $corsConfigPath = $inside;
    }
}

$corsAllowed = CORS_BASELINE_ORIGINS;
if ($corsConfigPath !== null && is_file($corsConfigPath)) {
    // config 로드는 절대 요청을 죽이지 않는다(배열이 아니거나 키가 없어도 baseline 폴백).
    $cfg = require $corsConfigPath;
    if (is_array($cfg) && isset($cfg['cors_allowed_origins']) && is_array($cfg['cors_allowed_origins'])) {
        $corsAllowed = array_merge($corsAllowed, $cfg['cors_allowed_origins']);
    }
}
$corsAllowed = array_values(array_unique($corsAllowed));

$corsOrigin = isset($_SERVER['HTTP_ORIGIN']) ? (string) $_SERVER['HTTP_ORIGIN'] : '';
if ($corsOrigin !== '' && in_array($corsOrigin, $corsAllowed, true)) {
    header('Access-Control-Allow-Origin: ' . $corsOrigin);
    header('Vary: Origin');
    header('Access-Control-Allow-Methods: GET,POST,OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
    header('Access-Control-Max-Age: 86400');
    // ★ Access-Control-Allow-Credentials 는 보내지 않는다(Lumi 는 bearer/쿠키 없음).
}

// Preflight: 라우팅/DB 이전에 short-circuit. 미등록 Origin 도 200(단 CORS 헤더 없음 → 브라우저가 차단).
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// 지역 변수 정리(글로벌 스코프 오염 최소화).
unset($corsConfigPath, $corsAllowed, $corsOrigin, $outside, $inside, $cfg);
