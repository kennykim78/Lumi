import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { viPacks, viPackVersions, beforeViPacks } from './0499-vi-actions-lucky.mjs';

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
const json = file => JSON.parse(read(file));
const HANGUL = /\p{Script=Hangul}/u;

test('0499 vi actions: same entries as ko, sentences translated, timeHint code kept', () => {
  const ko = json('content/ko/actions.json');
  const vi = json('content/vi/actions.json');
  assert.equal(vi.length, ko.length);
  vi.forEach((row, i) => {
    const { text, ...codes } = row;
    const { text: koText, ...koCodes } = ko[i];
    assert.deepEqual(codes, koCodes, row.id);
    assert.ok(text.trim() && text !== koText, row.id);
    assert.doesNotMatch(text, HANGUL, row.id);
  });
});

test('0499 vi lucky: same counts and numbers as ko, words translated', () => {
  const ko = json('content/ko/lucky.json');
  const vi = json('content/vi/lucky.json');
  assert.deepEqual(vi.numbers, ko.numbers);
  for (const key of ['colors', 'menus']) {
    assert.equal(vi[key].length, ko[key].length, key);
    assert.equal(new Set(vi[key]).size, vi[key].length, key);
    for (const word of vi[key]) assert.ok(word.trim() && !HANGUL.test(word), word);
  }
});

test('0499 reversal restores the old bytes and rejects an unregistered edit', () => {
  for (const file of [...viPacks.map(p => p.path), viPackVersions.path]) {
    const current = read(file);
    assert.doesNotMatch(current, /\r/, file);
    const before = beforeViPacks(file, current);
    assert.equal(beforeViPacks(file, before), before, file);
  }
  for (const pack of viPacks) {
    assert.equal(beforeViPacks(pack.path, read(pack.path)), pack.before);
    assert.throws(() => beforeViPacks(pack.path, read(pack.path) + ' '), /0499 registered/);
  }
  assert.equal(beforeViPacks('content/ko/lucky.json', 'x'), 'x');
});
