/**
 * LUMI — 띠(干支) (포터블 JS · 국가·로케일 무관)
 * lumi-plan-v2 §3.4·§7.2. 생년 → 띠 인덱스(0~11).
 * 인덱스는 국가 공통, 라벨만 country별(KR rabbit / VN cat) — locale/{kr,vn}/zodiac.json.
 *
 * @module engine/zodiac
 */

/**
 * 생년 문자열에서 띠 인덱스(0~11)를 도출.
 * 라벨은 엔진이 모른다 — 인덱스만 반환하고 locale 레이어가 라벨링.
 * 기준: index 0 = rat. 자(子=쥐) 해는 연도 mod 12 === 4 (1900=庚子).
 * → index = (year + 8) mod 12. 1999 → (2007) mod 12 = 3 (卯, rabbit/cat).
 * @param {string} birth 'YYYY-MM-DD'
 * @returns {number} 0..11 띠 인덱스 (0=rat, 3=rabbit/cat ...)
 */
export function zodiacIndex(birth) {
  const year = parseInt(String(birth).slice(0, 4), 10);
  return (((year + 8) % 12) + 12) % 12;
}
