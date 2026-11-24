/**
 * yeona feedback 계층 3 — 바텀시트 (선택·서브 입력). design.md §10.
 * 하단 슬라이드업(상단 radius-xl)·딤 배경·스와이프/딤 탭/ESC/백버튼 닫기·포커스 트랩·닫힘 시 포커스 복원.
 * ★ 모바일 중앙 모달 대체(§10 계층 3).
 * ★ 컴프 9b 정식화(2026-07-20): radius-xl 28 상단·그랩바 40×5·딤 45%·최대 80% 높이. COMP-PENDING 해제.
 *
 * @param {{title?:string, content:(HTMLElement|((close:(r?:string)=>void)=>HTMLElement)), onClose?:(reason?:string)=>void}} opts
 * @returns {{close:(reason?:string)=>void}}
 */
import { lockScroll, trapFocus, backGuard } from './_overlay.js';

/** 시트 위쪽 이 높이(px) 안(그랩바+제목 띠)에서 시작한 아래 스와이프만 닫기로 센다. */
export const SWIPE_HANDLE_PX = 64;

/** 순수 판정 — 터치 시작 y 가 시트 상단 띠 안인가. 값을 모르면 false(모르면 닫지 않는다).
 *  scrollTop>0 이면 화면 위 64px 은 그랩바가 아니라 스크롤된 본문이다 → false(시트 자체가 스크롤 컨테이너). */
export function swipeStartsOnHandle(touchY, sheetTop, scrollTop = 0) {
  if (typeof touchY !== 'number' || typeof sheetTop !== 'number' || !Number.isFinite(touchY) || !Number.isFinite(sheetTop)) return false;
  if (typeof scrollTop !== 'number' || !Number.isFinite(scrollTop) || scrollTop > 0) return false;
  const d = touchY - sheetTop;
  return d >= 0 && d < SWIPE_HANDLE_PX;
}

/** 아래 스와이프 닫기 연결 — 시험이 가짜 sheet 로 연결부(touchstart→판정→touchmove→close)를 직접 본다. */
export function attachSwipeClose(sheet, close) {
  let startY = null;
  sheet.addEventListener('touchstart', (e) => {
    const y = e.touches[0].clientY;
    startY = swipeStartsOnHandle(y, sheet.getBoundingClientRect().top, sheet.scrollTop) ? y : null;
  }, { passive: true });
  sheet.addEventListener('touchmove', (e) => {
    if (startY != null && e.touches[0].clientY - startY > 70) { startY = null; close('swipe'); }
  }, { passive: true });
}

export function bottomSheet({ title, content, onClose } = {}) {
  const scrim = document.createElement('div');
  scrim.className = 'feedback-scrim';

  const sheet = document.createElement('div');
  sheet.className = 'feedback-sheet';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');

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

  // swipe-down to close (touch) — 손잡이 띠(그랩바·제목)·맨 위 스크롤에서 시작한 것만(0443 #16)
  attachSwipeClose(sheet, close);

  requestAnimationFrame(() => { scrim.classList.add('is-open'); sheet.classList.add('is-open'); });
  releaseTrap = trapFocus(sheet);
  releaseBack = backGuard(() => close('back'));

  return { close };
}
