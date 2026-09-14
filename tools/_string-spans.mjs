/**
 * ★★**어떤 자리가 문자열 안인가** — 상시 자들이 같이 쓰는 한 자리(지시 `0234` 조건 3-c).
 *
 * ★**왜 이 파일이 생겼나** — `0231` 조건 3 이 축을 세웠다: ★★**인용된 단언은 단언이 아니다.**
 *   `0232` 4-a 가 `0226-abs-census` 에 그 물음을 붙였고(**줄 전체를 지워 보는 어림이 아니라 자리로**),
 *   `0233` 4-b 가 **같은 병을 앓는 자 둘**을 목록에 올렸다(`count-locks` · `hollow-assert`).
 *   그 둘은 **줄에서 `assert.` 를 물고 자리를 안 물었다** ⇒ **문자열 안의 단언을 진짜로 셌다.**
 *
 * ⚠️★**그 병이 실제로 물었다** — `0233` 이 자기 시험을 **비켜 써야** 했다
 *   (`` `${'assert'}.equal(…)` `` 로 쪼갬). ★**비켜 써야 했다는 것 자체가 그 병이 살아 있다는 증거**였다.
 *   `0234` 4-a 가 그 비켜 쓴 자리를 **원래 꼴로 되돌린다** — 되돌아간 것이 이 고침의 증거다.
 *
 * ★**왜 `0226-abs-census` 를 부르지 않고 여기 두나** — 그쪽은 **한 회차의 자**이고
 *   이쪽은 **상시 자 둘이 매번 부르는 자리**다. 상시가 회차 자에 매달리면 그 회차 자를 못 옮긴다.
 *   ⇒ **두 벌을 두되 갈라지지 못하게 한다** — `_string-spans.test.mjs` 가 두 구현을
 *   **저장소 전체 줄**에 대고 대 보고 **하나라도 다르면 운다**(⛔주석의 약속이 아니라 잠금).
 *
 * ⚠️**이 자가 못 보는 것**: 여러 줄에 걸친 문자열(템플릿 리터럴의 줄바꿈) — **한 줄 단위**로 본다.
 *   ⇒ 줄이 끊긴 자리는 **판정하지 않는 쪽**이 아니라 **그 줄만 보고 판정한다**(어림이 남아 있다 · 적어 둔다).
 */

/**
 * 한 줄에서 **문자열 리터럴이 차지하는 구간** — `[시작, 끝)` 목록. 이스케이프를 넘긴다.
 * @param {string} line
 * @returns {Array<[number, number]>}
 */
export function stringSpans(line) {
  const spans = [];
  const s = String(line);
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i];
    if (c !== "'" && c !== '"' && c !== '`') continue;
    const start = i;
    i += 1;
    while (i < s.length && s[i] !== c) { if (s[i] === '\\') i += 1; i += 1; }
    spans.push([start, Math.min(i, s.length - 1) + 1]);
  }
  return spans;
}

/** 그 자리가 문자열 안인가. */
export const inString = (spans, at) => spans.some(([a, b]) => at >= a && at < b);

/**
 * ★**그 줄에 「진짜」 `assert.` 가 있나** — 문자열 안의 것은 **안 센다**.
 * @param {string} line
 * @param {RegExp} [re] 기본 `/assert\./g`. ⛔`g` 플래그가 필요하다(자리를 여럿 본다).
 */
export function hasRealAssert(line, re = /assert\./g) {
  const spans = stringSpans(line);
  const rx = new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`);
  let m;
  while ((m = rx.exec(String(line)))) if (!inString(spans, m.index)) return true;
  return false;
}
