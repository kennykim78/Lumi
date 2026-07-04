/**
 * engine/tarot unit tests (node --test). English-only (engine locale-purity).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawTarot, drawPairTarot, MAJOR_ARCANA } from './tarot.js';

test('drawTarot: deterministic (same birth+date -> same card+orientation)', () => {
  assert.deepEqual(drawTarot('1990-03-15', '2026-07-04'), drawTarot('1990-03-15', '2026-07-04'));
});

test('drawTarot: always returns a valid major arcana card + boolean orientation', () => {
  for (const d of ['2026-01-01', '2026-07-04', '2026-12-31']) {
    const r = drawTarot('1988-07-07', d);
    assert.ok(MAJOR_ARCANA.includes(r.card), `invalid card ${r.card}`);
    assert.equal(typeof r.reversed, 'boolean');
  }
});

test('drawTarot: card changes across dates (not stuck on one card)', () => {
  const cards = new Set();
  for (let i = 1; i <= 40; i++) {
    cards.add(drawTarot('1995-05-05', `2026-08-${String(i > 31 ? i - 31 : i).padStart(2, '0')}`).card);
  }
  assert.ok(cards.size >= 5, `expected variety across dates, got ${cards.size}`);
});

test('drawTarot: MAJOR_ARCANA has 22 unique keys', () => {
  assert.equal(MAJOR_ARCANA.length, 22);
  assert.equal(new Set(MAJOR_ARCANA).size, 22);
});

test('drawPairTarot: deterministic (same ids+ctx -> same card+orientation)', () => {
  assert.deepEqual(drawPairTarot('alice', 'bob', 'room1'), drawPairTarot('alice', 'bob', 'room1'));
});

test('drawPairTarot: symmetric (a,b)==(b,a) via sorted pairSeed', () => {
  assert.deepEqual(drawPairTarot('alice', 'bob', 'room1'), drawPairTarot('bob', 'alice', 'room1'));
});

test('drawPairTarot: valid card + boolean orientation', () => {
  const r = drawPairTarot('x', 'y', 'ctx');
  assert.ok(MAJOR_ARCANA.includes(r.card));
  assert.equal(typeof r.reversed, 'boolean');
});

test('drawPairTarot: card varies across contexts', () => {
  const cards = new Set();
  for (let i = 0; i < 40; i++) cards.add(drawPairTarot('alice', 'bob', `ctx${i}`).card);
  assert.ok(cards.size >= 5, `expected variety, got ${cards.size}`);
});
