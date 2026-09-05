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
 * 생년월일 → **일간(日干)** 의 오행. ★이 사람의 「나」다.
 *
 * ★★**2026-09-05(회차 `0180`) 기준축 이동** — 그 전까지 이 함수는 **연간**(`(year-4)%10`)을 썼다.
 *   명리의 기준점은 **일간**이고(spec-v2 `04-natal-data-model.md` §1), 연간은
 *   그 사람이 아니라 **태어난 해**를 가리킨다. ⇒ 「나」를 연간에서 일간으로 옮긴다.
 *
 * ⚠️★**이 한 줄이 결과를 크게 민다**(실측 · 회차 `0175`·`0177`·`0179`):
 *   연간 오행 ≠ 일간 오행인 생일이 **80.0%**(오행 5개 독립 기대치와 일치) ·
 *   솔로 데일리 문구 픽 **56.6%** · 궁합 점수 **62.8%** · 궁합 밴드 **29.9%** 가 움직인다.
 *   ⇒ 그래서 **9일 위상 교정(0단계)과 한 회차에** 했다 — 따로 하면 98.7%, 같이 하면 56.7%.
 *
 * ★연간이 사라지는 것은 아니다 — `sajuProfile().pillars.year` 안에 **그대로** 있다.
 *   바뀐 것은 **「`Person.element` 가 무엇을 가리키나」** 하나뿐이다(`0175 §ⓓ` 의 그 갈래).
 *
 * @param {string} birth 'YYYY-MM-DD'
 * @returns {Element} 일간 천간의 오행
 */
export function elementOf(birth) {
  return STEM_ELEMENT[(((dayIndex(birth) % 10) + 10) % 10)];
}

/**
 * 'YYYY-MM-DD' → 그날 **일진 천간**의 오행.
 *
 * ⚠️★**2026-09-05(회차 `0180`) 전까지 이 함수는 「근사」였다** — 이 자리 주석이 스스로
 *   「정밀 만세력(진짜 일진)은 범위 밖」이라 적었고, 실제로 60갑자 위상이 **9일 어긋나** 있었다.
 *   ⇒ 이제 `dayIndex()` 하나를 쓰고, 그 값은 1차 출처와 **12,784일 전수 대조**로 맞춰져 있다.
 *   ★**더 이상 근사가 아니다**(범위 안에서는 진짜 일진이다).
 *
 * 순수·결정론: new Date 금지 → 날짜 문자열을 산술로만 파싱하고, 그레고리력
 * 규칙(윤년 포함)으로 고정 에폭(0000-03-01)부터의 일수를 직접 계산한다.
 *
 * @param {string} date 'YYYY-MM-DD'
 * @returns {Element} 그날 일진 천간의 오행
 */
export function dayElement(date) {
  return STEM_ELEMENT[(((dayIndex(date) % 10) + 10) % 10)];
}

/**
 * 'YYYY-MM-DD' → **60갑자 위상이 맞은** 일수 인덱스.
 *
 * ★★**이 함수가 일주·일진의 단일 진실원이다**(spec-v2 `02-canonical-calendar.md` §1).
 *   `dayNumber` 는 **정확한 날짜 산술**이지만 그 에폭은 60갑자와 **위상이 임의**다.
 *   ⇒ 여기서 한 번 맞추고, `element.js`·`saju.js` 가 **둘 다 이 함수를 쓴다.**
 *
 * ⚠️★**왜 오프셋 상수가 아니라 「일수」인가** — 옛 `EPOCH_STEM_OFFSET` 은 **천간만** 옮겼다.
 *   일주는 **지지도** 필요해서 그 상수로는 절반만 맞는다. 일수에서 옮기면 `%10`·`%12` 가
 *   **동시에** 맞는다. 그래서 그 상수는 지웠다(축이 둘이 되는 것을 막는다).
 *
 * ★**+9 의 근거는 1차 출처다**(회차 `0176`·`0177`): 한국천문연구원 음양력 API `간지-일진` 과
 *   **1975~2009 전수 12,784일**을 대조해 어긋남이 `천간+9 · 지지+9` **한 종류뿐**이었다.
 *   그 값은 `tests/fixtures/external/kasi-ilju-1975-2009.json` 에 있고 테스트가 **매번 대조**한다.
 *
 * @param {string} date 'YYYY-MM-DD'
 * @returns {number} 60갑자 위상이 맞은 일수(정수) — `%10`=천간 · `%12`=지지
 */
export function dayIndex(date) {
  return dayNumber(date) + SEXAGENARY_EPOCH_SHIFT;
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
 * ★60갑자 위상 보정(일수). `dayNumber` 의 에폭은 갑자일이 아니라 **임의의 날**이라 그 차이를 여기서 맞춘다.
 *
 * ⚠️★**옛 `EPOCH_STEM_OFFSET = 0` 을 대체한다**(2026-09-05 · 회차 `0180` · spec-v2 02장).
 *   옛 상수는 「캘리브레이션 자리를 만들어 두고 **안 채운**」 것이었고(주석이 스스로
 *   「절대 위상보다 '5 오행이 매 10일 순환'하는 성질이 계약」이라고 적어 뒀다),
 *   그 결과 화면의 「일주 기준」이 **9일 옆 사람의 값**이었다.
 *   ⇒ 그 상수는 **천간만** 옮겨서 일주(지지 필요)를 못 고쳤다 — 그래서 **지웠다.**
 *
 * ★값의 출처: 1차 출처(한국천문연구원 음양력 `간지-일진`)와 **12,784일 전수 대조**,
 *   어긋남 `9/9` **예외 0**(회차 `0176`). ⛔이 값을 손으로 조정하지 마라 —
 *   `engine/dayIndex.kasi.test.js` 가 픽스처와 매번 대조한다.
 */
const SEXAGENARY_EPOCH_SHIFT = 9;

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
