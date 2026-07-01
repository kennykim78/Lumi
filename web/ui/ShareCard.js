/**
 * ShareCard — 공유 카드(S5). 세로 9:16·변형 금지 구조(design.md §5 S3).
 * 캡처 대상 컨테이너만 구성. share_tap→캡처, share_complete 로깅은 B3.
 *
 * @param {object} opts
 * @param {import('../../engine/types.d.ts').ChemistryBoard} [opts.board]
 * @param {string} opts.title  t() 라벨
 * @param {string} opts.cta    t('share.cta') — "우리도 해보기"
 * @param {string} [opts.placeholder]
 * @returns {HTMLElement}
 */
export function ShareCard({ board, title, cta, placeholder = '' }) {
  const el = document.createElement('section');
  el.className = 'card share-card';
  el.setAttribute('aria-label', title);
  // 9:16 고정 비율은 B3에서 CSS aspect-ratio로. 여기선 골격만.
  el.textContent = board ? cta : placeholder;
  return el;
  // B3: 로고/최고케미/행동형/게임/[QR cta]. html2canvas 등으로 9:16 캡처.
}
