/**
 * LUMI — 옛 파티 보드 「봉인 카드 14f」 (web glue · 빌드리스 ESM)
 * 정본 = 반입본 `22h`(0430 §4-3 행 8 · R6d · 플래그 `boardSeal`) — 점선 카드 「카드 하나는 안 열었어요 / 다음 모임에서 열려요」 + 「오늘은 여기까지」.
 *
 * 규칙(반입본 그대로): 진행률 · 통계 · 「참여 100%」 0 · **판 전체 대상** — 이름 · 멤버 지목 · 1/N 0(콜백에도 안 넘긴다) ·
 *   안 연 카드 하나를 다음 모임 훅으로 잇는 점선 카드(강조 아님). 22h 에는 모션 규정이 없다 — 14b 박자(web/boardFlip.js)를 걸지 않았다(새 값 0).
 * 22h 의 위 카드(「… 덕분에 완성됐네요」 — 사람 이름 하나로 마침)는 **한 사람을 지목**하므로 만들지 않았다.
 * 이 모듈은 큐 상태만 읽는다 — 엔진 · 시드 · 서버 · 저장 · 시계에 닿지 않는다(저장 · 개봉은 호출부가 준 콜백이 한다).
 *
 * @module web/boardSeal
 */

const mk = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
};

/**
 * 봉인 카드 + 「오늘은 여기까지」. 서는 때 = 열린 카드가 1장 이상이고 안 연 카드가 정확히 1장(컴프 글자가 「하나」 — 다른 수의 글자는 없다).
 * @param {(key: string, vars?: object) => string} t
 * @param {{sealed?: boolean, onSeal?: (n: number) => void, onUnseal?: () => void}} [ctx] `sealed` = 이 방이 이미 봉인돼 있다(재진입 복원 — 호출부가 저장된 기록에서 읽어 넘긴다). 카드 메모리만으론 라우트를 나가면 사라진다.
 * @returns {{el: HTMLElement, update: (state: {remaining: () => number, openedCount: () => number}) => void}}
 */
export function createSealCard(t, ctx = {}) {
  const el = mk('section', 'board-seal');
  const thumb = mk('span', 'board-seal__thumb');
  thumb.setAttribute('aria-hidden', 'true');
  const body = mk('div', 'board-seal__body');
  body.append(mk('div', 'board-seal__title', t('board.seal.title')), mk('div', 'board-seal__caption', t('board.seal.caption')));
  const face = mk('div', 'board-seal__face');
  face.append(thumb, body);
  const done = mk('button', 'board-seal__done tap', t('board.seal.done'));
  done.type = 'button';
  el.append(face, done);
  el.hidden = true;

  let sealed = ctx.sealed === true;
  if (sealed) done.disabled = true;   // 이미 봉인된 방으로 다시 들어옴 — 다시 못 누른다(헛 봉인 방지)
  done.addEventListener('click', () => {
    if (done.disabled || sealed) return;
    sealed = true;
    done.disabled = true;   // 한 번만 — 눌린 뒤 비활성(새 글자 0)
    if (typeof ctx.onSeal === 'function') ctx.onSeal(1);
  });

  const update = (state) => {
    const remaining = state.remaining();
    el.hidden = !(remaining === 1 && state.openedCount() >= 1);
    // 봉인한 뒤 마지막 카드를 열었다 = 봉인을 거둔다(한 번).
    if (sealed && remaining === 0) {
      sealed = false;
      if (typeof ctx.onUnseal === 'function') ctx.onUnseal();
    }
  };
  return { el, update };
}

/**
 * ★DS-1(2/4 · 0432 ⑤) 개봉 둘 상태 — 반입본 RC36-Z r3 `22h` 의 `unopened` · `opened`. 플래그 `boardSeal` 아래서만 호출부가 부른다.
 *   안 연 상태 = 점선 틀(위 `.board-seal__face` 재사용 · 새 색 0) + 제목 「지난 모임에서 안 연 카드가 있어요」(「봉인」 낱말 0) + 「지금 열어 보기」.
 *   연 뒤 = 틀 · 버튼이 숨고 **호출부가 준 카드 노드**가 선다(글자는 그 카드 그대로 — 이 모듈은 새 글을 안 만든다) · 포커스가 카드로(컴프 `tabindex=-1`).
 *   `onOpen` 은 정확히 1번 — 호출부가 그 방 봉인을 거둔다(`history.unseal` · 새 저장 필드 0). 이름 · 멤버 지목 0.
 * @param {(key: string, vars?: object) => string} t
 * @param {{card: HTMLElement, onOpen?: () => void}} ctx `card` = 이미 그려 둔 카드 노드(호출부 소유)
 * @returns {{el: HTMLElement}}
 */
export function createReleasedSeal(t, ctx) {
  const el = mk('section', 'board-seal board-seal--released');
  const thumb = mk('span', 'board-seal__thumb');
  thumb.setAttribute('aria-hidden', 'true');
  const body = mk('div', 'board-seal__body');
  body.append(mk('div', 'board-seal__title', t('board.seal.releasedTitle')));
  const face = mk('div', 'board-seal__face');
  face.append(thumb, body);
  const open = mk('button', 'board-seal__release tap', t('board.seal.releasedOpen'));
  open.type = 'button';
  const card = ctx.card;
  card.className = `${card.className} board-seal__released-card`;
  card.hidden = true;
  el.append(face, open, card);
  let done = false;
  open.addEventListener('click', () => {
    if (done) return;
    done = true;
    face.hidden = true;
    open.hidden = true;
    card.hidden = false;
    card.tabIndex = -1;
    card.focus();
    if (typeof ctx.onOpen === 'function') ctx.onOpen();
  });
  return { el };
}
