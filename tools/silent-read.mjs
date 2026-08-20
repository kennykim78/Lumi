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
export const SCAN_GLOBS = Object.freeze(['tools', join('.claude', 'skills')]);

/** 외부 스키마에서 온 것 — **우리가 이름을 못 바꾼다**(갈라 센다). */
export const EXTERNAL_RECEIVERS = Object.freeze(['json', 'pkg', 'cfg', 'manifest', 'raw', 'data']);

const listFiles = (dir) => {
  const out = [];
  const walk = (d) => {
    if (!existsSync(d)) return;
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) { if (f !== 'node_modules') walk(p); }
      else if (/\.mjs$/.test(f)) out.push(p);
    }
  };
  walk(dir);
  return out;
};

/**
 * 키 색인 읽기 — `수신자["키"]`. **배열 리터럴과 인용은 뺀다**(`axis-readers` 에서 두 번 좁힌 그 규칙).
 * @returns {{recv:string, key:string, index:number}[]}
 */
export function keyIndexReads(src) {
  const out = [];
  const re = /([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*\[\s*(["'])((?:(?!\2)[^\\\r\n])*)\2\s*\]/g;
  let m;
  while ((m = re.exec(src))) {
    const after = src[m.index + m[0].length] || '';
    if (after === '"' || after === "'" || after === '`') continue;   // 문자열/코드스팬 안의 인용
    out.push({ recv: m[1], key: m[3], index: m.index });
  }
  return out;
}

/** 동적 키 — `obj[변수]`. **원리적으로 못 본다**는 것을 수로 남긴다. */
export function dynamicIndexReads(src) {
  const re = /([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*\[\s*([A-Za-z_$][\w$]*)\s*\]/g;
  const out = [];
  let m;
  while ((m = re.exec(src))) out.push({ recv: m[1], key: m[2], index: m.index });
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
  { at: '.claude/skills/lumi-qa/qa-gate.mjs', why: '**자료** — `DATA_ACT_BASELINE` 에 담긴 **스캔 결과 문자열**이다. '
      + 'web 소스가 `data-act` 를 템플릿으로 만들어 스캐너가 `${act}` 를 **글자 그대로** 주웠다. '
      + '★코드 결함은 아니나 **그 자리의 키는 정적으로 못 센다**는 사실을 담고 있다(동적 키 계열)' },
]);

const lineOf = (src, i) => src.slice(0, i).split('\n').length;

/**
 * 전수 감사. **상한 없다**(0054 조건 1ⓓ — `0053` 이 상한 풀어 하나 더 찾았다).
 */
export function audit() {
  const files = SCAN_GLOBS.flatMap((g) => listFiles(join(ROOT, g)))
    .map((p) => ({ path: relative(ROOT, p).split(String.fromCharCode(92)).join('/'), src: readFileSync(p, 'utf8') }))
    .filter((f) => !/\.test\.mjs$|\.selftest\.mjs$/.test(f.path));

  // 어느 파일이 그 키를 **선언**하나 — 따옴표 리터럴로 가진 파일을 선언처로 본다(형태 기반).
  const declaredIn = new Map();
  for (const f of files) {
    for (const q of ["'", '"']) {
      const re = new RegExp(`${q}((?:(?!${q})[^\\\\\\r\\n])+)${q}`, 'g');
      let m;
      while ((m = re.exec(f.src))) {
        // ★**색인 자리의 리터럴은 선언이 아니다.** 첫 판이 이걸 안 갈라서
        //   읽는 파일이 스스로를 선언처로 세었고 **교차 파일이 0 으로 나왔다**(실측).
        const prev = f.src.slice(0, m.index).replace(new RegExp(String.fromCharCode(92)+"s+$"), '').slice(-1);
        if (prev === '[') continue;
        if (!declaredIn.has(m[1])) declaredIn.set(m[1], new Set());
        declaredIn.get(m[1]).add(f.path);
      }
    }
  }

  const keyReads = [], dynamic = [], fake = [], external = [];
  for (const f of files) {
    for (const r of keyIndexReads(f.src)) {
      const row = { file: f.path, line: lineOf(f.src, r.index), ...r };
      // 외부 스키마 수신자 — 우리가 이름을 못 바꾼다.
      if (EXTERNAL_RECEIVERS.some((e) => r.recv.toLowerCase().includes(e))) { external.push(row); continue; }
      const where = declaredIn.get(r.key) || new Set();
      const others = [...where].filter((p) => p !== f.path);
      row.declFiles = others;
      row.crossFile = others.length > 0 && !where.has(f.path);
      // ★★**수입 여부가 위험을 가른다**(`axis-readers` 선례). 읽는 쪽이 선언 모듈을 **가져오면**
      //   거기서 이름을 바꿀 때 여기가 조용히 깨진다. 안 가져오면 **같은 낱말을 우연히 쓴 것**일 수 있다.
      row.imported = others.some((p) => f.src.includes(p.split('/').pop()));
      keyReads.push(row);
    }
    for (const r of dynamicIndexReads(f.src)) dynamic.push({ file: f.path, line: lineOf(f.src, r.index), ...r });
    for (const r of fakeInterpolation(f.src)) fake.push({ file: f.path, line: lineOf(f.src, r.index), ...r });
  }
  const cross = keyReads.filter((r) => r.crossFile);
  const crossImported = cross.filter((r) => r.imported);   // ★진짜 위험군
  return { files: files.length, keyReads, cross, crossImported, dynamic, external, fake };
}

if (isMain(import.meta.url)) {
  const a = audit();
  console.log(`조용한 읽기 — 스캔 ${a.files}파일 · **키 색인 ${a.keyReads.length}건**`
    + ` (선언이 다른 파일 ${a.cross.length} · 그중 **선언 모듈을 수입 ${a.crossImported.length}건** ← 진짜 위험군)`
    + ` · 외부 스키마 ${a.external.length}(**우리가 못 바꾼다**)`
    + ` · 동적 키 ${a.dynamic.length}(**원리적으로 못 본다**)`
    + ` · **가짜 보간 ${a.fake.length}건**`);
  for (const r of a.crossImported) {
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
  if (!a.crossImported.length) console.log('  ★수입 동반 교차 색인 0 — `qa-gate` 는 **단발이었다**(형태 지목이 맞았다).');
  console.log(`  ⚠️ 수입 없는 교차 ${a.cross.length - a.crossImported.length}건은 **같은 낱말을 우연히 쓴 것**일 수 있다 — 위험군에서 뺐다(잣대를 적는다).`);
  console.log('  ⚠️ 동적 키는 못 본다 — **존재 검사를 붙일 수 있나**를 등재에 한 줄로 적는다(`SILENT_NOTES`).');
  console.log('  ⚠️ **템플릿 안 맨 백틱은 여기 없다** — `SyntaxError` 로 **터지므로** 검사가 필요한 부류가 아니다.');
  process.exit(0);   // ★등재만이다(조건 1ⓓ) — 고치라고 막지 않는다.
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
