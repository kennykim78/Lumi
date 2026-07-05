/**
 * engine/relationAxes — situation salt tests (WAVE A).
 * Contract: situation absent -> relaxes:/reltarot: salt byte-identical (freeze). Named
 * situation -> text/tarot picks diverge, but STRUCTURAL axis keys (birth-facts:
 * zodiac/element/saju/star) stay invariant. Symmetry + determinism preserved.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { relationAxes } from './relationAxes.js';

// Multi-line pools (8 each) so salt-driven pick divergence is observable/robust.
function fullPack() {
  const lines = (t) => Array.from({ length: 8 }, (_, i) => `${t}-${i} {A} & {B}`);
  return {
    'relation-axes': {
      zodiac: { samhap: lines('samhap'), yukhap: lines('yukhap'), chung: lines('chung'), hyung: lines('hyung'), hae: lines('hae'), none: lines('none') },
      element: { aFeedsB: lines('aFeedsB'), bFeedsA: lines('bFeedsA'), aControlsB: lines('aControlsB'), bControlsA: lines('bControlsA'), same: lines('same'), neutral: lines('neutral') },
      saju: { complement: lines('complement'), partialComplement: lines('partial'), amplify: lines('amplify'), neutral: lines('neutral') },
      star: { same: lines('starSame'), synergy: lines('synergy'), tension: lines('tension'), neutral: lines('starNeutral') },
      tarot: { upright: lines('upright'), reversed: lines('reversed') },
    },
  };
}

const a = { id: 'alice', nickname: 'A', birth: '1999-03-15' };
const b = { id: 'bob', nickname: 'B', birth: '1986-06-06' };

test('relationAxes situation: absent == undefined (freeze)', () => {
  assert.deepEqual(relationAxes(a, b, 'room1', fullPack(), undefined), relationAxes(a, b, 'room1', fullPack()));
  assert.deepEqual(relationAxes(a, b, 'room1', fullPack(), null), relationAxes(a, b, 'room1', fullPack()));
});

test('relationAxes situation: work vs date diverge (text/tarot)', () => {
  const work = relationAxes(a, b, 'room1', fullPack(), 'work');
  const date = relationAxes(a, b, 'room1', fullPack(), 'date');
  assert.notDeepEqual(work, date);
});

test('relationAxes situation: structural (birth-fact) keys invariant across situations', () => {
  const legacy = relationAxes(a, b, 'room1', fullPack());
  const work = relationAxes(a, b, 'room1', fullPack(), 'work');
  for (const axis of ['zodiac', 'element', 'saju', 'star']) {
    const l = legacy.axes.find((x) => x.axis === axis);
    const w = work.axes.find((x) => x.axis === axis);
    assert.equal(w.key, l.key); // birth-fact grade unchanged by situation
  }
});

test('relationAxes situation: symmetric (a,b)==(b,a) with situation', () => {
  assert.deepEqual(relationAxes(a, b, 'room1', fullPack(), 'bond'), relationAxes(b, a, 'room1', fullPack(), 'bond'));
});

test('relationAxes situation: deterministic (100x) with situation', () => {
  const first = relationAxes(a, b, 'room1', fullPack(), 'party');
  for (let i = 0; i < 100; i++) {
    assert.deepEqual(relationAxes(a, b, 'room1', fullPack(), 'party'), first);
  }
});
