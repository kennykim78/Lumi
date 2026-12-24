import { flag, v2ArtRun } from './flags.js';
/**
 * LUMI — 옛 파티 보드 「3막 · 프로그레스 · Secret Queue · 게이트」 (web glue · 빌드리스 ESM)
 * 정본 = live 컴프 `14a`(0429 §4 행 8 · 0415 §2-1 잠금). 플래그 `boardQueue`(기본 꺼짐 · 호출부가 labels.queue 를 넣을 때만 선다).
 *
 * ★이 모듈이 **하지 않는 것**(전부 잠금 — `web/boardQueue.test.js`):
 *   · 보드 계산에 닿지 않는다 — 큐 상태(열린 개수 · 뒤집은 순서 · 게이트 선택)는 **그 기기 로컬 메모리**다.
 *     엔진 · 시드 · memo 키 · 서버를 import 하지 않는다(렌즈 선택 = 헌법 제5조-b 첫 행 「순서 · 어느 층을 지금 여나」).
 *   · 요청 0 · 저장 0 — 새로고침하면 처음부터 다시 덮인다(세션 상태).
 *   · 예측(동결 G-2) 0 — 컴프 14a 에 그림이 없다(0415 E1). 이름 칩 · 1/N 지목 0.
 *   · 새 정책 0 — 게이트 = 이미 있는 장치(방 플래그 `closeFriends` + 개인 거부 `lumi:spicyOptOut`)가 만든 `villain` 카드를 가린다.
 *     그 두 값은 `computeBoard` 가 이미 해소해 카드 유무로 도착하므로 여기서 다시 읽지 않는다.
 *     「오늘은 넘길게요」 = 이 화면에서만 그 카드를 가린다(`spicyOptOut` 을 쓰지 않는다 — 전역 설정은 설정 화면 소관).
 *
 * 노출 문자열 전부 `t()`(BoardView 가 주입) — 하드코딩 0.
 * @module web/boardQueue
 */

/** 게이트가 가리는 카드 kind(엔진 카드에 tone 이 없어 kind 로만 가른다 — 미션 카드의 spicy 템플릿은 못 가른다). */
export const QUEUE_SPICY_KIND = 'villain';

/** 게이트 선택값. */
export const QUEUE_GATE_CHOICES = Object.freeze(['accepted', 'skipped']);

/**
 * ★D-B1(0430 · FX-B) — 라우트 재진입(`#/board` → `#/share` → `#/board`)이 BoardView 를 새로 만들어도 큐 진행이 이어지게 하는 **기기 메모리**.
 *   모듈 범위 `Map`(키 = 방 id + 보드 시드). ⛔ 브라우저 저장소 쓰기 0 — 새로고침하면 처음부터 다시 덮인다(**알려진 한계**).
 *   보드 · 시드 · 서버에 닿지 않는다(여기 담기는 건 열린 카드 id 와 게이트 선택뿐 · 이름 0).
 */
const queueMemory = new Map();
export function _resetQueueMemoryForTest() { queueMemory.clear(); }
/** 키 = 방 id + 보드 시드. 어느 하나라도 없으면 null(추측으로 안 채운다 = 복원 없음). */
export function queueMemoryKey(board) {
  if (!board || board.roomId == null || !Number.isInteger(board.seed)) return null;
  return `${board.roomId}:${board.seed}`;
}
export function recallQueue(key) { return key == null ? undefined : queueMemory.get(key); }
export function rememberQueue(key, state) { if (key != null) queueMemory.set(key, state.snapshot()); }

/**
 * 큐 상태기계(순수 · DOM 0).
 * @param {{id: string, spicy: boolean}[]} items 덮을 카드(열리는 순서 = 배열 순서)
 * @param {{opened: string[], gate: string}} [restored] 라우트 재진입 복원값(모르는 id · 모르는 게이트는 버린다)
 */
