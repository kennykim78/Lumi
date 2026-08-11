<?php
/**
 * LUMI — 콘텐츠 JSON 서빙 (B1). ?locale=ko&domain=fortune
 * content/{locale}/{domain}.json 을 그대로 서빙(OTA 유사 갱신 — 앱 재배포 없이 콘텐츠 교체).
 * locale·domain 화이트리스트로 경로 탐색(path traversal) 차단.
 * 콘텐츠 shape 은 engine 이 기대하는 콘텐츠 팩 스키마와 일치해야(lumi-contract 교차검증).
 */

declare(strict_types=1);

require_once __DIR__ . '/cors.php'; // 하이브리드 CORS(Vercel↔Cafe24) — 출력 이전 최상단. content 는 db 미의존.

const ALLOWED_LOCALES = ['ko', 'vi'];
// 도메인 팩 + 버전 매니페스트(_versions). 클라(contentClient.js)는 매니페스트를
// Vercel 정적 파일로 직접 받으므로(content.php 경유 X) PHP 변경은 필수 아님 —
// 다만 content.php 로도 서빙 가능하도록 화이트리스트에 포함(경로 조작은 화이트리스트로 여전히 차단).
const ALLOWED_DOMAINS = [
    'fortune', 'relationship', 'party', 'chemistry', 'actions', 'lucky', 'push',
    'report', 'timeline', 'delta', 'daily-people', 'legal', 'saju', 'starsign', 'zodiac', 'tarot', 'relation-axes', 'numerology', 'scenario', 'discovery', 'lead', 'ritual', '_versions',
];

$locale = (string) ($_GET['locale'] ?? '');
$domain = (string) ($_GET['domain'] ?? '');

if (!in_array($locale, ALLOWED_LOCALES, true) || !in_array($domain, ALLOWED_DOMAINS, true)) {
    http_response_code(400);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'invalid_locale_or_domain'], JSON_UNESCAPED_UNICODE);
    exit;
}

// 화이트리스트 통과 값만 사용 → 경로 조작 불가.
$path = __DIR__ . '/../content/' . $locale . '/' . $domain . '.json';

if (!is_file($path)) {
    http_response_code(404);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'content_not_found'], JSON_UNESCAPED_UNICODE);
    exit;
}

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: public, max-age=300'); // OTA 유사 — 짧은 캐시
readfile($path);
