import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { night, beforeViNight } from './0504-vi-night.mjs';

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
const shape = v => (v && typeof v === 'object')
  ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shape(x)]))
  : typeof v;

test('0504 vi packs filled tonight: same keys and list lengths as ko, no Korean text', () => {
  for (const file of Object.keys(night.files).filter(f => /^content\/vi\/(discovery|report)\.json$/.test(f))) {
    const vi = JSON.parse(read(file));
    const ko = JSON.parse(read(file.replace('/vi/', '/ko/')));
    delete vi._comment; delete ko._comment;
    assert.deepEqual(shape(vi), shape(ko), file);
    assert.doesNotMatch(JSON.stringify(vi), /\p{Script=Hangul}/u, file);
  }
});

test('0504 reversal restores the old bytes and rejects an unregistered edit', () => {
  for (const [file, row] of Object.entries(night.files)) {
    const current = read(file);
    assert.doesNotMatch(current, /\r/, file);
    assert.equal(beforeViNight(file, current), row.before, file);
    assert.equal(beforeViNight(file, row.before), row.before, file);
    assert.throws(() => beforeViNight(file, current + ' '), /0504 registered/);
    if (row.leaves) assert.deepEqual(beforeViNight(file, JSON.parse(current)), JSON.parse(row.before), file);
  }
  assert.equal(beforeViNight('content/ko/report.json', 'x'), 'x');
});
