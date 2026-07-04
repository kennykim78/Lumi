/**
 * engine/relationAxes P5 A4 — self birthHour precision (present-path only).
 * Freeze (birthHour absent) is proven by relationAxes.test.js/relationship.test.js
 * running unmodified-green. Here we assert the PRESENT path:
 *   - self birthHour refines only the saju axis (may change saju key/text),
 *   - zodiac/element/star/tarot text stay byte-identical (rand consumption unchanged),
 *   - per (self, hour) it is deterministic.
 * English-only (engine locale-purity, invariant #1).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { relationAxes, relationAxisKeys } from './relationAxes.js';

/** Full pack so saju pool is always populated -> rand consumption identical to 3-pillar path. */
function fullPack() {
  const line = (t) => [`${t} {A} & {B}`];
  return {
    'relation-axes': {
      zodiac: {
        samhap: line('samhap'), yukhap: line('yukhap'), chung: line('chung'),
        hyung: line('hyung'), hae: line('hae'), none: line('none'),
      },
      element: {
        aFeedsB: line('aFeedsB'), bFeedsA: line('bFeedsA'),
        aControlsB: line('aControlsB'), bControlsA: line('bControlsA'),
        same: line('same'), neutral: line('neutral'),
      },
      saju: {
        complement: line('complement'), partialComplement: line('partial'),
        amplify: line('amplify'), neutral: line('neutral'),
      },
      star: {
        same: line('starSame'), synergy: line('synergy'),
        tension: line('tension'), neutral: line('starNeutral'),
      },
      tarot: { upright: line('upright'), reversed: line('reversed') },
    },
  };
}

const self = { id: 'alice', nickname: 'A', birth: '1990-03-15' };
const other = { id: 'bob', nickname: 'B', birth: '1986-06-06' };
const axisOf = (r, name) => r.axes.find((x) => x.axis === name);

test('A4: self birthHour freezes zodiac/element/star/tarot text across all hours', () => {
  const base = relationAxes(self, other, 'ctx', fullPack());
  for (let h = 0; h < 24; h++) {
    const r = relationAxes({ ...self, birthHour: h }, other, 'ctx', fullPack());
    for (const name of ['zodiac', 'element', 'star', 'tarot']) {
      assert.deepEqual(axisOf(r, name), axisOf(base, name), `axis ${name} @${h} must be frozen`);
    }
    // saju pool always populated -> text non-empty (no rand-consumption drift)
    assert.notEqual(axisOf(r, 'saju').text, '');
  }
});

test('A4: self birthHour refines the saju axis (>=2 distinct saju keys over hours)', () => {
  const keys = new Set();
  for (let h = 0; h < 24; h++) {
    keys.add(relationAxisKeys({ ...self, birthHour: h }, other, 'ctx').find((k) => k.axis === 'saju').key);
  }
  assert.ok(keys.size >= 2, `expected saju key to vary with hour, got ${[...keys]}`);
});

test('A4: present path deterministic per (self, hour) — 50x identical', () => {
  const withHour = { ...self, birthHour: 14 };
  const first = relationAxes(withHour, other, 'room1', fullPack());
  for (let i = 0; i < 50; i++) {
    assert.deepEqual(relationAxes(withHour, other, 'room1', fullPack()), first);
  }
});

test('A4: symmetry preserved when self carries birthHour', () => {
  const withHour = { ...self, birthHour: 9 };
  assert.deepEqual(
    relationAxisKeys(withHour, other, 'ctx'),
    relationAxisKeys(other, withHour, 'ctx')
  );
});

test('A4: birthHour=null on self === no-hour baseline (freeze)', () => {
  const base = relationAxes(self, other, 'ctx', fullPack());
  assert.deepEqual(relationAxes({ ...self, birthHour: null }, other, 'ctx', fullPack()), base);
  assert.deepEqual(relationAxes({ ...self, birthHour: undefined }, other, 'ctx', fullPack()), base);
});
