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
/**
 * ★★**차 0 인 날의 렌즈 ②**(2026-09-28 · `0311 §5` 4 · 컴프 7g ⑥ · 팩 `0304` ③-가 신설) —
 * 「없음」이 아니라 **「기울지 않았다」는 사실**을 말한다. ⚠️그 날 `{signal}`·`{interp}` 는 여전히 안 선다(규약 7).
 * ⛔`boardLensTexts` 의 `body` 는 그대로 `null` 이다(역할이 **안 선다**는 값) — 이 문장은 **결과 카드**만 든다.
 */
export const BOARD_ROLE_EVEN = 'board.roleEven';
/**
 * ★★**윤달 「몰라요」 나의 렌즈 ②**(2026-11-02 · 판정 `0393 §2-4` C (135) · `0394 §3-3` BD 행 · 감독 확정 글자) —
 * 내가 두 후보(합친 트레이스)면 나를 낀 쌍의 나 쪽 방향이 `null` 이라 역할이 **안 선다**.
 * ⚠️그것은 「차 0」이 아니다 — 「기울지 않았다」를 세우면 사실이 아닌 말이 된다 ⇒ `7g` ⑥ 같은 자리에 **사유 문장으로 갈음**.
 * ⛔`{signal}`·`{interp}` 는 안 선다(규약 7) · vi 팩은 없다(`content/vi/_v2/` 0 · vi 초안은 판정서에 · B8 현지 검수).
 */
export const BOARD_ROLE_LEAP_UNKNOWN = 'board.roleLeapUnknown';

function byBand(start) {
  const out = {};
  BOARD_BANDS.forEach((band, i) => { out[band] = `${SI_FAMILY}.${start + i}`; });
  return Object.freeze(out);
}

/* ★★**자리가 당겨졌다**(2026-09-22 · `0288` 마이그레이션 · ⛔글자는 그대로):
   09장이 궁합 ① 끌림의 `{signal}` 다섯 · `{interp}` 다섯을 내리자 같은 식구의 뒤 자리가 밀려 왔다.
   `{signal}` 33·38·43 → 28·33·38(`0288`) ·
   `{interp}` 80·85·90 → 70·75·80(`0288`).
   ★★**둘째로 당겨졌다**(2026-10-01 · `0332` — 궁합 ②③④ 의 `{signal}` 15 칸이 화면에서 내려가며
   같은 식구의 뒤 자리가 **열다섯 칸 더** 밀려 왔다 · 보드는 걷힘 당사자가 아니다 — 자리만 옮겨 왔다):
   `{signal}` 28·33·38 → **13·18·23**(앞에서 열다섯이 더 빠졌다) ·
   `{interp}` 70·75·80 → **55·60·65**(앞에서 열다섯이 더 빠졌다). */
/** 렌즈 × 밴드 → `{signal}`(재료표 「보드 렌즈 1·2·3」 차례). */
export const BOARD_SIGNAL = Object.freeze({ pair: byBand(13), role: byBand(18), watch: byBand(23) });
/** 렌즈 × 밴드 → `{interp}`. */
export const BOARD_INTERP = Object.freeze({ pair: byBand(55), role: byBand(60), watch: byBand(65) });

/**
 * ★★**렌즈마다의 밴드를 **어느 값에서** 집나**(2026-09-23 · 09장 §2-e · `0295 §2` · 이 장의 빈칸이었다).
 *
 * > 렌즈 ① = **1위 쌍 `current` 의 입력 순 앞자리 쪽** · 렌즈 ② = **내가 낀 쌍의 「나 → 상대」 `directional`** ·
 * > 렌즈 ③ = **주의 쌍의 두 `directional` 중 낮은 쪽**.
 * > 그 렌즈가 **안 서면**(후보 0 · 차 0 · 주의 쌍 없음) `{signal}`·`{interp}` 도 **안 선다**(규약 7).
 *
 * ⚠️★**장이 안 고른 한 자리 — 주의 쌍이 여럿일 때**(⛔지어내지 않고 **읽은 대로 적는다**):
 *   장은 「주의 쌍」을 **홑으로** 쓴다. 쌍이 둘 이상인 날 어느 쌍인지는 안 적혀 있다.
 *   ⇒ ★**값으로 읽었다** — 「두 `directional` 중 낮은 쪽」을 **주의 쌍 전체에 걸쳐** 가장 낮은 하나로 본다.
 *     쌍이 하나면 장의 문장과 **글자 그대로 같고**, 여럿이어도 **어느 쌍을 고르는 판단이 필요 없다**
 *     (밴드는 **값**에서 나오므로 가장 낮은 값이 정해지면 밴드도 정해진다).
 *   ⛔다른 읽기(입력 순 첫 쌍 · 렌즈 ① 잣대로 고르기)는 **쌍을 고르는 새 규칙**이라 안 썼다 ⇒ `감독자리:`.
 *
 * @param {'pair'|'role'|'watch'} lens
 * @param {object} ctx `{ top, mine, me, watch }` — 이미 고른 쌍들
 * @returns {string|null} 밴드 이름 · 그 렌즈가 안 서면 `null`
 */
