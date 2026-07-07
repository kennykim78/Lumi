/**
 * LUMI — Content Composition (Rule Composer 파일럿) ★ O6
 * (포터블 JS · 국가·로케일 무관 · AI 호출 0)
 *
 * 교차 신호 조건 규칙(cross-signal conditional rule)만 담는 순수 매칭 계층.
 * 콘텐츠 팩의 조건 셀은 `when` 메타(축→기대 키)를 싣고, 엔진이 산출한 현재 축 신호값
 * (signals)과 대조해 만족하는 셀만 남긴 뒤 호출부의 격리 시드 스트림으로 1개를 픽한다.
 *
 * 불변 #1: 텍스트·한글 0(구조만). 불변 #3: 순수·결정론(rand 는 호출부 격리 스트림).
 * ★ AI 없음 — 규칙 조합뿐. ★ freeze-safe: 매치 없으면 null 반환 → 호출부는 기존 base 픽 폴백.
 *
 * @module engine/composer
 * @typedef {import('./types').WhenMeta} WhenMeta
 * @typedef {import('./types').Signals} Signals
 */

/**
 * 조건(when)이 현재 신호(signals)를 만족하는지 순수 불리언 판정.
 * when 의 각 축(zodiac·element·saju·star·tarot·band 등)에 대해 signals[축] 이 기대 키와
 * 일치해야 true. 미지정 축은 무시(부분 지정 허용). when 이 빈 객체/undefined 이면 무조건 true.
 * 기대 값이 배열이면 그 중 하나만 일치해도 통과(superset·선택적 유연성). rng 미소비.
 *
 * @param {WhenMeta} [when] 조건 메타(축 → 기대 키 또는 기대 키 배열). 부재/빈객체 → true.
 * @param {Signals} [signals] 현재 축 키맵({zodiac,element,saju,star,tarot} + optional band).
 * @returns {boolean} 모든 지정 조건 충족 여부.
 */
export function matchesWhen(when, signals) {
  if (!when || typeof when !== 'object') return true;
  const sig = signals || {};
  for (const key of Object.keys(when)) {
    const expected = when[key];
    const actual = sig[key];
    if (Array.isArray(expected)) {
      if (!expected.includes(actual)) return false;
    } else if (actual !== expected) {
      return false;
    }
  }
  return true;
}

/**
 * 조건 셀 풀에서 현재 신호에 매치되는 셀만 필터 → 호출부 격리 rand 로 1개 픽.
 * 매치되는 셀이 없으면(또는 풀이 비었으면) null → 호출부는 기존 base 풀로 폴백(freeze).
 * 셀의 `when` 이 부재/빈객체면 무조건 매치(무조건 셀). rand 는 호출부가 격리 스트림으로 주입.
 *
 * @param {() => number} rand 호출부 격리 스트림 난수([0,1)).
 * @param {Array<{when?:WhenMeta}>} whenPool 조건 셀 목록(각 셀은 최소 `when` + 페이로드).
 * @param {Signals} [signals] 현재 축 키맵.
 * @returns {object|null} 매치·픽된 셀(원본 참조) 또는 null.
 */
export function pickConditional(rand, whenPool, signals) {
  if (!Array.isArray(whenPool) || whenPool.length === 0) return null;
  const matches = whenPool.filter((cell) => cell && matchesWhen(cell.when, signals));
  if (matches.length === 0) return null;
  return matches[Math.floor(rand() * matches.length)];
}
