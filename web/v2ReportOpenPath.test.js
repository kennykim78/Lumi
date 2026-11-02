/**
 * 리포트를 여는 길은 openReportOf 하나뿐이다 (QA-3 · 0394 RP) — 구조 시험(node · DOM 없음).
 * 읽는 것: web/ 아래 시험 아닌 .js 전부. 주석 · 문자열 · 템플릿 글자 부분은 공백으로 지운 뒤(길이 보존) 호출 자리를 찾는다.
 * ⚠️못 보는 것: 정규식 리터럴 안의 글자(지우지 않음 — 거기 openReport( 가 있으면 오탐) · 동적 import/문자열 키 호출 ·
 *   web/ 밖 파일 · 런타임에 라우터가 실제로 그 함수를 부르는지(RL5 DOM 몫). 제외 개수는 출력에 찍는다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative } from 'node:path';

const WEB = dirname(fileURLToPath(import.meta.url));
const SECTIONS = 'screens/v2-report-sections.js';

const BS = String.fromCharCode(92);
function walk(dir, out = []) {
  for (const n of readdirSync(dir)) {
    if (n === 'node_modules') continue;
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (n.endsWith('.js') && !/\.test\.js$/.test(n)) out.push(p);
  }
  return out;
}

/** 주석 · 문자열 · 템플릿 글자를 공백으로(개행 유지). 반환 = { code, dropped:{comment,string,template}, mentions } mentions = 지운 부분에 openReport 가 있던 수. */
function strip(src) {
  const out = [...src];
  const dropped = { comment: 0, string: 0, template: 0 };
  let mentions = 0;
  const blank = (a, b) => {
    const seg = src.slice(a, b);
    if (/\bopenReport\b/.test(seg)) mentions += 1;
    for (let k = a; k < b; k += 1) if (out[k] !== '\n') out[k] = ' ';
  };
  const stack = []; // 템플릿 ${ 안 중괄호 깊이
  let i = 0;
  let tmplStart = -1;
  const inTemplate = () => tmplStart >= 0;
  while (i < src.length) {
    const c = src[i];
    if (inTemplate()) {
      if (c === BS) { i += 2; continue; }
      if (c === '`') { blank(tmplStart, i + 1); dropped.template += 1; tmplStart = -1; i += 1; continue; }
      if (c === '$' && src[i + 1] === '{') {
        blank(tmplStart, i + 2); dropped.template += 1;
        stack.push({ depth: 1 }); tmplStart = -1; i += 2; continue;
      }
      i += 1; continue;
    }
    if (c === '/' && src[i + 1] === '/') { let j = src.indexOf('\n', i); if (j < 0) j = src.length; blank(i, j); dropped.comment += 1; i = j; continue; }
    if (c === '/' && src[i + 1] === '*') { let j = src.indexOf('*/', i + 2); j = j < 0 ? src.length : j + 2; blank(i, j); dropped.comment += 1; i = j; continue; }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== c && src[j] !== '\n') j += (src[j] === BS ? 2 : 1);
      blank(i, j + 1); dropped.string += 1; i = j + 1; continue;
    }
    if (c === '`') { tmplStart = i; i += 1; continue; }
    if (stack.length) {
      const top = stack[stack.length - 1];
      if (c === '{') top.depth += 1;
      if (c === '}') { top.depth -= 1; if (top.depth === 0) { stack.pop(); tmplStart = i + 1; i += 1; continue; } }
    }
    i += 1;
  }
  return { code: out.join(''), dropped, mentions };
}

/** name( 로 시작하는 함수 선언 본문(중괄호 짝) — 지운 코드 위에서. */
function bodyOf(code, name) {
  const m = new RegExp(`function${BS}s+${name}${BS}s*${BS}(`).exec(code);
  if (!m) return null;
  const open = code.indexOf('{', code.indexOf(')', m.index));
  let d = 0;
  for (let k = open; k < code.length; k += 1) {
    if (code[k] === '{') d += 1;
    else if (code[k] === '}') { d -= 1; if (d === 0) return code.slice(open, k + 1); }
  }
  return null;
}

const files = walk(WEB);
const stripped = new Map(files.map((f) => [relative(WEB, f).split(BS).join('/'), strip(readFileSync(f, 'utf8'))]));
const CALL = /(?<![\w$.])openReport\s*\(/g;
const IMPORT = /import\s*\{[^}]*\bopenReport\b(?!Of)[^}]*\}\s*from/;

test('OP1 ★(QA-3) 리포트는 openReportOf 를 통해서만 열린다 — openReport 호출 자리 구조 (web/ 시험 아닌 .js 전수)', () => {
  const calls = []; const imports = []; const dyn = [];
  let dropped = { comment: 0, string: 0, template: 0 }; let mentions = 0;
  for (const [f, s] of stripped) {
    dropped = { comment: dropped.comment + s.dropped.comment, string: dropped.string + s.dropped.string, template: dropped.template + s.dropped.template };
    mentions += s.mentions;
    for (const m of s.code.matchAll(CALL)) calls.push(f);
    if (IMPORT.test(s.code)) imports.push(f);
    if (/import\s*\(/.test(s.code) && /v2ReportPin/.test(readFileSync(join(WEB, f), 'utf8')) && f !== 'v2ReportPin.js' && !IMPORT.test(s.code) && /import\s*\([^)]*v2ReportPin/.test(readFileSync(join(WEB, f), 'utf8'))) dyn.push(f);
  }
  console.log(`OP1 files=${files.length} 제외: 주석 ${dropped.comment} · 문자열 ${dropped.string} · 템플릿글자 ${dropped.template} (그중 openReport 언급 ${mentions}곳) · 호출 ${calls.length} · import ${imports.length}`);
  /* 호출은 정의(function openReport( — v2ReportPin.js) 1 + 호출 1(sections 의 openReportOf 안) 만 */
  const defs = [...stripped].filter(([, s]) => /function\s+openReport\s*\(/.test(s.code)).map(([f]) => f);
  assert.deepEqual(defs, ['v2ReportPin.js']);
  assert.deepEqual(imports, [SECTIONS], `★openReport 를 직접 들여온 파일: ${imports}`);
  assert.deepEqual(dyn, []);
  const callers = calls.filter((f) => f !== 'v2ReportPin.js');
  assert.deepEqual(callers, [SECTIONS], `★openReport 호출 자리: ${callers}`);
  assert.equal(calls.filter((f) => f === 'v2ReportPin.js').length, 1, '정의 한 줄 외 v2ReportPin.js 안 호출');
});

test('OP2 ★(QA-3) 호출 한 자리는 openReportOf 본문 안 · 화면(renderV2ReportSections)은 openReportOf 를 부르고 openReport 는 안 부른다', () => {
  const s = stripped.get(SECTIONS);
  const of = bodyOf(s.code, 'openReportOf');
  const render = bodyOf(s.code, 'renderV2ReportSections');
  assert.ok(of && render, '함수 본문을 못 찾았다(모르면 터진다)');
  assert.equal([...of.matchAll(CALL)].length, 1, 'openReportOf 안 openReport 호출 수');
  assert.equal([...render.matchAll(CALL)].length, 0, '★화면이 openReport 로 우회한다');
  assert.equal([...render.matchAll(/(?<![\w$.])openReportOf\s*\(/g)].length, 1, '화면이 openReportOf 를 부르는 수');
  console.log(`OP2 openReportOf 본문 ${of.length}자 · 화면 본문 ${render.length}자`);
});
