import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { viPacks, viPackVersions, beforeViDailyPeople } from './0502-vi-daily-people.mjs';

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
const shape = v => (v && typeof v === 'object')
  ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shape(x)]))
  : typeof v;

test('0502 vi daily-people: same keys and list lengths as ko, no Korean text', () => {
  for (const { path } of viPacks) {
    const vi = read(path);
    assert.deepEqual(shape(JSON.parse(vi)), shape(JSON.parse(read(path.replace('/vi/', '/ko/')))), path);
    assert.doesNotMatch(vi, /\p{Script=Hangul}/u, path);
  }
});

test('0502 reversal restores the old bytes and rejects an unregistered edit', () => {
  for (const file of [...viPacks.map(p => p.path), viPackVersions.path]) {
    const current = read(file);
    assert.doesNotMatch(current, /\r/, file);
    const before = beforeViDailyPeople(file, current);
    assert.equal(beforeViDailyPeople(file, before), before, file);
  }
  for (const pack of viPacks) {
    assert.equal(beforeViDailyPeople(pack.path, read(pack.path)), pack.before);
    assert.throws(() => beforeViDailyPeople(pack.path, read(pack.path) + ' '), /0502 registered/);
  }
  assert.equal(beforeViDailyPeople('content/ko/daily-people.json', 'x'), 'x');
});
