import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { playAlmanacLayer, playAlmanacHash, beforePlayAlmanac } from './0569-play-almanac.mjs';

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

test('0569 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(playAlmanacLayer.rows)) {
    const source = read(file), old = beforePlayAlmanac(file, source);
    assert.equal(playAlmanacHash(source), after, file);
    assert.equal(playAlmanacHash(old), before, file);
    assert.equal(beforePlayAlmanac(file, old), old, file);
    assert.notEqual(playAlmanacHash(beforePlayAlmanac(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforePlayAlmanac(file, edited), edited, file);
    assert.equal(beforePlayAlmanac(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforePlayAlmanac('engine/seed.js', 'untouched'), 'untouched');
});
