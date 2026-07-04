/**
 * Yeona — 별자리(서양 12궁) (포터블 JS · 국가·로케일 무관) ★ M3
 *
 * 생일의 월·일 → 태양궁(별자리). 오행(동양)과 독립된 축이라 "다른 운세로도 보기".
 * 글로벌 인지도 최고·VN 친화. 순수·결정론(new Date 금지 — 문자열 산술).
 * 별자리 라벨은 i18n(sign.*), 오늘의 문구는 content/{locale}/starsign.json.
 *
 * @module engine/starsign
 */

/** 태양궁 시작일(월 인덱스 m-1 의 '이날 이상'이면 그 달의 궁). 열대 황도 기준. */
const CUTOFF = [20, 19, 21, 20, 21, 21, 23, 23, 23, 23, 22, 22];
/** 월(1~12) + 컷오프 통과 여부로 인덱싱하는 13칸(12월 하순은 다시 capricorn). */
const SIGNS13 = [
  'capricorn', 'aquarius', 'pisces', 'aries', 'taurus', 'gemini',
  'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn',
];

/** @type {string[]} 12궁 키(표시 순서·구조 토큰). */
export const SIGNS = [
  'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo',
  'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces',
];

/**
 * 생일 → 별자리 키. 월·일만 사용(연도 무관).
 * @param {string} birth 'YYYY-MM-DD'
 * @returns {string} 별자리 키(예 'aries')
 */
export function starSign(birth) {
  const s = String(birth);
  const m = parseInt(s.slice(5, 7), 10);
  const d = parseInt(s.slice(8, 10), 10);
  if (!(m >= 1 && m <= 12)) return 'aries';
  return SIGNS13[d < CUTOFF[m - 1] ? m - 1 : m];
}
