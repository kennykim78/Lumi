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

/**
 * 완전 축약: 자릿수 합을 1..9 가 될 때까지 반복한다(마스터넘버 미채택).
 * 개인일(Personal Day) 규약 — 하루 단위 리듬 수는 11·22 를 보존하지 않고 한 자리로 접는다.
 * @param {number} n 축약 대상(양의 정수)
 * @returns {number} 1..9 (0 입력은 0 방어 후 9 로 감김 없이 0→반복탈출→0 은 caller 가 없음)
 */
function reduceToOne(n) {
  let v = Math.abs(Math.trunc(Number(n) || 0));
  while (v > 9) v = sumDigits(v);
  return v;
}

/**
 * 오늘의 개인일(Personal Day) — (생일, 날짜) → 1..9. 순수·결정론.
 *
 * 규약(단일 확정, 정통 수비학):
 *   personalYear  = reduceToOne(생월 + 생일 + reduceToOne(해당연도))
 *   personalMonth = reduceToOne(personalYear + 해당월)
 *   personalDay   = reduceToOne(personalMonth + 해당일)
 * 개인일은 마스터넘버(11·22)를 보존하지 않고 1..9 로 완전 축약한다(lifePathNumber 와 다른 스킴).
 * lifePathNumber/nameNumbers/reduceKeepMaster 는 미접촉(freeze).
 *
 * 생일에 월·일이 없으면(연도만·부분) null. 날짜가 불완전해도 null.
 * @param {string} birth 'YYYY-MM-DD'(부분 허용 → null)
 * @param {string} date 'YYYY-MM-DD'
 * @returns {number|null} 1..9 또는 null
 */
export function personalDayNumber(birth, date) {
  const b = String(birth || '');
  const dt = String(date || '');
  const bMonth = parseInt(b.slice(5, 7), 10);
  const bDay = parseInt(b.slice(8, 10), 10);
  if (!Number.isFinite(bMonth) || !Number.isFinite(bDay) || bMonth < 1 || bDay < 1) return null;
  const dYear = parseInt(dt.slice(0, 4), 10);
  const dMonth = parseInt(dt.slice(5, 7), 10);
  const dDay = parseInt(dt.slice(8, 10), 10);
  if (!Number.isFinite(dYear) || !Number.isFinite(dMonth) || !Number.isFinite(dDay)) return null;
  if (dMonth < 1 || dDay < 1) return null;
  const personalYear = reduceToOne(bMonth + bDay + reduceToOne(dYear));
  const personalMonth = reduceToOne(personalYear + dMonth);
  return reduceToOne(personalMonth + dDay);
}

/* ══════════════════════════════════════════════════════════════════════
 * 한글 성명 수리(數理) — 81수리 순수 계층 ★ WAVE C1 (P10 ③)
 *
 * ⚠️ 이 블록도 **숫자만** 다룬다. 한글 자모·이름 문자열·획수표는 전부
 *    locale/ko/nameMap.js 소유(불변 #1). 여기 진입하는 값은 이미 계산된 획수(정수)뿐.
 *    → 엔진에는 한글 리터럴 0·이름 문자열 미진입. rng 0·seed.js 미접촉(불변 #3).
 *
 * 라틴 피타고라스(lifePath/nameNumbers)와 **다른 스킴**이다: 한글 성명학은
 *    글자 획수 → 4격(원·형·이·정) → 81수리 길흉. 그래서 위 함수들과 별개.
 * ══════════════════════════════════════════════════════════════════════ */

/**
 * 81수리 길수 목록(good). 전통 성명학 길수표의 문서화된 근사 —
 * 100% 학술 일치보다 **결정론·일관성**을 우선한다(값은 여기 고정·불변).
 */
const SURI_GOOD = new Set([
  1, 3, 5, 6, 7, 8, 11, 13, 15, 16, 17, 18, 21, 23, 24, 25, 29, 31, 32, 33,
  35, 37, 39, 41, 45, 47, 48, 52, 57, 63, 65, 67, 68, 81,
]);

/** 81수리 흉수 목록(caution). good 도 caution 도 아니면 mid(보통). */
const SURI_CAUTION = new Set([
  2, 4, 9, 10, 12, 14, 19, 20, 22, 26, 27, 28, 30, 34, 36, 40, 42, 43, 44,
  46, 49, 50, 53, 54, 56, 59, 60, 62, 64, 66, 69, 70, 71, 72, 74, 76, 79, 80,
]);

/**
 * 81수리 길흉표: 1..81 → 'good' | 'mid' | 'caution'.
 * SURI_GOOD/SURI_CAUTION 에서 파생(모듈 로드 시 1회 동결). 나머지 = 'mid'.
 * 분포(고정): good 34 · caution 38 · mid 9(= 38,51,55,58,61,73,75,77,78).
 * @type {Readonly<Record<number, ('good'|'mid'|'caution')>>}
 */
export const SURI_TIER = Object.freeze(
  (() => {
    /** @type {Record<number, ('good'|'mid'|'caution')>} */
    const t = {};
    for (let i = 1; i <= 81; i++) {
      t[i] = SURI_GOOD.has(i) ? 'good' : SURI_CAUTION.has(i) ? 'caution' : 'mid';
    }
    return t;
  })(),
);

/**
 * 획수 합 → 81수리(1..81)로 축약한다.
 *
 * 규약(단일 확정): `((|trunc(n)| - 1) % 81) + 1`.
 *   - 81 배수를 포함해 81 로 접힌다: 81→81, 162→81(= 81의 배수는 81).
 *   - 81 을 넘긴 다음 값이 1 로 감긴다: 82→1, 163→1.
 *   - 0/빈 입력은 0 방어로 81 을 반환한다(음수·소수는 절댓값·버림).
 *
 * 예: 1→1, 80→80, 81→81, 82→1, 161→80, 162→81, 163→1, 0→81.
 *
 * @param {number} n 획수 합(정수 가정)
 * @returns {number} 81수리 수(1..81)
 */
export function reduce81(n) {
  const m = Math.abs(Math.trunc(Number(n) || 0));
  if (m === 0) return 81; // 0 방어(guard): 획수 0·빈 grid → 81
  return ((m - 1) % 81) + 1;
}

/**
 * 성명 4격(원·형·이·정)의 raw 획수 합 → 각각 81수리 수 + 길흉 tier.
 * 입력 grids 는 **숫자만**(획수 합) — 이름 문자열·한글 미진입.
 * grids 는 locale/ko/nameMap.js `strokeGrids` 가 만든다.
 *
 * @param {{won:number, hyeong:number, i:number, jeong:number}} grids 4격 raw 획수 합
 * @returns {{won:{n:number,tier:string}, hyeong:{n:number,tier:string}, i:{n:number,tier:string}, jeong:{n:number,tier:string}}}
 */
export function sagyeokTiers(grids) {
  const g = grids || {};
  /** @param {number} v */
  const one = (v) => {
    const n = reduce81(v);
    return { n, tier: SURI_TIER[n] };
  };
  return {
    won: one(g.won),
    hyeong: one(g.hyeong),
    i: one(g.i),
    jeong: one(g.jeong),
  };
}
