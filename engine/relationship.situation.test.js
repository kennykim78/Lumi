/**
 * engine/relationship — generatePairwise situation salt tests (WAVE A).
 * Contract: situation absent -> byte-identical legacy (freeze), no situation field.
 * Named situation -> pairSeed ctx salt divergence. Symmetry + determinism preserved.
 * generateReport keeps calling generatePairwise WITHOUT situation -> report frozen.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { generatePairwise, generateReport } from './relationship.js';

// Multi-line chemistry pool so line divergence is observable.
function dummyPack() {
  return {
    chemistry: Array.from({ length: 8 }, (_, i) => ({
      id: `c_best_${i}`, kind: 'bestMatch', tone: 'positive', template: `${i} {A} <3 {B}`,
    })),
  };
}

const a = { id: 'alice', nickname: 'A', birth: '1999-03-15' };
const b = { id: 'bob', nickname: 'B', birth: '1986-06-06' };

test('pairwise situation: absent == legacy (freeze), no situation field', () => {
  const pack = dummyPack();
  const legacy = generatePairwise(a, b, 'room1', pack);
  assert.deepEqual(generatePairwise(a, b, 'room1', pack, undefined), legacy);
  assert.deepEqual(generatePairwise(a, b, 'room1', pack, null), legacy);
  assert.equal(legacy.situation, undefined);
});

test('pairwise situation: set only when truthy', () => {
  const pack = dummyPack();
  assert.equal(generatePairwise(a, b, 'room1', pack).situation, undefined);
  assert.equal(generatePairwise(a, b, 'room1', pack, 'date').situation, 'date');
});

test('pairwise situation: bond vs date diverge (seed + output)', () => {
  const pack = dummyPack();
  const bond = generatePairwise(a, b, 'room1', pack, 'bond');
  const date = generatePairwise(a, b, 'room1', pack, 'date');
  assert.notEqual(bond.seed, date.seed);
  assert.notDeepEqual(bond, date);
});

test('pairwise situation: symmetric (a,b)==(b,a) with situation', () => {
  const pack = dummyPack();
  assert.deepEqual(generatePairwise(a, b, 'room1', pack, 'work'), generatePairwise(b, a, 'room1', pack, 'work'));
});

test('pairwise situation: deterministic (100x) with situation', () => {
  const pack = dummyPack();
  const first = generatePairwise(a, b, 'room1', pack, 'party');
  for (let i = 0; i < 100; i++) {
    assert.deepEqual(generatePairwise(a, b, 'room1', pack, 'party'), first);
  }
});

test('generateReport frozen: unaffected by situation param (calls pairwise without it)', () => {
  const pack = dummyPack();
  const r1 = generateReport(a, b, 'report', pack);
  const r2 = generateReport(a, b, 'report', pack);
  assert.deepEqual(r1, r2); // report has no situation surface (WAVE A scope excludes it)
  assert.equal(r1.situation, undefined);
});
