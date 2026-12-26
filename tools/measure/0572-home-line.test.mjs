import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { homeLineLayer, homeLineHash, beforeHomeLine } from './0572-home-line.mjs';
import { beforeSeatFaces } from './0573-seat-faces.mjs';

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

test('0572 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(homeLineLayer.rows)) {
    const source = beforeSeatFaces(file, read(file)), old = beforeHomeLine(file, source);
    assert.equal(homeLineHash(source), after, file);
    assert.equal(homeLineHash(old), before, file);
    assert.equal(beforeHomeLine(file, old), old, file);
    assert.notEqual(homeLineHash(beforeHomeLine(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeHomeLine(file, edited), edited, file);
    assert.equal(beforeHomeLine(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforeHomeLine('engine/seed.js', 'untouched'), 'untouched');
});
