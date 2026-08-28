/**
 * ★★**틀 ↔ 렌더** — 자리표시가 든 정본 문자열로 **화면을 재는** 자 (2026-08-28 신설 · 지시 `0114` 조건 3ⓐ).
 *
 * ★**왜** — `0113` 이 유료 퍼널을 **정본 i18n 값**으로 셌다. 잣대는 옳게 골랐는데
 *   `signal.bars.locked` = 「남은 분석 **{n}**개」였고, 화면에는 「남은 분석 **3**개」가 떠 있었다.
 *   `flat.includes(정본)` 은 **빗나갔고 0 으로 셌다.**
 *
 * > ★★★**정본 문자열이 「틀」이면 그것으로 화면을 못 잰다.**
 * >   틀은 **값이 아니다** — 이 저장소의 「틀↔값」 축(미러 결손 ↔ 제품 렌더)의 **다섯 번째 얼굴**이다.
 *
 * ⚠️★**이 자가 못 보는 것**(먼저 적는다):
 *   · **복수형·조사 변형** — `{name}와/과` 처럼 값에 따라 **틀 밖이 바뀌는** 문구는 조각이 안 맞을 수 있다.
 *     ⇒ 그런 자리는 `looseness` 를 낮춰 **가장 긴 조각 하나**로만 잰다(아래 `renderedHas` 의 폴백).
 *   · **줄바꿈·공백 정규화** — 호출부가 평문으로 넘겨야 한다(이 자는 안 고친다).
 *   · **같은 조각이 다른 문구에도 있는 경우** — 조각이 짧으면 **거짓 양성**이 난다. 그래서 최소 길이를 둔다.
 */

/** 자리표시(`{x}`)가 든 「틀」인가. */
export function isTemplate(s) {
  return typeof s === 'string' && /\{[^}]*\}/.test(s);
}

/** 틀을 자리표시로 쪼갠 조각들(공백만인 것은 버린다). */
export function parts(s) {
  return String(s == null ? '' : s).split(/\{[^}]*\}/).map((x) => x.trim()).filter(Boolean);
}

/** 조각이 이보다 짧으면 거짓 양성이 난다 — 「개」·「와」 한 글자로 화면을 맞히지 않는다. */
export const MIN_PART = 2;

/**
 * ★**렌더된 텍스트에 그 문구가 있나** — 틀이면 조각으로, 아니면 그대로.
 *
 * 규칙:
 *   · 틀이 아니면 `includes` 그대로(옛 동작과 바이트 동일).
 *   · 틀이면 **`MIN_PART` 이상인 조각이 전부** 들어 있어야 참.
 *   · 쓸 만한 조각이 하나도 없으면(전부 너무 짧으면) **가장 긴 조각 하나**로 폴백하고,
 *     그것마저 짧으면 ★**판정 불가 = false**(모르면 「있다」라고 하지 않는다).
 *
 * @param {string} rendered 화면에서 거둔 평문
 * @param {string} canonical i18n 정본 값(틀일 수 있다)
 * @returns {boolean}
 */
export function renderedHas(rendered, canonical) {
  const hay = String(rendered == null ? '' : rendered);
  const s = String(canonical == null ? '' : canonical);
  if (!s.trim()) return false;
  if (!isTemplate(s)) return hay.includes(s);
  const ps = parts(s);
  const usable = ps.filter((x) => x.length >= MIN_PART);
  if (usable.length) return usable.every((x) => hay.includes(x));
  const longest = ps.sort((a, b) => b.length - a.length)[0] || '';
  return longest.length >= MIN_PART ? hay.includes(longest) : false;
}

/**
 * ★★**대조군이 정말 갈렸나**(2026-08-28 · 지시 `0114` 조건 3ⓑ).
 *
 * ★**왜** — `0113` 이 KR↔VN 대조군을 세웠는데 `lumi:country` 라는 **키가 없어서**
 *   두 판이 **같은 나라**였다. 그때 나온 「같다」는 **차이 없음이 아니라 대조군이 아님**이었다.
 *
 * > ★★**두 판이 같은 값을 내면 먼저 「대조군이 맞나」를 묻는다.**
 *
 * @param {unknown} a @param {unknown} b
 * @param {string} [what] 무엇을 갈랐다고 주장하나(교란 변수 이름)
 * @returns {{split:boolean, note:string}}
 */
export function controlSplit(a, b, what = '조건') {
  const same = JSON.stringify(a) === JSON.stringify(b);
  return {
    split: !same,
    note: same
      ? `⛔**대조군이 아니다** — 두 판이 같다. \`${what}\` 이 실제로 갈렸는지 먼저 확인해라`
      : `✅ 갈렸다(\`${what}\`)`,
  };
}
