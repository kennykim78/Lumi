/**
 * LUMI — **보드 면**(n인)이 쓰는 팩 키 지도 + 09장 §4 순위 규칙 (판정 `0282` §3 뼈대)
 *
 * ★**걸음 셋 = 렌즈 셋**(09장 §1 「3 질문(렌즈)」). 질문과 슬롯이 나란히 선다:
 *   | 렌즈 | 질문 | 슬롯 | 09장 §4 규칙 |
 *   |---|---|---|---|
 *   | 1 | `{q1}`·board | `{boardPair}` | 「오늘 가장 먼저 움직이는 관계」 |
 *   | 2 | `{q2}`·board | `{boardRole}` | 「이 사람의 역할」(주는 쪽·받는 쪽) |
 *   | 3 | `{q3}`·board | `{boardWatch}` | 「주의할 조합」(있다·없다) |
 *
 * ★**액션 무관**(09장 §1) — 보드는 관계판이라 사람이 무엇을 눌러서 값이 바뀌지 않는다.
 *
 * ⛔**이 지도가 안 정하는 것**(규칙이 없는 자리 — `web/skeletonTemp.js` 가 센다):
 *   · 렌즈의 `{signal}`·`{interp}` **밴드** — 여는 층이 「쌍 n(n−1)/2 의 `directional`·`current`」라
 *     **어느 쌍의 어느 방향**이 그 걸음의 밴드인지 장이 안 골랐다.
 *   · 1위 쌍 **후보가 없을 때**(두 방향이 둘 다 0 이상인 쌍이 하나도 없을 때) — 장이 안 적었다.
 *   · 역할 합이 **정확히 0** 일 때 — 「주는 쪽」도 「받는 쪽」도 아니다.
 * @module web/v2BoardKeys
 */

/** 렌즈 셋 — 차례가 09장 §1·§4 차례다. */
export const BOARD_LENSES = Object.freeze(['pair', 'role', 'watch']);

/** favor 밴드 다섯 — 좋은 쪽부터(`engine/yongshin.js FAVOR_BANDS` 차례). */
export const BOARD_BANDS = Object.freeze(['good', 'smooth', 'neutral', 'caution', 'hard']);

const Q_FAMILY = 'step.q1-q2-q3';
const B_FAMILY = 'step.boardPair-boardRole-boardWatch';
const SI_FAMILY = 'step.signal-interp';

/** 렌즈마다의 질문 — ⛔`today` 칸이 아니라 **board** 칸이다(09장 §2 갈래 6 = 걸음 3 × 면 2). */
export const Q_BOARD = Object.freeze({
  pair: `${Q_FAMILY}.2`, role: `${Q_FAMILY}.4`, watch: `${Q_FAMILY}.6`,
});

/** 렌즈 1 — 오늘 먼저 볼 사이 하나. */
export const BOARD_PAIR = `${B_FAMILY}.1`;
/** 렌즈 2 — 내 역할 둘. */
export const BOARD_ROLE = Object.freeze({ give: `${B_FAMILY}.2`, receive: `${B_FAMILY}.3` });
/** 렌즈 3 — 챙길 사이가 있나 둘. */
export const BOARD_WATCH = Object.freeze({ yes: `${B_FAMILY}.4`, no: `${B_FAMILY}.5` });

/**
 * ★★**후보 0 인 날의 렌즈 ①**(2026-09-22 · 09장 §4 꼬리 · `0286` §1-ⓒ · `0285 §A-4ⓒ` 가 물었다).
 *
 * 「주의할 조합」과 **같은 꼴**로 **「없다」를 말한다** — 감독이 문구를 승인했고 팩에 앉혔다
 * (`content/ko/_v2/board.json` · ⛔이 한 문장이 이 회차에 허용된 새 문구 둘 중 하나다).
 * ⚠️그 날 `{signal}`·`{interp}` 는 렌즈 ① 에 **서지 않는다**(규약 7) · 렌즈 ② 도 없다(고를 쌍이 없다).
 */
export const BOARD_PACK = 'board';
export const BOARD_PAIR_NONE = 'board.pairNone';

function byBand(start) {
  const out = {};
  BOARD_BANDS.forEach((band, i) => { out[band] = `${SI_FAMILY}.${start + i}`; });
  return Object.freeze(out);
}

/** 렌즈 × 밴드 → `{signal}`(재료표 「보드 렌즈 1·2·3」 차례). */
export const BOARD_SIGNAL = Object.freeze({ pair: byBand(33), role: byBand(38), watch: byBand(43) });
/** 렌즈 × 밴드 → `{interp}`. */
export const BOARD_INTERP = Object.freeze({ pair: byBand(80), role: byBand(85), watch: byBand(90) });

