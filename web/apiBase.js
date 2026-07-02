/**
 * LUMI — API base seam (하이브리드 배포 이음매 · 빌드리스 ESM)
 *
 * 목적: 프론트가 Vercel(정적), PHP 백엔드가 Cafe24(부가도메인) 로 분리되는
 * 하이브리드 배포에서, PHP 엔드포인트(room·save·report) fetch 의 base 를
 * "한 곳에서" 재작성한다. contentClient·i18nClient 는 정적 JSON(Vercel same-origin)
 * 이라 이 seam 을 쓰지 않는다(무접촉).
 *
 * ★ 회귀 0 계약(불변): window.LUMI_CONFIG.apiBase 가 비었거나(''), 없거나,
 *   config.js 자체가 없으면 → `new URL(relPath, importMetaUrl)` 와 **바이트 동일**한
 *   URL 을 반환한다(현재 로컬/Docker/Cafe24-only 동작 그대로).
 *
 * ★ 불변 #2 준수: apiBase 는 UI 카피가 아니라 **배포 설정값**이다. 따라서 t() 키가
 *   아니라 gitignored public/config.js(→ window.LUMI_CONFIG)에 산다. 코드에 URL 을
 *   박지 않는다(이 파일엔 도메인 리터럴 없음).
 *
 * apiBase 가 설정되면: relPath 의 실제 경로 세그먼트(선행 ../ 제거)를 절대 apiBase 에
 * 이어붙인다. 예) apiBase='https://x.cafe24.com' + '../api/room.php'
 *              → 'https://x.cafe24.com/api/room.php'
 *   후행/선행 슬래시는 견고하게 정규화(중복 슬래시 방지).
 *
 * @module web/apiBase
 */

/**
 * relPath(모듈 상대) 의 선행 '../' · './' 세그먼트를 제거해 순수 경로만 남긴다.
 * 예) '../api/room.php' → 'api/room.php', './api/x.php' → 'api/x.php'
 * @param {string} relPath
 * @returns {string}
 */
function stripLeadingDots(relPath) {
  return String(relPath).replace(/^(\.\.?\/)+/, '');
}

/**
 * PHP 엔드포인트 URL 을 배포 설정(apiBase) 에 맞춰 해석한다.
 *
 * - apiBase 비었/없음 → `new URL(relPath, importMetaUrl)` (회귀 0, 현재 동작).
 * - apiBase 있음      → `new URL(<정리된 경로>, <apiBase + '/'>)` (Cafe24 절대 URL).
 *
 * 두 분기 모두 **URL 인스턴스**를 반환한다 — 호출부가 반환값에
 * `.searchParams.set(...)` 을 호출하고 `fetch(url)` 에 넘기므로 shape 을 유지한다.
 *
 * @param {string} relPath 모듈 기준 상대 경로(예 '../api/room.php')
 * @param {string|URL} importMetaUrl 호출 모듈의 import.meta.url
 * @returns {URL} fetch/ searchParams 에 바로 쓸 수 있는 URL
 */
export function apiUrl(relPath, importMetaUrl) {
  const cfg =
    typeof window !== 'undefined' && window.LUMI_CONFIG
      ? window.LUMI_CONFIG
      : null;
  const apiBase = cfg && typeof cfg.apiBase === 'string' ? cfg.apiBase : '';

  // 회귀 0: apiBase 미설정 → 정확히 기존 상대 해석.
  if (!apiBase) {
    return new URL(relPath, importMetaUrl);
  }

  // apiBase 설정: 후행 슬래시 1개로 정규화 후, 정리된 경로를 이어붙인다.
  const baseWithSlash = apiBase.endsWith('/') ? apiBase : `${apiBase}/`;
  return new URL(stripLeadingDots(relPath), baseWithSlash);
}
