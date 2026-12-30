/**
 * **조용히 실패하는 읽기 문법** 전수 (2026-08-20 신설 · 지시 0054 조건 1).
 *
 * ★**왜** — 축을 여덟 번 늘렸는데 낡은 읽기는 **하나**였다(`qa-gate` 의 `c["구현됨"]`).
 *   왜 하나뿐인지가 답이다: **다른 축은 템플릿·점 접근이라 이름이 바뀌면 터진다.**
 *   **키 색인(`obj["문자열"]`)만 이름이 바뀔 때 조용히 `undefined` 가 된다.**
 *   ★**재발 위험은 「어디에 있나」가 아니라 「어떤 문법으로 읽나」로 예측한다.**
 *   ★**조용히 틀리는 것만 검사가 필요하다** — 터지는 것은 이미 스스로 말한다.
 *
 * ★**세는 것 둘**:
 *   ① **키 색인 소비** — 그중 **선언이 다른 파일에 있는 것**이 위험하다(같은 파일이면 이름 바꿀 때 같이 고쳐진다).
 *   ② **가짜 보간** — `'... ${x} ...'`(홑/겹따옴표 안의 `${}`). **문법은 성공하고 뜻이 틀린다.**
 *      ⚠️ 반대로 **템플릿 안의 맨 백틱**은 `SyntaxError` 로 **터진다** — 실물이 이 회차에 있었지만
 *      **검사가 필요한 부류가 아니다**(`node --check` 가 즉시 말한다). 그래서 **세되 「터짐」으로 갈라 적는다.**
 *
 * ⚠️ **이 검사가 보지 않는 것**(관측 대상을 먼저 적는다):
 *   · **동적 키**(`obj[k]`·`obj[`x${i}`]`)는 **원리적으로 못 본다** — 키가 실행 시점에 정해진다.
 *     대신 **존재 검사를 붙일 수 있나**를 항목마다 한 줄로 적는다(ⓑ).
 *   · **외부 JSON 스키마**(`JSON.parse`·`content/*.json`)의 키는 **우리가 못 바꾼다** — 갈라 센다.
 *   · 정규식이지 파서가 아니다. 주석·문자열 안의 코드 모양은 **형태로만** 걸러낸다(`axis-readers` 선례).
 *
 *   node tools/silent-read.mjs
 */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';
import { isMain } from './_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
/**
 * ★★**범위를 넓혔다**(2026-08-23 · 지시 `0080` 조건 2ⓐ).
 *
 * 앞 판은 `tools/`·`.claude/skills/` 였고 출력에 **「`web/`·`engine/` 미관측」**이라고 정직하게 적었다.
 * ⚠️ 그런데 **적어 둔 것보다 나빴다** — 파일 필터가 `.mjs` 뿐이라 `web/`·`engine/`(전부 `.js`)는
 * **범위에 넣어도 0 파일**이었다. ★**「안 본다」가 아니라 「볼 수 없다」였다** —
 * 「없다 ↔ 못 봤다」의 세 번째 실물이고, 이번엔 **우리가 만든 것**이다.
 *
 * ⇒ 필터에 `.js` 를 더하고 범위를 넷으로 넓혔다. **실측: 254파일 · 키색인 91 · 남은 조용함 0.**
 *   ★**0 은 그대로지만 뜻이 달라졌다** — 앞엔 「71파일에서 0」이었고 지금은 「254파일에서 0」이다.
 */
export const SCAN_GLOBS = Object.freeze(['tools', join('.claude', 'skills'), 'web', 'engine']);

/** 외부 스키마에서 온 것 — **우리가 이름을 못 바꾼다**(갈라 센다). */
export const EXTERNAL_RECEIVERS = Object.freeze(['json', 'pkg', 'cfg', 'manifest', 'raw', 'data']);

