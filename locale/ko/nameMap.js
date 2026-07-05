/**
 * LUMI — 한국어 이름→획수 매핑 (로케일 레이어 · ko 전용) ★ WAVE C1 (P10 ③)
 *
 * ⚠️ 이 파일은 engine/ 이 아니라 locale/ko/ 에 산다(particles.js 와 같은 구역).
 *   한글 자모·음절 분해·획수 지식은 언어(ko) 종속이므로 엔진(국가·로케일 무관·불변 #1)에
 *   넣지 않는다. locale/ 는 country/locale 전용 구역이라 한글 획수표의 정당한 집이다.
 *
 * 역할(성명 수리): 이름 문자열 → 음절별 자모 획수 합(number[]) → 4격(원·형·이·정) raw 합.
 *   engine/numerology.js `sagyeokTiers(grids)` 가 이 raw 합(숫자만)을 받아 81수리·길흉을 낸다.
 *   → 이름(PII)은 획수 배열로만 엔진에 진입(이름 문자열은 엔진 미진입).
 *
 * ★ 스킴: 라틴 피타고라스(vi/nameMap.js)와 **다르다**. 한글은 글자 획수 → 4격 → 81수리.
 *   web 은 `nameMode`('strokes' vs 'pythagorean') 로 두 로케일을 분기한다.
 *
 * ⚠️ 부채(문서화된 근사): JAMO_STROKES 는 한글 자모 획수의 **자체 일관 표준**이다.
 *   한자 원획(본래 성명학은 한자 획수 기준)은 미지원 → 근사. 값 자체보다 **결정론·일관성**이
 *   검증 대상이다(같은 이름 → 항상 같은 획수·격·수리). 승격 시 표만 교체하면 된다.
 *
 * 순수 함수 · 부작용 0 · DOM/네트워크/rng 0.
 *
 * @module locale/ko/nameMap
 */

/** 이 로케일의 이름 스킴. web 이 vi(pythagorean) 와 분기하는 플래그. */
export const nameMode = 'strokes';

/** KR 은 이제 이름 수리(획수)를 지원한다(스텁→승격). web 이름 푸터 게이팅용. */
export const supportsName = true;

/**
 * 한글 자모 획수표(문서화된 근사). 초성/중성/종성이 공유하는 자모 grapheme → 획수.
 * 쌍자음·복합 종성은 구성 자모의 합으로 계산한다(예: ㄳ=ㄱ+ㅅ=1+2=3).
 * @type {Readonly<Record<string, number>>}
 */
export const JAMO_STROKES = Object.freeze({
  // 자음(단·쌍)
  ㄱ: 1, ㄲ: 2, ㄴ: 1, ㄷ: 2, ㄸ: 4, ㄹ: 3, ㅁ: 3, ㅂ: 4, ㅃ: 8,
  ㅅ: 2, ㅆ: 4, ㅇ: 1, ㅈ: 2, ㅉ: 4, ㅊ: 3, ㅋ: 2, ㅌ: 3, ㅍ: 4, ㅎ: 3,
  // 모음
  ㅏ: 2, ㅐ: 3, ㅑ: 3, ㅒ: 4, ㅓ: 2, ㅔ: 3, ㅕ: 3, ㅖ: 4, ㅗ: 2, ㅘ: 4,
  ㅙ: 5, ㅚ: 3, ㅛ: 3, ㅜ: 2, ㅝ: 4, ㅞ: 5, ㅟ: 3, ㅠ: 3, ㅡ: 1, ㅢ: 2, ㅣ: 1,
});

/** 초성 19 자모(유니코드 조합 순서). */
const CHO = [
  'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ',
  'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
];

/** 중성 21 자모(유니코드 조합 순서). */
const JUNG = [
  'ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ',
  'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ',
];

/**
 * 종성 28(인덱스 0 = 받침 없음). 복합 종성은 구성 자모 획수의 합으로 미리 산출한 값.
 * ㄳ=3 ㄵ=3 ㄶ=4 ㄺ=4 ㄻ=6 ㄼ=7 ㄽ=5 ㄾ=6 ㄿ=7 ㅀ=6 ㅄ=6.
 * @type {number[]}
 */
