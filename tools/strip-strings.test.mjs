/**
 * `engine purity` **양방향 뮤테이션 잠금**(2026-08-09).
 *
 * 문자열 리터럴을 제외하도록 **교정**했다. 교정은 **낮춤과 구별돼야** 하므로
 * ①문자열은 통과 ②**실제 접근은 여전히 FAIL** 을 둘 다 잠근다.
 * 구분을 만들다 진짜를 놓치면 그건 낮춘 것이다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stripStrings } from './strip-strings.mjs';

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
