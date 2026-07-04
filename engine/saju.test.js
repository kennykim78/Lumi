/**
 * engine/saju unit tests (node --test) — determinism, full-birthday reactivity, element tally.
 * Engine locale-purity: English identifiers/strings only (invariant #1).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sajuProfile } from './saju.js';

const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];

test('sajuProfile: deterministic (same birth -> identical profile)', () => {
  assert.deepEqual(sajuProfile('1990-03-15'), sajuProfile('1990-03-15'));
});

test('sajuProfile: element tally over 3 pillars (stem+branch) sums to 6', () => {
  for (const birth of ['1988-07-07', '2001-11-08', '1975-01-31', '2010-12-25']) {
    const p = sajuProfile(birth);
    const sum = ELEMENTS.reduce((s, e) => s + p.counts[e], 0);
    assert.equal(sum, 6, `sum for ${birth}`);
  }
});

test('sajuProfile: dominant/lacking are valid elements and dominant >= lacking', () => {
  const p = sajuProfile('1993-06-20');
  assert.ok(ELEMENTS.includes(p.dominant));
  assert.ok(ELEMENTS.includes(p.lacking));
  assert.ok(p.counts[p.dominant] >= p.counts[p.lacking]);
});

test('sajuProfile: same year but different month/day changes the profile', () => {
  // Unlike the old year-only engine, month/day must affect the result.
  const jan = sajuProfile('1995-01-05');
  const jul = sajuProfile('1995-07-22');
  assert.notDeepEqual(jan.counts, jul.counts);
});

test('sajuProfile: pillar indices in range (stem 0..9, branch 0..11)', () => {
  const { pillars } = sajuProfile('2004-09-09');
  for (const [st, br] of [pillars.year, pillars.month, pillars.day]) {
    assert.ok(st >= 0 && st < 10);
    assert.ok(br >= 0 && br < 12);
  }
});

/* ── P5 A1: hour pillar (4th) — freeze when absent, precision when present ─── */

test('sajuProfile: hour absent (undefined/null/out-of-range) === 3-pillar freeze', () => {
  for (const birth of ['1990-03-15', '1988-07-07', '2001-11-08']) {
    const base = sajuProfile(birth); // 1-arg, pre-P5 call shape
    assert.deepEqual(sajuProfile(birth, null), base);
    assert.deepEqual(sajuProfile(birth, undefined), base);
    // out-of-range / non-integer hours fall back to 3 pillars
    for (const bad of [-1, 24, 24.5, 13.5, NaN]) {
      assert.deepEqual(sajuProfile(birth, bad), base, `hour=${bad}`);
    }
    assert.equal(base.pillarCount, 3);
    assert.equal(base.pillars.hour, undefined);
    const sum = ELEMENTS.reduce((s, e) => s + base.counts[e], 0);
    assert.equal(sum, 6);
  }
});

test('sajuProfile: hour present (0..23) adds 4th pillar — counts sum 8, pillarCount 4', () => {
  for (const birth of ['1990-03-15', '1975-01-31', '2010-12-25']) {
    for (const hour of [0, 6, 12, 14, 23]) {
      const p = sajuProfile(birth, hour);
      const sum = ELEMENTS.reduce((s, e) => s + p.counts[e], 0);
      assert.equal(sum, 8, `sum for ${birth} @${hour}`);
      assert.equal(p.pillarCount, 4);
      assert.ok(Array.isArray(p.pillars.hour));
      const [hS, hB] = p.pillars.hour;
      assert.ok(hS >= 0 && hS < 10);
      assert.ok(hB >= 0 && hB < 12);
      assert.ok(ELEMENTS.includes(p.dominant));
      assert.ok(ELEMENTS.includes(p.lacking));
    }
  }
});

test('sajuProfile: hour pillar deterministic (same birth+hour -> identical)', () => {
  assert.deepEqual(sajuProfile('1993-06-20', 14), sajuProfile('1993-06-20', 14));
});

test('sajuProfile: hour branch = 2h block, midnight (23/0) map to 子(0)', () => {
  // ((hour+1)>>1)%12: 23->0, 0->0, 1->1, 2->1, 3->2 ...
  assert.deepEqual(sajuProfile('2000-05-05', 23).pillars.hour[1], 0);
  assert.deepEqual(sajuProfile('2000-05-05', 0).pillars.hour[1], 0);
  assert.equal(sajuProfile('2000-05-05', 2).pillars.hour[1], 1);
  assert.equal(sajuProfile('2000-05-05', 3).pillars.hour[1], 2);
});

test('sajuProfile: different hour can change counts (precision, not frozen)', () => {
  const birth = '1990-03-15';
  const h0 = sajuProfile(birth, 0);
  const h10 = sajuProfile(birth, 10);
  // both 4-pillar (sum 8) but distinct hour branch -> counts distribution differs
  assert.notDeepEqual(h0.counts, h10.counts);
});
