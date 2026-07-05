/**
 * engine/numerology Korean-name numerology (81-suri) pure tests (node --test).
 * reduce81 boundaries, SURI_TIER table integrity, sagyeokTiers mapping/determinism.
 * Digit-only — no name strings, no hangul (invariant #1). Existing lifePath/nameNumbers
 * freeze is covered by numerology.test.js (zero regression).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reduce81, sagyeokTiers, SURI_TIER } from './numerology.js';

/* ── reduce81 contract boundaries ─────────────────────────────────────
 * Rule: ((|trunc(n)| - 1) % 81) + 1, except |trunc(n)|===0 -> 81.
 * NOTE: multiples of 81 fold to 81 (81->81, 162->81). The "next" value wraps
 *   to 1 (82->1, 163->1). So 162->81 (2x81); wrap examples use 82/163.
 */

test('reduce81: 81 -> 81 (upper bound kept)', () => {
  assert.equal(reduce81(81), 81);
});

test('reduce81: 82 -> 1 (wrap past 81)', () => {
  assert.equal(reduce81(82), 1);
});

test('reduce81: 1 -> 1, 80 -> 80 (lower identity)', () => {
  assert.equal(reduce81(1), 1);
  assert.equal(reduce81(80), 80);
});

test('reduce81: 0 -> 81 (zero guard)', () => {
  assert.equal(reduce81(0), 81);
});

test('reduce81: 161 -> 80, 162 -> 81, 163 -> 1 (second-cycle boundary)', () => {
  assert.equal(reduce81(161), 80);
  assert.equal(reduce81(162), 81); // 2x81 -> 81 (rule: multiples of 81 fold to 81)
  assert.equal(reduce81(163), 1);
});

test('reduce81: negative/float defense (abs + trunc)', () => {
  assert.equal(reduce81(-82), 1);
  assert.equal(reduce81(80.9), 80);
  assert.equal(reduce81(NaN), 81); // Number(NaN)||0 -> 0 -> 81
});

test('reduce81: always within 1..81 (sweep)', () => {
  for (let n = 0; n <= 400; n++) {
    const r = reduce81(n);
    assert.ok(r >= 1 && r <= 81, `${n} -> ${r}`);
  }
});

test('reduce81: deterministic (same input repeated)', () => {
  for (let i = 0; i < 100; i++) assert.equal(reduce81(137), reduce81(137));
});

/* ── SURI_TIER table integrity ────────────────────────────────────────── */

test('SURI_TIER: all 1..81 defined + value domain', () => {
  const domain = new Set(['good', 'mid', 'caution']);
  for (let n = 1; n <= 81; n++) {
    assert.ok(domain.has(SURI_TIER[n]), `${n} -> ${SURI_TIER[n]}`);
  }
});

test('SURI_TIER: representative good/caution/mid spot check', () => {
  for (const g of [1, 3, 11, 24, 81]) assert.equal(SURI_TIER[g], 'good', `good ${g}`);
  for (const c of [2, 4, 20, 34, 80]) assert.equal(SURI_TIER[c], 'caution', `caution ${c}`);
  for (const m of [38, 51, 55, 58, 61, 73, 75, 77, 78]) {
    assert.equal(SURI_TIER[m], 'mid', `mid ${m}`);
  }
});

test('SURI_TIER: fixed distribution (good 34 / caution 38 / mid 9)', () => {
  let good = 0, mid = 0, caution = 0;
  for (let n = 1; n <= 81; n++) {
    if (SURI_TIER[n] === 'good') good++;
    else if (SURI_TIER[n] === 'caution') caution++;
    else mid++;
  }
  assert.equal(good, 34);
  assert.equal(caution, 38);
  assert.equal(mid, 9);
});

test('SURI_TIER: frozen', () => {
  assert.ok(Object.isFrozen(SURI_TIER));
});

/* ── sagyeokTiers mapping / determinism ──────────────────────────────── */

test('sagyeokTiers: raw stroke sums -> reduce81 then tier mapping', () => {
  const r = sagyeokTiers({ won: 1, hyeong: 2, i: 38, jeong: 81 });
  assert.deepEqual(r.won, { n: 1, tier: 'good' });
  assert.deepEqual(r.hyeong, { n: 2, tier: 'caution' });
  assert.deepEqual(r.i, { n: 38, tier: 'mid' });
  assert.deepEqual(r.jeong, { n: 81, tier: 'good' });
});

test('sagyeokTiers: raw over 81 wraps via reduce81', () => {
  // won 82 -> 1(good), jeong 163 -> 1(good), hyeong 84 -> ((83)%81)+1 = 3
  const r = sagyeokTiers({ won: 82, hyeong: 84, i: 100, jeong: 163 });
  assert.equal(r.won.n, 1);
  assert.equal(r.won.tier, 'good');
  assert.equal(r.hyeong.n, 3);
  assert.equal(r.jeong.n, 1);
});

test('sagyeokTiers: empty/missing grids defense (0 -> 81)', () => {
  const r = sagyeokTiers({});
  for (const k of ['won', 'hyeong', 'i', 'jeong']) {
    assert.equal(r[k].n, 81);
    assert.equal(r[k].tier, 'good'); // 81 is a good number
  }
});

test('sagyeokTiers: deterministic (same grids repeated deepEqual)', () => {
  const g = { won: 13, hyeong: 24, i: 40, jeong: 55 };
  for (let i = 0; i < 100; i++) {
    assert.deepEqual(sagyeokTiers(g), sagyeokTiers(g));
  }
});