export function createQueueState(items, restored) {
  const list = items.map((i) => ({ id: i.id, spicy: i.spicy === true }));
  const opened = new Set();
  let gate = list.some((i) => i.spicy) ? 'undecided' : 'none';
  if (restored) {
    for (const id of restored.opened || []) if (list.some((i) => i.id === id)) opened.add(id);
    if (gate !== 'none' && (QUEUE_GATE_CHOICES.includes(restored.gate))) gate = restored.gate;
  }
  let picks = Number.isInteger(restored?.picks) ? restored.picks : 0;   // cards a person picked (turn order)
  const live = () => list.filter((i) => !(i.spicy && gate === 'skipped'));
  const state = {
    get gate() { return gate; },
    snapshot: () => ({ opened: [...opened], gate, ...(picks ? { picks } : {}) }),
    /** Live cards in list order, for the face-down grid. */
    cards: () => live().map((i) => ({ id: i.id, opened: opened.has(i.id) })),
    picks: () => picks,
    /** Opens the picked card. */
    open(id) {
      if (!state.canOpen() || opened.has(id) || !live().some((i) => i.id === id)) return null;
      opened.add(id);
      picks += 1;
      return id;
    },
    /** 복원된 열린 카드 id(살아 있는 것만). */
    openedIds: () => live().filter((i) => opened.has(i.id)).map((i) => i.id),
    pick(choice) {
      if (gate === 'none') throw new Error('queue gate: no spicy card — nothing to choose');
      if (!QUEUE_GATE_CHOICES.includes(choice)) throw new Error(`queue gate: unknown choice "${choice}"`);
      gate = choice;
    },
    total: () => live().length,
    openedCount: () => live().filter((i) => opened.has(i.id)).length,
    remaining: () => state.total() - state.openedCount(),
    /** 막: 2 = 카드 열기(모이기는 보드가 서기 전에 끝났다) · 3 = 마무리(다 열었다). */
    act: () => (state.remaining() === 0 ? 3 : 2),
    canOpen: () => gate !== 'undecided' && state.remaining() > 0,
    openNext() {
      if (!state.canOpen()) return null;
      const next = live().find((i) => !opened.has(i.id));
      opened.add(next.id);
      return next.id;
    },
    isShown: (id) => opened.has(id) && live().some((i) => i.id === id),
  };
  return state;
}

const mk = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
};

/**
 * 큐 패널(막 프로그레스 · 덮인 더미 · 게이트 · 하나 열기 · 남은 개수). 상태가 바뀌면 `update()`.
 * @param {(key: string, vars?: object) => string} t
 * @param {ReturnType<typeof createQueueState>} state
 * @param {{memberCount: number, names?: string[], onChange: () => void, isClosed?: () => boolean}} ctx `names` (members in join order) turns the one-open button
 *   into face-down cards that the next person picks from (approved P5 page, part 2). `isClosed` = 이 판이 봉인됐다(★FX-SEAL · 판정 0437 §4-2) —
 *   참이면 남은 카드가 있어도 **이미 있는 「다 연」 상태**(3단계 마무리 · 열기 단추 숨김+비활성 · 남은 수 숨김 · 채움 끝)로 그리고 열기를 받지 않는다.
 *   새 글자 · 새 클래스 0(act 3 의 기존 모습 그대로). 없으면 예전 그대로.
 * @returns {{el: HTMLElement, update: () => void}}
 */
