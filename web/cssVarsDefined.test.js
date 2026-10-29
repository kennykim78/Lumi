/**
 * 정의 없는 CSS 변수 호출 0 잠금 — 판정 `0372 §7 F168 ⓑ`.
 *
 * ★왜: `var(--x, 폴백)` 은 `--x` 가 어디에도 선언되지 않아도 조용히 폴백으로 렌더돼 아무것도 안 운다.
 *   (실측: base.css 인라인 필드 오류가 `--situation-bored-fg` 를 불렀으나 선언이 없었다.)
 * 관측 범위(출력에 찍는다): 대상 = `public/assets/*.css` 전부 · 주석(`/* *​/`)을 벗긴 뒤 센다 ·
 *   선언 = `--이름:` · 호출 = `var(--이름`(폴백 유무 무관).
 * ⚠️안 보는 것: 주석 안 문자열 · JS 의 `style.setProperty`/인라인 style 로 런타임에 선언되는 변수 ·
 *   HTML 의 style 속성 · 계산된 색(브라우저).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const DIR = join(ROOT, 'public', 'assets');

/** 주석을 같은 길이의 공백으로 치환한다(줄 번호 보존). */
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));

export function measureCssVars(files) {
  const declared = new Set();
  const calls = [];
  for (const [name, raw] of files) {
    const css = stripComments(raw);
    for (const m of css.matchAll(/(?<![\w-])(--[\w-]+)\s*:/g)) declared.add(m[1]);
    for (const m of css.matchAll(/var\(\s*(--[\w-]+)/g)) {
      const line = css.slice(0, m.index).split('\n').length;
      calls.push({ file: name, line, name: m[1] });
    }
  }
  const undef = calls.filter((c) => !declared.has(c.name));
  return { declared, calls, undef };
}

test('V1 ★정의 없는 var(--이름) 호출 0 (public/assets/*.css 전수 · 주석 제외)', (t) => {
  const names = readdirSync(DIR).filter((f) => f.endsWith('.css'));
  const files = names.map((f) => [f, readFileSync(join(DIR, f), 'utf8')]);
  const { declared, calls, undef } = measureCssVars(files);
  t.diagnostic(`관측: css ${names.length}개 · 선언 이름 ${declared.size}개 · var 호출 ${calls.length}건 · 미정의 ${undef.length}건 · 주석 안 문자열은 안 본다`);
  assert.ok(names.length > 0 && declared.size > 0 && calls.length > 0, '관측 대상이 비었다(공허 통과 방지)');
  assert.deepEqual(
    undef.map((c) => `${c.file}:${c.line} ${c.name}`),
    [],
    '선언 없는 변수 호출 — 폴백이 있어도 조용한 오답이다',
  );
});

test('V2 측정기 자체: 선언 없는 이름·주석 안 선언은 미정의로 잡는다', () => {
  const r = measureCssVars([
    ['a.css', ':root{--ok:1} /* --ghost: 2; */ .x{color:var(--ok);margin:var(--ghost, 3px)}'],
  ]);
  assert.deepEqual(r.undef.map((c) => c.name), ['--ghost']);
  assert.equal(r.calls.length, 2);
});