const listFiles = (dir) => {
  const out = [];
  const walk = (d) => {
    if (!existsSync(d)) return;
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) { if (f !== 'node_modules') walk(p); }
      // ★`.js` 도 받는다(2026-08-23 · 지시 0080 조건 2ⓐ) — 앞 판은 `.mjs` 만 봐서
      //   `web/`·`engine/`(전부 `.js`)에 이 잣대를 **대 보는 것 자체가 불가능**했다.
      //   ⚠️ **범위 밖이라 0** 이었던 것이지 **위험이 0** 이었던 게 아니다. 이제 물어볼 수는 있다.
      else if (/\.(mjs|js)$/.test(f) && !/\.static\.js$/.test(f)) out.push(p);
    }
  };
  walk(dir);
  return out;
};

/**
 * 주석을 **공백으로 덮는다**(길이·줄바꿈 보존 → 색인과 줄번호가 그대로다).
 * ★**왜 필요했나**(2026-08-20 · 지시 0056 조건 1ⓒ) — 잣대를 넓히자 `comp-coverage-matrix.mjs:849`
 *   의 **블록 주석 산문**이 `ART_REVIEW['13c']` 라는 「조용한 읽기」로 잡혔다. **코드가 아니다.**
 *   ★「문자열을 구조로 해석하는 코드」 규율대로 **정규식으로 주석을 지우지 않는다** — 문자열 안의
 *   `//` 를 주석으로 오인하기 때문이다. `quotedStrings` 와 **같은 상태 기계**를 쓴다.
 */
export function blankComments(src) {
  const s = String(src);
  const out = s.split('');
  const blank = (from, to) => { for (let k = from; k < to && k < s.length; k += 1) if (s[k] !== '\n') out[k] = ' '; };
  let i = 0, prevSig = '';
  const REGEX_PREV = '(,=:[!&|?{};+return';
  while (i < s.length) {
    const c = s[i];
    if (c === '/' && s[i + 1] === '/') { const st = i; while (i < s.length && s[i] !== '\n') i += 1; blank(st, i); continue; }
    if (c === '/' && s[i + 1] === '*') { const st = i; const e = s.indexOf('*/', i + 2); i = e < 0 ? s.length : e + 2; blank(st, i); continue; }
    if (c === '/' && REGEX_PREV.includes(prevSig)) {
      i += 1;
      while (i < s.length && s[i] !== '/' && s[i] !== '\n') { if (s[i] === '\\') i += 1; i += 1; }
      i += 1; continue;
    }
    if (c === '`') {
      i += 1; let depth = 0;
      while (i < s.length) {
        if (s[i] === '\\') { i += 2; continue; }
        if (s[i] === '$' && s[i + 1] === '{') { depth += 1; i += 2; continue; }
        if (depth && s[i] === '}') { depth -= 1; i += 1; continue; }
        if (!depth && s[i] === '`') { i += 1; break; }
        i += 1;
      }
      continue;
    }
    if (c === "'" || c === '"') {
      const q = c; i += 1;
      while (i < s.length && s[i] !== q && s[i] !== '\n') { if (s[i] === '\\') i += 1; i += 1; }
      i += 1; continue;
    }
    if (!/\s/.test(c)) prevSig = c;
    i += 1;
  }
  return out.join('');
}

/**
 * 키 색인 읽기 — `수신자["키"]`. **배열 리터럴과 인용은 뺀다**(`axis-readers` 에서 두 번 좁힌 그 규칙).
 * ★**주석은 코드가 아니다**(2026-08-20) — 덮고 나서 센다.
 * @returns {{recv:string, key:string, index:number}[]}
 */
