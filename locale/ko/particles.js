/**
 * LUMI — 한국어 조사 자동선택 리졸버 (로케일 레이어 · ko 전용)
 *
 * ⚠️ 이 파일은 engine/ 이 아니라 locale/ko/ 에 산다.
 *   받침/한글 로직은 언어(ko) 종속이므로 엔진(국가·로케일 무관 · 불변 #1)에 넣지 않는다.
 *   locale/ 는 country/locale 전용 구역이라 한글 상수·조사 규칙의 정당한 집이다.
 *
 * 콘텐츠 팩(content/ko/*.json)은 이름 뒤 조사를 조사쌍 마커로 표기한다.
 *   예) "{A}(이)랑 {B}은/는 잘 맞아요"
 * engine/relationship.js fillTemplate 이 {A}{B}→이름을 치환한 뒤,
 * web 표시 직전 이 resolveParticles 가 이름 마지막 글자 받침을 보고 조사쌍을 택1한다.
 *
 * 순수 함수 · 부작용 0 · DOM/네트워크 0.
 *
 * @module locale/ko/particles
 */

/**
 * 한글 음절의 받침(종성) 유무 판정.
 * 한글 음절 영역: U+AC00 ~ U+D7A3. (code - 0xAC00) % 28 !== 0 → 받침 있음.
 * 한글 음절이 아니면(영문·숫자·기호) 받침 없음으로 취급(무받침형 폴백).
 * @param {string} ch 직전 한 글자
 * @returns {boolean} 받침(종성)이 있으면 true
 */
export function hasJongseong(ch) {
  if (!ch) return false;
  const code = ch.charCodeAt(0);
  if (code < 0xac00 || code > 0xd7a3) return false; // 한글 음절 아님 → 무받침 취급
  return (code - 0xac00) % 28 !== 0;
}

/**
 * 조사쌍 마커 → { 받침 O 형태, 받침 X 형태 }.
 * 받침 O: 은·이·을·과·이랑·으로 / 받침 X: 는·가·를·와·랑·로.
 * @type {Record<string, [string, string]>} [받침있음, 받침없음]
 */
const PAIRS = {
  '은/는': ['은', '는'],
  '이/가': ['이', '가'],
  '을/를': ['을', '를'],
  '와/과': ['과', '와'],
  '(이)랑': ['이랑', '랑'],
  '(으)로': ['으로', '로'],
  '아/야': ['아', '야'], // 호격(부름): 받침 O → 아(지훈아), 받침 X → 야(서연아? → 연=받침O; 민수야)
};

// 마커 하나 바로 앞의 글자를 캡처. \(이\)랑 · \(으\)로 는 괄호 이스케이프.
const MARKER_RE = /(.)(은\/는|이\/가|을\/를|와\/과|\(이\)랑|\(으\)로|아\/야)/g;

/**
 * 「코드가 준 내 대명사」 자리 표식(사용자 글자가 아닌 사설 영역 문자 U+E000). 글자만 보면 대명사 「나」와
 * 이름(「김 나」·상대 닉네임 「나」)을 못 가른다 — 이름을 넣는 쪽이 이 표식으로 넣고 바로 `fillSelfSlot` 로 되돌린다.
 */
export const SELF_SLOT = String.fromCharCode(0xe000);

/**
 * 표식을 표시명으로 되돌린다. 표시명이 대명사 「나」이고 주격이면 「내가」.
 * @param {string} text
 * @param {string} label 내 표시명
 * @returns {string}
 */
export function fillSelfSlot(text, label) {
  const s = String(text);
  const subject = label === '나' ? s.split(`${SELF_SLOT}이/가`).join('내가') : s;
  return subject.split(SELF_SLOT).join(label);
}

/**
 * 텍스트 안의 조사쌍 마커를 직전 글자 받침에 맞게 해소한다.
 * 마커가 없으면 원문을 그대로 반환. 여러 마커가 있어도 각각 독립 판정.
 * @param {string} text 조사쌍 마커를 포함할 수 있는 문자열
 * @returns {string} 조사가 해소된 문자열
 */
export function resolveParticles(text) {
  if (text == null) return text;
  return String(text).replace(MARKER_RE,(_m, prev, marker) => {
    const forms = PAIRS[marker];
    if (!forms) return prev + marker; // 안전: 미지원 마커는 원문 보존
    const [withJong, withoutJong] = forms;
    // (으)로 만 ㄹ 받침(종성 번호 8)이 무받침처럼 「로」를 받는다.
    const rieulRo = marker === '(으)로' && hasJongseong(prev) && (prev.charCodeAt(0) - 0xac00) % 28 === 8;
    return prev + (hasJongseong(prev) && !rieulRo ? withJong : withoutJong);
  });
}

/**
 * 「님」 중복 제거(표시 전용) — 저장한 이름이 「팀장님」처럼 「님」으로 끝나면 문장의 `{name}님` 이 「팀장님님」이 된다.
 * 저장된 이름·시드·캐시키는 건드리지 않는다. 뒤따르는 조사는 원래 「님」에 맞춰 쓴 글자라 그대로 맞는다.
 *
 * `honorificTail` = 치환 자리를 아는 곳(i18n `t()` · 방 머리 칩)용: 이름 뒤에 올 문장 조각에서 겹치는 「님」을 뗀다.
 * @param {unknown} name 자리에 넣는 값
 * @param {string} tail 자리표시 바로 뒤 글자
 * @returns {string}
 */
export function honorificTail(name, tail) {
  return String(name).endsWith('님') && tail.startsWith('님') ? tail.slice(1) : tail;
}

/**
 * 이미 채워진 문장(엔진 `fillTemplate` 결과)용 — 자리를 알 수 없어 겹친 「님」을 하나로 줄인다.
 * @param {string} text
 * @returns {string}
 */
export function dropDoubleHonorific(text) {
  return String(text).replace(/님(?=님)/g, '');
}

export default resolveParticles;
