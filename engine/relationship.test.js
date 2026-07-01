/**
 * engine/relationship unit tests (lumi-plan-v2 section 3.4 — symmetry, weighting, clamp).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { generatePairwise, allPairs, fillTemplate } from './relationship.js';

function dummyPack() {
  return {
    chemistry: [
      { id: 'c_best', kind: 'bestMatch', tone: 'positive', template: '{A} <3 {B}' },
    ],
  };
}

const a = { id: 'alice', nickname: 'A', birth: '1999-03-15' }; // earth
const b = { id: 'bob', nickname: 'B', birth: '1986-06-06' }; // fire

test('symmetry: generatePairwise(a,b)==(b,a)', () => {
  const pack = dummyPack();
  const ab = generatePairwise(a, b, 'room1', pack);
  const ba = generatePairwise(b, a, 'room1', pack);
  assert.deepEqual(ab, ba);
});

test('determinism: same inputs -> identical 100x', () => {
  const pack = dummyPack();
  const first = generatePairwise(a, b, 'room1', pack);
  for (let i = 0; i < 100; i++) {
    assert.deepEqual(generatePairwise(a, b, 'room1', pack), first);
  }
});

test('element relation reflected: earth-fire = generate', () => {
  const pack = dummyPack();
  const pw = generatePairwise(a, b, 'room1', pack);
  assert.equal(pw.elementRelation, 'generate'); // fire generates earth
});

test('score clamped [1,100] across many contexts', () => {
  const pack = dummyPack();
  for (let i = 0; i < 200; i++) {
    const pw = generatePairwise(a, b, `ctx-${i}`, pack);
    assert.ok(pw.score >= 1 && pw.score <= 100, `score=${pw.score}`);
  }
});

test('line template filled with nicknames', () => {
  const pack = dummyPack();
  const pw = generatePairwise(a, b, 'room1', pack);
  assert.ok(pw.line.includes('A') && pw.line.includes('B'));
});

test('fillTemplate replaces {A}/{B}', () => {
  const x = { id: 'x', nickname: 'Min' };
  const y = { id: 'y', nickname: 'Su' };
  assert.equal(fillTemplate('{A}-{B}-{A}', x, y), 'Min-Su-Min');
});

test('allPairs: n*(n-1)/2 unique pairs', () => {
  const pack = dummyPack();
  const people = [
    { id: 'a', birth: '1999-03-15' },
    { id: 'b', birth: '1986-06-06' },
    { id: 'c', birth: '1990-01-01' },
    { id: 'd', birth: '1992-12-31' },
  ];
  const pairs = allPairs(people, 'room1', pack);
  assert.equal(pairs.length, 6); // 4C2
  for (const pw of pairs) assert.ok(pw.score >= 1 && pw.score <= 100);
});
