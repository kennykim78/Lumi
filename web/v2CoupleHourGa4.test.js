/**
 * 분석(GA4) 으로 **태어난 시 · 생일 값이 안 나간다** 잠금 — ★`0332 §9-1` D5 qa 틈 2 · K-002(서버 전송 0) · 14장(제3자 정보 최소화).
 *
 *   G0 ★자의 검출력 — 합성 소스로 판다: 부름 속 hour/birth = 걸린다 · 주석 · 문자열 속 같은 글자 = 안 걸린다 ·
 *      템플릿 표현식 안의 부름 = 걸린다 · 따옴표 열쇠('hour':) = 걸린다 · dataLayer.push · window.gtag = 걸린다.
 *   G1 ★★궁합 상대 칸 두 파일(web/screens/v2-couple-steps.js · web/partnerHour.js) — 분석 싱크 **0**
 *      (analytics 수입 0 · track/gtag/dataLayer 부름 0). ⇒ 값을 넘길 자리 자체가 없다.
 *   G2 ★web/ 전체의 분석 부름 — 인자에 hour · birth 가 든 식별자 · 속성 · 따옴표 열쇠 0.
 *      싱크 = 그 파일이 web/analytics.js 에서 수입한 이름 전부 + gtag · window.gtag · dataLayer.push ·
 *      그리고 web/analytics.js 안의 track · g 부름(감싸개가 실제로 넘기는 자리).
 *
 * ★구조로 묻는다(말하는 줄 ≠ 하는 줄): 주석을 걷고(tools/strip-strings.mjs stripComments) · 문자열 · 정규식 · 템플릿 글자
 *   조각을 **같은 길이 공백**으로 가린 뒤(템플릿 표현식 안은 코드라 남긴다) 부름 머리와 괄호 짝을 찾는다.
 *   따옴표 열쇠만 원문(같은 자리)에서 본다.
 * ⚠️★**이 자가 안 보는 것**: 변수에 담아 넘기는 값(const p = { hour }; track(e, p) — 인자 글자에 hour 가 없다) ·
 *   이름을 바꿔 수입한 뒤 다른 파일로 넘기는 함수 값 · public/*.html 의 인라인 스크립트 · 서버 쪽 ·
 *   실행 여부(죽은 코드도 센다). 실행 쪽 그물은 web/v2CoupleHour.test.js H1(요청 목록 동일)이 든다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';
import { stripComments } from '../tools/strip-strings.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const BT = String.fromCharCode(96);                         // 백틱 — 이 파일 안 템플릿 예시를 글자 잇기로 짓는다
const DOLLAR_BRACE = '$' + '{';
const NEEDLE = /hour|birth/i;
const RX_KEYWORD = new Set(['return', 'typeof', 'case', 'in', 'of', 'do', 'else', 'void', 'delete', 'yield', 'await', 'new', 'throw', 'instanceof']);

/**
 * 주석을 걷은 소스에서 문자열 · 정규식 · 템플릿 글자 조각을 같은 길이 공백으로 가린다(줄바꿈 · 따옴표 자리는 남긴다).
 * ★모르면 터진다 — 닫히지 않는 리터럴은 던진다(조용히 넘기면 그 뒤 전부가 코드로 잘못 읽힌다).
 */
