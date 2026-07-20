/**
 * CW-C W0-4 · 날짜 산술 유닛(계획 §6). C-6 "내일 예고"가 경계에서 하루 밀리면 조용히 틀린
 * 결과가 나가므로(에러 없음) 경계 케이스를 명시적으로 잠근다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shiftDate, tomorrowOf } from './dateUtil.js';

test('shiftDate — 평범한 하루 이동', () => {
  assert.equal(shiftDate('2026-07-20', 1), '2026-07-21');
  assert.equal(shiftDate('2026-07-20', -1), '2026-07-19');
  assert.equal(shiftDate('2026-07-20', 0), '2026-07-20');
  assert.equal(shiftDate('2026-07-20', 7), '2026-07-27');
  assert.equal(shiftDate('2026-07-20', -7), '2026-07-13');
});

test('shiftDate — 월 경계', () => {
  assert.equal(shiftDate('2026-07-31', 1), '2026-08-01');
  assert.equal(shiftDate('2026-08-01', -1), '2026-07-31');
  assert.equal(shiftDate('2026-04-30', 1), '2026-05-01');
});

test('shiftDate — 연 경계', () => {
  assert.equal(shiftDate('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftDate('2027-01-01', -1), '2026-12-31');
});

test('shiftDate — 윤년(2028-02-29 존재) / 평년(2026-02-28 → 03-01)', () => {
  assert.equal(shiftDate('2028-02-28', 1), '2028-02-29');
  assert.equal(shiftDate('2028-02-29', 1), '2028-03-01');
  assert.equal(shiftDate('2026-02-28', 1), '2026-03-01');
  // 100/400 규칙: 2100 은 윤년이 아니다.
  assert.equal(shiftDate('2100-02-28', 1), '2100-03-01');
  assert.equal(shiftDate('2000-02-28', 1), '2000-02-29');
});

test('shiftDate — 형식 위반·비수치는 입력 그대로(graceful · throw 0)', () => {
  assert.equal(shiftDate('', 1), '');
  assert.equal(shiftDate('2026-7-20', 1), '2026-7-20');
  assert.equal(shiftDate(null, 1), '');
  assert.equal(shiftDate('2026-07-20', NaN), '2026-07-20');
  assert.equal(shiftDate('2026-07-20', undefined), '2026-07-20');
});

test('shiftDate — 결정론(같은 입력 반복 = 같은 출력) · 타임존 비의존', () => {
  for (let i = 0; i < 5; i += 1) assert.equal(shiftDate('2026-03-01', -1), '2026-02-28');
});

test('tomorrowOf = shiftDate(+1)', () => {
  assert.equal(tomorrowOf('2026-12-31'), '2027-01-01');
  assert.equal(tomorrowOf('2028-02-28'), '2028-02-29');
});
