/**
 * C-1b 첫 인트로 A안 — 정적 `#app` 달(index.html) 을 앱이 이어받는 도우미 + fonts.css 비차단 스위치.
 * 설계 근거 = `_workspace/design/C1b-intro/NOTES.md` · 시험 = `web/bootIntro.test.js`(단위·정적) · `web/bootIntroRender.test.js`(실렌더).
 *
 * DOM 을 만들지 않는다 — 집기·시간 계산·링크 media 전환만(화면 조립은 app.js showSplash).
 */

/** index.html 의 fonts.css `<link>` id — `media="print"` 로 렌더를 막지 않고 실려 와 여기서 켠다(인라인 onload 0 · CSP). */
export const FONTS_LINK_ID = 'lumi-fonts';

/**
 * 스플래시 남은 대기 — 1.2초는 **그림이 처음 보인 때부터** 센다(정적 달이 이미 보였으면 그만큼 뺀다).
 * 모르는 값(NaN·음수) = 옛 동작(전량 대기).
 */
export function splashRemainingMs(totalMs, visibleMs) {
  if (!Number.isFinite(visibleMs) || visibleMs < 0) return totalMs;
  return Math.max(0, totalMs - visibleMs);
}

/**
 * 정적 인트로가 보인 시간(ms) — 첫 칠(FCP) 항목이 있으면 now − FCP.
 * 항목이 아직 없으면 0 — 아직 한 번도 칠해지지 않았다(실측: 찬 캐시 첫 로드는 앱이 손댄 뒤에 첫 칠이 온다 ·
 *   그때 now 로 빼면 글자가 첫 칠 직후 수십 ms 만에 폼으로 갈린다). API 가 없으면 NaN(모름 = 옛 동작 전량).
 */
export function introVisibleMs(perf) {
  if (!perf || typeof perf.now !== 'function' || typeof perf.getEntriesByName !== 'function') return NaN;
  const e = perf.getEntriesByName('first-contentful-paint')[0];
  return e && Number.isFinite(e.startTime) ? perf.now() - e.startTime : 0;
}

/** `#app` 의 유일한 자식이 정적 인트로(`.c1b-intro`)일 때만 그 노드 — 옛 캐시 HTML(빈 #app)·다른 화면이면 null. */
export function takeStaticIntro(root) {
  if (!root || root.childElementCount !== 1) return null;
  const el = root.firstElementChild;
  return el && el.classList && el.classList.contains('c1b-intro') ? el : null;
}

/** fonts.css 를 화면에 적용 — 이미 실렸으면 즉시, 아니면 load 때(error 면 그대로 = 시스템 폰트 폴백). 링크 없으면 0. */
export function enableDeferredFonts(doc) {
  const link = doc && typeof doc.getElementById === 'function' ? doc.getElementById(FONTS_LINK_ID) : null;
  if (!link) return;
  const on = () => { link.media = 'all'; };
  if (link.sheet) on();
  else link.addEventListener('load', on);
}
