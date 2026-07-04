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

/**
 * 점수 → 7등급 인덱스(0=최상 .. 6=최하). 3층 출력의 등급 라벨용.
 * band(3단계)는 내부 유지 — 이 인덱스는 라벨 세분화(pack.grade[situation][tier])만 담당.
 * 경계: ≥90→0, ≥76→1, ≥61→2, ≥46→3, ≥31→4, ≥16→5, else 6.
 * @param {number} score 점수(1~100)
 * @returns {number} 0..6 등급 인덱스
 */
export function tier7(score) {
  if (score >= 90) return 0;
  if (score >= 76) return 1;
  if (score >= 61) return 2;
  if (score >= 46) return 3;
  if (score >= 31) return 4;
  if (score >= 16) return 5;
  return 6;
}
