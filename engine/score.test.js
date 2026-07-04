/**
 * engine/score unit tests (node --test). English-only (engine locale-purity).
 * Covers clamp, toBand boundaries, and tier7 (7-grade) boundary values.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clamp, toBand, tier7 } from './score.js';

test('clamp: rounds and clamps into [1,100]', () => {
  assert.equal(clamp(0), 1);
  assert.equal(clamp(-5), 1);
  assert.equal(clamp(101), 100);
  assert.equal(clamp(50.4), 50);
  assert.equal(clamp(50.6), 51);
});

test('toBand: boundaries 33/34/66/67', () => {
  assert.equal(toBand(33), 'caution');
  assert.equal(toBand(34), 'mid');
  assert.equal(toBand(66), 'mid');
  assert.equal(toBand(67), 'good');
});

test('tier7: boundary values map to 0..6', () => {
  assert.equal(tier7(100), 0);
  assert.equal(tier7(90), 0);
  assert.equal(tier7(89), 1);
  assert.equal(tier7(76), 1);
  assert.equal(tier7(75), 2);
  assert.equal(tier7(61), 2);
  assert.equal(tier7(60), 3);
  assert.equal(tier7(46), 3);
  assert.equal(tier7(45), 4);
  assert.equal(tier7(31), 4);
  assert.equal(tier7(30), 5);
  assert.equal(tier7(16), 5);
  assert.equal(tier7(15), 6);
  assert.equal(tier7(1), 6);
});

test('tier7: full 1..100 range yields only indices 0..6 (monotonic non-increasing)', () => {
  let prev = 6;
  for (let s = 1; s <= 100; s++) {
    const t = tier7(s);
    assert.ok(t >= 0 && t <= 6, `t=${t} for s=${s}`);
    assert.ok(t <= prev, `not monotonic at s=${s}`); // higher score -> lower (better) tier
    prev = t;
  }
});
