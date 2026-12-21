import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeTodayTalk } from './0539-today-talk.mjs';
import { loadBaseline } from '../copy-plain.mjs';
import { plainViUiRows, plainViUiHash, beforePlainViUiCopy } from './0538-plain-vi-ui-copy.mjs';
import { summonLineRows } from './0531-summon-line.mjs';

const read = file => beforeTodayTalk(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8'), { ifCurrent: true });
const at = (root, path) => path.split('.').reduce((value, key) => value?.[key], root);
const set = (root, path, value) => {
  const parts = path.split('.'), key = parts.pop();
  at(root, parts.join('.'))[key] = value;
};
const FILE = 'i18n/vi.json';
const KEYS = ['onboarding.title', 'onboarding.welcome', 'birth.fillAll'];

test('0538 restores only the three registered vi keys to exact prior LF bytes', () => {
  assert.deepEqual(Object.keys(plainViUiRows), [FILE]);
  const row = plainViUiRows[FILE], current = read(FILE);
  assert.deepEqual(row.keys.map(([key]) => key), KEYS);
  assert.doesNotMatch(current, /\r/);
  assert.equal(plainViUiHash(current), row.afterSha256);
  assert.equal(row.beforeSha256, summonLineRows[FILE].afterSha256, 'existing 0531 digest is unchanged');
  const old = beforePlainViUiCopy(FILE, current);
  assert.equal(plainViUiHash(old), row.beforeSha256);
  assert.equal(beforePlainViUiCopy(FILE, old), old);
  assert.equal(beforePlainViUiCopy(FILE, current, { ifCurrent: true }), old);
  assert.equal(beforePlainViUiCopy(FILE, old, { ifCurrent: true }), old);
  const parsed = JSON.parse(current), snapshot = structuredClone(parsed);
  const restored = beforePlainViUiCopy(FILE, parsed);
  assert.deepEqual(parsed, snapshot, 'input is not mutated');
  assert.deepEqual(restored, JSON.parse(old));
  assert.deepEqual(beforePlainViUiCopy(FILE, restored), restored);
  for (const [path, next, previous] of row.keys) {
    assert.equal(at(parsed, path), next);
    assert.equal(at(restored, path), previous);
    set(restored, path, next);
  }
  assert.deepEqual(restored, parsed, 'all other leaves and structure are preserved');
  assert.equal(beforePlainViUiCopy('i18n/ko.json', 'untouched'), 'untouched');
});

test('0538 rejects unregistered source bytes, edited or missing keys, and duplicate hunks', () => {
  const current = read(FILE), parsed = JSON.parse(current);
  assert.throws(() => beforePlainViUiCopy(FILE, current + ' '), /0538 registered/);
  assert.throws(() => beforePlainViUiCopy(FILE, current.replaceAll('\n', '\r\n')), /0538 registered/);
  for (const [path, next] of plainViUiRows[FILE].keys) {
    for (const badValue of [next + ' altered', undefined]) {
      const bad = structuredClone(parsed);
      set(bad, path, badValue);
      assert.throws(() => beforePlainViUiCopy(FILE, bad), /0538 registered copy/);
      assert.throws(() => beforePlainViUiCopy(FILE, JSON.stringify(bad, null, 2) + '\n'), /0538 registered file/);
    }
  }
  const hunk = plainViUiRows[FILE].reverse[0][0];
  assert.throws(() => beforePlainViUiCopy(FILE, current + hunk), /0538 registered/);
  const unrelated = structuredClone(parsed);
  unrelated.app.name += ' altered';
  assert.equal(beforePlainViUiCopy(FILE, unrelated).app.name, unrelated.app.name);
});

test('0538 preserves interpolation, tags and newlines; vi has no baseline ceilings to lower', () => {
  const baseline = loadBaseline();
  for (const [path, next, old] of plainViUiRows[FILE].keys) {
    for (const pattern of [/\{[^{}]+\}/g, /<[^>]+>/g, /\n/g]) {
      assert.deepEqual([...next.matchAll(pattern)].map(m => m[0]), [...old.matchAll(pattern)].map(m => m[0]), path);
    }
    assert.doesNotMatch(next, /\p{Script=Hangul}|\[VI-TODO\]/u, path);
    assert.equal(baseline.violations.filter(row => row.file === FILE && row.key === '/' + path.replaceAll('.', '/')).length, 0, path);
  }
});
