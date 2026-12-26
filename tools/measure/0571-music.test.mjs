import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { musicLayer, musicHash, beforeMusic } from './0571-music.mjs';
import { beforeHomeLine } from './0572-home-line.mjs';
import { beforeSeatFaces } from './0573-seat-faces.mjs';

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

test('0571 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(musicLayer.rows)) {
    const source = beforeHomeLine(file, beforeSeatFaces(file, read(file))), old = beforeMusic(file, source);
    assert.equal(musicHash(source), after, file);
    assert.equal(musicHash(old), before, file);
    assert.equal(beforeMusic(file, old), old, file);
    assert.notEqual(musicHash(beforeMusic(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeMusic(file, edited), edited, file);
    assert.equal(beforeMusic(file, 'unrelated'), 'unrelated', file);
    if (file.endsWith('.json')) {
      assert.equal(JSON.stringify(beforeMusic(file, JSON.parse(source))), JSON.stringify(JSON.parse(old)), file);
    }
  }
  assert.equal(beforeMusic('engine/seed.js', 'untouched'), 'untouched');
});
