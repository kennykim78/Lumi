/**
 * engine/seed unit tests — withSituation salt format (situation full-diverge).
 * hashSeed/rng/dailySeed/pairSeed are already covered by fortune/relationship tests.
 * Here we only verify withSituation's freeze contract (absent = ctx unchanged) + salt format.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { withSituation, hashSeed, pairSeed } from './seed.js';

test('withSituation: falsy situation -> ctx unchanged (freeze)', () => {
  assert.equal(withSituation('x', undefined), 'x');
  assert.equal(withSituation('x', null), 'x');
  assert.equal(withSituation('x', ''), 'x');
  assert.equal(withSituation('a:b:c', undefined), 'a:b:c');
});

test('withSituation: named situation -> :sit:<situation> salt', () => {
  assert.equal(withSituation('x', 'work'), 'x:sit:work');
  assert.equal(withSituation('a:b', 'date'), 'a:b:sit:date');
  assert.equal(withSituation('room1', 'party'), 'room1:sit:party');
});

test('withSituation: distinct situations -> distinct seeds; absent == legacy', () => {
  const s = (sit) => hashSeed(withSituation('u:2026-07-05', sit));
  const legacy = s(undefined);
  assert.equal(legacy, hashSeed('u:2026-07-05')); // absent = byte-identical legacy
  const work = s('work');
  const date = s('date');
  assert.notEqual(work, legacy);
  assert.notEqual(work, date);
});

test('withSituation: pairSeed symmetry preserved (sort + salt)', () => {
  const ab = pairSeed('a', 'b', withSituation('ctx', 'bond'));
  const ba = pairSeed('b', 'a', withSituation('ctx', 'bond'));
  assert.equal(ab, ba); // (a,b)==(b,a) symmetric
  assert.notEqual(ab, pairSeed('a', 'b', 'ctx')); // diverges from absent
});
