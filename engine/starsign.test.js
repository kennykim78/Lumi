/**
 * engine/starsign unit tests (node --test). English-only (engine locale-purity).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { starSign, signElement, starElementRelation, SIGNS } from './starsign.js';

test('starSign: known boundary dates map to correct signs', () => {
  assert.equal(starSign('1990-03-21'), 'aries'); // Aries starts Mar 21
  assert.equal(starSign('1990-03-20'), 'pisces'); // day before -> pisces
  assert.equal(starSign('1988-07-07'), 'cancer'); // Jun 22 - Jul 22
  assert.equal(starSign('2001-08-23'), 'virgo'); // Virgo starts Aug 23
  assert.equal(starSign('2000-12-25'), 'capricorn'); // late Dec
  assert.equal(starSign('2000-01-10'), 'capricorn'); // early Jan still capricorn
  assert.equal(starSign('2000-01-20'), 'aquarius'); // Aquarius starts Jan 20
});

test('starSign: deterministic + year-independent (month/day only)', () => {
  assert.equal(starSign('1975-05-05'), starSign('2010-05-05'));
});

test('starSign: always returns a valid one of the 12 signs', () => {
  for (let m = 1; m <= 12; m++) {
    for (const d of [1, 15, 28]) {
      const birth = `2001-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      assert.ok(SIGNS.includes(starSign(birth)), `invalid sign for ${birth}`);
    }
  }
});

test('starSign: SIGNS has 12 unique keys', () => {
  assert.equal(SIGNS.length, 12);
  assert.equal(new Set(SIGNS).size, 12);
});

test('signElement: each sign maps to one of 4 classical elements', () => {
  const ELS = ['fire', 'earth', 'air', 'water'];
  for (const s of SIGNS) assert.ok(ELS.includes(signElement(s)), `${s}`);
  assert.equal(signElement('aries'), 'fire');
  assert.equal(signElement('taurus'), 'earth');
  assert.equal(signElement('gemini'), 'air');
  assert.equal(signElement('cancer'), 'water');
});

test('starElementRelation: same/synergy/tension/neutral branches', () => {
  assert.equal(starElementRelation('aries', 'leo').key, 'same'); // both fire
  assert.equal(starElementRelation('aries', 'gemini').key, 'synergy'); // fire+air
  assert.equal(starElementRelation('taurus', 'cancer').key, 'synergy'); // earth+water
  assert.equal(starElementRelation('aries', 'cancer').key, 'tension'); // fire+water
  assert.equal(starElementRelation('taurus', 'gemini').key, 'tension'); // earth+air
  assert.equal(starElementRelation('aries', 'taurus').key, 'neutral'); // fire+earth
});

test('starElementRelation: symmetric (swap -> same key) + deterministic', () => {
  for (const x of SIGNS) {
    for (const y of SIGNS) {
      assert.equal(starElementRelation(x, y).key, starElementRelation(y, x).key, `${x},${y}`);
    }
  }
});
