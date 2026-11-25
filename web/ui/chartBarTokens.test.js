/**
 * 정렬 막대 채움 = 막대 전용 역할 토큰(--chart-bar-*).
 * 다크의 --token-*-bg 는 surface-alt 로 떨어져 막대가 바탕에 묻힌다 ⇒ 다크는 기존 --token-*-fg(새 색 0),
 * 라이트는 --token-*-bg 그대로(픽셀 불변). design.md §2 다크 원칙: 새 색을 지어내지 않는다.
 * ⚠️ 못 보는 것: 선언 글자만 본다 — 실제 칠해진 색 · 대비는 안 잰다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { sortedBars } from './charts.js';

const BANDS = ['good', 'mid', 'caution'];
const css = readFileSync(new URL('../../public/assets/tokens.css', import.meta.url), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '');

/** 선택자 머리 뒤 첫 `{` 부터 짝 `}` 까지. 못 찾으면 터진다. */
function block(head) {
  const at = css.indexOf(head);
  assert.ok(at >= 0, `블록 없음: ${head}`);
  const open = css.indexOf('{', at);
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === '{') depth += 1;
    else if (css[i] === '}' && --depth === 0) return css.slice(open + 1, i);
  }
  throw new Error(`닫히지 않은 블록: ${head}`);
}

const valuesOf = (body, name) => [...body.matchAll(new RegExp(`${name}\\s*:\\s*([^;]+);`, 'g'))].map((m) => m[1].trim());

test('막대 채움은 --chart-bar-* 를 참조한다(방향 3)', () => {
  const svg = sortedBars({
    items: [{ label: 'a', direction: 'up' }, { label: 'b', direction: 'flat' }, { label: 'c', direction: 'down' }],
    ariaLabel: 'x',
  });
  const fills = [...svg.matchAll(/<rect[^>]*fill="(var\([^"]+\))"/g)].map((m) => m[1]);
  assert.deepEqual(fills, BANDS.map((b) => `var(--chart-bar-${b})`));
});

test('토큰: 라이트 = band bg · 다크 두 블록 = band fg', () => {
  const light = block(':root {');
  const media = block('@media (prefers-color-scheme: dark)');
  const manual = block('[data-theme="dark"] {');
  for (const b of BANDS) {
    const name = `--chart-bar-${b}`;
    assert.deepEqual(valuesOf(light, name), [`var(--token-${b}-bg)`], `라이트 ${name}`);
    assert.deepEqual(valuesOf(media, name), [`var(--token-${b}-fg)`], `시스템 다크 ${name}`);
    assert.deepEqual(valuesOf(manual, name), [`var(--token-${b}-fg)`], `수동 다크 ${name}`);
  }
});
