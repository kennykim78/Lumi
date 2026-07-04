/**
 * engine/biorhythm unit tests (node --test). English-only (engine locale-purity).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { biorhythm, biorhythmBand } from './biorhythm.js';

test('biorhythm: deterministic (same birth+date -> identical)', () => {
  assert.deepEqual(biorhythm('1990-03-15', '2026-07-04'), biorhythm('1990-03-15', '2026-07-04'));
});

test('biorhythm: all three values within [-100, 100]', () => {
  for (const d of ['2026-01-01', '2026-07-04', '2026-12-31']) {
    const r = biorhythm('1988-07-07', d);
    for (const v of [r.physical, r.emotional, r.intellectual]) {
      assert.ok(v >= -100 && v <= 100, `value ${v} out of range on ${d}`);
    }
  }
});

test('biorhythm: physical repeats after its 23-day period', () => {
  const a = biorhythm('1990-03-15', '2026-07-04');
  const b = biorhythm('1990-03-15', '2026-07-27'); // +23 days
  assert.equal(a.physical, b.physical);
});

test('biorhythm: value is 0 on birth day (days=0 -> sin(0))', () => {
  const r = biorhythm('2000-05-20', '2000-05-20');
  assert.equal(r.days, 0);
  assert.equal(r.physical, 0);
  assert.equal(r.emotional, 0);
  assert.equal(r.intellectual, 0);
});

test('biorhythm: differs by birth (different person, same date)', () => {
  const a = biorhythm('1988-07-07', '2026-07-04');
  const b = biorhythm('1999-12-31', '2026-07-04');
  assert.notDeepEqual(
    { p: a.physical, e: a.emotional, i: a.intellectual },
    { p: b.physical, e: b.emotional, i: b.intellectual },
  );
});

test('biorhythmBand: thresholds (>=34 good, <=-34 caution, else mid)', () => {
  assert.equal(biorhythmBand(80), 'good');
  assert.equal(biorhythmBand(34), 'good');
  assert.equal(biorhythmBand(33), 'mid');
  assert.equal(biorhythmBand(0), 'mid');
  assert.equal(biorhythmBand(-33), 'mid');
  assert.equal(biorhythmBand(-34), 'caution');
  assert.equal(biorhythmBand(-90), 'caution');
});
