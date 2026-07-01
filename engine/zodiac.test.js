/**
 * engine/zodiac unit tests (lumi-plan-v2 section 3.4 / 7.2 — zodiac index + localization).
 * Labels live in locale/{kr,vn}/zodiac.json, NOT the engine. We read them here only to assert.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { zodiacIndex } from './zodiac.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const readLocale = (country) =>
  JSON.parse(readFileSync(join(root, 'locale', country, 'zodiac.json'), 'utf8'));

test('zodiacIndex: 1999 -> 3 (rabbit/cat)', () => {
  assert.equal(zodiacIndex('1999-03-15'), 3);
});

test('zodiacIndex: anchor years', () => {
  assert.equal(zodiacIndex('2008-01-01'), 0); // rat
  assert.equal(zodiacIndex('1996-01-01'), 0); // rat (12y cycle)
  assert.equal(zodiacIndex('2009-01-01'), 1); // ox/buffalo
  assert.equal(zodiacIndex('2010-01-01'), 2); // tiger
});

test('localization: index 3 -> KR rabbit, VN cat', () => {
  const idx = zodiacIndex('1999-03-15');
  const kr = readLocale('kr');
  const vn = readLocale('vn');
  assert.equal(kr[idx], 'rabbit');
  assert.equal(vn[idx], 'cat');
});

test('localization: shared index, divergent label only at idx 1', () => {
  const kr = readLocale('kr');
  const vn = readLocale('vn');
  assert.equal(kr.length, 12);
  assert.equal(vn.length, 12);
  assert.equal(kr[1], 'ox');
  assert.equal(vn[1], 'buffalo');
});