export function maskLiterals(src, label) {
  const out = src.split('');
  const n = src.length;
  const blank = (k) => { if (out[k] !== '\n') out[k] = ' '; };
  let tok = '';
  let word = '';
  const flush = (t) => { word = ''; tok = t; };

  function endQuoted(i, q) {
    for (let j = i + 1; j < n; j += 1) {
      if (src[j] === '\\') { blank(j); if (j + 1 < n) blank(j + 1); j += 1; continue; }
      if (src[j] === q) return j + 1;
      if (src[j] === '\n') break;
      blank(j);
    }
    throw new Error(label + ': 문자열이 닫히지 않는다(offset ' + i + ')');
  }
  function endRegex(i) {
    let inClass = false;
    for (let j = i + 1; j < n; j += 1) {
      const c = src[j];
      if (c === '\n') break;
      if (c === '\\') { blank(j); if (j + 1 < n) blank(j + 1); j += 1; continue; }
      if (c === '[') inClass = true;
      else if (c === ']') inClass = false;
      else if (c === '/' && !inClass) {
        let k = j + 1;
        while (k < n && /[a-z]/i.test(src[k])) k += 1;
        return k;
      }
      blank(j);
    }
    throw new Error(label + ': 정규식이 닫히지 않는다(offset ' + i + ')');
  }
  function code(i, stopAtBrace) {
    let depth = 0;
    while (i < n) {
      const c = src[i];
      if (c === '"' || c === "'") { i = endQuoted(i, c); flush(c); continue; }
      if (c === BT) { i = template(i); flush(c); continue; }
      if (c === '/' && (!(word || tok) || RX_KEYWORD.has(word || tok) || !/^[\w$)\]]/.test(word || tok))) {
        i = endRegex(i); flush('/'); continue;
      }
      if (c === '{') depth += 1;
      if (c === '}') {
        if (stopAtBrace && depth === 0) { flush('}'); return i + 1; }
        depth -= 1;
      }
      if (/[\w$]/.test(c)) word += c;
      else {
        if (word) { tok = word; word = ''; }
        if (!/\s/.test(c)) tok = c;
      }
      i += 1;
    }
    if (stopAtBrace) throw new Error(label + ': 템플릿 표현식이 닫히지 않는다');
    return i;
  }
  function template(i) {
    let j = i + 1;
    while (j < n) {
      const c = src[j];
      if (c === '\\') { blank(j); if (j + 1 < n) blank(j + 1); j += 2; continue; }
      if (c === BT) return j + 1;
      if (c === '$' && src[j + 1] === '{') { flush('{'); j = code(j + 2, true); continue; }
      blank(j);
      j += 1;
    }
    throw new Error(label + ': 템플릿이 닫히지 않는다(offset ' + i + ')');
  }
  code(0, false);
  return out.join('');
}

/** 여는 괄호 자리 → 닫는 괄호 다음 자리(가린 소스 위 · 문자열 속 괄호는 이미 공백이다). */
function closeParen(masked, open, label) {
  let depth = 0;
  for (let j = open; j < masked.length; j += 1) {
    if (masked[j] === '(') depth += 1;
    else if (masked[j] === ')') { depth -= 1; if (!depth) return j + 1; }
  }
  throw new Error(label + ': 괄호가 닫히지 않는다(offset ' + open + ')');
}

/** 그 파일이 analytics 에서 수입한 지역 이름(as 반영). 주석만 걷은 소스에서 읽는다(경로는 문자열이라). */
export function analyticsImports(clean) {
  const names = [];
  const re = /import\s*\{([^}]*)\}\s*from\s*['"][^'"]*analytics\.js['"]/g;
  let m;
  while ((m = re.exec(clean))) {
    for (const part of m[1].split(',')) {
      const p = part.trim();
      if (!p) continue;
      const as = p.split(/\s+as\s+/);
      names.push((as[1] || as[0]).trim());
    }
  }
  if (/import\s*\*\s*as\s+[\w$]+\s*from\s*['"][^'"]*analytics\.js['"]/.test(clean) || /import\s+[\w$]+\s*(,|from)\s*[^;]*analytics\.js/.test(clean)) {
    throw new Error('analytics 를 이름공간 · 기본 수입으로 받았다 — 이 자가 부름을 못 센다(자를 넓혀라)');
  }
  return names;
}

/**
 * 소스 하나의 분석 부름 전부 — { head, args(가린) , raw(원문 같은 자리) , hits }.
 * @param {string} src 원문
 * @param {string} label
 * @param {{analyticsSelf?:boolean}} [opt] web/analytics.js 자체면 track · g 를 싱크로 센다
 */
