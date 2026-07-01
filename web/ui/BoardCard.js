/**
 * BoardCard — 케미 보드(S4)의 카드 1장(최고케미·술값·자리·MVP·게임·빌런).
 * 엔진 출력(BoardCard) 소비만. 빌런(villain)은 친한친구 모드 한정(엔진이 보장).
 *
 * @param {object} opts
 * @param {import('../../engine/types.d.ts').BoardCard} [opts.card]
 * @param {string} opts.title  card.<kind> i18n 라벨(t 로 주입 — 하드코딩 금지)
 * @param {(card: object) => void} [opts.onShareTap]  card_share_tap 로깅 seam
 * @returns {HTMLElement}
 */
export function BoardCard({ card, title, onShareTap }) {
  const el = document.createElement('article');
  el.className = 'card board-card';
  el.setAttribute('aria-label', title);
  if (card) {
    el.setAttribute('data-kind', card.kind);
    el.textContent = `${card.emoji || ''} ${title}`.trim();
    if (card.shareable && onShareTap) {
      el.addEventListener('click', () => onShareTap(card));
    }
  } else {
    el.textContent = title;
  }
  return el;
  // B3: 가로 스와이프(.row-scroll), 행동형 line, 공유 버튼(단일 primary).
}
