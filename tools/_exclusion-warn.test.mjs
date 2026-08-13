/** 제외 개수 `0` 경고 — 형식 4항(지시 0022 조건 2). 뮤테이션 단형 금지. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exclusionWarn, formatExclusion } from './_exclusion-warn.mjs';

test('적용 >0 이면 ok', () => {
  assert.equal(exclusionWarn('x', 43).level, 'ok');
  assert.equal(exclusionWarn('x', 1).level, 'ok');
});

test('★적용 0 이면 warn — 실사고(lifePath 0 → 160 vs 151) 재현', () => {
  const r = exclusionWarn('lifePath', 0);
  assert.equal(r.level, 'warn');
  assert.match(formatExclusion(r), /^⚑ /);
});

test('expectZero 면제 — 단 0 이 아니면 ok(면제가 값을 덮지 않는다)', () => {
  assert.equal(exclusionWarn('comp-arrival exclude', 0, { expectZero: true }).level, 'ok');
  assert.equal(exclusionWarn('comp-arrival exclude', 2, { expectZero: true }).level, 'ok');
});

test('뮤테이션 — 수가 아니거나 음수면 warn(필터가 값을 안 냈다 · 단형 금지)', () => {
  for (const bad of [undefined, null, NaN, -1, 'x']) {
    assert.equal(exclusionWarn('x', bad).level, 'warn', `${bad} 가 ok 로 통과하면 무효다`);
  }
});
