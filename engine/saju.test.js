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
