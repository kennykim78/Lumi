/**
 * engine/seating unit tests (gathering play EP1).
 * Pure, deterministic, rng-free seating optimization. No text, no Hangul literals.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { seatingPlan } from './seating.js';

// Circular adjacency score sum (includes the closing wrap edge).
function circularAdjSum(order, pairScores) {
  let sum = 0;
  const n = order.length;
  if (n < 2) return 0;
  for (let i = 0; i < n; i++) {
    const a = order[i];
    const b = order[(i + 1) % n];
    sum += pairScores[[a, b].sort().join('-')] || 0;
  }
  return sum;
}

// Build a pairScores map: fill every pair of ids via fn.
function buildScores(ids, fn) {
  const s = {};
  for (let i = 0; i < ids.length; i++)
    for (let j = i + 1; j < ids.length; j++) {
      const k = [ids[i], ids[j]].sort().join('-');
      s[k] = fn(ids[i], ids[j]);
    }
  return s;
}

test('fewer than 2: n=0 -> [], n=1 -> single id (defensive contract)', () => {
  assert.deepStrictEqual(seatingPlan([], {}), []);
  assert.deepStrictEqual(seatingPlan(['a'], {}), ['a']);
  assert.deepStrictEqual(seatingPlan([{ id: 'solo' }], {}), ['solo']);
});

test('accepts both id[] and Person[] shapes', () => {
  const ids = ['a', 'b', 'c'];
  const scores = buildScores(ids, () => 50);
  const fromIds = seatingPlan(ids, scores);
  const fromPersons = seatingPlan(ids.map((id) => ({ id })), scores);
  assert.deepStrictEqual(fromIds, fromPersons);
});

test('deterministic: identical output 100x', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
  const scores = buildScores(ids, (x, y) => (x.charCodeAt(0) * 7 + y.charCodeAt(0) * 3) % 100);
  const first = seatingPlan(ids, scores);
  for (let i = 0; i < 100; i++) {
    assert.deepStrictEqual(seatingPlan(ids, scores), first);
  }
});

test('input-order independent: shuffle yields identical seating', () => {
  const ids = ['a', 'b', 'c', 'd', 'e'];
  const scores = buildScores(ids, (x, y) => (x.charCodeAt(0) * 11 + y.charCodeAt(0) * 5) % 100);
  const base = seatingPlan(ids, scores);
  const shuffled = ['d', 'a', 'e', 'c', 'b'];
  assert.deepStrictEqual(seatingPlan(shuffled, scores), base);
});

test('permutation: every member included exactly once', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  const scores = buildScores(ids, (x, y) => (x.charCodeAt(0) + y.charCodeAt(0)) % 50);
  const plan = seatingPlan(ids, scores);
  assert.equal(plan.length, ids.length);
  assert.deepStrictEqual([...plan].sort(), [...ids].sort());
});

test('tie stability: all-equal scores -> lexicographic deterministic', () => {
  const ids = ['e', 'c', 'a', 'd', 'b'];
  const scores = buildScores(ids, () => 42);
  const plan = seatingPlan(ids, scores);
  // full membership + determinism (repeat identical).
  assert.deepStrictEqual([...plan].sort(), ['a', 'b', 'c', 'd', 'e']);
  assert.deepStrictEqual(seatingPlan([...ids].reverse(), scores), plan);
});

test('adjacency sum >= naive id-sorted order (constructed case)', () => {
  // Only the diagonals a-c, b-d are high; the ring edges are low. Naive order
  // (a,b,c,d) puts diagonals opposite (not adjacent); greedy seats them adjacent.
  const ids = ['a', 'b', 'c', 'd'];
  const scores = {
    'a-b': 1,
    'b-c': 1,
    'c-d': 1,
    'a-d': 1,
    'a-c': 100, // diagonal
    'b-d': 100, // diagonal
  };
  const naive = ['a', 'b', 'c', 'd']; // simple id ordering
  const plan = seatingPlan(ids, scores);
  const naiveSum = circularAdjSum(naive, scores);
  const planSum = circularAdjSum(plan, scores);
  assert.ok(
    planSum >= naiveSum,
    `plan(${plan.join(',')})=${planSum} < naive(${naive.join(',')})=${naiveSum}`
  );
  // here greedy strictly beats naive by seating the diagonal pairs adjacent.
  assert.ok(planSum > naiveSum, 'greedy should strictly beat naive here');
});

test('start pair: highest-scoring pair ends up adjacent', () => {
  const ids = ['a', 'b', 'c', 'd'];
  const scores = buildScores(ids, () => 10);
  scores['b-d'] = 99; // unique best pair
  const plan = seatingPlan(ids, scores);
  // b and d must be adjacent on the ring.
  const bi = plan.indexOf('b');
  const di = plan.indexOf('d');
  const n = plan.length;
  const adjacent = Math.abs(bi - di) === 1 || Math.abs(bi - di) === n - 1;
  assert.ok(adjacent, `b/d not adjacent in ${plan.join(',')}`);
});
