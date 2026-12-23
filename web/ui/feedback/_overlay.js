/**
 * yeona feedback — 오버레이 공용 헬퍼 (bottomSheet·confirmDialog 공유)
 * 순수 표시 계층 · tokens 색만 · 엔진/시드/퍼널 무접촉. design.md §10.
 *   - lockScroll: 배경 스크롤 잠금(열림 동안) → 복원 fn.
 *   - trapFocus: Tab 순환 트랩 + 닫힘 시 이전 포커스 복원.
 *   - backGuard: 백버튼(popstate)=닫기(라우트 이탈 아님). 프로그램 닫기 시 pushState 소비.
 */

/** 배경 스크롤 잠금 → 복원 함수 반환(멱등). */
export function lockScroll() {
  const prev = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  return () => { document.body.style.overflow = prev; };
}

/**
 * 포커스 트랩 — 컨테이너 밖으로 Tab 이 나가지 못하게 순환. 첫 포커서블에 포커스.
 * @param {HTMLElement} container
 * @returns {() => void} release(닫힘 시 이전 포커스 복원)
 */
export function trapFocus(container) {
  const SEL = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  const prev = document.activeElement;
  const focusables = () => Array.from(container.querySelectorAll(SEL)).filter((e) => e.offsetParent !== null);
  const first = focusables()[0];
  if (first) first.focus();
  const onKey = (e) => {
    if (e.key !== 'Tab') return;
    const f = focusables();
    if (!f.length) return;
    const i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  };
  container.addEventListener('keydown', onKey);
  return () => {
    container.removeEventListener('keydown', onKey);
    if (prev && typeof prev.focus === 'function') prev.focus();
  };
}

/**
 * 백버튼 가드 — 열림 시 history state 를 하나 push. 뒤로가기 → onClose(라우트 이탈 아님).
 * 프로그램 닫기(반환 fn 호출) → 남은 pushed state 를 history.back() 으로 소비.
 * @param {() => void} onClose
 * @returns {() => void} release
 */
export function backGuard(onClose) {
  let done = false;
  history.pushState({ fbLayer: true }, '');
  const handler = () => {
    if (done) return;
    done = true;
    window.removeEventListener('popstate', handler);
    onClose();
  };
  window.addEventListener('popstate', handler);
  return (keepEntry) => {
    if (done) return;
    done = true;
    window.removeEventListener('popstate', handler);
    if (!keepEntry) history.back(); // keepEntry: the screen is already leaving
  };
}
