/**
 * Yeona — 수비학(Numerology) 순수 엔진 (포터블 JS · 국가·로케일 무관) ★ P6 N1/L2
 *
 * 생명수(Life Path)는 생일 자릿수만으로, 사명수(Expression)·영혼수(Soul Urge)는
 * **이미 숫자로 매핑된 배열**만으로 계산한다. 이 엔진은 **이름 문자열을 절대 보지 않는다** —
 * 라틴/한글/성조/모음 지식은 전부 locale/{language}/nameMap.js 소유(불변 #1).
 * 이름=PII 는 digit 배열로만 엔진에 진입 → 로그·서버 페이로드 이름 유출 경로 원천 차단.
 *
 * 순수·결정론: 같은 입력 → 항상 같은 출력. rng 0·시드 무영향(seed.js 미접촉 →
 * 데일리 `hashSeed(birth:date)`·궁합·보드 시드에 전혀 영향 없음). DOM·PHP·네트워크 0.
 *
 * ★마스터넘버 규약(P6): 11·22 만 채택(유지). 33 은 콘텐츠·해석 부담 대비 후순위 →
 * 6 으로 축약한다. VN Thần số học 주류가 11·22 중심이라 정합. 향후 33 승격 시 규약만 확장.
 *
 * @module engine/numerology
 * @typedef {import('./types').Numerology} Numerology
 */

/**
 * 정수의 자릿수 합(양의 정수 가정). 음수·소수는 절댓값·버림으로 방어.
 * @param {number} n
 * @returns {number}
 */
function sumDigits(n) {
  let x = Math.abs(Math.trunc(n));
  let s = 0;
  while (x > 0) {
    s += x % 10;
    x = Math.floor(x / 10);
  }
  return s;
}

/**
 * 마스터넘버(11·22)를 보존하며 한 자리(1..9)까지 축약한다.
 * n 이 11 또는 22 면 그대로 반환. 아니면 자릿수 합을 반복하되, 축약 도중
 * 값이 11·22 가 되면 즉시 멈춰 마스터넘버로 채택한다.
 *
 * ★33 은 마스터가 아니다(P6 규약) → 3+3=6 으로 축약된다.
 * 예: 19→1, 11→11, 22→22, 29→11, 33→6, 39→3.
 *
 * @param {number} n 축약 대상(양의 정수)
 * @returns {number} 1..9 또는 11·22
 */
function reduceKeepMaster(n) {
  let v = Math.abs(Math.trunc(n));
  while (v > 9 && v !== 11 && v !== 22) {
    v = sumDigits(v);
  }
  return v;
}

/**
 * 생명수(Life Path) — 생일 'YYYY-MM-DD' → 1..9 또는 11·22.
 *
 * 규약(단일 확정): 연·월·일 세 성분을 각각 자릿수 합산 후 reduceKeepMaster 로 축약 →
 * 세 축약값을 더한 뒤 최종 reduceKeepMaster. 로케일·국가 불문 동일 숫자(생일만 사용) →
 * 이름 없이도 성립하는 1단계 무마찰 축.
 *
 * @param {string} birth 'YYYY-MM-DD'
 * @returns {number} 생명수(1..9·11·22)
 */
export function lifePathNumber(birth) {
  const s = String(birth);
  const y = reduceKeepMaster(sumDigits(parseInt(s.slice(0, 4), 10) || 0));
  const m = reduceKeepMaster(sumDigits(parseInt(s.slice(5, 7), 10) || 0));
  const d = reduceKeepMaster(sumDigits(parseInt(s.slice(8, 10), 10) || 0));
  return reduceKeepMaster(y + m + d);
}

/**
 * 이름수 — 이미 매핑된 숫자 배열로 사명수·영혼수를 계산한다.
 * 엔진은 어느 배열이 모음인지 모른다(그 판정은 locale nameMap 소유). 축약만 수행.
 *
 * - expression(사명수) = reduceKeepMaster(sum(all))   — 전체 철자
 * - soulUrge(영혼수)   = reduceKeepMaster(sum(vowels)) — 모음만
 *
 * graceful: all 이 비어있으면(이름 미제공/매핑 불가) 전체를 null 반환. all 은 있으나
 * vowels 가 비면(예: 모음 없는 근사) soulUrge 만 null.
 *
 * @param {number[]} all 전체 철자 숫자 배열
 * @param {number[]} vowels 모음 철자 숫자 배열
 * @returns {{expression:number, soulUrge:(number|null)}|null}
 */
export function nameNumbers(all, vowels) {
  if (!Array.isArray(all) || all.length === 0) return null;
  const sum = (arr) => arr.reduce((a, b) => a + (Number(b) || 0), 0);
  const expression = reduceKeepMaster(sum(all));
  const soulUrge =
    Array.isArray(vowels) && vowels.length > 0 ? reduceKeepMaster(sum(vowels)) : null;
  return { expression, soulUrge };
}

export { reduceKeepMaster };
