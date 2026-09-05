/**
 * engine/relationAxes unit tests (node --test). English-only (engine locale-purity).
 * Covers: axis key branches, symmetry (a,b)==(b,a), determinism, graceful no-pack (text=''),
 * template {A}{B} substitution, tarot upright/reversed pool selection, saju complement.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { relationAxes, relationAxisKeys } from './relationAxes.js';

/** Minimal pack: every pool key present, {A}{B} tokens to prove substitution. */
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

const a = { id: 'alice', nickname: 'A', birth: '1999-03-15' };
const b = { id: 'bob', nickname: 'B', birth: '1986-06-06' };

test('relationAxes: returns 5 axes in fixed order', () => {
  const r = relationAxes(a, b, 'ctx', fullPack());
  assert.deepEqual(r.axes.map((x) => x.axis), ['zodiac', 'element', 'saju', 'star', 'tarot']);
});

test('relationAxes: every axis has a key and text; tarot has card+reversed', () => {
  const r = relationAxes(a, b, 'ctx', fullPack());
  for (const ax of r.axes) {
    assert.equal(typeof ax.key, 'string');
    assert.equal(typeof ax.text, 'string');
  }
  const tarot = r.axes.find((x) => x.axis === 'tarot');
  assert.equal(typeof tarot.card, 'string');
  assert.equal(typeof tarot.reversed, 'boolean');
  assert.ok(tarot.key === 'upright' || tarot.key === 'reversed');
});

test('relationAxes: symmetric (a,b)==(b,a) across all axes', () => {
  const ab = relationAxes(a, b, 'room1', fullPack());
  const ba = relationAxes(b, a, 'room1', fullPack());
  assert.deepEqual(ab, ba);
});

test('relationAxes: deterministic (100x identical)', () => {
  const first = relationAxes(a, b, 'room1', fullPack());
  for (let i = 0; i < 100; i++) {
    assert.deepEqual(relationAxes(a, b, 'room1', fullPack()), first);
  }
});

test('relationAxes: template {A}{B} substituted with nicknames', () => {
  const r = relationAxes(a, b, 'ctx', fullPack());
  for (const ax of r.axes) {
    assert.ok(!ax.text.includes('{A}'), `${ax.axis} still has {A}`);
    assert.ok(!ax.text.includes('{B}'), `${ax.axis} still has {B}`);
    // sorted order: alice < bob -> first=A, second=B
    assert.ok(ax.text.includes('A') && ax.text.includes('B'));
  }
});

test('relationAxes: no pack -> text="" for every axis (graceful, no crash)', () => {
  const r = relationAxes(a, b, 'ctx');
  for (const ax of r.axes) {
    assert.equal(ax.text, '');
    assert.equal(typeof ax.key, 'string'); // key still computed
  }
});

test('relationAxes: pack present but relation-axes missing -> text=""', () => {
  const r = relationAxes(a, b, 'ctx', { chemistry: [] });
  for (const ax of r.axes) assert.equal(ax.text, '');
});

test('relationAxes: element direction reflects sorted A/B (fire/metal -> fire controls metal = aControlsB)', () => {
  /* ★2026-09-05(`0180` 조건 2) — 기준축이 **연간 → 일간**으로 옮겨졌다.
   *   옛 골든: alice 1999=earth · bob 1986=fire(연간) → `GENERATES[fire]=earth` → `bFeedsA`.
   *   지금: alice 일간 병=fire · bob 일간 신=metal → `CONTROLS[fire]=metal` → `aControlsB`.
   *   ⚠️방향이 뒤집힌 것이 아니라 **두 사람의 오행 자체가 바뀌었다.** */
  const r = relationAxes(a, b, 'ctx', fullPack());
  const el = r.axes.find((x) => x.axis === 'element');
  assert.equal(el.key, 'aControlsB');
});

test('relationAxes: RawMember input is defended (birth-only derives zodiac/element)', () => {
  const rawA = { id: 'x', birth: '2000-01-01' };
  const rawB = { id: 'y', birth: '2001-06-06' };
  const r = relationAxes(rawA, rawB, 'ctx', fullPack());
  assert.equal(r.axes.length, 5);
  for (const ax of r.axes) assert.equal(typeof ax.text, 'string');
});

test('relationAxes: tarot pool key matches drawn orientation', () => {
  const r = relationAxes(a, b, 'ctx', fullPack());
  const tarot = r.axes.find((x) => x.axis === 'tarot');
  const expected = tarot.reversed ? 'reversed' : 'upright';
  assert.equal(tarot.key, expected);
  assert.ok(tarot.text.startsWith(expected));
});

test('relationAxes: independent text stream does not depend on element pack shape of others', () => {
  // Removing one axis pool leaves others intact + that axis text='' (per-axis fallback).
  const pack = fullPack();
  delete pack['relation-axes'].saju;
  const r = relationAxes(a, b, 'ctx', pack);
  const saju = r.axes.find((x) => x.axis === 'saju');
  assert.equal(saju.text, '');
  const zodiac = r.axes.find((x) => x.axis === 'zodiac');
  assert.notEqual(zodiac.text, ''); // others unaffected
});

/* ── relationAxisKeys (P4 B2 — pack·rng 無 키 전용 export) ─────────── */

test('relationAxisKeys: 5 axes in fixed order, no pack needed', () => {
  const keys = relationAxisKeys(a, b, 'ctx');
  assert.deepEqual(keys.map((k) => k.axis), ['zodiac', 'element', 'saju', 'star', 'tarot']);
  for (const k of keys) assert.equal(typeof k.key, 'string');
});

test('relationAxisKeys: symmetric (a,b)==(b,a)', () => {
  assert.deepEqual(relationAxisKeys(a, b, 'ctx'), relationAxisKeys(b, a, 'ctx'));
  // also without ctx (default) — B2 done criterion.
  assert.deepEqual(relationAxisKeys(a, b), relationAxisKeys(b, a));
});

test('relationAxisKeys: deterministic (100x identical)', () => {
  const first = relationAxisKeys(a, b, 'room1');
  for (let i = 0; i < 100; i++) {
    assert.deepEqual(relationAxisKeys(a, b, 'room1'), first);
  }
});

test('relationAxisKeys: tarot entry carries card+reversed matching pool key', () => {
  const keys = relationAxisKeys(a, b, 'ctx');
  const tarot = keys.find((k) => k.axis === 'tarot');
  assert.equal(typeof tarot.card, 'string');
  assert.equal(typeof tarot.reversed, 'boolean');
  assert.equal(tarot.key, tarot.reversed ? 'reversed' : 'upright');
});

test('relationAxisKeys: keys drive relationAxes output (DRY — same axis/key)', () => {
  const keys = relationAxisKeys(a, b, 'ctx');
  const axes = relationAxes(a, b, 'ctx', fullPack()).axes;
  assert.deepEqual(
    axes.map((x) => ({ axis: x.axis, key: x.key })),
    keys.map((k) => ({ axis: k.axis, key: k.key }))
  );
});
