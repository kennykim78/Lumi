import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lanes1224cLayer, lanes1224cHash, beforeLanes1224c } from './0563-lanes-1224b.mjs';
import { beforeSeasonSound } from './0564-season-sound.mjs';

const read = file => beforeSeasonSound(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));

test('0563 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(lanes1224cLayer.rows)) {
    const source = read(file), old = beforeLanes1224c(file, source);
    assert.equal(lanes1224cHash(source), after, file);
    assert.equal(lanes1224cHash(old), before, file);
    assert.equal(beforeLanes1224c(file, old), old, file);
    assert.notEqual(lanes1224cHash(beforeLanes1224c(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeLanes1224c(file, edited), edited, file);
    assert.equal(beforeLanes1224c(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforeLanes1224c('engine/seed.js', 'untouched'), 'untouched');
});
