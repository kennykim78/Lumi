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
 * 'YYYY-MM-DD' → 그날 천간의 오행(일진 근사).
 *
 * 근사(천간 10일 주기): 정밀 만세력(진짜 일진)은 범위 밖 — Tier3 에서 천문 정밀화.
 * 진짜 일진 대신 그레고리력 순수 일수(days-from-fixed-epoch)를 10 으로 나눈
 * 나머지를 천간 인덱스로 삼아 목→화→토→금→수가 실제로 순환하게 한다
 * (연속 10일이면 천간 5 오행이 모두 등장 → 상생/상극이 실제로 발생).
 *
 * 순수·결정론: new Date 금지 → 날짜 문자열을 산술로만 파싱하고, 그레고리력
 * 규칙(윤년 포함)으로 고정 에폭(0000-03-01)부터의 일수를 직접 계산한다.
 * 기준 천간 오프셋은 상수(EPOCH_STEM_OFFSET)로 캘리브레이션.
 *
 * @param {string} date 'YYYY-MM-DD'
 * @returns {Element} 그날 천간의 오행
 */
export function dayElement(date) {
  const s = String(date);
  const y = parseInt(s.slice(0, 4), 10);
  const m = parseInt(s.slice(5, 7), 10);
  const d = parseInt(s.slice(8, 10), 10);
  const days = fixedFromGregorian(y, m, d);
  const stem = (((days + EPOCH_STEM_OFFSET) % 10) + 10) % 10;
  return STEM_ELEMENT[stem];
}

/**
 * 'YYYY-MM-DD' → 고정 에폭 기준 순수 일수(정수). 순수·결정론(new Date 금지).
 * 사주 일주(day pillar)·바이오리듬(경과일) 등 여러 축이 공유하는 날짜 산술 seam.
 * @param {string} date 'YYYY-MM-DD'
 * @returns {number} 에폭으로부터의 일수
 */
export function dayNumber(date) {
  const s = String(date);
  return fixedFromGregorian(
    parseInt(s.slice(0, 4), 10),
    parseInt(s.slice(5, 7), 10),
    parseInt(s.slice(8, 10), 10),
  );
}

/**
 * 고정 에폭(0000-03-01 = day 0)부터 (y,m,d)까지의 순수 일수.
 * 3월을 연초로 옮기는 고전 기법으로 윤년/월 길이를 산술만으로 처리(new Date 불필요).
 * @param {number} y 연
 * @param {number} m 월(1~12)
 * @param {number} d 일
 * @returns {number} 에폭으로부터의 일수(정수)
 */
function fixedFromGregorian(y, m, d) {
  // 1,2월을 전년도의 13,14월로 취급 → 윤일이 항상 "연말"에 오도록.
  const a = m <= 2 ? 1 : 0;
  const yy = y - a;
  const mm = m + 12 * a; // 3..14
  // 3월부터의 월 누적일(고전 상수식): (153*(mm-3)+2)/5.
  const monthDays = Math.floor((153 * (mm - 3) + 2) / 5);
  const yearDays = 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400);
  return yearDays + monthDays + (d - 1);
}

/**
 * dayElement 캘리브레이션 오프셋(근사 일진의 위상 기준점). 상수.
 * fixedFromGregorian 은 자체 스케일이므로, 이 값으로 천간 위상만 이동한다.
 * (근사이므로 절대 위상보다 "5 오행이 매 10일 순환"하는 성질이 계약이다.)
 */
const EPOCH_STEM_OFFSET = 0;

/**
 * 나를 생(生)해주는 오행 = GENERATES 의 역방향 유일값(elementFeeder).
 * GENERATES[x]===el 인 x 는 오행 순환에서 정확히 1개 → 결정론 단일값.
 * 예: fire 를 생하는 것은 wood, wood 를 생하는 것은 water.
 * 순수·결정론(rng 미소비). 소환(engine/summon.js)의 "최고 케미 원소"가 소비.
 * @param {Element} el 기준 오행
 * @returns {Element} el 을 생(生)해주는 오행(유일)
 */
export function elementFeeder(el) {
  for (const src of /** @type {Element[]} */ (Object.keys(GENERATES))) {
    if (GENERATES[src] === el) return src;
  }
  // 오행 5원소는 완전 순환 → 도달 불가. 방어적 폴백.
  return el;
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

/**
 * 방향성 있는 오행 관계(누가 누구를 생/극하는지). relation() 은 무방향(대칭)이지만
 * 관계 축(R2)은 "A가 B를 밀어준다 / B가 A를 밀어준다"를 구분해야 설명이 산다.
 * 호출자가 정렬된 first/second 로 A/B 를 고정하므로 결과도 그 규약을 따른다.
 *
 * @param {Element} elA 정렬상 A 의 오행
 * @param {Element} elB 정렬상 B 의 오행
 * @returns {{key: 'aFeedsB'|'bFeedsA'|'aControlsB'|'bControlsA'|'same'|'neutral'}} 방향 키
 */
export function elementDirection(elA, elB) {
  if (elA === elB) return { key: 'same' };
  if (GENERATES[elA] === elB) return { key: 'aFeedsB' };
  if (GENERATES[elB] === elA) return { key: 'bFeedsA' };
  if (CONTROLS[elA] === elB) return { key: 'aControlsB' };
  if (CONTROLS[elB] === elA) return { key: 'bControlsA' };
  return { key: 'neutral' };
}
