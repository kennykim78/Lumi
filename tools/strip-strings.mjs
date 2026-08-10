/**
 * 문자열 리터럴 제거 — **템플릿의 `${…}` 안은 코드라서 남긴다.**
 *
 * ★왜(2026-08-09 교정): `engine purity` 가 `\b(document|window)\b` 를 **문자열 안에서도** 잡아
 *   테스트 제목 `outside the window` 를 브라우저 전역 접근으로 판정했다 — **하루에 2건 실측.**
 *   `window.foo` 를 **접근하는 것**과 문자열 안에 그 **낱말이 있는 것**은 다른 사건이다.
 *   → **린트를 낮춘 게 아니라 대상을 정확히 한 것이다.** 검사 범위는 그대로고 판별만 정확해졌다.
 *   양방향 확인은 `tools/strip-strings.test.mjs`(실제 `window.` 접근은 여전히 FAIL).
 * ⚠️ **이 헬퍼가 못 보는 것:** 정규식 리터럴 안의 낱말(`/window/`)은 문자열이 아니라 그대로 남는다.
 * ⚠️ **잘못 셀 수 있는 것:** 템플릿 안 `${}` 가 3중 이상 중첩되면 마지막 중괄호를 못 물 수 있다.
 */
export const stripStrings = (s) => s
  .replace(/`(?:\\[\s\S]|\$\{(?:[^{}]|\{[^}]*\})*\}|[^\\`])*`/g,
    (m) => (m.match(/\$\{(?:[^{}]|\{[^}]*\})*\}/g) || []).join(" "))
  .replace(/'(?:\\.|[^'\\])*'/g, "''")
  .replace(/"(?:\\.|[^"\\])*"/g, '""');

/* ═══════════════════════════════════════════════════════════════════════
 * `stripComments` — 위와 **반대 방향의 형제**(2026-08-10 신설).
 *
 * ★왜 따로 필요한가 — `stripStrings` 는 문자열을 지우고 코드를 남긴다. 반대로
 *   **"이 소스가 `t('key')` 를 정말 호출하는가"** 를 물으려면 **키를 담은 문자열은 남기고
 *   주석만 지워야** 한다. 같은 파일에 둘을 나란히 두는 이유: 둘 다 「문자열을 구조로
 *   해석하는 코드」라 한곳에서 같은 규율(뮤테이션 대조·전수 커버리지)로 잠근다.
 *   실사용: `.claude/skills/lumi-qa/policy-notices.mjs`(주석 처리된 고지 호출 오통과 차단).
 *
 * ⚠️ **안 보는 것 / 못 보는 것**(먼저 적는다):
 *   · **죽은 코드는 안 본다** — `if (false) { t('key') }` 는 주석이 아니라 코드다. 실행 여부는
 *     정적으로 안 본다(호출자 헤더에 같은 한계를 적어 둔다).
 *   · 정규식 시작 판별은 **직전 토큰 휴리스틱**이다(식별자·`)`·`]` 뒤 = 나눗셈, 그 외 = 정규식,
 *     `return` 등 키워드는 정규식). JS 파서가 아니므로 병적인 코드에서는 틀릴 수 있다.
 *   · 템플릿 `${…}` **안은 코드**라 재귀로 들어가 주석을 지운다(리터럴 조각은 원문 그대로).
 *     ★이건 장식이 아니다 — 이 리포의 화면 모듈은 `t('key')` 를 거의 전부 템플릿 `${…}` 안에서
 *     부른다. `${…}` 를 통째로 건너뛰면 「주석 처리된 호출」을 못 보고 원래 결함이 그대로 남는다.
 *   · 리터럴이 닫히지 않으면 **예외를 던진다** — 폴백으로 채우지 않는다(규율 ④ "모르면 터진다").
 *
 * 줄 번호는 보존한다(주석 자리를 공백으로 채우고 개행은 남긴다).
 * ═══════════════════════════════════════════════════════════════════════ */

const RX_KEYWORD = new Set([
  "return", "typeof", "case", "in", "of", "do", "else", "void", "delete",
  "yield", "await", "new", "throw", "instanceof",
]);

/** 직전 토큰이 주어졌을 때 `/` 가 정규식 리터럴의 시작인가. */
const isRegexStart = (tok) => !tok || RX_KEYWORD.has(tok) || !/^[\w$)\]]/.test(tok);

/** 따옴표 문자열의 끝 **다음** 인덱스. 줄 안에서 안 닫히면 예외. */
function endOfQuoted(src, i, q, label) {
  for (let j = i + 1; j < src.length; j += 1) {
    if (src[j] === "\\") { j += 1; continue; }
    if (src[j] === q) return j + 1;
    if (src[j] === "\n") break;
  }
  throw new Error(`${label}: 문자열 리터럴이 닫히지 않는다(offset ${i})`);
}

/** `${…}` 블록(여는 `{` 위치)의 끝 **다음** 인덱스. */
function endOfBraces(src, i, label) {
  let depth = 0;
  let j = i;
  while (j < src.length) {
    const c = src[j];
    if (c === "'" || c === '"') { j = endOfQuoted(src, j, c, label); continue; }
    if (c === "`") { j = endOfTemplate(src, j, label); continue; }
    if (c === "{") { depth += 1; j += 1; continue; }
    if (c === "}") { depth -= 1; j += 1; if (!depth) return j; continue; }
    j += 1;
  }
  throw new Error(`${label}: 템플릿 표현식 \${…} 가 닫히지 않는다(offset ${i})`);
}

