/**
 * 게이트 **축 감사** — "값이 0이면 출력에서 사라지는 축" 전수 검출 (2026-08-06 신설).
 *
 * ★왜 — 같은 형태를 **세 번** 개별로 발견했다: `L7`(0 FAIL/0 WARN 이 되자 무음) ·
 *   `comp-pending`(마커 0이면 축 자체가 안 보임) · `편입대기미제거`(WARN 개수를 애초에 안 찍었다).
 *   세 번 손으로 잡았으면 구조로 올릴 때다. 개별 발견 → 전수 검출.
 *
 * 결함의 형태: 게이트 detail 문자열이 `n ? \`… ${n} …\` : ""` 처럼 **조건부로** 계수를 낸다.
 *   위반이 있을 때만 숫자가 보이고 0이 되면 문장째 사라진다 →
 *   **"검사해서 0" 과 "검사 안 함" 이 출력상 구별되지 않는다.** 이 웨이브의 반복 실패 그 자체다.
 *
 * ⚠️ **이 검사가 보지 않는 것**(관측 대상을 먼저 적는다):
 *   · `add()` 의 **detail 인자**만 본다. log(4번째 인자)·console 직접 출력은 안 본다.
 *   · 계수 판별은 **표기 기반**이다(`.length` · `counts[…]` · `…Count`). 다른 이름으로 센 값은 못 본다.
 *   · "0에서도 출력된다"를 **실행으로 확인하지 않는다** — 정적 형태만 본다.
 *     (실행 확인은 각 검사를 0 입력으로 돌려야 하는데, 그러려면 15개 검사를 전부 주입 가능하게
 *      리팩터해야 한다. 지금 하지 않는 이유를 적어 둔다 — 안 적으면 다음에 "확인했다"로 읽힌다.)
 *
 * 판정: **베이스라인 소급 금지**(golden 린트와 같은 처리). 현행 조건부 축은 목록으로 등재하고
 *   개수를 고정한다 — **늘면 FAIL**, 줄어드는 건 자유. 한꺼번에 고치라는 뜻이 아니라
 *   새로 만드는 축은 처음부터 무조건 출력하라는 뜻이다.
 *
 *   node tools/gate-axis-audit.mjs
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
export const GATE = join(ROOT, '.claude', 'skills', 'lumi-qa', 'qa-gate.mjs');

/** 계수처럼 보이는 표기. 이름으로 판별한다 — 그래서 다른 이름으로 센 값은 못 본다(위 한계). */
const COUNTER = /\.length\b|\.size\b|counts\[|\b\w+Count\b|\b\w+Len\b/;

/** `name(` 의 여는 괄호부터 짝이 맞는 닫는 괄호까지. 문자열·템플릿 안의 괄호는 세지 않는다. */
export function callArgs(src, name) {
  const out = [];
  const RE = new RegExp(`(?<![\\w$.])${name}\\s*\\(`, 'g');
  let m;
  while ((m = RE.exec(src))) {
    let depth = 0, q = null, start = m.index + m[0].length;
    let i = start - 1;
    const commas = [];
    for (; i < src.length; i += 1) {
      const ch = src[i];
      if (q) { if (ch === '\\') i += 1; else if (ch === q) q = null; continue; }
      if (ch === '\'' || ch === '"' || ch === '`') { q = ch; continue; }
      if (ch === '(' || ch === '[' || ch === '{') depth += 1;
      else if (ch === ')' || ch === ']' || ch === '}') { depth -= 1; if (!depth) break; }
      else if (ch === ',' && depth === 1) commas.push(i);
    }
    const bounds = [start, ...commas.map((c) => c + 1), i];
    const args = [];
    for (let k = 0; k < bounds.length - 1; k += 1) {
      args.push(src.slice(bounds[k], k + 2 < bounds.length ? bounds[k + 1] - 1 : i).trim());
    }
    out.push(args);
  }
  return out;
}

/**
 * detail 표현식이 **조건부로만** 계수를 내는가.
 * 삼항(`?:`)의 두 갈래 중 한쪽에만 계수가 있으면 참(0 쪽에서 축이 사라진다).
 */
export function dropsAtZero(detail) {
  const q = detail.indexOf('?');
  if (q < 0) return false;
  const colon = branchColon(detail, q);
  if (colon < 0) return false;
  // ★ 규칙을 **좁혔다.** 넓게 잡으면 오검이 는다(실측 3 → 8 로 늘었고 그중 최소 2건이 오검이었다 —
  //   계수를 변수(`blockLine`)에 미리 넣어 무조건 찍는 형태를 "사라진다"로 읽었다).
  //   그래서 **실제로 문장째 사라지는 형태**만 본다: 한 갈래가 계수를 찍고 **다른 갈래가 빈 문자열**.
  //   이것이 `편입대기미제거` 결함의 정확한 모양이다.
  // 못 잡는 것(적어 둔다): 갈래가 산문("통과")이라 숫자만 사라지는 형태는 **행 자체는 남으므로**
  //   여기서 세지 않는다. 행이 없어지는 것과 숫자가 없어지는 것은 다른 심각도다.
  const yes = detail.slice(q + 1, colon).trim();
  // ★ 갈래의 **끝**을 잘라야 한다 — 삼항이 괄호 안에 있으면(`x + (n ? \`…\` : "")`) 남은 문자열이
  //   `"")` 가 돼 빈 문자열 판정이 어긋난다. 실제로 이 도구가 **자기가 잡으려던 그 자리**(comp block)를
  //   못 잡았다. 닫히지 않은 첫 `)`·`}` 에서 자른다.
  const no = ((s) => {
    let depth = 0, q2 = null;
    for (let i = 0; i < s.length; i += 1) {
      const ch = s[i];
      if (q2) { if (ch === '\\') i += 1; else if (ch === q2) q2 = null; continue; }
      if (ch === '\'' || ch === '"' || ch === '`') { q2 = ch; continue; }
      if ('([{'.includes(ch)) depth += 1;
      else if (')]}'.includes(ch)) { if (!depth) return s.slice(0, i).trim(); depth -= 1; }
    }
    return s.trim();
  })(detail.slice(colon + 1));
  const emits = (x) => (x.match(/\$\{[^}]*\}/g) || []).some((i) => COUNTER.test(i));
  const empty = (x) => x === '""' || x === "''" || x === '``';
  return (emits(yes) && empty(no)) || (emits(no) && empty(yes));
}

