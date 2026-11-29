/**
 * yeona feedback 계층 4 — 확인 다이얼로그 (파괴적·비가역 행동만). design.md §10.
 * 중앙 카드(제목+본문 1줄+[취소·주요])·주요 버튼이 파괴면 라일락·role=dialog·포커스 트랩·ESC/백버튼=취소.
 * ★ 파괴 확인 전용(습관적 confirm 금지).
 * ★ 컴프 9c 정식화(2026-07-20): 중앙 280px 카드·라일락 아이콘 원(--situation-bored bg)·
 *   삭제 버튼 = --color-destructive(라일락 · **빨강 금지**)·취소 = 중립·딤 50%. COMP-PENDING 해제.
 *   ★ 아이콘 원 bg(--situation-bored)와 파괴 버튼 fill(--color-destructive)은 서로 다른 토큰이다
 *     — 컴프에서 연라벤더는 아이콘 원 배경 전용이고, 버튼 fill 은 진라일락이다(단순 치환 금지).
 *
 * RC40 삭제 두 호출은 appearance=delete: 기존 ghost 확정·sunken 취소, 긴 문장 스크롤.
 * 기본 appearance의 9c 모양·해제 계약은 유지한다.
 * @param {{title?:string, body?:string, confirmLabel:string, cancelLabel:string, destructive?:boolean, appearance?:string}} opts
 * @returns {Promise<boolean>} 확인=true / 취소·ESC·백·딤=false
 */
import { lockScroll, trapFocus, backGuard } from './_overlay.js';

export function confirmDialog({ title, body, confirmLabel, cancelLabel, destructive = false, appearance } = {}) {
  return new Promise((resolve) => {
    const scrim = document.createElement('div');
    scrim.className = 'feedback-scrim feedback-scrim--center';

    const card = document.createElement('div');
    card.className = 'feedback-dialog' + (appearance === 'delete' ? ' feedback-dialog--delete' : '');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');

    // 컴프 9c 아이콘 원 — 파괴 확인일 때만(연라벤더 원 + 라일락 휴지통 선화).
    //   장식(aria-hidden): 의미는 제목·버튼 라벨이 전달(색·아이콘 단독 의미전달 금지).
    if (destructive) {
      const icon = document.createElement('span');
      icon.className = 'feedback-dialog__icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.appendChild(document.createElement('i')); // 휴지통 몸통/뚜껑은 CSS 의사요소로 구성
      card.appendChild(icon);
    }

    if (title) {
      const h = document.createElement('h2');
      h.className = 'feedback-dialog__title t-h3';
      h.id = 'fb-dlg-title';
      h.textContent = title;
      card.setAttribute('aria-labelledby', 'fb-dlg-title');
      card.appendChild(h);
    }
    if (body) {
      const p = document.createElement('p');
      p.className = 'feedback-dialog__body t-body t-muted';
      p.textContent = body;
      card.appendChild(p);
    }

    const actions = document.createElement('div');
    actions.className = 'feedback-dialog__actions';

    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'btn btn--ghost tap feedback-dialog__cancel';
    cancel.textContent = cancelLabel || '';

    const confirm = document.createElement('button');
    confirm.type = 'button';
    confirm.className = 'btn tap feedback-dialog__confirm' + (appearance === 'delete' ? ' btn--ghost' : destructive ? ' feedback-dialog__confirm--destructive' : ' btn--primary');
    confirm.textContent = confirmLabel || '';

    actions.appendChild(cancel);
    actions.appendChild(confirm);
    card.appendChild(actions);
    scrim.appendChild(card);
    document.body.appendChild(scrim);

    const unlock = lockScroll();
    let done = false;
    let releaseTrap = null;
    let releaseBack = null;

    const finish = (val) => {
      if (done) return;
      done = true;
      if (releaseBack) releaseBack();
      scrim.classList.add('is-leaving');
      setTimeout(() => {
        scrim.remove();
        unlock();
        if (releaseTrap) releaseTrap();
        resolve(val);
      }, 180);
    };

    cancel.addEventListener('click', () => finish(false));
    confirm.addEventListener('click', () => finish(true));
    scrim.addEventListener('click', (e) => { if (e.target === scrim) finish(false); });
    card.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); finish(false); } });

    requestAnimationFrame(() => { scrim.classList.add('is-open'); card.classList.add('is-open'); });
    releaseTrap = trapFocus(card);
    releaseBack = backGuard(() => finish(false));
  });
}
