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
import { favorOf } from './yongshin.js';
import { luckAt } from './luck.js';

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
 * @returns {{natal:object, directional:object, current:object, why:object}}
 */
export function relationJudgment(a, b, opts = {}) {
  const { date, context = null } = opts;

  /* ① 원국 궁합 — 방향 둘. */
  const natal = { aToB: natalSupport(a.judgment, b.natal), bToA: natalSupport(b.judgment, a.natal) };

  /* ② 방향성 — 상대의 **일주**(일간·일지)를 내 용신 체계에 대본다.
   *   ★일주를 쓰는 이유: 04장이 「일간이 그 사람의 기준점」이라 못 박았다(§1). */
  const directional = {
    aToB: a.judgment ? favorOf(a.judgment, b.natal.pillars.day[0], b.natal.pillars.day[1]) : null,
    bToA: b.judgment ? favorOf(b.judgment, a.natal.pillars.day[0], a.natal.pillars.day[1]) : null,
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
  };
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
