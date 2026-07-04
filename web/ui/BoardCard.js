/**
 * BoardCard — 케미 보드(S4)의 카드 1장(최고케미·술값·자리·MVP·게임·빌런).
 * 엔진 출력(BoardCard) 소비만. 빌런(villain)은 친한친구 모드 한정(엔진이 보장).
 * 불변 #2: 노출 문자열 전부 t() 값 주입(kind 라벨=호출부). 카드 line 은 콘텐츠 팩 산출.
 * design.md §4.3: 둥근 사각형 · 내부 여백 · 미니멀. 가로 스와이프는 .row-scroll(부모).
 *
 * @param {object} opts
 * @param {import('../../engine/types.d.ts').BoardCard} [opts.card]
 * @param {string} opts.title  card.<kind> i18n 라벨(t 로 주입 — 하드코딩 금지)
 * @param {string[]} [opts.reasons]  근거 배지(해소된 t() 문자열 배열 — bestMatch). 없으면 미렌더(하위호환).
 * @param {(card: object) => void} [opts.onShareTap]  card_share_tap 로깅 seam
 * @returns {HTMLElement}
 */
export function BoardCard({ card, title, reasons, onShareTap }) {
  const el = document.createElement('article');
  el.className = 'card board-card';
  el.setAttribute('aria-label', title);

  if (!card) {
    el.textContent = title;
    return el;
  }

  el.setAttribute('data-kind', card.kind);

  // 헤더: 이모지(구조 토큰·국가무관) + kind 라벨(t()).
  const header = document.createElement('div');
  header.className = 'board-card__head';
  const emoji = document.createElement('span');
  emoji.className = 'board-card__emoji';
  emoji.setAttribute('aria-hidden', 'true');
  emoji.textContent = card.emoji || '';
  const label = document.createElement('span');
  label.className = 'board-card__label t-label';
  label.textContent = title;
  header.append(emoji, label);
  el.appendChild(header);

  // 행동형 라인(콘텐츠 팩). 빈 line(팩 404)이면 라인 요소 생략(크래시 0).
  if (card.line) {
    const line = document.createElement('p');
    line.className = 'board-card__line t-body';
    line.textContent = card.line;
    el.appendChild(line);
  }

  // 근거 배지 칩 행(bestMatch). reasons(해소된 문자열 배열) 있을 때만 렌더(하위호환).
  if (Array.isArray(reasons) && reasons.length > 0) {
    const chips = document.createElement('div');
    chips.className = 'board-card__reasons';
    for (const r of reasons) {
      if (!r) continue;
      const chip = document.createElement('span');
      chip.className = 'today-card__lucky-chip t-label';
      chip.textContent = r;
      chips.appendChild(chip);
    }
    if (chips.childElementCount > 0) el.appendChild(chips);
  }

  // 공유 탭 seam(card_share_tap). 카드 자체 클릭으로 이 카드 공유 진입.
  if (card.shareable && typeof onShareTap === 'function') {
    el.classList.add('board-card--tappable', 'tap');
    el.setAttribute('role', 'button');
    el.tabIndex = 0;
    const fire = () => onShareTap(card);
    el.addEventListener('click', fire);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        fire();
      }
    });
  }

  return el;
}
