/**
 * Yeona — 시기 축: 세운 · 월운 · 일진 (포터블 JS · 순수) ★06장 §2
 *
 * ⛔**대운은 여기 없다**(06장 §1) — 방향이 **성별**을 요구하고, 성별은 지금 입력에 없다(`f40ba17`).
 *   Kenny 결정 자리다(`0190` §1). 성별이 없으면 「부정확」이 아니라 **계산이 성립하지 않는다**(제3조).
 *
 * ── ★간지를 **다시 안 짠다** ──────────────────────────────────────────────
 *   세운 = 그 날짜의 **연주** · 월운 = **월주** · 일진 = **일주**. 그러니까
 *   `sajuProfile(<그 날짜>)` 가 이미 셋을 다 계산해 뒀다. ⇒ **거기서 꺼내 쓴다.**
 *   ★사본을 만들면 갈라진다 — 절기년 경계·五虎遁·`dayIndex` 교정이 두 벌이 되고,
 *     한쪽만 고치는 날 조용히 틀린다(이 저장소에서 이미 두 번 겪었다).
 *   `luck.test.js: L2` 가 「같은 함수에서 나왔나」를 **값으로** 확인한다.
 *
 * ── 「그래서 좋은가」는 05장이 답한다 ────────────────────────────────────
 *   이 파일은 **간지까지**다. 유리/불리는 `yongshin.js: favorOf` 가 용신 체계에 대봐서 낸다(06장 §3).
 *
 * 순수 · rng 0 · DOM/저장/네트워크 0 · Date 0 · 한글 리터럴 0 · 소비자 0.
 * @module engine/luck
 */
import { sajuProfile } from './saju.js';
import { favorOf } from './yongshin.js';

/** 시기 층 — 순서가 곧 「배경 → 사건」이다(06장 §3 · 긴 주기가 배경). */
export const LUCK_LAYERS = Object.freeze(['year', 'month', 'day']);

/**
 * 그 날짜의 세운·월운·일진 간지.
 * @param {string} date 'YYYY-MM-DD'
 * @returns {{year:number[], month:number[], day:number[]}} 각 `[stemIdx, branchIdx]`
 */
export function luckPillarsAt(date) {
  const { pillars } = sajuProfile(date);
  // ⛔새로 만들지 않는다 — 같은 객체의 세 칸을 그대로 집어 온다(사본 0).
  return { year: pillars.year, month: pillars.month, day: pillars.day };
}

/**
 * 그 날짜가 이 사람에게 어떤가 — 층마다 5단(05장 §5).
 *
 * @param {ReturnType<import('./yongshin.js').judge>} judgment `judge()` 결과. ⛔`null`(밴드 미정)이면 층도 `null`.
 * @param {string} date 'YYYY-MM-DD'
 * @returns {{year:object|null, month:object|null, day:object|null, pillars:object}}
 */
export function luckAt(judgment, date) {
  const pillars = luckPillarsAt(date);
  /** @type {any} */
  const out = { pillars };
  for (const layer of LUCK_LAYERS) {
    const [stem, branch] = pillars[layer];
    // ⛔용신이 없으면(밴드 uncertain) 여기도 `null` — 「모르면 0 점」이 아니다(제3조).
    out[layer] = favorOf(judgment, stem, branch);
  }
  return out;
}
