/**
 * LUMI — 베트남어(라틴) 이름→숫자 매핑 (로케일 레이어 · vi 전용) ★ P6 L2
 *
 * ⚠️ 이 파일은 engine/ 이 아니라 locale/vi/ 에 산다.
 *   라틴 글자·성조·모음 판정은 언어(vi) 종속이므로 엔진(국가·로케일 무관·불변 #1)에
 *   넣지 않는다. locale/ 는 country/locale 전용 구역이라 글자-숫자 표의 정당한 집이다.
 *   (선례: locale/ko/particles.js 의 한글 받침 로직.)
 *
 * 역할: 이름 문자열 → 정규화 → { all:number[], vowels:number[] } digit 배열.
 *   engine/numerology.js nameNumbers 가 이 배열만 받아 사명수·영혼수를 축약한다.
 *   → 이름(PII)은 digit 배열로만 엔진에 진입(이름 문자열은 엔진 미진입).
 *
 * 매핑: 라틴 피타고라스 표 A=1..I=9, J=1..R=9, S=1..Z=8.
 * 정규화: NFD 분해 후 결합 성조부호(U+0300..U+036F) 제거 → "Nguyễn" ≡ "Nguyen".
 *   đ/Đ → d, 대문자화, A-Z 외 문자(공백·하이픈·숫자·기호)는 무시.
 * 모음집합: A, E, I, O, U. **Y 는 자음으로 고정 처리**(규약 — VN 이름 Y 모호성 회피).
 *
 * 순수 함수 · 부작용 0 · DOM/네트워크/rng 0.
 *
 * @module locale/vi/nameMap
 */

/** 라틴 피타고라스 표: 글자(대문자) → 1..9(S~Z 는 1..8). */
const LETTER = {
  A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8, I: 9,
  J: 1, K: 2, L: 3, M: 4, N: 5, O: 6, P: 7, Q: 8, R: 9,
  S: 1, T: 2, U: 3, V: 4, W: 5, X: 6, Y: 7, Z: 8,
};

/** 모음집합(A,E,I,O,U). Y 는 규약상 자음. */
const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

/** 이 로케일의 이름 스킴(라틴 피타고라스). web 이 ko(strokes) 와 분기하는 플래그. */
export const nameMode = 'pythagorean';

/** 이 로케일은 이름수(영혼수·사명수)를 지원한다. web glue 의 이름 푸터 게이팅용. */
export const supportsName = true;

/**
 * 이름 문자열 → 정규화 → { all, vowels } digit 배열.
 * 성조부호를 제거해 성조 유/무가 동일 매핑을 갖는다("Nguyễn" ≡ "Nguyen").
 * 빈/비문자 입력 → { all:[], vowels:[] }.
 *
 * @param {string} name 이름 문자열(성조·공백·하이픈 허용)
 * @returns {{all:number[], vowels:number[]}}
 */
export function nameToDigits(name) {
  /** @type {number[]} */ const all = [];
  /** @type {number[]} */ const vowels = [];
  if (name == null) return { all, vowels };

  const norm = String(name)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // 결합 성조부호 제거
    .replace(/[đĐ]/g, 'd') // 베트남어 đ 는 NFD 로 분해되지 않음 → 명시 치환
    .toUpperCase();

  for (const ch of norm) {
    const v = LETTER[ch];
    if (v === undefined) continue; // A-Z 외(공백·하이픈·숫자) 무시
    all.push(v);
    if (VOWELS.has(ch)) vowels.push(v);
  }
  return { all, vowels };
}

export default nameToDigits;
