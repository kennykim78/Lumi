/**
 * engine/zodiacHarmony unit tests (node --test). English-only (engine locale-purity).
 * Covers each key branch, symmetry (swap = same), priority order, self-hyung.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { zodiacHarmony } from './zodiacHarmony.js';

test('zodiacHarmony: samhap group members return samhap', () => {
  // 申子辰 = 8,0,4
  assert.equal(zodiacHarmony(8, 0).key, 'samhap');
  assert.equal(zodiacHarmony(0, 4).key, 'samhap');
  assert.equal(zodiacHarmony(8, 4).key, 'samhap');
  // 亥卯未 = 11,3,7
  assert.equal(zodiacHarmony(11, 3).key, 'samhap');
});

test('zodiacHarmony: yukhap pairs return yukhap', () => {
  assert.equal(zodiacHarmony(0, 1).key, 'yukhap');
  assert.equal(zodiacHarmony(2, 11).key, 'yukhap');
  assert.equal(zodiacHarmony(6, 7).key, 'yukhap');
});

test('zodiacHarmony: opposite (6 apart) returns chung', () => {
  assert.equal(zodiacHarmony(0, 6).key, 'chung');
  assert.equal(zodiacHarmony(1, 7).key, 'chung');
  assert.equal(zodiacHarmony(5, 11).key, 'chung');
});

test('zodiacHarmony: hyung group + pair + self-hyung', () => {
  // 寅巳申 = 2,5,8 mutual hyung. (2,5) is hyung; (5,8) is also a yukhap pair (yukhap wins);
  // (2,8) is 6-apart -> chung wins by priority.
  assert.equal(zodiacHarmony(2, 5).key, 'hyung');
  assert.equal(zodiacHarmony(5, 8).key, 'yukhap'); // priority: yukhap > hyung
  assert.equal(zodiacHarmony(2, 8).key, 'chung'); // priority: chung > hyung
  // 丑戌未 = 1,10,7 (7,1 is 6-apart -> chung)
  assert.equal(zodiacHarmony(1, 10).key, 'hyung');
  assert.equal(zodiacHarmony(10, 7).key, 'hyung');
  assert.equal(zodiacHarmony(1, 7).key, 'chung'); // priority: chung > hyung
  // 子卯 pair = 0,3
  assert.equal(zodiacHarmony(0, 3).key, 'hyung');
  // self-hyung same branch 4,6,9,11
  assert.equal(zodiacHarmony(4, 4).key, 'hyung');
  assert.equal(zodiacHarmony(6, 6).key, 'hyung');
});

test('zodiacHarmony: hae pairs return hae', () => {
  assert.equal(zodiacHarmony(0, 7).key, 'hae');
  assert.equal(zodiacHarmony(1, 6).key, 'hae');
  assert.equal(zodiacHarmony(8, 11).key, 'hae');
  assert.equal(zodiacHarmony(9, 10).key, 'hae');
});

test('zodiacHarmony: unrelated pairs and non-self-hyung same return none', () => {
  assert.equal(zodiacHarmony(0, 2).key, 'none');
  assert.equal(zodiacHarmony(1, 4).key, 'none');
  // same branch not in self-hyung set -> none
  assert.equal(zodiacHarmony(0, 0).key, 'none');
  assert.equal(zodiacHarmony(3, 3).key, 'none');
});

test('zodiacHarmony: symmetric (swap a/b -> same key)', () => {
  for (let a = 0; a < 12; a++) {
    for (let b = 0; b < 12; b++) {
      assert.equal(zodiacHarmony(a, b).key, zodiacHarmony(b, a).key, `${a},${b}`);
    }
  }
});

test('zodiacHarmony: deterministic (repeat -> same key)', () => {
  for (let a = 0; a < 12; a++) {
    for (let b = 0; b < 12; b++) {
      const k = zodiacHarmony(a, b).key;
      assert.equal(zodiacHarmony(a, b).key, k);
    }
  }
});

test('zodiacHarmony: priority samhap over chung (0,6 is chung not samhap)', () => {
  // sanity that priority ordering holds where overlaps could exist
  assert.equal(zodiacHarmony(0, 6).key, 'chung');
  // 0 in samhap group {8,0,4}; 6 not in it -> falls to chung
});
