/**
 * Yeona — 07장 관계 판단 (포터블 JS · 순수) ★L2 위에 선다
 *
 * ⚠️★**판단 위의 판단이다.** 05장이 사람마다 낸 `judgment`(용신 체계)를 둘 사이에 대본다.
 *   ⇒ 출력에도 `method` 가 따라 나가고(각자의), 유파가 바뀌면 값이 바뀐다(제2조).
 *
 * ── ★방향이 둘이라는 것이 이 장의 값이다 ────────────────────────────────
 *   「이 사람이 **내게** 어떤가」와 「내가 **이 사람에게** 어떤가」는 **다른 값**이다.
 *   용신이 서로 다르니 같을 이유가 없다. RC13-A 카드가 두 자리를 가진 것과 같은 구조다.
 *   ⇒ 어느 쪽도 「궁합 점수」로 **합치지 않는다**(07장 §미지 · 2급 점수도 아직 안 만든다).
 *
 * ⛔**이 파일이 안 하는 것**: 점수 합산 · 문장 · 등급 · 면(context)별 가중(09장 뒤) ·
 *   기존 `relationship.js` 접촉(그건 옛 스트림이고 여기서 **읽지도 않는다**).
 *
 * 순수 · rng 0 · DOM/저장/네트워크 0 · Date 0 · 한글 리터럴 0 · 소비자 0.
 * @module engine/relation-judgment
 */
import { favorOf, FAVOR_BANDS } from './yongshin.js';
import { luckAt } from './luck.js';

/* ══ 흐름 걸음의 「오늘」 — 07장 §4-1-3 (2026-10-02 · 감독 `0334 §2-1` · §3 C1ⓑ) ═════════
 *
 * ★헌법 제6조 「정적 궁합만으로 「지금」을 말하지 않는다」의 규칙 절이다.
 *   흐름 걸음(③) 밴드 = `directional.bToA.band` 를 **오늘 합 `s`** 로 한 단 옮긴 값.
 *   `s` = `current.a.band` · `current.b.band` 의 favor 단계 합(hard −2 · caution −1 · neutral 0 · smooth +1 · good +2) ·
 *   `s ≥ +2` → 한 단 위 · `s ≤ −2` → 한 단 아래 · 그 밖 그대로 · 5 단 끝에서 멈춘다.
 * ⚠️`current` 한쪽이 `null` 이면 그쪽은 **합에 넣지 않는다**(0 으로 채우지 않는다 · 제3조).
 * ⛔`bToA` 가 `null` 이면 걸음이 **서지 않는다** — `current` 로 세우지 않는다(구조 없이 「오늘」만 말하지 않는다).
 * ⛔min 을 쓰지 않는다 — 값이 셋이면 부정 쪽으로 쏠린다(`0334 §2-1` 표 20% → 77%).
 * ★트레이스(제7조): `{from, s, step, to}` — `step` 은 옮기려던 단(−1·0·+1) · `to` 는 끝에서 멈춘 뒤의 밴드.
 *   그래서 끝에 막힌 판은 `step ≠ 0 && to === from` 으로 읽힌다(「왜 안 움직였나」가 값에 남는다).
 * 측정: `_workspace/0334/c1/w60/` (규칙 원문 = `measure.mjs` `candidate`). */

/** favor 5 단 — 나쁜 쪽부터(`FAVOR_BANDS` 의 거울 · 차례를 두 곳에 적지 않는다). */
export const FLOW_BAND_ORDER = Object.freeze(FAVOR_BANDS.map((b) => b.band).reverse());
/** favor 단계 — neutral 이 0 이고 한 칸마다 1(`FLOW_BAND_ORDER` 의 자리 − neutral 자리). */
const FLOW_STAGE_ZERO = FLOW_BAND_ORDER.indexOf('neutral');
/** 한 단 옮기는 문턱(`|s| ≥ 2`). ★수는 여기 한 곳(07장 §4-2). */
export const FLOW_SHIFT_AT = 2;

const flowStageOf = (band) => {
  const i = FLOW_BAND_ORDER.indexOf(band);
  if (i < 0) throw new Error(`flowStepOf: unknown band '${band}'`);
  return i;
};

