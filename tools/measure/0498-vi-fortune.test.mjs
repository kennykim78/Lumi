import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { viFortune, beforeViFortune } from './0498-vi-fortune.mjs';
import { beforeViFortuneFix } from './0503-vi-fortune-wording.mjs';

const read = file => beforeViFortuneFix(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8'));
const ko = JSON.parse(read('content/ko/fortune.json'));
const vi = JSON.parse(read(viFortune.path));
const TEXT = ['text', 'observe', 'advise'];

test('0498 vi fortune: same entries and codes as ko, sentences translated', () => {
  assert.equal(vi.length, ko.length);
  vi.forEach((row, i) => {
    assert.deepEqual(Object.keys(row), Object.keys(ko[i]), row.id);
    for (const [key, value] of Object.entries(ko[i])) {
      if (!TEXT.includes(key)) assert.deepEqual(row[key], value, `${row.id} ${key}`);
      else {
        assert.ok(row[key].trim(), `${row.id} ${key}`);
        assert.doesNotMatch(row[key], /\p{Script=Hangul}/u, `${row.id} ${key}`);
      }
    }
  });
  assert.doesNotMatch(read(viFortune.path), /\r/);
});

test('0498 reversal restores the old bytes and rejects an unregistered edit', () => {
  for (const file of [viFortune.path, viFortune.version.path]) {
    const before = beforeViFortune(file, read(file));
    assert.equal(beforeViFortune(file, before), before, file);
  }
  assert.equal(beforeViFortune(viFortune.path, read(viFortune.path)), '[]\n');
  assert.throws(() => beforeViFortune(viFortune.path, read(viFortune.path) + ' '), /0498 registered/);
  assert.equal(beforeViFortune('content/ko/fortune.json', 'x'), 'x');
});
