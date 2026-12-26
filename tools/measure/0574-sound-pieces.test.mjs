import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { soundPiecesLayer, soundPiecesHash, beforeSoundPieces } from './0574-sound-pieces.mjs';
import { beforePushClient } from './0575-push-client.mjs';

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

test('0574 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(soundPiecesLayer.rows)) {
    const source = beforePushClient(file, read(file)), old = beforeSoundPieces(file, source);
    assert.equal(soundPiecesHash(source), after, file);
    assert.equal(soundPiecesHash(old), before, file);
    assert.equal(beforeSoundPieces(file, old), old, file);
    assert.notEqual(soundPiecesHash(beforeSoundPieces(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeSoundPieces(file, edited), edited, file);
    assert.equal(beforeSoundPieces(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforeSoundPieces('engine/seed.js', 'untouched'), 'untouched');
});