/**
 * 흐름 걸음 밴드 — 07장 §4-1-3.
 * @param {{band:string}|null} bToA `directional.bToA`
 * @param {{a:{band:string}|null, b:{band:string}|null}} current 두 사람 각자의 오늘
 * @returns {{from:string, s:number, step:-1|0|1, to:string}|null} `bToA` 가 없으면 `null`
 */
export function flowStepOf(bToA, current) {
  if (!bToA) return null;
  const at = flowStageOf(bToA.band);
  let s = 0;
  for (const side of [current.a, current.b]) {
    if (!side) continue;                         // ⛔null 은 합에서 뺀다(0 으로 안 채운다)
    s += flowStageOf(side.band) - FLOW_STAGE_ZERO;
  }
  const step = s >= FLOW_SHIFT_AT ? 1 : (s <= -FLOW_SHIFT_AT ? -1 : 0);
  const to = FLOW_BAND_ORDER[Math.max(0, Math.min(FLOW_BAND_ORDER.length - 1, at + step))];
  return { from: bToA.band, s, step, to };
}

/**
 * 한 사람의 용신 체계가 **상대 원국**에서 얼마나 채워지나 — `NatalCompat` 한 방향.
 *
 * 「용신 + 희신」이 상대 원국 본기(8글자 · 생시 없으면 6)에 몇 개 있는지 센다.
 * ★**개수지 점수가 아니다** — 0~8 의 사실이고, 뜻은 표현층이 붙인다(09장).
 * @param {ReturnType<import('./yongshin.js').judge>} judgment 보는 쪽의 판단
 * @param {ReturnType<import('./saju.js').sajuProfile>} otherNatal 상대 원국
 */
export function natalSupport(judgment, otherNatal) {
  if (!judgment) return null;                 // ⛔용신을 모르면 셀 수 없다(05장 §6)
  /* ⛔상대 원국이 **값 없음**(`counts: null` — 윤달 「몰라요」 ∧ 두 후보의 합친 트레이스 · `judge.js relationSideOf`)이면
   *   셀 자리가 없다 ⇒ 이 방향은 `null`(07장 §4 · 한 후보로 채우지 않는다 · 03장 §1). `undefined` 는 여전히 던진다. */
  if (otherNatal.counts === null) return null;
  const c = otherNatal.counts;
  const yong = c[judgment.el] || 0;
  const hee = c[judgment.hee] || 0;
  return {
    count: yong + hee,
    total: otherNatal.pillarCount * 2,        // 4주 → 8 · 3주 → 6
    detail: { el: judgment.el, yong, hee: judgment.hee, heeCount: hee, gi: judgment.gi, giCount: c[judgment.gi] || 0 },
  };
}

/**
 * 두 사람의 판단을 맞대 본다 — 07장.
 *
 * @param {{natal:object, judgment:object}} a
 * @param {{natal:object, judgment:object}} b
 * @param {{date?:string, context?:string}} [opts] `context`(친구·연인·직장·모임)는
 *   ★**받아서 되돌려 줄 뿐 값을 안 바꾼다**(09장 뒤). 슬롯 이름이 곧 출력의 모양이라 지금 자리를 잡아 둔다.
 * @returns {{natal:object, directional:object, current:object, why:object, flowStep:object|null}}
 */
