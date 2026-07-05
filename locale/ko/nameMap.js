/**
 * LUMI — 한국어 이름→숫자 매핑 (로케일 레이어 · ko 전용) ★ P6 L2 · 명시 스텁
 *
 * ⚠️ 이 파일은 engine/ 이 아니라 locale/ko/ 에 산다(particles.js 와 같은 구역).
 *
 * 판정(계획 §5 옵션 A): **명시 스텁**. 한글 자모-피타고라스 표준이 부재하고 근사 신뢰도가
 *   낮으며 KR = 라이트 축이므로, KR 은 **생명수(주도수)만 노출**하고 이름수(영혼수·사명수)는
 *   노출하지 않는다. 그래서 nameToDigits 는 항상 빈 배열을 반환하고 supportsName=false 다.
 *   → engine/numerology.js nameNumbers 는 빈 배열을 받아 null 을 반환(이름수 미산출).
 *   → web glue 는 supportsName 플래그로 이름 입력 푸터를 KR 에서 감춘다.
 *
 * 승격 경로: B8 이후 한글 자모-숫자 표(중성=모음)를 채우고 supportsName=true 로 바꾸면,
 *   엔진·web 무변경으로 KR 이름수가 활성된다(vi/nameMap.js 와 동일 계약).
 *
 * 순수 함수 · 부작용 0 · DOM/네트워크/rng 0.
 *
 * @module locale/ko/nameMap
 */

/** KR 은 아직 이름수 미지원(자모표 부재) — web 이름 푸터 게이팅용. */
export const supportsName = false;

/**
 * 스텁: KR 은 이름수를 산출하지 않으므로 항상 빈 배열을 반환한다.
 * (계약은 locale/vi/nameMap.js 와 동일 — 채워지면 승격.)
 *
 * @param {string} _name 이름 문자열(무시)
 * @returns {{all:number[], vowels:number[]}}
 */
export function nameToDigits(_name) {
  return { all: [], vowels: [] };
}

export default nameToDigits;
