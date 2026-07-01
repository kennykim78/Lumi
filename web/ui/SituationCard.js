/**
 * SituationCard — 상황 홈(S1)의 진입 카드.
 * 불변 #4: 홈은 기능 메뉴가 아니라 상황(감정)으로 진입.
 *
 * @param {object} opts
 * @param {import('../../engine/types.d.ts').Situation} opts.situation
 * @param {string} opts.label  t() 로 주입된 라벨(하드코딩 금지)
 * @param {string} opts.hint   t() 로 주입된 보조 설명
 * @param {string} [opts.emoji]
 * @param {(situation: string) => void} opts.onSelect  situation_select 로깅 seam
 * @returns {HTMLButtonElement}
 */
export function SituationCard({ situation, label, hint, emoji = '', onSelect }) {
  const el = document.createElement('button');
  el.className = 'card situation-card tap';
  el.type = 'button';
  el.setAttribute('data-situation', situation);
  // 접근성: 라벨은 t() 값. 색만으로 의미 전달 금지(텍스트 동반).
  el.setAttribute('aria-label', label);

  // B4 폴리시: 이모지·라벨·hint 를 구조화(단일 textContent → 3요소).
  // 라우팅·situation_select 계약 불변 — data-situation·aria-label·onSelect(situation) 그대로.
  if (emoji) {
    const ic = document.createElement('span');
    ic.className = 'situation-card__emoji';
    ic.setAttribute('aria-hidden', 'true');
    ic.textContent = emoji;
    el.appendChild(ic);
  }

  const body = document.createElement('span');
  body.className = 'situation-card__body';

  const name = document.createElement('span');
  name.className = 'situation-card__label t-h2';
  name.textContent = label;
  body.appendChild(name);

  if (hint) {
    const sub = document.createElement('span');
    sub.className = 'situation-card__hint t-caption t-muted';
    sub.textContent = hint;
    body.appendChild(sub);
  }

  el.appendChild(body);
  el.addEventListener('click', () => onSelect && onSelect(situation));
  return el;
  // B3/B4: 일러스트·점수 미리보기·"지난 모임" 배지 등 추가 폴리시는 후속 트랙.
}