export function relationJudgment(a, b, opts = {}) {
  const { date, context = null } = opts;

  /* ① 원국 궁합 — 방향 둘. */
  const natal = { aToB: natalSupport(a.judgment, b.natal), bToA: natalSupport(b.judgment, a.natal) };

  /* ② 방향성 — 상대의 **일주**(일간·일지)를 내 용신 체계에 대본다.
   *   ★일주를 쓰는 이유: 04장이 「일간이 그 사람의 기준점」이라 못 박았다(§1). */
  /* ⛔상대 일주가 **값 없음**(`pillars.day: null` — 윤달 「몰라요」 ∧ 두 후보 · 두 후보의 일주는 늘 다르다)이면
   *   대 볼 자리가 없다 ⇒ 그 방향은 `null`(07장 §4 · 값 없음). 일주가 있는 판은 앞 판과 같은 식 그대로. */
  const directional = {
    aToB: a.judgment && b.natal.pillars.day !== null ? favorOf(a.judgment, b.natal.pillars.day[0], b.natal.pillars.day[1]) : null,
    bToA: b.judgment && a.natal.pillars.day !== null ? favorOf(b.judgment, a.natal.pillars.day[0], a.natal.pillars.day[1]) : null,
  };

  /* ③ 오늘 각자의 흐름 — 관계가 아니라 **각자**의 값이다(합치지 않는다). */
  const current = date
    ? { a: luckAt(a.judgment, date).day, b: luckAt(b.judgment, date).day }
    : { a: null, b: null };

  return {
    natal,
    directional,
    current,
    why: {
      context,                                   // ⛔값에 안 쓰였다는 사실까지가 계약이다
      contextUsed: false,
      aMethod: a.judgment ? a.judgment.method : null,
      bMethod: b.judgment ? b.judgment.method : null,
      date: date || null,
      // ★합산을 안 했다는 것을 출력이 말한다 — 다음 사람이 「점수는 어디 있나」를 안 묻게.
      // ⚠️`0196` 조건 2 로 **파생 점수**가 생겼지만 여기 얹지 않는다(`pairScore` 는 밖에서 부른다).
      combinedScore: null,
    },
    /* ④ ★흐름 걸음의 「오늘」(07장 §4-1-3 · `0334`) — 가산 필드 · **끝에 하나**(앞의 키·값은 바이트 그대로).
     *   읽는 것은 위에서 이미 낸 `directional.bToA` 와 `current` 뿐이다(새 계산 · 새 시드 0). */
    flowStep: flowStepOf(directional.bToA, current),
  };
}

/* ══ 하위호환 어댑터 — **저장된 트레이스**를 읽는다 (`0210` 조건 1) ════════════
 *
 * ★**왜 필요한가** — 15장 §0 v2 가 「핀은 **답**(트레이스 JSON)을 얼린다」로 갔다. 그러면 언젠가
 *   **옛 트레이스를 오늘 엔진이 읽는 날**이 온다(재열람 · 방 핀 · 골든). 그때 옛 층에 없는 필드
 *   (`flow.daeun.currentReason` = `0196` 신설 · `tarot`·`final` = `0206` 신설)가 있어도
 *   **관계는 같은 값이 나와야** 한다.
 *
 * ⇒ 그 성질은 **이 어댑터가 읽는 자리가 좁다**는 데서 온다. 읽는 것은 **셋뿐**이다:
 *     `natal.elements.counts` · `calendar.pillars`(개수 + `day`) · `judgment.yongshin`.
 *   ⛔`flow`·`today`·`tarot`·`final`·`input` 은 **안 읽는다** — 그 층이 늘어나거나 줄어도 관계는 안 움직인다.
 *   그래서 「없는 필드로 던지지 않는다」가 **예외 처리**가 아니라 **구조**다(안 보니까 못 던진다).
 *
 * ⚠️ 다만 **정말로 필요한 것이 없으면 던진다** — 폴백으로 채우면 조용한 오답이 된다(「모르면 터진다」).
 */

/** 트레이스 `calendar.pillars` 는 시주가 없으면 **키 자체가 없다**(빈 칸을 안 채운다 · 11장 §2). */
const PILLAR_KEYS = Object.freeze(['year', 'month', 'day', 'hour']);

/**
 * 저장된 트레이스 → `relationJudgment` 이 받는 모양(`{natal, judgment}`).
 *
 * @param {object} trace 11장 트레이스(층 여섯 · **옛 판본도 된다**)
 * @returns {{natal:{counts:object, pillarCount:number, pillars:{day:number[]}}, judgment:object|null}}
 */
