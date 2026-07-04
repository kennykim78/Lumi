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

/**
 * 별자리(12궁) → 4원소(fire·earth·air·water). 서양 점성 고전 삼원소 배정.
 * fire=aries·leo·sagittarius · earth=taurus·virgo·capricorn ·
 * air=gemini·libra·aquarius · water=cancer·scorpio·pisces.
 * @type {Record<string, 'fire'|'earth'|'air'|'water'>}
 */
const SIGN_ELEMENT = {
  aries: 'fire', leo: 'fire', sagittarius: 'fire',
  taurus: 'earth', virgo: 'earth', capricorn: 'earth',
  gemini: 'air', libra: 'air', aquarius: 'air',
  cancer: 'water', scorpio: 'water', pisces: 'water',
};

/**
 * 별자리 키 → 4원소. 미지의 키는 fire 폴백(안전).
 * @param {string} sign 별자리 키(예 'aries')
 * @returns {'fire'|'earth'|'air'|'water'} 원소
 */
export function signElement(sign) {
  return SIGN_ELEMENT[sign] || 'fire';
}

/**
 * 상성 원소 짝(서로 북돋움): fire↔air, earth↔water.
 * @type {Record<string, string>}
 */
const SYNERGY = { fire: 'air', air: 'fire', earth: 'water', water: 'earth' };
/**
 * 대립 원소 짝(긴장): fire↔water, earth↔air.
 * @type {Record<string, string>}
 */
const TENSION = { fire: 'water', water: 'fire', earth: 'air', air: 'earth' };

/**
 * 두 별자리 원소 사이의 관계 키(R4). 무순서·대칭·결정론.
 * 같은 원소 → same / 상성 → synergy / 대립 → tension / else neutral.
 * @param {string} sA 한쪽 별자리 키
 * @param {string} sB 다른쪽 별자리 키
 * @returns {{key: 'same'|'synergy'|'tension'|'neutral'}} 관계 키
 */
export function starElementRelation(sA, sB) {
  const eA = signElement(sA);
  const eB = signElement(sB);
  if (eA === eB) return { key: 'same' };
  if (SYNERGY[eA] === eB) return { key: 'synergy' };
  if (TENSION[eA] === eB) return { key: 'tension' };
  return { key: 'neutral' };
}
