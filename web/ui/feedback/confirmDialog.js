/**
 * yeona feedback 계층 4 — 확인 다이얼로그 (파괴적·비가역 행동만). design.md §10.
 * 중앙 카드(제목+본문 1줄+[취소·주요])·주요 버튼이 파괴면 라일락·role=dialog·포커스 트랩·ESC/백버튼=취소.
 * ★ 파괴 확인 전용(습관적 confirm 금지). COMP-PENDING(feedback-dialog): 컴프 어휘 추론.
 *
 * @param {{title?:string, body?:string, confirmLabel:string, cancelLabel:string, destructive?:boolean}} opts
 * @returns {Promise<boolean>} 확인=true / 취소·ESC·백·딤=false
 */
import { lockScroll, trapFocus, backGuard } from './_overlay.js';

export function confirmDialog({ title, body, confirmLabel, cancelLabel, destructive = false } = {}) {
  return new Promise((resolve) => {
    const scrim = document.createElement('div');
    scrim.className = 'feedback-scrim feedback-scrim--center';

    const card = document.createElement('div');
    card.className = 'feedback-dialog';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('data-comp-pending', 'feedback-dialog');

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
    confirm.className = 'btn tap feedback-dialog__confirm' + (destructive ? ' feedback-dialog__confirm--destructive' : ' btn--primary');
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