export function lensBand(lens, ctx) {
  const bandOf = (favor) => (favor && favor.band ? favor.band : null);
  if (lens === 'pair') {
    /* A = **입력 순 앞자리**(09장 §4 가 쓰는 그 A) ⇒ `current.a`. */
    return ctx.top && ctx.top.pair ? bandOf(ctx.top.pair.relation.current.a) : null;
  }
  if (lens === 'role') {
    if (!ctx.mine || !ctx.mine.pair) return null;
    const d = ctx.mine.pair.relation.directional;
    /* 「나 → 상대」 — 내가 앞자리면 `aToB`, 뒷자리면 `bToA`. */
    return bandOf(ctx.mine.pair.i === ctx.me ? d.aToB : d.bToA);
  }
  if (!ctx.watch || !ctx.watch.length) return null;
  /* 「두 `directional` 중 **낮은 쪽**」 — 주의 쌍 전체에 걸쳐 가장 낮은 하나(머리 ⚠️ 참조). */
  let low = null;
  for (const p of ctx.watch) {
    for (const f of [p.relation.directional.aToB, p.relation.directional.bToA]) {
      if (f && (low === null || f.value < low.value)) low = f;
    }
  }
  return bandOf(low);
}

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
  return { pair: bestOf(ok), why: 'max current sum, then natal sum, then input order' };
}

/**
 * ★**같은 잣대**(09장 §4) — `current` 합 최대 · 동점이면 `natal` 합 · 그래도 동점이면 **입력 순**.
 * ⛔정렬로 뒤집지 않는다 — **앞에서부터** 이기는 것만 갈아 끼우면 「동점이면 입력 순」이 공짜로 선다.
 * ★렌즈 ①·② 가 **이 한 자리**를 같이 쓴다(잣대를 두 벌로 적으면 조용히 갈린다).
 */
function bestOf(cands) {
  const currentSum = (p) => sumOf(p.relation.current.a) + sumOf(p.relation.current.b);
  const natalSum = (p) => (p.relation.natal.aToB ? p.relation.natal.aToB.count : 0)
    + (p.relation.natal.bToA ? p.relation.natal.bToA.count : 0);
  let best = cands[0];
  for (const p of cands.slice(1)) {
    const c = currentSum(p) - currentSum(best);
    if (c > 0 || (c === 0 && natalSum(p) > natalSum(best))) best = p;
  }
  return best;
}

/**
 * ★★**렌즈 ② 가 보는 쌍 — 「내가 낀 쌍」**(2026-09-22 · 09장 §4 개정 · `0288 §1-ⓒ` · `0287 §A-4ⓒ`).
 *
 * ⚠️★**왜 바뀌었나**(실측이 시켰다): 앞 판은 **1위 쌍**에서 역할을 골랐다. 그런데 1위 쌍이
 *   **남들끼리**인 판에서 화면이 「**내가** 주는 쪽」이라고 말했다 — 글자의 주어는 **나**인데
 *   쌍에 내가 없었다. ⇒ 「이 사람의 역할」은 **내 역할**이므로 쌍도 **내가 낀 쌍**이어야 한다.
 *
 * > 내가 낀 쌍 가운데 **렌즈 ① 과 같은 잣대**로 고른다.
 * > ⛔「둘 다 0 이상」 조건은 **없다** — 역할은 순위가 아니다 ⇒ **후보 0 인 날에도 렌즈 ② 는 선다**.
 *
 * @param {Array<{i:number, j:number, relation:object}>} pairs
 * @param {number} me 나의 자리(입력 순 0)
 * @returns {{pair:object|null, why:string}} 내가 낀 쌍이 없으면(n=1) `null` — 그건 보드가 아니다
 */
export function myPair(pairs, me = 0) {
  const mine = pairs.filter((p) => p.i === me || p.j === me);
  if (mine.length === 0) return { pair: null, why: 'no pair contains me (n = 1 is not a board)' };
  return { pair: bestOf(mine), why: 'my pairs only; then the lens ① yardstick (no non-negative filter)' };
}

function sumOf(favor) { return favor ? favor.value : 0; }

/**
 * ★★**이 사람의 역할 — 한 쌍으로 좁혔다**(09장 §4 꼬리 · `0284 §1-ⓖ` · `0283 감독칸결함:`).
 *
 * 앞 판은 장의 첫 문장대로 **「낀 쌍들의 합」**(쌍을 가로지르는 합)이었다. 그런데 팩 글자는
 * 「**이 사이**에서는 내가 주는/받는 쪽이에요」로 **한 쌍**을 말한다 ⇒ ★**글자가 맞고 규칙이 좁혀졌다.**
 *
 * > 역할 = **그 쌍**에서 `sign(directional.aToB.value − directional.bToA.value)`
 * >   **+ → 주는 쪽 · − → 받는 쪽** · A = **입력 순 앞자리**.
 *
 * ★★**어느 쌍인가가 또 한 번 좁혀졌다**(2026-09-22 · 09장 §4 개정 · `0288`): **1위 쌍이 아니라
 *   「내가 낀 쌍」**(`myPair`)이다 — 1위 쌍이 남들끼리인 판에서 글자가 「내가」라고 말했기 때문이다.
 *   ⇒ 이 함수는 **쌍을 받는다**(고르는 것은 부르는 쪽) · 후보 0 인 날에도 **선다**.
 *
 * ⚠️★**정확히 0 이면 역할 문장이 서지 않는다**(⛔한쪽으로 기울이지 않는다 · 규약 7) ·
 *   ★**내가 낀 쌍이 없으면**(n = 1) 그건 보드가 아니다.
 * ⛔쌍을 가로지르는 합은 **쓰지 않는다**(등재만 — 다시 쓰려면 글자부터).
 *
 * @param {{relation:object}|null} pair 렌즈 ② 가 고른 쌍(`myPair`)
 * @returns {{role:'give'|'receive'|null, value:number|null}}
 */
export function roleOf(pair) {
  if (!pair) return { role: null, value: null };     // 고를 쌍이 없다(n = 1) ⇒ 보드가 아니다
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
