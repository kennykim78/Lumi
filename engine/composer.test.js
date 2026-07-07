/**
 * engine/composer — Rule Composer 파일럿 순수 매칭 유닛(O6).
 * matchesWhen(부분지정·미지정 무시·빈 when·배열값·band) · pickConditional(필터·격리 rand 픽·
 * 미매치 null·빈 풀 null·무조건 셀). AI 0·순수·결정론.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesWhen, pickConditional } from './composer.js';
import { rng, hashSeed } from './seed.js';

const sig = { zodiac: 'samhap', element: 'aFeedsB', saju: 'complement', star: 'synergy', tarot: 'upright', band: 'good' };

/* ── matchesWhen ────────────────────────────────────────────────────── */

test('matchesWhen: empty when object -> true', () => {
  assert.equal(matchesWhen({}, sig), true);
});

test('matchesWhen: undefined/null when -> true (unconditional cell)', () => {
  assert.equal(matchesWhen(undefined, sig), true);
  assert.equal(matchesWhen(null, sig), true);
});

test('matchesWhen: single axis match -> true', () => {
  assert.equal(matchesWhen({ zodiac: 'samhap' }, sig), true);
});

test('matchesWhen: single axis mismatch -> false', () => {
  assert.equal(matchesWhen({ zodiac: 'chung' }, sig), false);
});

test('matchesWhen: all specified axes must match (partial spec, unspecified ignored)', () => {
  assert.equal(matchesWhen({ zodiac: 'samhap', element: 'aFeedsB' }, sig), true);
  assert.equal(matchesWhen({ zodiac: 'samhap', element: 'aControlsB' }, sig), false);
});

test('matchesWhen: band condition', () => {
  assert.equal(matchesWhen({ band: 'good' }, sig), true);
  assert.equal(matchesWhen({ band: 'caution' }, sig), false);
});

test('matchesWhen: array expected value -> membership (superset flexibility)', () => {
  assert.equal(matchesWhen({ zodiac: ['samhap', 'yukhap'] }, sig), true);
  assert.equal(matchesWhen({ zodiac: ['chung', 'hyung'] }, sig), false);
});

test('matchesWhen: missing signal for a specified axis -> false', () => {
  assert.equal(matchesWhen({ moon: 'x' }, sig), false);
  assert.equal(matchesWhen({ tarot: 'reversed' }, { ...sig, tarot: undefined }), false);
});

test('matchesWhen: empty signals + specified when -> false; empty signals + empty when -> true', () => {
  assert.equal(matchesWhen({ zodiac: 'samhap' }, {}), false);
  assert.equal(matchesWhen({}, {}), true);
  assert.equal(matchesWhen({}, undefined), true);
});

/* ── pickConditional ────────────────────────────────────────────────── */

const rand = () => rng(hashSeed('composer-test'))();

test('pickConditional: empty / null pool -> null', () => {
  assert.equal(pickConditional(rand, [], sig), null);
  assert.equal(pickConditional(rand, null, sig), null);
  assert.equal(pickConditional(rand, undefined, sig), null);
});

test('pickConditional: no cell matches -> null (freeze-safe fallback signal)', () => {
  const pool = [{ when: { zodiac: 'chung' }, v: 1 }, { when: { band: 'caution' }, v: 2 }];
  assert.equal(pickConditional(rand, pool, sig), null);
});

test('pickConditional: returns a matching cell only', () => {
  const pool = [{ when: { zodiac: 'chung' }, v: 'no' }, { when: { element: 'aFeedsB' }, v: 'yes' }];
  const got = pickConditional(rng(hashSeed('x')), pool, sig);
  assert.equal(got.v, 'yes');
});

test('pickConditional: unconditional cell (no when) is always eligible', () => {
  const pool = [{ v: 'uncond' }];
  const got = pickConditional(rng(hashSeed('y')), pool, {});
  assert.equal(got.v, 'uncond');
});

test('pickConditional: deterministic pick among matches for a fixed seed', () => {
  const pool = [
    { when: { band: 'good' }, v: 'a' },
    { when: { band: 'good' }, v: 'b' },
    { when: { band: 'good' }, v: 'c' },
  ];
  const one = pickConditional(rng(hashSeed('seed42')), pool, sig);
  const two = pickConditional(rng(hashSeed('seed42')), pool, sig);
  assert.equal(one.v, two.v);
});

test('pickConditional: pure — does not mutate pool or cells', () => {
  const pool = [{ when: { zodiac: 'samhap' }, v: 1 }];
  const snapshot = JSON.stringify(pool);
  pickConditional(rng(hashSeed('z')), pool, sig);
  assert.equal(JSON.stringify(pool), snapshot);
});
