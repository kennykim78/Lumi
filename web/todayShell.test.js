/**
 * ★`#/today` 갈래 잠금(판정 `0321` §4-2 · §4-3).
 *
 * 수락 기준 = 갈래 표 R1~R6(R7~R9 는 라우트·DOM 축이라 이 순수 시험 밖 — `_workspace/0321/route-table.txt`).
 * ⛔구현을 베끼지 않는다 — 표의 행을 **리터럴로** 적는다(규율: 베끼면 같은 코드로 같은 답).
 *
 * 판정 식(주소가 정본 · 전역 상태를 안 본다): v2 ⇔ (q.s 없음 또는 'bored') ∧ 내 생일 있음.
 *
 * ⚠️이 시험이 **못 보는 것**: 갈래가 v2 일 때 `_situation`·`_todayEmphasis`·`_resultOpen` 을
 *   지우는지(그건 `web/app.js` `case 'today'` 의 일 · R8·R9 DOM 대조가 문다) · 화면에 무엇이 서는지.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { todayShell } from './todayShell.js';

/** [행, 주소 질의, 내 생일 있음, 기대 껍질] — 판정 0321 §4-2 표 그대로. */
const ROWS = [
  ['R1 #/today', {}, true, 'v2'],
  ['R2 #/today?s=bored', { s: 'bored' }, true, 'v2'],
  ['R3 #/today?s=work (생일 있음)', { s: 'work' }, true, 'v1'],
  ['R3 #/today?s=work (생일 없음)', { s: 'work' }, false, 'v1'],
  ['R4 #/today?s=party (생일 있음)', { s: 'party' }, true, 'v1'],
  ['R4 #/today?s=bond (생일 있음)', { s: 'bond' }, true, 'v1'],
  ['R4 #/today?s=date (생일 있음)', { s: 'date' }, true, 'v1'],
  ['R4 #/today?s=date (생일 없음)', { s: 'date' }, false, 'v1'],
  ['R5 #/today (생일 없음)', {}, false, 'v1'],
  ['R5 #/today?s=bored (생일 없음)', { s: 'bored' }, false, 'v1'],
  ['R6 #/today?r=1', { r: '1' }, true, 'v2'],
  ['R6 #/today?s=bored&r=1', { s: 'bored', r: '1' }, true, 'v2'],
  ['R6 #/today?r=1 (생일 없음)', { r: '1' }, false, 'v1'],
];

for (const [name, q, hasBirth, want] of ROWS) {
  test(`todayShell — ${name} → ${want}`, () => {
    assert.equal(todayShell(q, hasBirth), want);
  });
}

test('todayShell — 표에 없는 ?s= 값은 v1(그 밖 ?s= 는 v1 바이트 그대로)', () => {
  assert.equal(todayShell({ s: 'somethingElse' }, true), 'v1');
});

test('todayShell — 순수: 입력 질의를 바꾸지 않는다', () => {
  const q = Object.freeze({ s: 'bored', r: '1' });
  assert.equal(todayShell(q, true), 'v2');
});
