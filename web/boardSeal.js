import { flag, v2ArtImage, v2ArtRun } from './flags.js';
/**
 * LUMI — 옛 파티 보드 「봉인 카드 14f」 (web glue · 빌드리스 ESM)
 * 정본 = 반입본 `22h`(0430 §4-3 행 8 · R6d · 플래그 `boardSeal`) — 점선 카드 「카드 하나는 안 열었어요 / 다음 모임에서 열려요」 + 「오늘은 여기까지」.
 *
 * 규칙(반입본 그대로): 진행률 · 통계 · 「참여 100%」 0 · **판 전체 대상** — 이름 · 멤버 지목 · 1/N 0(콜백에도 안 넘긴다) ·
 *   안 연 카드 하나를 다음 모임 훅으로 잇는 점선 카드(강조 아님). 22h 에는 모션 규정이 없다 — 14b 박자(web/boardFlip.js)를 걸지 않았다(새 값 0).
 * 22h 의 위 카드(「오늘 모임은 결국 {이름}님 덕분에 완성됐네요」 — 사람 이름 하나로 마침)는 **S-1(0434 §6-1 · SEAL-TOP)** 에서 섰다 —
 *   봉인 카드(판 전체 대상 · 이름 0)와 **다른 카드**다: 긍정 프레임 한정으로 한 사람의 이름을 단다(G-5 가드). 주인은 엔진 순수 함수
 *   `lastCardOwner`(공개된 짝 카드의 서로 다른 상대 수 유일 최댓값 · 동점 · 최댓값 1 이하면 카드째 없음 · 타이브레이크 0)가 정하고,
 *   **호출부(boardView)가 계산 결과(`extra.last`)를 넘긴다** — 이 모듈은 결과를 그릴 뿐 엔진을 부르지 않는다. 이름은 `ctx.last.nameOf` 로 풀어
 *   **마지막 카드 노드(textContent)에만** 쓴다(봉인 면 · 콜백 인자 · 저장분엔 0). 이름을 못 풀면(빈 값) 안 선다 — 지어내지 않는다.
 * 이 모듈은 큐 상태와 넘겨받은 결과만 읽는다 — 엔진 · 시드 · 서버 · 저장 · 시계에 닿지 않는다(저장 · 개봉은 호출부가 준 콜백이 한다).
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
 * @param {{sealed?: boolean, onSeal?: (n: number) => void, onUnseal?: () => void, last?: {nameOf: (id: string) => string}}} [ctx] `sealed` = 이 방이 이미 봉인돼 있다(재진입 복원 — 호출부가 저장된 기록에서 읽어 넘긴다). 카드 메모리만으론 라우트를 나가면 사라진다. `last` = S-1 마지막 카드(없으면 노드째 안 만든다).
 * @returns {{el: HTMLElement, update: (state: {remaining: () => number, openedCount: () => number}, extra?: {last?: {shown: boolean, ownerId: string|null}}) => void, isSealed: () => boolean}}
 */
export function createSealCard(t, ctx = {}) {
  const el = mk('section', 'board-seal');
  /* ★S-1 마지막 카드(컴프 22h 위 카드) — `ctx.last` 가 있을 때만. 봉인 면 위에 선다. 처음엔 숨김 · `update` 가 호출부 계산 결과로 켠다. */
  let lastEl = null;
  let lastTitle = null;
  if (ctx.last && typeof ctx.last.nameOf === 'function') {
    lastEl = mk('div', 'board-seal__last');
    const mascot = mk('span', 'board-seal__last-mascot');
    mascot.setAttribute('aria-hidden', 'true');
    lastTitle = mk('div', 'board-seal__last-title');
    const head = mk('div', 'board-seal__last-head');   // 컴프 22h: 「오늘 모임은 결국 / {이름}님 덕분에 …」 는 한 덩어리(줄 둘)
    head.append(mk('div', 'board-seal__last-kicker', t('board.seal.lastKicker')), lastTitle);
    lastEl.append(mascot, head, mk('div', 'board-seal__last-caption', t('board.seal.lastCaption')));
    lastEl.hidden = true;
    el.append(lastEl);
  }
  const thumb = mk('span', 'board-seal__thumb');
  thumb.setAttribute('aria-hidden', 'true');
  const body = mk('div', 'board-seal__body');
  body.append(mk('div', 'board-seal__title', t('board.seal.title')), mk('div', 'board-seal__caption', t('board.seal.caption')));
  const face = mk('div', 'board-seal__face');
  face.append(thumb, body);
  const done = mk('button', 'board-seal__done tap', t('board.seal.done'));
  done.type = 'button';
  el.append(face, done);
  let artStamp = null;
  if (flag('v2Art')) {
    artStamp = v2ArtImage('stamp-b.webp',150,'v2-art-stamp');
    artStamp.hidden = true; el.appendChild(artStamp);
  }
  el.hidden = true;

  let sealed = ctx.sealed === true;
  if (sealed) done.disabled = true;   // 이미 봉인된 방으로 다시 들어옴 — 다시 못 누른다(헛 봉인 방지)
  done.addEventListener('click', () => {
    if (done.disabled || sealed) return;
    sealed = true;
    done.disabled = true;   // 한 번만 — 눌린 뒤 비활성(새 글자 0)
    if (typeof ctx.onSeal === 'function') ctx.onSeal(1);
    if (artStamp) {
      artStamp.hidden = false;
      v2ArtRun(thumb,thumb,'fadeOut',()=>{ thumb.hidden=true; },{duration:200});
      v2ArtRun(done,artStamp,'stamp',()=>{ artStamp.hidden=true; });
    }
  });

  const update = (state, extra) => {
    const remaining = state.remaining();
    el.hidden = !(remaining === 1 && state.openedCount() >= 1);
    if (lastEl) {
      // 주인이 서고(shown) · 이름을 풀 수 있을 때만. 이름은 textContent 로만 들어간다(마크업 해석 0).
      const res = extra && extra.last;
      const name = res && res.shown === true && res.ownerId != null ? String(ctx.last.nameOf(res.ownerId) || '') : '';
      lastTitle.textContent = name ? t('board.seal.lastTitle', { name }) : '';
      lastEl.hidden = !name;
    }
    // 봉인한 뒤 마지막 카드를 열었다 = 봉인을 거둔다(한 번).
    // ★FX-SEAL(판정 0437 §4-2) 뒤로 **UI 는 여기에 안 닿는다** — 봉인한 순간 큐 판이 「다 연」 상태가 되어 열기를 안 받는다(boardSeal.test SX2 잠금).
    //   함수는 지우지 않았다(판정 그대로) — 봉인 전 시절 기기 메모리(다 연 큐 + 봉인 기록)가 들어오면 이 길이 헛 봉인을 거둔다.
    if (sealed && remaining === 0) {
      sealed = false;
      if (typeof ctx.onUnseal === 'function') ctx.onUnseal();
    }
  };
  return { el, update, isSealed: () => sealed };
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
  body.append(mk('div', 'board-seal__title', t('board.seal.releasedTitle')), mk('p', 't-body board-seal__help', t('board.seal.releasedHelp')));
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
    if (flag('v2Art')) v2ArtRun(el,card,'fade',()=>{},{duration:180});
    if (typeof ctx.onOpen === 'function') ctx.onOpen();
  });
  return { el };
}
