import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { seasonSoundLayer, seasonSoundHash, beforeSeasonSound } from './0564-season-sound.mjs';
import { beforeToneYut } from './0565-tone-yut.mjs';

const read = file => beforeToneYut(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));

test('0564 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(seasonSoundLayer.rows)) {
    const source = read(file), old = beforeSeasonSound(file, source);
    assert.equal(seasonSoundHash(source), after, file);
    assert.equal(seasonSoundHash(old), before, file);
    assert.equal(beforeSeasonSound(file, old), old, file);
    assert.notEqual(seasonSoundHash(beforeSeasonSound(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeSeasonSound(file, edited), edited, file);
    assert.equal(beforeSeasonSound(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforeSeasonSound('engine/seed.js', 'untouched'), 'untouched');
});
