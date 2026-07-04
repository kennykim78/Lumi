/**
 * engine/summon unit tests (P3 E1 — best chemistry type / summon).
 * Determinism (rng-free, repeat-stable) - yukhapPartner all-12 + symmetry -
 * elementFeeder all-5 + generate consistency - output ranges.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { bestChemistryType } from './summon.js';
import { yukhapPartner } from './zodiacHarmony.js';
import { elementFeeder, relation } from './element.js';

const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];

/** Minimal Person with explicit zodiac/element. birth is unused by summon. */
function person(zodiac, element, id = 'p1') {
  return { id, birth: '1999-04-01', zodiac, element };
}

test('bestChemistryType: deterministic — same input repeats identical', () => {
  const p = person(3, 'fire');
  const first = bestChemistryType(p);
  for (let i = 0; i < 100; i++) {
    assert.deepStrictEqual(bestChemistryType(p), first);
  }
});

test('bestChemistryType: zodiac=yukhap partner, element=feeder (generates me)', () => {
  for (let z = 0; z < 12; z++) {
    for (const el of ELEMENTS) {
      const out = bestChemistryType(person(z, el));
      assert.equal(out.zodiac, yukhapPartner(z));
      assert.equal(out.element, elementFeeder(el));
    }
  }
});

test('bestChemistryType: output ranges — zodiac 0..11, element valid', () => {
  for (let z = 0; z < 12; z++) {
    for (const el of ELEMENTS) {
      const out = bestChemistryType(person(z, el));
      assert.ok(Number.isInteger(out.zodiac) && out.zodiac >= 0 && out.zodiac <= 11);
      assert.ok(ELEMENTS.includes(out.element));
    }
  }
});

// --- yukhapPartner (helper export) ---

test('yukhapPartner: all 12 — valid partner (0..11, not self)', () => {
  for (let z = 0; z < 12; z++) {
    const q = yukhapPartner(z);
    assert.ok(Number.isInteger(q) && q >= 0 && q <= 11, `partner(${z})=${q}`);
    assert.notEqual(q, z, `yukhap partner must not be self (${z})`);
  }
});

test('yukhapPartner: symmetric — partner of partner == self (unique pairing)', () => {
  for (let z = 0; z < 12; z++) {
    assert.equal(yukhapPartner(yukhapPartner(z)), z);
  }
});

test('yukhapPartner: 12 zodiacs partition into exactly 6 pairs (full cover, no dup)', () => {
  const covered = new Set();
  for (let z = 0; z < 12; z++) covered.add(z).add(yukhapPartner(z));
  assert.equal(covered.size, 12);
});

test('yukhapPartner: negative / 12+ indices normalized (modular)', () => {
  assert.equal(yukhapPartner(-12), yukhapPartner(0));
  assert.equal(yukhapPartner(15), yukhapPartner(3));
});

// --- elementFeeder (helper export) ---

test('elementFeeder: all 5 — feeder(el) generates el (sheng consistency)', () => {
  for (const el of ELEMENTS) {
    const feeder = elementFeeder(el);
    assert.ok(ELEMENTS.includes(feeder), `feeder(${el})=${feeder}`);
    assert.notEqual(feeder, el, `feeder must not be self (${el})`);
    // Must be a generating relation (not same/neutral/control).
    assert.equal(relation(feeder, el), 'generate');
  }
});

test('elementFeeder: 5 elements map to 5 distinct feeders (cyclic bijection)', () => {
  const mapped = new Set(ELEMENTS.map((el) => elementFeeder(el)));
  assert.equal(mapped.size, 5);
});