const JONG_STROKES = [
  0, // (받침 없음)
  1, // ㄱ
  2, // ㄲ
  3, // ㄳ = ㄱ1 + ㅅ2
  1, // ㄴ
  3, // ㄵ = ㄴ1 + ㅈ2
  4, // ㄶ = ㄴ1 + ㅎ3
  2, // ㄷ
  3, // ㄹ
  4, // ㄺ = ㄹ3 + ㄱ1
  6, // ㄻ = ㄹ3 + ㅁ3
  7, // ㄼ = ㄹ3 + ㅂ4
  5, // ㄽ = ㄹ3 + ㅅ2
  6, // ㄾ = ㄹ3 + ㅌ3
  7, // ㄿ = ㄹ3 + ㅍ4
  6, // ㅀ = ㄹ3 + ㅎ3
  3, // ㅁ
  4, // ㅂ
  6, // ㅄ = ㅂ4 + ㅅ2
  2, // ㅅ
  4, // ㅆ
  1, // ㅇ
  2, // ㅈ
  3, // ㅊ
  2, // ㅋ
  3, // ㅌ
  4, // ㅍ
  3, // ㅎ
];

const HANGUL_BASE = 0xac00;
const HANGUL_LAST = 0xd7a3;

/**
 * 이름 문자열 → 각 **음절(글자)**의 자모 획수 합 배열(성명 순서).
 * 한글 완성형 음절만 분해(초성+중성+종성 획수 합). 비한글 문자(공백·라틴·기호)는 skip(graceful).
 * 빈/비한글 입력 → [].
 *
 * @param {string} name 이름 문자열(예: '김하늘')
 * @returns {number[]} 음절별 획수 합(예: 김=?, 하=?, 늘=?)
 */
export function nameToStrokes(name) {
  /** @type {number[]} */ const out = [];
  if (name == null) return out;
  for (const ch of String(name)) {
    const code = ch.codePointAt(0);
    if (code === undefined || code < HANGUL_BASE || code > HANGUL_LAST) continue; // 비한글 skip
    const s = code - HANGUL_BASE;
    const cho = Math.floor(s / 588);
    const jung = Math.floor((s % 588) / 28);
    const jong = s % 28;
    const strokes =
      (JAMO_STROKES[CHO[cho]] || 0) +
      (JAMO_STROKES[JUNG[jung]] || 0) +
      JONG_STROKES[jong];
    out.push(strokes);
  }
  return out;
}

/**
 * 음절별 획수 배열 → 성명학 4격(원·형·이·정)의 raw 획수 합.
 * 성(姓) 1글자 가정(strokes[0]), 명(名) = 나머지.
 *   - 원격(元) = 명 획수 합
 *   - 형격(亨) = 성 + 명 첫 글자
 *   - 이격(利) = 성 + 명 마지막 글자
 *   - 정격(貞·總) = 전체 합
 * 글자 수 방어(graceful): 0글자→전부 0 · 1글자(외자)→4격 동일값 · 2글자→형격=이격.
 * raw 합만 반환(81수리 축약은 engine sagyeokTiers 담당). 순수·rng0.
 *
 * @param {number[]} strokes nameToStrokes 결과
 * @returns {{won:number, hyeong:number, i:number, jeong:number}}
 */
export function strokeGrids(strokes) {
  const s = Array.isArray(strokes) ? strokes.filter((n) => Number.isFinite(n)) : [];
  if (s.length === 0) return { won: 0, hyeong: 0, i: 0, jeong: 0 };
  if (s.length === 1) {
    // 외자(단일 음절): 4격을 그 획수로 동일 처리(graceful)
    return { won: s[0], hyeong: s[0], i: s[0], jeong: s[0] };
  }
  const surname = s[0];
  const given = s.slice(1);
  const total = s.reduce((a, b) => a + b, 0);
  const givenSum = given.reduce((a, b) => a + b, 0);
  return {
    won: givenSum, // 원격 = 명(이름) 획수 합
    hyeong: surname + given[0], // 형격 = 성 + 명 첫 글자
    i: surname + given[given.length - 1], // 이격 = 성 + 명 마지막 글자
    jeong: total, // 정격 = 전체 합
  };
}

/**
 * 하위호환 스텁(피타고라스 계약). strokes 모드에선 web 이 nameMode 로 분기하므로 미사용.
 * KR 은 획수 스킴이라 여기선 항상 빈 배열(피타고라스 digit 미산출).
 *
 * @param {string} _name 이름 문자열(무시)
 * @returns {{all:number[], vowels:number[]}}
 */
export function nameToDigits(_name) {
  return { all: [], vowels: [] };
}

// 기본 export 는 하위호환을 위해 nameToDigits 로 유지한다(web/numerology.js 가 default 를
// {all,vowels} 형태로 소비 중). strokes 경로는 named export(nameToStrokes/strokeGrids)로 노출 →
// C2 가 nameMode 로 분기해 named 를 소비한다.
export default nameToDigits;
