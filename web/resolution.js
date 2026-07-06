/**
 * resolution.js — 입력 해상도 사다리(W4-2) 순수 판정 로직(DOM·t()·엔진 변경 0).
 *
 * 한 사람이 얼마만큼의 정보를 가졌는지(=해상도)를 저장 데이터만으로 판정한다.
 * 마이그레이션 없이 기존 레코드도 자동 판정(구버전 SavedPerson birth 'YYYY-MM-DD' → L3).
 *
 * 사다리:
 *  - L1 이름 + 성향 메모(로컬 태그) — 엔진 신호 0(태그는 콘텐츠 팁만).
 *  - L2 + 생년(연도만)          — 띠 케미(zodiacHarmony) 해금. 월일 필요한 축은 잠금.
 *  - L3 + 월·일(전체 생일)       — 관계 5축(relationAxes) 해금.
 *  - L4 + 생시                   — 사주 축 정밀화(4주).
 *
 * 순수·결정론: 문자열/필드만 검사(new Date·rng·네트워크 0). 엔진을 부르지 않는다.
 * 축 해금 규칙은 engine/relationAxes 파생 규칙(zodiac=연도·star/element/saju=월일·saju정밀=생시)의
 * 읽기 전용 미러(불변 #1 — 엔진 변경 없음).
 *
 * @module web/resolution
 */

/** 전체 생일 'YYYY-MM-DD'. */
const FULL_BIRTH = /^\d{4}-\d{2}-\d{2}$/;
/** 연도만 'YYYY'(L2 부분 생일). */
const YEAR_ONLY = /^\d{4}$/;

/** 해상도 단계(낮음→높음). */
export const LEVELS = ['L1', 'L2', 'L3', 'L4'];

/**
 * 전체 생일(월일까지) 보유 여부.
 * @param {*} birth
 * @returns {boolean}
 */
export function hasFullBirth(birth) {
  return typeof birth === 'string' && FULL_BIRTH.test(birth.trim());
}

/**
 * 연도만 보유(월일 없음) 여부.
 * @param {*} birth
 * @returns {boolean}
 */
export function hasYearOnly(birth) {
  return typeof birth === 'string' && YEAR_ONLY.test(birth.trim());
}

/**
 * 저장 데이터만으로 해상도 판정. 마이그레이션 불필요(기존 full birth → L3).
 * @param {{birth?:string, birthHour?:number}} person SavedPerson
 * @returns {'L1'|'L2'|'L3'|'L4'}
 */
export function resolutionOf(person) {
  const p = person || {};
  if (hasFullBirth(p.birth)) {
    return typeof p.birthHour === 'number' ? 'L4' : 'L3';
  }
  if (hasYearOnly(p.birth)) return 'L2';
  return 'L1';
}

/**
 * 단계 순위(1..4). 알 수 없으면 1.
 * @param {string} level
 * @returns {number}
 */
export function levelRank(level) {
  const i = LEVELS.indexOf(level);
  return i < 0 ? 1 : i + 1;
}

// 축 해금/사주 정밀 판정은 렌더 경로가 levelRank(rank) 로 직접 게이팅한다(L2=띠 케미만,
// L3=관계 5축 일괄 해금, L4=사주 4주 정밀). 별도 헬퍼(isAxisUnlocked/isSajuPrecise)는
// 렌더에서 쓰이지 않아 제거했다 — 제품 사다리(L2=띠만·5축은 L3 일괄)는 element 가 연도로도
// 파생 가능하지만 UX상 월·일 입력 시점(L3)에 5축을 함께 공개하는 결정이다(엔진 파생 ≠ 공개 시점).
