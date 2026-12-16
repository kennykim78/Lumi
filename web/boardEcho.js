import { flag, v2ArtRun } from './flags.js';
/**
 * LUMI — 옛 파티 보드 「Echo 캡션」 (web glue · 빌드리스 ESM)
 * 정본 = live 컴프 `14c` + 반입본 `22b`(0429 §4 행 10 · 같은 플래그 `boardQueue` — 큐가 설 때만 불린다).
 *
 * 규칙(반입본 그대로): 카드 공개 3~5 초 뒤 카드 밖 여백에 **뮤트 한 줄**이 조용히 뜬다 · 모달 · 딤 · 답 요구 0 ·
 *   **판마다 1 개 · 반복 0** · 탭하면 사라진다 · 다음 카드를 열면 자동으로 사라진다(떠 있든 뜨기 전이든).
 *   문장 풀 = 반입본 22b 의 셋(풀 밖 글자 0 · 「맞지?」 0).
 *
 * ★풀 선택 · 지연은 **기존 보드 시드(`board.seed` = 엔진의 hashSeed('board:' + roomId))의 순수 함수**다 — 새 시드 축 · 난수 · 시계 0.
 *   (판 = 방. 같은 방이면 같은 문장 · 같은 지연 → 호스트 · 게스트가 같은 한 줄을 본다.)
 * 이 모듈은 보드 · 서버 · 저장에 닿지 않는다 · 「판마다 1」 표시는 이 페이지 세션의 메모리뿐이다(새로고침하면 처음부터).
 *
 * @module web/boardEcho
 */

/** 문장 풀 키(반입본 22b 의 셋). 글자는 i18n. */
const POOL = Object.freeze({ a: 'board.echo.pool.1', b: 'board.echo.pool.2', c: 'board.echo.pool.3' });   // 키를 리터럴 쌍으로 둔다(미사용 키 감사가 읽는 꼴)
export const ECHO_POOL_KEYS = Object.freeze([POOL.a, POOL.b, POOL.c]);

/**
 * 시드 → 문장 키 · 지연(ms). 순수 · 시드 하나만 본다. 지연은 3000 · 4000 · 5000(반입본 「3~5초」).
 * ★모르면 터진다 — 시드가 없으면 추측으로 채우지 않는다.
 * @param {number} seed board.seed
 * @returns {{key: string, delayMs: number}}
 */
export function pickEcho(seed) {
  if (!Number.isInteger(seed) || seed < 0) throw new Error(`echo: board seed must be a non-negative integer, got ${seed}`);
  const n = ECHO_POOL_KEYS.length;
  return { key: ECHO_POOL_KEYS[seed % n], delayMs: 3000 + (Math.floor(seed / n) % 3) * 1000 };
}

/** 이미 한 번 뜬 판(roomId). 세션 메모리 — 「판마다 1 · 반복 0」. */
const shownRooms = new Set();
export function _resetEchoForTest() { shownRooms.clear(); }

const mk = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
};

/**
 * Echo 한 줄. 처음엔 숨김 · `onReveal()`(카드가 열릴 때마다)이 지연 타이머를 건다.
 * @param {(key: string, vars?: object) => string} t
 * @param {{roomId: string, seed: number}} board
 * @param {{schedule?: (fn: () => void, ms: number) => any, cancel?: (h: any) => void}} [ctx] 시험이 주입
 * @returns {{el: HTMLElement, onReveal: () => void, dispose: () => void}}
 */
export function createEcho(t, board, ctx = {}) {
  const schedule = ctx.schedule || ((fn, ms) => setTimeout(fn, ms));
  const cancel = ctx.cancel || ((h) => clearTimeout(h));
  const pick = pickEcho(board.seed);
  const roomId = board.roomId;

  // 답을 요구하지 않는다 — 입력 요소 0 · 버튼 하나(탭 = 사라짐). 터치 ≥ 48px(.tap).
  const el = mk('button', 'board-echo tap');
  el.type = 'button';
  el.hidden = true;
  const dot = mk('span', 'board-echo__dot');
  dot.setAttribute('aria-hidden', 'true');
  el.append(dot, mk('span', 'board-echo__text', t(pick.key)), mk('span', 'board-echo__hint', t('board.echo.hint')));
  el.addEventListener('click', () => {
    if (flag('v2Art')) v2ArtRun(el,el,'fadeOut',()=>{ el.hidden=true; },{duration:120});
    else el.hidden = true;
  });

  let handle = null;
  const onReveal = () => {
    if (handle != null) { cancel(handle); handle = null; }
    el.hidden = true;                                   // 다음 카드를 열면 자동 소멸
    if (shownRooms.has(roomId)) return;                 // 판마다 1 · 반복 0
    handle = schedule(() => {
      handle = null;
      /* ★D-B2(0430): 라우트를 떠나 **붙어 있지 않은 노드**에서 발화하면 아무도 못 본다 — 「판마다 1」을 소진하지 않는다(돌아오면 다시 건다).
       *   `isConnected === false` 만 막는다(없는 환경 · 대역은 붙은 것으로 본다). */
      if (el.isConnected === false) return;
      shownRooms.add(roomId);
      el.hidden = false;
    }, pick.delayMs);
  };
  /** 라우트 이탈 정리 — 걸린 타이머를 끊는다(소진 표시 0). */
  const dispose = () => { if (handle != null) { cancel(handle); handle = null; } };
  return { el, onReveal, dispose };
}
