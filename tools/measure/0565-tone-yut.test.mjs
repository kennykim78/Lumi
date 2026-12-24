import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toneYutLayer, toneYutHash, beforeToneYut } from './0565-tone-yut.mjs';
import { beforeMotionExtras } from './0566-motion-extras.mjs';

const read = file => beforeMotionExtras(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));

test('0565 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(toneYutLayer.rows)) {
    const source = read(file), old = beforeToneYut(file, source);
    assert.equal(toneYutHash(source), after, file);
    assert.equal(toneYutHash(old), before, file);
    assert.equal(beforeToneYut(file, old), old, file);
    assert.notEqual(toneYutHash(beforeToneYut(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeToneYut(file, edited), edited, file);
    assert.equal(beforeToneYut(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforeToneYut('engine/seed.js', 'untouched'), 'untouched');
});
