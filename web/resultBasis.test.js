import { test } from 'node:test';
import assert from 'node:assert/strict';

import { RESULT_BASES, resultBasis } from './resultBasis.js';

test('resultBasis: the mock day 2026-12-26 is saju for today and elements for friend', () => {
  assert.equal(resultBasis('2026-12-26', 'today'), 'saju');
  assert.equal(resultBasis('2026-12-26', 'friend'), 'elements');
});

test('resultBasis: five days go through the five bases in order, friend one ahead', () => {
  const days = ['2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30'];
  assert.deepEqual(days.map((d) => resultBasis(d, 'today')), [...RESULT_BASES]);
  assert.deepEqual(days.map((d) => resultBasis(d, 'friend')), [...RESULT_BASES.slice(1), 'saju']);
  assert.equal(resultBasis('2026-12-31', 'today'), 'saju');
  assert.deepEqual(days.map((d) => resultBasis(d, 'school')), ['star', ...RESULT_BASES.slice(0, 4)]);
});

test('resultBasis: unknown relation or bad date throws', () => {
  assert.throws(() => resultBasis('2026-12-26', 'lover'));
  assert.throws(() => resultBasis('', 'today'));
});