export function analyticsCalls(src, label, opt = {}) {
  const clean = stripComments(src, label);
  const masked = maskLiterals(clean, label);
  const names = new Set(analyticsImports(clean));
  names.add('gtag');
  if (opt.analyticsSelf) { names.add('track'); names.add('g'); }
  const heads = [];
  const ident = /(?<![\w$])([A-Za-z_$][\w$]*)\s*\(/g;
  let m;
  while ((m = ident.exec(masked))) {
    const name = m[1];
    if (!names.has(name)) continue;
    const before = masked.slice(Math.max(0, m.index - 8), m.index);
    /* 메서드 부름(x.track(…))은 남의 것이다 — 단 window.gtag · globalThis.gtag 는 싱크다. */
    if (/\.\s*$/.test(before) && !(name === 'gtag' && /(window|globalThis)\s*\.\s*$/.test(before))) continue;
    if (/function\s*$/.test(masked.slice(Math.max(0, m.index - 12), m.index))) continue;   // 선언은 부름이 아니다
    heads.push({ head: name, open: m.index + m[0].length - 1 });
  }
  const dl = /dataLayer[^;\n]{0,40}?\.\s*push\s*\(/g;
  while ((m = dl.exec(masked))) heads.push({ head: 'dataLayer.push', open: m.index + m[0].length - 1 });
  return heads.map((h) => {
    const end = closeParen(masked, h.open, label);
    const args = masked.slice(h.open, end);
    const raw = clean.slice(h.open, end);
    const hits = [];
    for (const t of args.match(/[A-Za-z_$][\w$]*/g) || []) if (NEEDLE.test(t)) hits.push(t);
    const qk = /(['"])([^'"\n]*)\1\s*:/g;
    let q;
    while ((q = qk.exec(raw))) if (NEEDLE.test(q[2])) hits.push(q[0]);
    return { head: h.head, line: clean.slice(0, h.open).split('\n').length, args: raw.replace(/\s+/g, ' ').slice(0, 120), hits };
  });
}

/** 싱크 낱말이 **코드에** 있는가(가린 소스) — G1 용 · 부름이 아니라도 이름만 서도 걸린다. */
function sinkTokens(src, label) {
  const clean = stripComments(src, label);
  const masked = maskLiterals(clean, label);
  const found = [];
  for (const w of ['gtag', 'dataLayer', 'track']) {
    if (new RegExp('(?<![\\w$])' + w + '(?![\\w$])').test(masked)) found.push(w);
  }
  if (/analytics\.js['"]/.test(clean)) found.push('import analytics.js');
  return found;
}

/* ── G0 자의 검출력 ─────────────────────────────────────────────── */

test('G0 ★자의 검출력 — 하는 줄은 걸리고 말하는 줄은 안 걸린다', () => {
  const imp = "import { track, trackFortuneReveal as reveal } from './analytics.js';\n";
  const hit = (body) => analyticsCalls(imp + body, 'g0').filter((c) => c.hits.length).length;
  const calls = (body) => analyticsCalls(imp + body, 'g0').length;
  /* 걸려야 한다 */
  assert.equal(hit("track('x', { hour });\n"), 1, 'Q1 꼴 track(x, {hour})');
  assert.equal(hit("dataLayer.push({ hour: h });\n"), 1, 'Q2 꼴 dataLayer.push({hour})');
  assert.equal(hit("(window.dataLayer ||= []).push({ e: 1, birth: b });\n"), 1, 'window.dataLayer 꼴');
  assert.equal(hit("window.gtag('event', 'v', { v: them.birth });\n"), 1, 'window.gtag · 속성 birth');
  assert.equal(hit("reveal(targetHour);\n"), 1, 'as 로 바꾼 이름');
  assert.equal(hit("track('x', { 'birth': 1 });\n"), 1, '따옴표 열쇠');
  assert.equal(hit('const s = ' + BT + 'a' + DOLLAR_BRACE + "track('x', { birth })}" + BT + ';\n'), 1, '템플릿 표현식 안');
  assert.equal(hit("track('x', {\n  n: 1,\n  hourBucket: h,\n});\n"), 1, '여러 줄 인자');
  /* 안 걸려야 한다 */
  assert.equal(calls("// track('x', { hour });\n"), 0, '줄 주석');
  assert.equal(calls("/* dataLayer.push({ hour }) */\n"), 0, '블록 주석');
  assert.equal(calls("const s = \"track('x', { hour })\";\n"), 0, '문자열 속');
  assert.equal(calls('const s = ' + BT + "track('x', { hour })" + BT + ';\n'), 0, '템플릿 글자 속');
  assert.equal(calls("const r = /track\\(\\{hour/;\n"), 0, '정규식 속');
  assert.equal(calls("obj.track('x', { hour });\n"), 0, '남의 메서드');
  assert.equal(hit("track('hour_view', { n: 1 });\n"), 0, '이벤트 이름 글자(값 아님 · 열쇠 아님)');
  assert.equal(calls("track('x', { n: 1 });\n"), 1, '대조군 — 깨끗한 부름은 세어진다(0 이면 자가 눈멀었다)');
  assert.throws(() => analyticsCalls("import * as A from './analytics.js';\nA.track('x');\n", 'g0'), /이름공간/, '모르는 수입 꼴은 터진다');
});

/* ── G1 궁합 상대 칸 두 파일 ─────────────────────────────────────── */

const COUPLE_FILES = ['web/screens/v2-couple-steps.js', 'web/partnerHour.js'];

test('G1 ★★궁합 상대 칸 두 파일 — 분석 싱크 0(수입 0 · 부름 0)', () => {
  for (const f of COUPLE_FILES) {
    const src = readFileSync(join(ROOT, f), 'utf8');
    assert.deepEqual(sinkTokens(src, f), [], '★' + f + ' 에 분석 싱크가 섰다 — 시 · 생일이 나갈 자리다(넣으려면 이 잠금과 G2 를 같이 본다)');
    const calls = analyticsCalls(src, f);
    assert.deepEqual(calls.filter((c) => c.hits.length), [], '★' + f + ' 분석 부름 인자에 hour/birth');
  }
});

/* ── G2 web/ 전체 ───────────────────────────────────────────────── */

function webSources() {
  const out = [];
  const walk = (d) => {
    for (const e of readdirSync(d)) {
      if (e === 'node_modules' || e.startsWith('.')) continue;
      const p = join(d, e);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.m?js$/.test(e) && !/\.test\.m?js$/.test(e)) out.push(p);
    }
  };
  walk(join(ROOT, 'web'));
  return out.map((p) => relative(ROOT, p).replace(/\\/g, '/')).sort();
}

test('G2 ★web/ 전체의 분석 부름 — 인자에 hour · birth 0 · 감싸개 수만큼 부름이 세어졌다', (t) => {
  const files = webSources();
  assert.ok(files.includes('web/analytics.js') && files.includes('web/app.js'), '훑을 목록이 비었다');
  let all = [];
  let importers = 0;
  for (const f of files) {
    const src = readFileSync(join(ROOT, f), 'utf8');
    const self = f === 'web/analytics.js';
    if (!self && analyticsImports(stripComments(src, f)).length) importers += 1;
    all = all.concat(analyticsCalls(src, f, { analyticsSelf: self }).map((c) => ({ file: f, ...c })));
  }
  const bad = all.filter((c) => c.hits.length).map((c) => c.file + ':' + c.line + ' ' + c.head + ' ' + c.hits.join(','));
  assert.deepEqual(bad, [], '★분석으로 시 · 생일이 나간다');
  /* ★눈먼 자 막기 — 감싸개(export function trackXxx) 수 이상의 track 부름이 analytics.js 안에서 세어져야 한다. */
  const aSrc = readFileSync(join(ROOT, 'web/analytics.js'), 'utf8');
  const wrappers = (stripComments(aSrc, 'analytics').match(/export\s+function\s+track[A-Z]\w*/g) || []).length;
  const selfTrack = all.filter((c) => c.file === 'web/analytics.js' && c.head === 'track').length;
  assert.ok(wrappers > 0, '감싸개를 못 셌다');
  assert.ok(selfTrack >= wrappers, '★analytics.js 안 track 부름 ' + selfTrack + ' < 감싸개 ' + wrappers + ' — 자가 부름을 놓친다');
  assert.ok(importers > 0, '수입하는 파일 0 — 자가 수입을 못 읽는다');
  const outside = all.filter((c) => c.file !== 'web/analytics.js').length;
  assert.ok(outside > 0, '분석 바깥 부름 0 — 자가 눈멀었다');
  t.diagnostic('훑은 파일 ' + files.length + ' · 수입 파일 ' + importers + ' · 부름 ' + all.length + '(analytics.js 안 ' + (all.length - outside) + ' · 밖 ' + outside + ') · 감싸개 ' + wrappers + ' · 걸림 ' + bad.length);
});
