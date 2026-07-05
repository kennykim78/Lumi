/**
 * engine/numerology unit tests (node --test) — determinism, master-number rule,
 * hand-computed golden Life Paths, graceful empty handling, reduce boundaries.
 * Engine locale-purity: English identifiers/strings only, digit arrays only (invariant #1).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lifePathNumber, nameNumbers, reduceKeepMaster } from './numerology.js';

/* ── reduceKeepMaster boundaries ──────────────────────────────────── */

test('reduceKeepMaster: single digits unchanged (1..9)', () => {
  for (let n = 1; n <= 9; n++) assert.equal(reduceKeepMaster(n), n);
});

test('reduceKeepMaster: master numbers 11 and 22 are kept', () => {
  assert.equal(reduceKeepMaster(11), 11);
  assert.equal(reduceKeepMaster(22), 22);
});

test('reduceKeepMaster: 33 reduces to 6 (33 is NOT a master number in P6)', () => {
  assert.equal(reduceKeepMaster(33), 6);
});

test('reduceKeepMaster: representative boundaries (19->1, 39->3, 29->11)', () => {
  assert.equal(reduceKeepMaster(19), 1);
  assert.equal(reduceKeepMaster(39), 3);
  // intermediate master kept: 2+9 = 11
  assert.equal(reduceKeepMaster(29), 11);
  assert.equal(reduceKeepMaster(10), 1);
  assert.equal(reduceKeepMaster(9), 9);
});

/* ── lifePathNumber: golden (hand-computed) + determinism ─────────── */

test('lifePathNumber: golden 1990-05-14 -> 11 (master)', () => {
  // year 1990: 1+9+9+0=19 -> 1 ; month 05: 5 ; day 14: 1+4=5 ; 1+5+5=11 (master kept)
  assert.equal(lifePathNumber('1990-05-14'), 11);
});

test('lifePathNumber: golden 1987-06-25 -> 2', () => {
  // year 1987: 25 -> 7 ; month 06: 6 ; day 25: 7 ; 7+6+7=20 -> 2
  assert.equal(lifePathNumber('1987-06-25'), 2);
});

test('lifePathNumber: golden 2000-01-01 -> 4', () => {
  // year 2000: 2 ; month 01: 1 ; day 01: 1 ; 2+1+1=4
  assert.equal(lifePathNumber('2000-01-01'), 4);
});

test('lifePathNumber: result always in {1..9,11,22}', () => {
  const valid = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22]);
  for (const birth of [
    '1990-05-14', '1987-06-25', '2000-01-01', '1975-11-22',
    '2010-12-31', '1999-02-28', '1968-07-04', '2023-09-19',
  ]) {
    assert.ok(valid.has(lifePathNumber(birth)), `${birth} -> ${lifePathNumber(birth)}`);
  }
});

test('lifePathNumber: deterministic (same birth -> identical, repeated)', () => {
  for (let i = 0; i < 100; i++) {
    assert.equal(lifePathNumber('1993-06-20'), lifePathNumber('1993-06-20'));
  }
});

/* ── nameNumbers: digit arrays only, graceful empties ─────────────── */

test('nameNumbers: empty all -> null (graceful)', () => {
  assert.equal(nameNumbers([], []), null);
  assert.equal(nameNumbers([], [1, 2]), null);
});

test('nameNumbers: expression = reduced sum(all), soulUrge = reduced sum(vowels)', () => {
  // all sum = 5+7+3+7+5+5 = 32 -> 5 ; vowels sum = 3+5 = 8
  const r = nameNumbers([5, 7, 3, 7, 5, 5], [3, 5]);
  assert.equal(r.expression, 5);
  assert.equal(r.soulUrge, 8);
});

test('nameNumbers: non-empty all but empty vowels -> soulUrge null', () => {
  const r = nameNumbers([2, 4, 6], []);
  assert.equal(r.expression, reduceKeepMaster(12)); // 2+4+6=12 -> 3
  assert.equal(r.soulUrge, null);
});

test('nameNumbers: master number preserved in expression', () => {
  // sum = 11 kept as master
  const r = nameNumbers([5, 6], [5]);
  assert.equal(r.expression, 11);
  assert.equal(r.soulUrge, 5);
});

test('nameNumbers: deterministic (repeated)', () => {
  for (let i = 0; i < 50; i++) {
    assert.deepEqual(nameNumbers([1, 2, 3, 4], [1, 3]), nameNumbers([1, 2, 3, 4], [1, 3]));
  }
});
