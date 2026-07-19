/**
 * personalDayNumber(birth, date) — pure, deterministic personal-day number (1..9).
 * Hand-computed values, range, determinism, partial-input null.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { personalDayNumber } from './numerology.js';

test('personalDayNumber — hand-computed values', () => {
  // reduceToOne(2026)=1 · pYear=reduceToOne(5+15+1)=3 · pMonth=reduceToOne(3+6)=9 · pDay=reduceToOne(9+30)=3
  assert.equal(personalDayNumber('1990-05-15', '2026-06-30'), 3);
  // reduceToOne(2026)=1 · pYear=reduceToOne(1+1+1)=3 · pMonth=reduceToOne(3+1)=4 · pDay=reduceToOne(4+1)=5
  assert.equal(personalDayNumber('2000-01-01', '2026-01-01'), 5);
  // reduceToOne(2026)=1 · pYear=reduceToOne(12+31+1)=8 · pMonth=reduceToOne(8+7)=6 · pDay=reduceToOne(6+18)=6
  assert.equal(personalDayNumber('1988-12-31', '2026-07-18'), 6);
});

test('personalDayNumber — always within 1..9', () => {
  const birth = '1993-07-22';
  for (let m = 1; m <= 12; m++) {
    for (const d of [1, 9, 15, 28]) {
      const date = `2026-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const n = personalDayNumber(birth, date);
      assert.ok(Number.isInteger(n) && n >= 1 && n <= 9, `${date} -> ${n}`);
    }
  }
});

test('personalDayNumber — deterministic (same input -> same output)', () => {
  assert.equal(
    personalDayNumber('1985-03-09', '2026-11-11'),
    personalDayNumber('1985-03-09', '2026-11-11'),
  );
});

test('personalDayNumber — partial birth/date returns null', () => {
  assert.equal(personalDayNumber('1990', '2026-06-30'), null); // year only
  assert.equal(personalDayNumber('1990-05', '2026-06-30'), null); // month only
  assert.equal(personalDayNumber('', '2026-06-30'), null);
  assert.equal(personalDayNumber('1990-05-15', '2026'), null); // partial date
  assert.equal(personalDayNumber('1990-05-15', ''), null);
});