export function createQueuePanel(t, state, ctx) {
  const el = mk('section', 'board-queue');

  const top = mk('div', 'board-queue__top');
  const head = mk('span', 'board-queue__head t-caption', t('board.queue.head', { count: ctx.memberCount }));
  const step = mk('span', 'board-queue__step t-caption');
  top.append(head, step);
  el.appendChild(top);

  const acts = mk('div', 'board-queue__acts');
  const actKeys = [
    ['gather', t('board.queue.act.gather')],
    ['open', t('board.queue.act.open')],
    ['wrap', t('board.queue.act.wrap')],
  ];
  const actEls = actKeys.map(([key, label]) => {
    const a = mk('div', 'board-queue__act');
    a.dataset.act = key;
    const bar = mk('div', 'board-queue__bar');
    bar.appendChild(mk('div', 'board-queue__fill'));
    a.append(bar, mk('div', 'board-queue__act-label t-caption', label));
    acts.appendChild(a);
    return a;
  });
  el.appendChild(acts);

  const stack = mk('div', 'board-queue__stack');
  const badge = mk('span', 'board-queue__badge num');
  badge.setAttribute('aria-hidden', 'true');
  const stackText = mk('div', 'board-queue__stack-text');
  const title = mk('p', 'board-queue__title t-h2');
  const names = ctx.names?.length ? ctx.names : null;
  if (names) el.setAttribute('data-picks', '');
  const hint = mk('p', 'board-queue__hint t-caption t-muted', t(names ? 'board.pick.hint' : 'board.queue.hint'));
  stackText.append(title, hint);
  stack.append(badge, stackText);
  el.appendChild(stack);

  let skipBtn = null;
  let acceptBtn = null;
  if (state.gate !== 'none') {
    const gate = mk('div', 'board-queue__gate');
    gate.appendChild(mk('p', 'board-queue__gate-title t-label', t('board.queue.gate.title')));
    gate.appendChild(mk('p', 'board-queue__gate-body t-caption t-muted', t('board.queue.gate.body')));
    const row = mk('div', 'board-queue__gate-row');
    const gateBtn = (cls, text, choice) => {
      const b = mk('button', `btn btn--ghost tap board-queue__gate-btn ${cls}`, text);
      b.type = 'button';
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => {
        state.pick(choice); ctx.onChange();
        if (flag('v2Art')) v2ArtRun(openBtn,openBtn,'fade');
      });
      return b;
    };
    skipBtn = gateBtn('board-queue__gate-skip', t('board.queue.gate.skip'), 'skipped');
    acceptBtn = gateBtn('board-queue__gate-accept', t('board.queue.gate.accept'), 'accepted');
    row.append(skipBtn, acceptBtn);
    gate.append(row);
    el.appendChild(gate);
  }

  const closed = () => typeof ctx.isClosed === 'function' && ctx.isClosed() === true;
  let openBtn = null;
  let turn = null;
  let backs = null;
  const backById = new Map();
  if (names) {
    openBtn = mk('div', 'board-queue__pick');   // takes the place of the one-open button
    turn = mk('p', 'board-queue__turn');
    turn.setAttribute('aria-live', 'polite');
    backs = mk('div', 'board-queue__backs');
    openBtn.append(turn, backs);
  } else {
    openBtn = mk('button', 'btn btn--primary btn--block tap board-queue__open', t('board.queue.openOne'));
    openBtn.type = 'button';
    openBtn.addEventListener('click', () => { if (closed()) return; if (state.openNext() != null) ctx.onChange(); });
  }
  el.appendChild(openBtn);
  const backFor = (id) => {
    let b = backById.get(id);
    if (b) return b;
    b = mk('button', 'board-queue__back');
    b.type = 'button';
    b.setAttribute('data-back-id', id);
    const img = mk('img', '');
    img.setAttribute('alt', '');
    img.setAttribute('src', new URL('../public/assets/v2-art/card-b.svg?v=20261216a', import.meta.url).href);
    b.appendChild(img);
    b.addEventListener('click', () => {
      if (closed() || state.open(id) == null) return;
      ctx.onChange();
      [...backById.values()].find((x) => !x.disabled)?.focus?.({ preventScroll: true });
    });
    backById.set(id, b);
    return b;
  };
  const drawBacks = (isClosed) => {
    const picks = state.picks();
    turn.textContent = picks === names.length
      ? t('board.pick.turnAgain', { name: names[0] })
      : t('board.pick.turn', { name: names[picks % names.length] });
    backs.replaceChildren(...state.cards().map(({ id, opened }, i) => {
      const b = backFor(id);
      b.setAttribute('aria-label', t('board.pick.back', { i: i + 1 }));
      if (opened) b.setAttribute('data-opened', ''); else b.removeAttribute('data-opened');
      b.disabled = opened || isClosed || !state.canOpen();
      return b;
    }));
  };
  const remaining = mk('p', 'board-queue__remaining t-caption t-faint');
  remaining.setAttribute('aria-live', 'polite');
  el.appendChild(remaining);

  const update = () => {
    const isClosed = closed();
    const act = isClosed ? 3 : state.act();
    const total = state.total();
    step.textContent = t('board.queue.step', { n: act });
    actEls.forEach((a, i) => {
      const mode = i + 1 < act ? 'done' : i + 1 === act ? 'current' : 'todo';
      a.className = `board-queue__act board-queue__act--${mode}`;
    });
    // 「카드 열기」 막의 채움 = 열린 비율(막대만 · 숫자 % 글자 0).
    const ratio = isClosed || total === 0 ? 1 : state.openedCount() / total;
    actEls[1].style.setProperty('--board-queue-fill', `${Math.round(ratio * 100)}%`);
    badge.textContent = String(state.remaining());
    title.textContent = t(names ? 'board.pick.title' : 'board.queue.title', { count: total });
    remaining.textContent = t('board.queue.remaining', { count: state.remaining() });
    stack.hidden = act === 3;
    openBtn.hidden = act === 3;
    remaining.hidden = act === 3;
    if (names) drawBacks(isClosed);
    else openBtn.disabled = isClosed || !state.canOpen();
    if (skipBtn) {
      skipBtn.setAttribute('aria-pressed', String(state.gate === 'skipped'));
      acceptBtn.setAttribute('aria-pressed', String(state.gate === 'accepted'));
    }
  };
  update();
  return { el, update };
}
