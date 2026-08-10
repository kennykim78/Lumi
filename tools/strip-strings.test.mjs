/**
 * `engine purity` **양방향 뮤테이션 잠금**(2026-08-09).
 *
 * 문자열 리터럴을 제외하도록 **교정**했다. 교정은 **낮춤과 구별돼야** 하므로
 * ①문자열은 통과 ②**실제 접근은 여전히 FAIL** 을 둘 다 잠근다.
 * 구분을 만들다 진짜를 놓치면 그건 낮춘 것이다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stripStrings, stripComments } from './strip-strings.mjs';

const LEAK = (code) => /\b(document|window)\b/.test(stripStrings(code))
  || /\bfetch\s*\(|XMLHttpRequest/.test(stripStrings(code))
  || /\blocalStorage\b/.test(stripStrings(code))
  || /Math\.random\s*\(|Date\.now\s*\(|new Date\s*\(\s*\)/.test(stripStrings(code));

test('positive control — real global access is still caught', () => {
  for (const src of [
    'const w = window.innerWidth;',
    'return window;',
    'document.querySelector("a")',
    'const m = `x ${window.foo} y`;',
    'const m = `${fn({ a: window.b })}`;',
    'localStorage.getItem("k")',
    'fetch("/x")',
    'Math.random()',
    'Date.now()',
    'new Date()',
  ]) assert.ok(LEAK(src), `놓쳤다(낮춘 것이다): ${src}`);
});

test('negative control — the same words inside strings are not access', () => {
  for (const src of [
    'const msg = "outside the window";',
    "const m = 'the window';",
    'const m = `the window is open`;',
    'const m = "he said \\"window\\"";',
    'const m = `line1 window\nline2`;',
    'const m = "we do not use localStorage here";',
    'const m = "call fetch( later)";',
  ]) assert.ok(!LEAK(src), `허위 검출: ${src}`);
});

test('the real engine dir is clean under the corrected rule', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
  const bad = readdirSync('engine').filter((f) => f.endsWith('.js'))
    .filter((f) => LEAK(strip(readFileSync(`engine/${f}`, 'utf8'))));
  assert.deepEqual(bad, []);
});

/* ═══════════════════════════════════════════════════════════════════════
 * `stripComments` — 반대 방향 형제(2026-08-10). 소비처: policy-notices `t('key')` 렌더 지점 판정.
 *
 * 「문자열을 구조로 해석하는 코드」 규율대로 **양방향**을 잠근다:
 *   ①주석은 지운다(그게 목적) ②주석처럼 보이는 리터럴은 **살린다**(교정이 낮춤이 되지 않게)
 *   ③전 트리에서 **터지지 않고 길이를 보존**한다(절대수로 찍는다).
 * ═══════════════════════════════════════════════════════════════════════ */

const HAS = (code, key = 'party.ttlNotice') =>
  new RegExp(`t\\(\\s*['"\`]${key.replace(/\./g, '\\.')}['"\`]`).test(stripComments(code));

test('stripComments — 주석 처리된 호출은 사라진다(이게 목적)', () => {
  for (const src of [
    "// wrap.appendChild(el('p', 'x', t('party.ttlNotice')));",
    "/* wrap.appendChild(t('party.ttlNotice')); */",
    "/*\n  t('party.ttlNotice')\n*/",
    "const h = `<div>${/* t('party.ttlNotice') */ ''}</div>`;",   // 템플릿 ${…} 안 = 코드
    "const h = `<div>${\n  // t('party.ttlNotice')\n  ''\n}</div>`;",
    "code(); // t('party.ttlNotice') 는 옛 배선",
  ]) assert.ok(!HAS(src), `주석인데 살아남았다: ${JSON.stringify(src)}`);
});

test('stripComments — 살아 있는 호출은 표기·문맥과 무관하게 남는다', () => {
  for (const src of [
    "t('party.ttlNotice')",
    't("party.ttlNotice")',
    't(`party.ttlNotice`)',
    "const h = `<div>${t('party.ttlNotice')}</div>`;",
    "const h = `<a href=\"https://x.y//z\">${t('party.ttlNotice')}</a>`;",  // 문자열 안 //
    "const s = 'see https://example.com//path'; t('party.ttlNotice');",
    "const e = String(x).replace(/'/g, '&#39;'); t('party.ttlNotice');",   // 정규식 안의 따옴표
    "const r = /https:\\/\\//; t('party.ttlNotice');",                      // 정규식 안의 //
    "return /x/.test(s) ? t('party.ttlNotice') : '';",                      // return 뒤 정규식
    "const q = a / b; t('party.ttlNotice');",                               // 나눗셈
    "const h = `${`${t('party.ttlNotice')}`}`;",                            // 중첩 템플릿
  ]) assert.ok(HAS(src), `허위 삭제(낮춘 것이다): ${JSON.stringify(src)}`);
});

test('stripComments — 길이·줄 수 보존 + 전 트리 무예외(절대수)', async () => {
  const { readdirSync, readFileSync, statSync } = await import('node:fs');
  const walk = (dir, acc = []) => {
    for (const e of readdirSync(dir)) {
      if (['node_modules', '.git', 'dist', 'vendor'].includes(e)) continue;
      const p = `${dir}/${e}`;
      if (statSync(p).isDirectory()) walk(p, acc);
      else if (/\.(js|mjs)$/.test(e)) acc.push(p);
    }
    return acc;
  };
  const files = [...walk('web'), ...walk('engine'), ...walk('tools')];
  assert.ok(files.length > 50, `모집단이 비었다(${files.length}) — 0개를 돌고 통과하는 건 통과가 아니다`);
  let stripped = 0;
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    const out = stripComments(src, f);   // 못 읽으면 예외 = 여기서 FAIL
    assert.equal(out.length, src.length, `${f}: 길이가 바뀌었다(줄 번호 보존 실패)`);
    assert.equal(out.split('\n').length, src.split('\n').length, `${f}: 줄 수가 바뀌었다`);
    if (out !== src) stripped += 1;
  }
  // "예외 없이 돌았다"만으로는 **아무것도 안 지운 상태**와 구별되지 않는다 — 절대수를 요구한다.
  assert.ok(stripped > files.length * 0.5,
    `주석이 지워진 파일 ${stripped}/${files.length} — 너무 적다(스캐너가 조용히 무동작일 수 있다)`);
});
