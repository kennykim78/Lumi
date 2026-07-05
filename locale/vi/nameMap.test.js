/**
 * locale/vi/nameMap unit tests (node --test) — tone-mark normalization golden,
 * vowel separation, non-latin ignore, empty handling, purity of digit output.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nameToDigits, supportsName } from './nameMap.js';

test('vi nameMap: supportsName is true', () => {
  assert.equal(supportsName, true);
});

test('vi nameMap: tone marks normalize — "Nguyễn" ≡ "Nguyen"', () => {
  assert.deepEqual(nameToDigits('Nguyễn'), nameToDigits('Nguyen'));
});

test('vi nameMap: golden digits for "Nguyen"', () => {
  // N=5 G=7 U=3(v) Y=7 E=5(v) N=5
  const r = nameToDigits('Nguyen');
  assert.deepEqual(r.all, [5, 7, 3, 7, 5, 5]);
  assert.deepEqual(r.vowels, [3, 5]); // U, E only (Y is consonant by convention)
});

test('vi nameMap: multiple Vietnamese tone forms collapse identically', () => {
  const base = nameToDigits('Le Van Anh');
  for (const variant of ['Lê Văn Ánh', 'Lễ Vằn Ảnh']) {
    assert.deepEqual(nameToDigits(variant), base);
  }
});

test('vi nameMap: đ/Đ maps to d (4)', () => {
  // "Đỗ" -> D O -> [4,6], vowels [6]
  const r = nameToDigits('Đỗ');
  assert.deepEqual(r.all, [4, 6]);
  assert.deepEqual(r.vowels, [6]);
});

test('vi nameMap: Y is a consonant (never in vowels)', () => {
  const r = nameToDigits('Yy');
  assert.deepEqual(r.all, [7, 7]);
  assert.deepEqual(r.vowels, []);
});

test('vi nameMap: spaces, hyphens, digits, symbols are ignored', () => {
  const r = nameToDigits(' A-B 1! ');
  assert.deepEqual(r.all, [1, 2]); // A, B
  assert.deepEqual(r.vowels, [1]); // A
});

test('vi nameMap: empty / null -> empty arrays', () => {
  assert.deepEqual(nameToDigits(''), { all: [], vowels: [] });
  assert.deepEqual(nameToDigits(null), { all: [], vowels: [] });
  assert.deepEqual(nameToDigits('   '), { all: [], vowels: [] });
});

test('vi nameMap: deterministic (repeated identical)', () => {
  for (let i = 0; i < 50; i++) {
    assert.deepEqual(nameToDigits('Trần Thị Hương'), nameToDigits('Trần Thị Hương'));
  }
});