/* ══ 09장 §4 순위 규칙 — ⛔값으로 적힌 그대로 옮긴다(난수 0 · 결정론) ═════════ */

/**
 * ★**오늘 가장 먼저 움직이는 관계**(09장 §4 첫 문장).
 *
 * 「`current.a.value + current.b.value` 가 **가장 크고** `directional` 두 방향이 **둘 다 0 이상**인 쌍 ·
 *  동점이면 `natal.aToB + bToA` 큰 쌍 · 그래도 동점이면 **구성원 입력 순**」
 *
 * @param {Array<{i:number, j:number, relation:object}>} pairs 입력 순서대로의 쌍
 * @returns {{pair:object|null, why:string}} 후보가 없으면 `pair: null`(⛔지어내지 않는다)
 */
export function topPair(pairs) {
  const ok = pairs.filter((p) => {
    const d = p.relation.directional;
    return d.aToB && d.bToA && d.aToB.value >= 0 && d.bToA.value >= 0;
  });
  if (ok.length === 0) return { pair: null, why: 'no pair has both directions at or above zero (09 §4 is silent)' };
  const currentSum = (p) => sumOf(p.relation.current.a) + sumOf(p.relation.current.b);
  const natalSum = (p) => (p.relation.natal.aToB ? p.relation.natal.aToB.count : 0)
    + (p.relation.natal.bToA ? p.relation.natal.bToA.count : 0);
  /* ⛔정렬로 뒤집지 않는다 — **앞에서부터** 이기는 것만 갈아 끼우면 「동점이면 입력 순」이 공짜로 선다. */
  let best = ok[0];
  for (const p of ok.slice(1)) {
    const c = currentSum(p) - currentSum(best);
    if (c > 0 || (c === 0 && natalSum(p) > natalSum(best))) best = p;
  }
  return { pair: best, why: 'max current sum, then natal sum, then input order' };
}

function sumOf(favor) { return favor ? favor.value : 0; }

/**
 * ★★**이 사람의 역할 — 한 쌍으로 좁혔다**(09장 §4 꼬리 · `0284 §1-ⓖ` · `0283 감독칸결함:`).
 *
 * 앞 판은 장의 첫 문장대로 **「낀 쌍들의 합」**(쌍을 가로지르는 합)이었다. 그런데 팩 글자는
 * 「**이 사이**에서는 내가 주는/받는 쪽이에요」로 **한 쌍**을 말한다 ⇒ ★**글자가 맞고 규칙이 좁혀졌다.**
 *
 * > 역할 = **렌즈 ① 이 고른 그 쌍**에서 `sign(directional.aToB.value − directional.bToA.value)`
 * >   **+ → 주는 쪽 · − → 받는 쪽** · A = **입력 순 앞자리**.
 *
 * ⚠️★**정확히 0 이면 역할 문장이 서지 않는다**(⛔한쪽으로 기울이지 않는다 · 규약 7) ·
 *   ★**1위 쌍이 없으면 렌즈 ② 도 없다**(고를 쌍이 없으므로).
 * ⛔쌍을 가로지르는 합은 **쓰지 않는다**(등재만 — 다시 쓰려면 글자부터).
 *
 * @param {{relation:object}|null} pair 렌즈 ① 이 고른 쌍
 * @returns {{role:'give'|'receive'|null, value:number|null}}
 */
export function roleOf(pair) {
  if (!pair) return { role: null, value: null };     // 1위 쌍이 없다 ⇒ 렌즈 ② 도 없다
  const d = pair.relation.directional;
  if (!d.aToB || !d.bToA) return { role: null, value: null };
  const value = d.aToB.value - d.bToA.value;
  if (value > 0) return { role: 'give', value };
  if (value < 0) return { role: 'receive', value };
  return { role: null, value };                      // 0 ⇒ 문장이 서지 않는다
}

/**
 * ★**주의할 조합**(09장 §4 셋째 문장) — 「`directional` 두 방향이 **둘 다 음수**인 쌍 ·
 * 없으면 **「없다」를 말한다**」. ⇒ 빈 자리를 **말로** 채우는 것이 규칙이다(빈 카드가 아니다).
 */
export function watchPairs(pairs) {
  return pairs.filter((p) => {
    const d = p.relation.directional;
    return d.aToB && d.bToA && d.aToB.value < 0 && d.bToA.value < 0;
  });
}
