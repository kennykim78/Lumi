/**
 * yeona feedback 계층 3 — 바텀시트 (선택·서브 입력). design.md §10.
 * 하단 슬라이드업(상단 radius-xl)·딤 배경·스와이프/딤 탭/ESC/백버튼 닫기·포커스 트랩·닫힘 시 포커스 복원.
 * ★ 모바일 중앙 모달 대체(§10 계층 3). COMP-PENDING(feedback-sheet): 컴프 어휘 추론.
 *
 * @param {{title?:string, content:(HTMLElement|((close:(r?:string)=>void)=>HTMLElement)), onClose?:(reason?:string)=>void}} opts
 * @returns {{close:(reason?:string)=>void}}
 */
import { lockScroll, trapFocus, backGuard } from './_overlay.js';

export function bottomSheet({ title, content, onClose } = {}) {
  const scrim = document.createElement('div');
  scrim.className = 'feedback-scrim';

  const sheet = document.createElement('div');
  sheet.className = 'feedback-sheet';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('data-comp-pending', 'feedback-sheet');

  const grab = document.createElement('div');
  grab.className = 'feedback-sheet__grab';
  grab.setAttribute('aria-hidden', 'true');
  sheet.appendChild(grab);

  if (title) {
    const h = document.createElement('h2');
    h.className = 'feedback-sheet__title t-h3';
    h.id = 'fb-sheet-title';
    h.textContent = title;
    sheet.setAttribute('aria-labelledby', 'fb-sheet-title');
    sheet.appendChild(h);
  }

  const body = document.createElement('div');
  body.className = 'feedback-sheet__body';
  sheet.appendChild(body);
  scrim.appendChild(sheet);
  document.body.appendChild(scrim);

  const unlock = lockScroll();
  let closed = false;
  let releaseTrap = null;
  let releaseBack = null;

  const close = (reason) => {
    if (closed) return;
    closed = true;
    if (releaseBack) releaseBack();
    scrim.classList.add('is-leaving');
    sheet.classList.add('is-leaving');
    setTimeout(() => {
      scrim.remove();
      unlock();
      if (releaseTrap) releaseTrap();
      try { onClose && onClose(reason); } catch { /* noop */ }
    }, 220);
  };

  const node = typeof content === 'function' ? content(close) : content;
  if (node) body.appendChild(node);

  scrim.addEventListener('click', (e) => { if (e.target === scrim) close('scrim'); });
  sheet.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); close('esc'); } });

  // swipe-down to close (touch)
  let startY = null;
  sheet.addEventListener('touchstart', (e) => { startY = e.touches[0].clientY; }, { passive: true });
  sheet.addEventListener('touchmove', (e) => {
    if (startY != null && e.touches[0].clientY - startY > 70) { startY = null; close('swipe'); }
  }, { passive: true });

  requestAnimationFrame(() => { scrim.classList.add('is-open'); sheet.classList.add('is-open'); });
  releaseTrap = trapFocus(sheet);
  releaseBack = backGuard(() => close('back'));

  return { close };
}