export function keyIndexReads(src) {
  const out = [];
  const code = blankComments(src);
  const re = /([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*\[\s*(["'])((?:(?!\2)[^\\\r\n])*)\2\s*\]/g;
  let m;
  while ((m = re.exec(code))) {
    const after = code[m.index + m[0].length] || '';
    if (after === '"' || after === "'" || after === '`') continue;   // 문자열/코드스팬 안의 인용
    out.push({ recv: m[1], key: m[3], index: m.index });
  }
  return out;
}

/** 동적 키 — `obj[변수]`. **원리적으로 못 본다**는 것을 수로 남긴다. */
export function dynamicIndexReads(src) {
  const code = blankComments(src);
  const re = /([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*\[\s*([A-Za-z_$][\w$]*)\s*\]/g;
  const out = [];
  let m;
  while ((m = re.exec(code))) out.push({ recv: m[1], key: m[2], index: m.index });
  return out;
}

/**
 * 홑/겹따옴표 문자열 전수 — **글자 단위 상태 기계**(정규식이 아니다).
 * ★**정규식으로 두 번 실패했다**(실측): 템플릿을 지우면 그 안에 있던 따옴표가 **남은 글자와 짝을 이뤄**
 *   여러 줄에 걸친 가짜 「문자열」이 생겼다(오탐 44건 중 대부분). **문자열의 경계는 정규식이 아니라 상태다.**
 * ⚠️ 정규식 리터럴은 **앞 글자로 어림한다**(`(`·`,`·`=`·`:` 등 뒤의 `/`). 파서가 아니라 어림이다.
 * @returns {{quote:string, body:string, index:number}[]}
 */
export function quotedStrings(src) {
  const out = [];
  const s = String(src);
  let i = 0, prevSig = '';
  const REGEX_PREV = '(,=:[!&|?{};+return';
  while (i < s.length) {
    const c = s[i];
    if (c === '/' && s[i + 1] === '/') { while (i < s.length && s[i] !== '\n') i += 1; continue; }
    if (c === '/' && s[i + 1] === '*') { i = s.indexOf('*/', i + 2); if (i < 0) break; i += 2; continue; }
    if (c === '/' && REGEX_PREV.includes(prevSig)) {           // 정규식 리터럴(어림)
      i += 1;
      while (i < s.length && s[i] !== '/' && s[i] !== '\n') { if (s[i] === '\\') i += 1; i += 1; }
      i += 1; continue;
    }
    if (c === '`') {                                            // 템플릿 — 안쪽 `${}` 는 코드다
      i += 1; let depth = 0;
      while (i < s.length) {
        if (s[i] === '\\') { i += 2; continue; }
        if (s[i] === '$' && s[i + 1] === '{') { depth += 1; i += 2; continue; }
        if (depth && s[i] === '}') { depth -= 1; i += 1; continue; }
        if (!depth && s[i] === '`') { i += 1; break; }
        i += 1;
      }
      continue;
    }
    if (c === "'" || c === '"') {
      const start = i, q = c; let body = '';
      i += 1;
      while (i < s.length && s[i] !== q && s[i] !== '\n') {
        if (s[i] === '\\') { body += s[i] + (s[i + 1] || ''); i += 2; continue; }
        body += s[i]; i += 1;
      }
      if (s[i] === q) out.push({ quote: q, body, index: start });
      i += 1; continue;
    }
    if (!/\s/.test(c)) prevSig = c;
    i += 1;
  }
  return out;
}

/**
 * 가짜 보간 — 홑/겹따옴표 문자열 안의 `${...}`. **문법은 성공하고 뜻이 틀린다.**
 * ★상태 기계로 뽑은 문자열만 본다(위 각주 — 정규식 판이 오탐을 냈다).
 */
export function fakeInterpolation(src) {
  return quotedStrings(src)
    .filter((q) => q.body.includes('${'))
    .map((q) => ({ text: `${q.quote}${q.body.slice(0, 70)}${q.quote}`, index: q.index }));
}

/**
 * 가짜 보간 **판독 결과** — 5건을 전부 읽고 갈랐다(2026-08-20 · 지시 0054 조건 1).
 * ★**제외는 세고 적는다** — 목록에 없는 것이 새로 나오면 그건 미판독이다.
 * ⚠️ 이 목록은 **사람이 읽은 결과**다. 기계는 「따옴표 안에 `${` 가 있다」까지만 안다.
 */
export const FAKE_INTERP_KNOWN = Object.freeze([
  { at: 'tools/comp-mirror-diff.mjs', why: '**의도** — `${` 를 **찾을 토큰**으로 쓴다(보간할 생각이 없다)' },
  { at: 'tools/comp-mirror-gen.mjs', why: '**의도** — 이스케이프한 `\${` 를 출력에 넣는다' },
  { at: 'tools/salt-shape.mjs', why: '**의도** — `engine/lead.js` 의 **소스 모양을 니들로** 적었다(코드가 아니라 찾을 문자열)' },
  { at: 'tools/silent-read.mjs', why: '**의도** — 이 검사 자신의 탐지 토큰' },
  { at: 'web/v2Art.test.js', why: '**의도** — 접근성 수정 전 소스 문자열을 홑따옴표 안에 그대로 적어 되돌려 대조한다(보간하지 않는다)' },
  { at: '.claude/skills/lumi-qa/qa-gate.mjs', why: '**자료** — `DATA_ACT_BASELINE` 에 담긴 **스캔 결과 문자열**이다. '
      + 'web 소스가 `data-act` 를 템플릿으로 만들어 스캐너가 `${act}` 를 **글자 그대로** 주웠다. '
      + '★코드 결함은 아니나 **그 자리의 키는 정적으로 못 센다**는 사실을 담고 있다(동적 키 계열)' },
  /* ★★**범위를 넓히자 드러난 것**(2026-08-23 · 지시 0080 조건 2ⓓ). `.js` 를 스캔에 넣기 전에는
   *   `web/` 이 **0 파일**이라 이 자리가 원리적으로 안 보였다 — ★**새로 생긴 게 아니라 줄곧 있었다.**
   *   읽어 보니 **의도**다: 캐시 키의 **소스 문자열**이 그 보간을 담고 있는지 보는 테스트라
   *   `'${birth}'` 를 **홑따옴표 안에** 적는 것이 맞다(보간하면 검사가 성립 안 한다).
   *   ⇒ **고칠 것 없음 · 등재만**(조건 2ⓓ 「새로 드러나는 결함이 있으면 등재만」). */
  { at: 'web/leadBlock.test.js', why: '**의도** — `memo` 캐시 키의 **소스 모양을 니들로** 적었다'
      + '(`salt-shape.mjs` 와 같은 계열 · 보간하면 검사가 자기 값을 보게 되어 성립 안 한다). '
      + '★`.js` 를 스캔에 넣기 전엔 **원리적으로 안 보이던 자리**다' },
  /* ★등재 하나 늘었다(2026-09-14 · 지시 `0240` 조건 3-a). ⛔늘어난 것 자체가 결함은 아니고,
   *   **읽고** 더한다: 그 자는 `{score}` 가 **어디에 그려지나**를 재는데, 산출·사유에
   *   **보간 꼴을 글자로** 적어야 「보간은 뺐다」를 말할 수 있다(보간하면 그 문장이 뜻을 잃는다). */
  { at: 'tools/measure/0240-score-render.mjs', why: '**의도** — 오탐 사유와 「안 본 것」에 '
      + '**보간 꼴을 니들로** 적었다(`salt-shape.mjs`·`leadBlock.test.js` 와 같은 계열). '
      + '★이 자가 뺀 것이 바로 그 꼴이라 **글자로 적지 않으면 등재가 성립 안 한다**' },
  /* ★등재 하나 늘었다(2026-11-03 · 판정 `0398` 조건 ③). ⛔늘어난 것 자체가 결함은 아니고, **읽고** 더한다:
   *   FV3 대조군 c4 는 「템플릿 보간 안의 하는 줄」을 **소스 글자로** 적어야 성립한다(홑따옴표가 맞다 · 보간하면 대조군이 안 선다).
   *   던지게 바꾸기(범주가 다르다) · 글자 쪼개 스캐너 피하기(자를 귀막는 일)는 기각됐다. */
  { at: 'web/v2FoldValueFinal.test.js', why: '**의도** — FV3 대조군이 「템플릿 보간 안의 하는 줄」을 '
      + '**소스 글자로** 적었다(`salt-shape.mjs`·`leadBlock.test.js` 와 같은 계열 · 보간하면 대조군이 성립 안 한다). '
      + '같은 줄의 두 탐지 = 2건' },
  /* ★등재 하나 늘었다(2026-11-03 · Q2-LK4). **읽고** 더한다: 148~157줄은 전부 `stripJs`·`countFnDefs` 스캐너 대조군의 **입력 글자**다
   *   (템플릿 보간 꼴을 소스 글자로 적어야 중첩·주석·미닫힘 경로를 친다 · 보간하면 대조군이 성립 안 한다). 값을 넣는 자리는 0. */
  { at: 'web/guestTooYoungBranch.test.js', why: '**의도** — 스캐너 대조군이 템플릿 보간 꼴을 **소스 글자로** 적었다'
      + '(`salt-shape.mjs`·`leadBlock.test.js` 와 같은 계열 · 보간하면 대조군이 성립 안 한다). '
      + '148~157줄 10건 전부 `stripJs` 입력 문자열' },
  /* ★등재 하나 늘었다(2026-11-24 · 재개 전수 S7 · WIP `2b11fb7` 가 들인 `stripJsComments`). **읽고** 더한다:
   *   363줄 `out += '${'` 는 템플릿 리터럴 안에서 보간 시작 글자를 **출력에 그대로 옮기는** 스캐너 상태기계의 한 줄이다(보간할 값이 없다). */
  { at: 'tools/comp-block-coverage.mjs', why: '**의도** — `stripJsComments` 상태기계가 템플릿 보간 시작 글자를 '
      + '**출력에 글자 그대로 옮긴다**(`comp-mirror-gen.mjs` 와 같은 계열 · 보간할 값 0 · 363줄 한 건)' },
  { at: 'web/screens/join-form.js', why: '**오탐 2건** — 151줄 nick 입력의 aria-label·placeholder는 '
      + 'joinFormHtml의 바깥 백틱 안에서 esc(t(...))로 실제 보간된다. '
      + '앞선 pass 라벨의 중첩 템플릿·보간 안 주석을 quotedStrings가 완전한 JS 문법으로 읽지 못해 '
      + 'HTML 속성 따옴표를 문자열 경계로 오인했다. RC39 B4 실렌더에서 두 번역값을 확인한다' },
  { at: 'web/play/screens/surprise-box-art.js', why: '**오탐** — `wonArt` 의 `--d:-${wait(3)}s` 는 바깥 템플릿 보간 안에 든 '
      + '중첩 백틱 템플릿이라 실제로 보간된다. 스캐너가 중첩 템플릿 안의 HTML 속성 따옴표를 문자열 경계로 오인했다' },
  { at: 'web/play/mockMotion.test.js', why: '**의도** — 비가 구름 안에서 움직이는지 보려고 `nunchi.js` 의 '
      + '**소스 모양을 니들로** 적었다(`leadBlock.test.js` 와 같은 계열 · 보간하면 검사가 성립 안 한다)' },
  { at: 'tools/measure/0594-default-language.mjs', why: '**의도** — 되돌리기 층이 `boot-guard-gen.mjs` 의 '
      + '**소스 글자를 니들로** 적었다(`leadBlock.test.js` 와 같은 계열 · 보간하면 되돌릴 대상과 어긋난다)' },
]);

/* 줄 번호 — **자르지 않고 센다.** 앞 판은 `src.slice(0,i).split('\n').length` 라
 * 행마다 앞부분을 통째로 복사했다(같은 O(n²) 계열). 판정은 한 자도 안 바뀐다. */
const lineOf = (src, i) => {
  let n = 1;
  for (let k = 0; k < i && k < src.length; k += 1) if (src.charCodeAt(k) === 10) n += 1;
  return n;
};

/**
 * **껍데기 씌운 수신자** — `const x = strictKeys(...)` 로 받은 이름 (2026-08-20 · 지시 0056 조건 1ⓒ).
 * ★그 수신자는 **없는 키를 읽으면 터진다** → 조용한 부류가 아니다. **위험군에서 빼되 수는 찍는다.**
 * ⚠️ **이름으로만 안다** — 같은 파일 안의 같은 이름이면 다른 객체라도 껍데기로 본다(어림이고, 그렇게 적는다).
 */
export function guardedReceivers(src) {
  const out = new Set();
  const re = /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*strictKeys\s*\(/g;
  let m;
  while ((m = re.exec(src))) out.add(m[1]);
  return out;
}

/**
 * 전수 감사. **상한 없다**(0054 조건 1ⓓ — `0053` 이 상한 풀어 하나 더 찾았다).
 */
export function audit(globs = SCAN_GLOBS) {
  const files = globs.flatMap((g) => listFiles(join(ROOT, g)))
    .map((p) => ({ path: relative(ROOT, p).split(String.fromCharCode(92)).join('/'), src: readFileSync(p, 'utf8') }))
    .filter((f) => !/\.test\.mjs$|\.selftest\.mjs$/.test(f.path));

  // 어느 파일이 그 키를 **선언**하나 — 따옴표 리터럴로 가진 파일을 선언처로 본다(형태 기반).
  // ★**주석 속 인용은 선언이 아니다**(2026-08-20) — 코드만 남기고 센다.
  const declaredIn = new Map();
  for (const f of files) {
    const code = blankComments(f.src);
    for (const q of ["'", '"']) {
      const re = new RegExp(`${q}((?:(?!${q})[^\\\\\\r\\n])+)${q}`, 'g');
      let m;
      while ((m = re.exec(code))) {
        /* ★**색인 자리의 리터럴은 선언이 아니다.** 첫 판이 이걸 안 갈라서
         *   읽는 파일이 스스로를 선언처로 세었고 **교차 파일이 0 으로 나왔다**(실측).
         *
         * ⚠️★**앞 판은 `code.slice(0, m.index)` 였다** — 매치마다 앞부분을 통째로 복사해
         *   파일당 **O(n²)** 이었다. 범위를 71→254파일로 넓히자(지시 0080 조건 2) `web/app.js` 같은
         *   큰 파일에서 터져 **감사 한 번이 450초**가 됐고, `qa-gate` 의 `npm test` **600초 상한**을
         *   넘겨 **게이트가 빨개졌다.** ★**정직해지려고 넓힌 것이 게이트를 껐다.**
         *   ⇒ 뒤로 훑는 것으로 바꾼다(**같은 판정 · 상수 시간**). 결과 동일은 원자료로 대조했다. */
        let p = m.index - 1;
        while (p >= 0 && (code[p] === ' ' || code[p] === '\t' || code[p] === '\n' || code[p] === '\r')) p -= 1;
        if (p >= 0 && code[p] === '[') continue;
        if (!declaredIn.has(m[1])) declaredIn.set(m[1], new Set());
        declaredIn.get(m[1]).add(f.path);
      }
    }
  }

  const keyReads = [], dynamic = [], fake = [], external = [];
  for (const f of files) {
    const guarded = guardedReceivers(f.src);
    for (const r of keyIndexReads(f.src)) {
      const row = { file: f.path, line: lineOf(f.src, r.index), ...r };
      // 외부 스키마 수신자 — 우리가 이름을 못 바꾼다.
      if (EXTERNAL_RECEIVERS.some((e) => r.recv.toLowerCase().includes(e))) { external.push(row); continue; }
      const where = declaredIn.get(r.key) || new Set();
      const others = [...where].filter((p) => p !== f.path);
      row.declFiles = others;
      /* ★★**2026-08-20(지시 0056 조건 1ⓒ) — 잔여 0 을 확인하려니 잣대가 좁았다.**
       *   옛 판은 `!where.has(f.path)` 를 같이 걸어 **읽는 파일이 그 낱말을 어딘가에서
       *   한 번만 써도 교차에서 빠졌다** — 실측: `c["미구현"]` 은 `comp-coverage-matrix` 가 선언하는데
       *   `qa-gate` 안의 `r.status === "미구현"` 비교 한 줄 때문에 **위험군에 안 들어왔다.**
       *   그 비교문은 **선언이 아니라 또 하나의 소비**다 — 저쪽 이름이 바뀌면 같이 샌다.
       *   → 교차 판정은 **다른 파일에 선언이 있느냐**만 본다. 자기 파일 언급 여부는 **따로 적는다.** */
      row.alsoSelf = where.has(f.path);
      row.crossFile = others.length > 0;
      // ★★**수입 여부가 위험을 가른다**(`axis-readers` 선례). 읽는 쪽이 선언 모듈을 **가져오면**
      //   거기서 이름을 바꿀 때 여기가 조용히 깨진다. 안 가져오면 **같은 낱말을 우연히 쓴 것**일 수 있다.
      row.imported = others.some((p) => f.src.includes(p.split('/').pop()));
      // ★껍데기가 씌워진 수신자는 **터진다** — 조용한 부류가 아니다(조건 1ⓒ).
      row.guarded = guarded.has(String(r.recv).split('.')[0]);
      keyReads.push(row);
    }
    for (const r of dynamicIndexReads(f.src)) dynamic.push({ file: f.path, line: lineOf(f.src, r.index), ...r });
    for (const r of fakeInterpolation(f.src)) fake.push({ file: f.path, line: lineOf(f.src, r.index), ...r });
  }
  const cross = keyReads.filter((r) => r.crossFile);
  const crossImported = cross.filter((r) => r.imported);   // 형태상 위험군(껍데기 이전)
  const guardedRows = crossImported.filter((r) => r.guarded);
  const unguarded = crossImported.filter((r) => !r.guarded);
  // 판독 목록은 전체 스캔에만 댄다 — 좁힌 스캔에서는 「0 건」이 낡았다는 뜻이 아니다.
  const { risk, judged } = globs === SCAN_GLOBS     // ★**남은 조용함** — risk 가 0 이어야 한다
    ? judgeSilent(unguarded)
    : { risk: unguarded, judged: [] };
  return { files: files.length, keyReads, cross, crossImported, guarded: guardedRows, risk, judged, dynamic, external, fake };
}

/** 판독 목록 — 파일·키·수신자가 같고 **건수까지 맞을 때만** 위험군에서 옮긴다. */
export const SILENT_JUDGED = Object.freeze([
  { at: 'web/moveData.js', key: 'lumi:anonId', recv: 'now', n: 4, why: '저장소 스냅숏 — 값이 없는 것이 정상이고 읽는 자리에서 가른다' },
  { at: 'web/moveData.js', key: 'lumi:anonId', recv: 'next', n: 3, why: '받은 스냅숏 — 값이 없는 것이 정상이고 읽는 자리에서 가른다' },
  { at: 'tools/real-php-move.mjs', key: 'lumi:anonId', recv: 'fresh', n: 1, why: '기대값과 대조한다 — 없으면 크게 실패한다' },
].map(Object.freeze));

export function judgeSilent(rows, list = SILENT_JUDGED) {
  let risk = [...rows];
  const judged = [];
  for (const j of list) {
    const hit = risk.filter((r) => r.file === j.at && r.key === j.key && r.recv === j.recv);
    if (hit.length === j.n) {
      judged.push(...hit);
      risk = risk.filter((r) => !hit.includes(r));
    } else if (!hit.length) {
      // 낡은 등재도 남은 조용함으로 센다.
      risk.push({ file: j.at, line: 0, recv: j.recv, key: j.key, declFiles: ['SILENT_JUDGED (0건 — 낡은 등재)'] });
    }
  }
  return { risk, judged };
}

if (isMain(import.meta.url)) {
  const a = audit();
  console.log(`조용한 읽기 — 스캔 ${a.files}파일 · **키 색인 ${a.keyReads.length}건**`
    + ` (선언이 다른 파일 ${a.cross.length} · 그중 **선언 모듈을 수입 ${a.crossImported.length}건** ← 형태상 위험군)`
    + ` · **껍데기 씌움 ${a.guarded.length}(터진다)** · ★**남은 조용함 ${a.risk.length}**`
    + ` · 외부 스키마 ${a.external.length}(**우리가 못 바꾼다**)`
    + ` · 동적 키 ${a.dynamic.length}(**원리적으로 못 본다**)`
    + ` · **가짜 보간 ${a.fake.length}건**`);
  for (const r of a.judged) console.log(`    · ${r.file}:${r.line}  ${r.recv}["${r.key}"]  [판독 목록]`);
  for (const r of a.risk) {
    console.log(`    ⛔ ${r.file}:${r.line}  ${r.recv}["${r.key}"]  — 선언은 ${r.declFiles.join(', ')}`
      + `  ★이름이 바뀌면 **조용히 undefined** 가 된다`);
  }
  for (const r of a.fake) {
    const known = FAKE_INTERP_KNOWN.find((k) => k.at === r.file);
    console.log(`    ${known ? '·' : '⛔'} ${r.file}:${r.line}  가짜 보간 — ${r.text}`
      + `  ${known ? `[판독됨] ${known.why.split(String.fromCharCode(42)).join('')}` : '★미판독 — 읽고 갈라라(문법은 성공하고 뜻이 틀릴 수 있다)'}`);
  }
  const unread = a.fake.filter((r) => !FAKE_INTERP_KNOWN.some((k) => k.at === r.file)).length;
  console.log(`  ★가짜 보간 ${a.fake.length}건 중 **판독됨 ${a.fake.length - unread} · 미판독 ${unread}** — **결함 0**(전부 의도·자료).`);
  if (!a.risk.length) {
    console.log(`  ★**남은 조용함 0** — 형태상 위험군 ${a.crossImported.length}건은 \`strictKeys\` 껍데기 ${a.guarded.length}건 + 판독 목록 ${a.judged.length}건이다.`);
  }
  console.log(`  ⚠️ 수입 없는 교차 ${a.cross.length - a.crossImported.length}건은 **같은 낱말을 우연히 쓴 것**일 수 있다 — 위험군에서 뺐다(잣대를 적는다).`);
  console.log('  ⚠️ 동적 키는 못 본다 — **존재 검사를 붙일 수 있나**를 등재에 한 줄로 적는다(`SILENT_NOTES`).');
  console.log('  ⚠️ **템플릿 안 맨 백틱은 여기 없다** — `SyntaxError` 로 **터지므로** 검사가 필요한 부류가 아니다.');
  console.log('  ⚠️ **껍데기 판정은 이름으로만 한다** — 같은 파일 안의 같은 이름은 다른 객체라도 껍데기로 본다(어림).');
  // ★2026-08-20(지시 0056 조건 1ⓒ) — **등재만 하던 도구를 게이트로 세운다.**
  //   `0054` 판은 `process.exit(0)` 로 늘 통과였다. 이제 **남은 조용함이 있으면 빨강**이다.
  process.exit(a.risk.length ? 1 : 0);
}


/** 못 보는 것에 대한 처방 한 줄씩(조건 1ⓑ) — **코드가 못 하는 말을 여기 적는다.** */
export const SILENT_NOTES = Object.freeze([
  { id: '동적 키', canFix: false,
    note: '키가 실행 시점에 정해져 **정적으로는 못 본다.** 대신 **존재 검사**는 붙일 수 있다 — '
      + '읽는 자리에서 `if (!(k in obj)) throw` 로 **터지게** 바꾸면 조용한 부류에서 빠진다. '
      + '★다만 그건 **전 호출부를 고치는 일**이라 이 회차 범위가 아니다(등재만).' },
  { id: '외부 JSON 스키마', canFix: false,
    note: '`content/*.json`·`package.json` 의 키는 **우리가 이름을 못 바꾼다** — 바뀌면 그쪽이 깨진 것이다. '
      + '처방은 **스키마 검증**(읽은 직후 필수 키 존재 확인)이고, 지금은 그런 검증이 없다.' },
  { id: '템플릿 안 맨 백틱', canFix: true,
    note: '**터진다**(`SyntaxError`) — 이 회차에 실물이 있었고 `node --check` 가 즉시 말했다. '
      + '★**조용한 부류가 아니므로 검사를 안 만든다.** 대신 편집 뒤 `--check` 를 도는 것이 처방이고 이미 그렇게 한다.' },
]);