/** 템플릿 리터럴의 끝 **다음** 인덱스. */
function endOfTemplate(src, i, label) {
  let j = i + 1;
  while (j < src.length) {
    const c = src[j];
    if (c === "\\") { j += 2; continue; }
    if (c === "`") return j + 1;
    if (c === "$" && src[j + 1] === "{") { j = endOfBraces(src, j + 1, label); continue; }
    j += 1;
  }
  throw new Error(`${label}: 템플릿 리터럴이 닫히지 않는다(offset ${i})`);
}

/** 정규식 리터럴(플래그 포함)의 끝 **다음** 인덱스. `[...]` 안의 `/` 는 종결이 아니다. */
function endOfRegex(src, i, label) {
  let inClass = false;
  for (let j = i + 1; j < src.length; j += 1) {
    const c = src[j];
    if (c === "\\") { j += 1; continue; }
    if (c === "\n") break;
    if (c === "[") { inClass = true; continue; }
    if (c === "]") { inClass = false; continue; }
    if (c === "/" && !inClass) {
      let k = j + 1;
      while (k < src.length && /[a-z]/i.test(src[k])) k += 1;
      return k;
    }
  }
  throw new Error(`${label}: 정규식 리터럴이 닫히지 않는다(offset ${i})`);
}

const blankOut = (s) => s.replace(/[^\n]/g, " ");

/**
 * 템플릿 리터럴 한 덩어리(`` `…` ``)를 되돌려 준다 — 리터럴 조각은 원문 그대로,
 * `${…}` 안은 **코드라서 재귀로 주석을 지운다**. 길이·줄 수 보존.
 */
function stripInTemplate(tpl, label) {
  let out = "`";
  let j = 1;
  while (j < tpl.length) {
    const c = tpl[j];
    if (c === "\\") { out += tpl.slice(j, j + 2); j += 2; continue; }
    if (c === "`") { out += tpl.slice(j); return out; }
    if (c === "$" && tpl[j + 1] === "{") {
      const e = endOfBraces(tpl, j + 1, label);   // 닫는 `}` 다음
      out += `\${${stripComments(tpl.slice(j + 2, e - 1), label)}}`;
      j = e; continue;
    }
    out += c; j += 1;
  }
  return out;
}

/**
 * 주석만 제거한 소스(문자열·템플릿·정규식 리터럴은 **원문 그대로**).
 * @param {string} src
 * @param {string} label 예외 메시지용 이름(파일 경로 권장)
 * @returns {string} 같은 길이·같은 줄 수의 소스
 */
export function stripComments(src, label = "<src>") {
  let out = "";
  let i = 0;
  // ★shebang — `#!/usr/bin/env node` 의 세 번째 `/`(offset 10)를 **정규식 시작**으로 읽고
  //   닫는 `/` 가 없어 **거짓 예외**를 던졌다(2026-08-10 실측 · `golden-lint.selftest.mjs`).
  //   JS 문법이 아니라 **파일 첫 줄에서만** 유효한 형태라 여기서 통째로 넘긴다(길이 보존).
  //   ⚠️ 이 결함은 "252 파일 클린" 이라는 앞선 검증을 **통과했다** — 그 분모에 `#!` 파일
  //   6개(`contract`·`impact`·`golden-lint`·`golden-lint.selftest`·`qa-gate`·`flow-qa`)가 없었다.
  //   **클린 주장에도 분모가 있다.**
  if (src.startsWith("#!")) {
    const nl = src.indexOf("\n");
    const end = nl === -1 ? src.length : nl;
    out += blankOut(src.slice(0, end));
    i = end;
  }
  let tok = "";   // 직전 유의 토큰(식별자 전체 또는 구두점 1자)
  let word = "";  // 누적 중인 식별자
  const flush = (t) => { word = ""; tok = t; };
  while (i < src.length) {
    const c = src[i];
    const n = src[i + 1];
    if (c === "/" && n === "/") {
      const nl = src.indexOf("\n", i);
      const end = nl === -1 ? src.length : nl;
      out += blankOut(src.slice(i, end));
      i = end;
      continue;
    }
    if (c === "/" && n === "*") {
      const e = src.indexOf("*/", i + 2);
      if (e === -1) throw new Error(`${label}: 블록 주석이 닫히지 않는다(offset ${i})`);
      out += blankOut(src.slice(i, e + 2));
      i = e + 2;
      continue;
    }
    if (c === "'" || c === '"') {
      const e = endOfQuoted(src, i, c, label);
      out += src.slice(i, e); i = e; flush(c); continue;
    }
    if (c === "`") {
      const e = endOfTemplate(src, i, label);
      out += stripInTemplate(src.slice(i, e), label); i = e; flush(c); continue;
    }
    if (c === "/" && isRegexStart(word || tok)) {
      const e = endOfRegex(src, i, label);
      out += src.slice(i, e); i = e; flush("/"); continue;
    }
    out += c;
    if (/[\w$]/.test(c)) word += c;
    else {
      if (word) { tok = word; word = ""; }   // 공백도 식별자를 끊는다(`return /x/`)
      if (!/\s/.test(c)) tok = c;
    }
    i += 1;
  }
  return out;
}
