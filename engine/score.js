/**
 * LUMI — 점수 유틸 (포터블 JS · 국가·로케일 무관)
 * lumi-plan-v2 §3.4 / lumi-plan-v1 §3.2. band 경계·clamp 단일 진실원.
 *
 * @module engine/score
 * @typedef {import('./types').Band} Band
 */

/**
 * 점수를 [1,100] 으로 클램프(정수). 모든 score·pair score 가 통과해야 한다.
 * @param {number} s 점수
 * @returns {number} 1..100 정수
 */
export function clamp(s) {
  const n = Math.round(s);
  if (n < 1) return 1;
  if (n > 100) return 100;
  return n;
}

/**
 * 점수 → 밴드. 경계: 33→caution, 34→mid, 66→mid, 67→good.
 * @param {number} s 점수(1~100)
 * @returns {Band} 밴드
 */
export function toBand(s) {
  return s >= 67 ? 'good' : s >= 34 ? 'mid' : 'caution';
}
