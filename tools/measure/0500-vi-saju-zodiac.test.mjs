import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { viPacks, viPackVersions, beforeViSajuZodiac } from './0500-vi-saju-zodiac.mjs';

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
const shape = v => (v && typeof v === 'object')
  ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shape(x)]))
  : typeof v;

test('0500 vi saju and zodiac: same keys and list lengths as ko, no Korean text', () => {
  for (const { path } of viPacks) {
    const vi = read(path);
    assert.deepEqual(shape(JSON.parse(vi)), shape(JSON.parse(read(path.replace('/vi/', '/ko/')))), path);
    assert.doesNotMatch(vi, /\p{Script=Hangul}/u, path);
  }
});

test('0500 reversal restores the old bytes and rejects an unregistered edit', () => {
  for (const file of [...viPacks.map(p => p.path), viPackVersions.path]) {
    const current = read(file);
    assert.doesNotMatch(current, /\r/, file);
    const before = beforeViSajuZodiac(file, current);
    assert.equal(beforeViSajuZodiac(file, before), before, file);
  }
  for (const pack of viPacks) {
    assert.equal(beforeViSajuZodiac(pack.path, read(pack.path)), pack.before);
    assert.throws(() => beforeViSajuZodiac(pack.path, read(pack.path) + ' '), /0500 registered/);
  }
  assert.equal(beforeViSajuZodiac('content/ko/saju.json', 'x'), 'x');
});
