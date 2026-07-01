/**
 * LUMI — 오행(五行) (포터블 JS · 국가·로케일 무관)
 * lumi-plan-v2 §3.2. 생년 천간 → 오행, 상생/상극/비화 관계.
 * 신뢰·대화거리 근거: 순수 난수만 쓰면 "엉터리" 체감 → 점수에 오행 가중.
 *
 * @module engine/element
 * @typedef {import('./types').Element} Element
 * @typedef {import('./types').Relation} Relation
 */

/**
 * 천간 인덱스(0~9) → 오행. 갑을=목, 병정=화, 무기=토, 경신=금, 임계=수.
 * 천간 순서: 0갑 1을 2병 3정 4무 5기 6경 7신 8임 9계.
 * @type {Element[]}
 */
const STEM_ELEMENT = [
  'wood', 'wood',   // 갑 을
  'fire', 'fire',   // 병 정
  'earth', 'earth', // 무 기
  'metal', 'metal', // 경 신
  'water', 'water', // 임 계
];

/**
 * 상생(generate) 다음 오행: 목→화→토→금→수→목.
 * @type {Record<Element, Element>}
 */
const GENERATES = {
  wood: 'fire',
  fire: 'earth',
  earth: 'metal',
  metal: 'water',
  water: 'wood',
};

/**
 * 상극(control) 대상 오행: 목→토→수→화→금→목.
 * @type {Record<Element, Element>}
 */
const CONTROLS = {
  wood: 'earth',
  earth: 'water',
  water: 'fire',
  fire: 'metal',
  metal: 'wood',
};

/**
 * 오행 관계별 점수 가중치(설명 가능한 재미). clamp 전에 base 점수에 더한다.
 * 상생/비화는 가점, 상극은 감점, 중립은 0.
 * @type {Record<Relation, number>}
 */
export const REL_WEIGHT = {
  generate: 12,
  same: 6,
  neutral: 0,
  control: -12,
};

/**
 * 생년 문자열의 연도에서 천간을 도출 → 오행.
 * 갑(甲)=서기 ...4 끝자리. 천간 인덱스 = (year - 4) mod 10 (음수 방지 보정).
 * @param {string} birth 'YYYY-MM-DD' (연도만 사용; 천간은 연 단위)
 * @returns {Element} 오행
 */
export function elementOf(birth) {
  const year = parseInt(String(birth).slice(0, 4), 10);
  const stem = (((year - 4) % 10) + 10) % 10;
  return STEM_ELEMENT[stem];
}

/**
 * 두 오행 사이의 관계(상생/상극/비화/중립)를 도출.
 * @param {Element} a 한쪽 오행
 * @param {Element} b 다른쪽 오행
 * @returns {Relation} 오행 관계
 */
export function relation(a, b) {
  if (a === b) return 'same';
  if (GENERATES[a] === b || GENERATES[b] === a) return 'generate';
  if (CONTROLS[a] === b || CONTROLS[b] === a) return 'control';
  return 'neutral';
}
