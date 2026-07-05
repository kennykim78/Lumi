/**
 * locale/ko/nameMap unit tests (node --test) — stub contract (option A):
 * KR exposes Life Path only; name numbers are not produced (empty arrays,
 * supportsName=false). Same call shape as vi so it can be promoted later.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nameToDigits, supportsName } from './nameMap.js';
import { nameNumbers } from '../../engine/numerology.js';

test('ko nameMap: supportsName is false (Life-Path-only for KR)', () => {
  assert.equal(supportsName, false);
});

test('ko nameMap: nameToDigits always returns empty arrays (stub)', () => {
  for (const name of ['홍길동', 'Kim', '', null, '이서연']) {
    assert.deepEqual(nameToDigits(name), { all: [], vowels: [] });
  }
});

test('ko nameMap: feeding stub output to engine yields null (no name numbers)', () => {
  const { all, vowels } = nameToDigits('홍길동');
  assert.equal(nameNumbers(all, vowels), null);
});