/** 삼항의 갈래를 가르는 `:` 위치 — 따옴표·템플릿·괄호 안의 `:` 는 세지 않는다. */
export function branchColon(src, from) {
  let depth = 0, q = null;
  for (let i = from + 1; i < src.length; i += 1) {
    const ch = src[i];
    if (q) { if (ch === '\\') i += 1; else if (ch === q) q = null; continue; }
    if (ch === '\'' || ch === '"' || ch === '`') { q = ch; continue; }
    if ('([{'.includes(ch)) depth += 1;
    else if (')]}'.includes(ch)) depth -= 1;
    else if (ch === ':' && depth === 0) return i;
    else if (ch === '?' && depth === 0) return -1;   // 중첩 삼항 — 판정하지 않는다
  }
  return -1;
}

/**
 * 현행 조건부 축 — **베이스라인**(소급 금지 · 줄어들기만 해야 한다).
 * 새 축은 처음부터 무조건 출력하도록 만든다. 여기 숫자를 올리려면 사유를 적어라.
 */
export const CONDITIONAL_KNOWN = [
  ['comp block', '계수(편입대기미제거)는 blockLine 에 **무조건** 찍힌다 — 조건부인 것은 뒤에 붙는 산문뿐'],
];

/**
 * 반대 갈래가 **산문**이라 숫자만 사라지는 형태 — 규칙을 좁히면서 **안 세게 된 것**.
 * 안 세면 `축 45` 가 전수처럼 읽힌다 → "검사해서 0" 과 "검사 안 함" 의 구별을 여기서도 지킨다.
 */
export function proseBranch(detail) {
  const q = detail.indexOf('?');
  if (q < 0) return false;
  const colon = branchColon(detail, q);
  if (colon < 0) return false;
  const emits = (x) => (x.match(/\$\{[^}]*\}/g) || []).some((i) => COUNTER.test(i));
  const yes = detail.slice(q + 1, colon).trim();
  const no = detail.slice(colon + 1).trim();
  const empty = (x) => x === '""' || x === "''" || x === '``';
  return (emits(yes) !== emits(no)) && !empty(yes) && !empty(no);
}

export function audit(src = readFileSync(GATE, 'utf8')) {
  const calls = callArgs(src, 'add').filter((a) => a.length >= 3);
  const prose = calls.filter((a) => !dropsAtZero(a[2]) && proseBranch(a[2])).length;
  const names = calls.filter((a) => dropsAtZero(a[2]))
    .map((a) => a[1].replace(/["'`]/g, '').slice(0, 28));
  const known = new Set(CONDITIONAL_KNOWN.map(([n]) => n));
  return {
    // ★ 세 버킷은 **서로소**여야 합이 의미를 갖는다(어제 71 = 32+16+21+1+1 과 같은 처리).
    //   `always` 를 `axes - conditional` 로 두면 산문 7건이 "항상 출력"에 섞여 모집단이 흐려진다.
    axes: calls.length,
    prose,
    conditional: names.length,
    always: calls.length - names.length - prose,
    names,
    unregistered: names.filter((n) => !known.has(n)),
  };
}

if (process.argv[1] && import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  const r = audit();
  // 모집단을 먼저 찍고 쪼갠다 — 부분을 먼저 찍으면 나머지가 부분집합인지 별개인지 안 보인다.
  console.log(`축 ${r.axes} = 항상출력 ${r.always} + 문장째사라짐 ${r.conditional}(등재 ${CONDITIONAL_KNOWN.length}`
    + ` · 미등재 ${r.unregistered.length}) + 숫자만사라짐 ${r.prose}(미검사 · 행은 남는다)`
    + `  [합 ${r.always + r.conditional + r.prose}/${r.axes}]`);
  for (const n of r.names) console.log(`  조건부  ${n}`);
  console.log(r.unregistered.length
    ? `\nFAIL — 미등재 ${r.unregistered.join(', ')}. 0이어도 찍게 고치거나 사유와 함께 등재해라.`
    : '\n통과 — 미등재 조건부 축 0');
  process.exit(r.unregistered.length ? 1 : 0);
}
