import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { seatFacesLayer, seatFacesHash, beforeSeatFaces } from './0573-seat-faces.mjs';
import { beforeSoundPieces } from './0574-sound-pieces.mjs';

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

test('0573 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(seatFacesLayer.rows)) {
    const source = beforeSoundPieces(file, read(file)), old = beforeSeatFaces(file, source);
    assert.equal(seatFacesHash(source), after, file);
    assert.equal(seatFacesHash(old), before, file);
    assert.equal(beforeSeatFaces(file, old), old, file);
    assert.notEqual(seatFacesHash(beforeSeatFaces(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeSeatFaces(file, edited), edited, file);
    assert.equal(beforeSeatFaces(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforeSeatFaces('engine/seed.js', 'untouched'), 'untouched');
});