export function personFromTrace(trace) {
  if (!trace || !trace.calendar || !trace.natal) throw new TypeError('personFromTrace: not a trace');
  const p = trace.calendar.pillars;
  if (!p || !p.day) throw new TypeError('personFromTrace: `calendar.pillars.day` is required');
  const counts = trace.natal.elements && trace.natal.elements.counts;
  if (!counts) throw new TypeError('personFromTrace: `natal.elements.counts` is required');
  return {
    natal: {
      counts,
      // 3주냐 4주냐는 **키가 있는지**로 정해진다 — 옛 판본도 같은 규약이라 그대로 센다.
      pillarCount: PILLAR_KEYS.filter((k) => p[k]).length,
      pillars: { day: [p.day.stem, p.day.branch] },
    },
    // ⛔밴드가 `uncertain` 이면 용신이 **없다**(05장 §6) — `null` 을 그대로 넘긴다(0 으로 안 채운다).
    judgment: trace.judgment ? trace.judgment.yongshin : null,
  };
}

/**
 * 저장된 트레이스 **둘**로 관계를 낸다 — `judgePair` 가 원국을 다시 계산하는 것과 **같은 값**이어야 한다.
 * @param {object} ta @param {object} tb
 * @param {{date?:string, context?:string}} [opts]
 */
export function relationFromTraces(ta, tb, opts = {}) {
  return relationJudgment(personFromTrace(ta), personFromTrace(tb), opts);
}

/* ══ 2급 점수 — 07장 §4(감독 채택 ⓒ · `0196` 조건 2) ═════════════════════ */

/**
 * ★**수는 여기 한 곳에서만** 나온다 — 07장 §8(수를 바꾸는 규칙 · 05장 §8 과 같은 규약).
 * `0.5` 는 「원국(오래 가는 것)과 일주(만나서 부딛는 것)를 반반 본다」는 **뜻**이지 측정으로 고른 값이 아니다.
 */
export const PAIR_WEIGHT = Object.freeze({ natal: 0.5, directional: 0.5 });

/**
 * 궁합 **2급 점수**(헌법 제8조 · 07장 §4).
 *
 * `value = 0.5·natalFill + 0.5·directionalSum` — 감독 채택 ⓒ(`0195 §5`).
 * ★후보 넷 중 ⓐ↔ⓑ 상관이 **0.382** 였다 = 「다른 두 축」이라는 뜻이고, 그래서 섞는 것이 중복이 아니다.
 *
 * ⚠️★**정규화하지 않는다**(감독 판정) — `natalFill` 의 실측 최대가 78.6 이라 `value` 는 100 에 잘 안 닿는다.
 *   「100 이 없는 점수」는 **결함이 아니라 사실**이고, 화면은 밴드로만 말한다(09장 `{score}`).
 * ⚠️ⓓ `weakerSide` 는 **점수가 아니라 표지**로 동반한다 — 「누가 덜 좋은가」(09장 이해 걸음 재료).
 *
 * ⛔순수 · rng 0 · 액션 0 · **날짜 의존 0**(그래서 방을 열어 둔 동안 순위가 안 흔들린다 · 헌법 5-b).
 * ⛔소비자 0 — `relationship.js` 의 옛 점수와는 **다른 축**이다(실측 ρ ≈ 0.037). 화면 배선은 09/13장 뒤.
 *
 * @param {ReturnType<typeof relationJudgment>} relation
 * @returns {{value:number, why:object}|null} 한쪽이라도 판단이 없으면 `null`(0 이 아니다 · 제3조)
 */
export function pairScore(relation) {
  const { natal, directional } = relation;
  if (!natal.aToB || !natal.bToA || !directional.aToB || !directional.bToA) return null;

  const natalFill = (100 * (natal.aToB.count + natal.bToA.count))
    / (natal.aToB.total + natal.bToA.total);
  const directionalSum = (100 * (directional.aToB.value + directional.bToA.value + 8)) / 16;
  const weakerSide = directional.aToB.value <= directional.bToA.value
    ? { side: 'a', value: directional.aToB.value }
    : { side: 'b', value: directional.bToA.value };

  return {
    value: PAIR_WEIGHT.natal * natalFill + PAIR_WEIGHT.directional * directionalSum,
    why: { natalFill, directionalSum, weakerSide, weight: PAIR_WEIGHT.natal },
  };
}
