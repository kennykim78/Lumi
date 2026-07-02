<?php
/**
 * LUMI — Cafe24 API-only docroot 루트 응답 (하이브리드 배포).
 *
 * 배포 모델(변경): 하이브리드. 프론트(public·web·engine·i18n·content·locale)는 **Vercel**(정적)에,
 * 얇은 PHP API(api/)는 **Cafe24** 부가도메인(API-only docroot)에 올린다.
 *   - Cafe24 docroot 에는 public/index.html 이 없다(Vercel 전용) → 과거 'Location: public/index.html'
 *     리다이렉트는 죽은/유해 경로였다(깨진 리다이렉트 또는 edurun 프론트로 샐 위험).
 *   - 그래서 Cafe24 루트 접근은 앱으로 보내지 않고, API 서비스임을 알리는 가벼운 JSON 만 반환한다.
 *
 * 로컬 개발: Vercel 정적 진입점은 public/index.html 을 직접 연다(예: php -S localhost:8000 -t .
 *   후 /public/index.html). 즉 로컬에서도 이 루트 응답은 무해하다(앱 부팅은 public/ 로 직접).
 *
 * 참조: architect 01_architect_hybrid_plan.md 결정 2 · B-5.
 */

declare(strict_types=1);

http_response_code(200);
header('Content-Type: application/json; charset=utf-8');
echo json_encode(['ok' => true, 'service' => 'lumi-api'], JSON_UNESCAPED_UNICODE);
exit;
