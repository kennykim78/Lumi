import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { releaseKoreanLayer, releaseKoreanHash, beforeReleaseKorean } from './0570-release-korean.mjs';
import { beforeMusic } from './0571-music.mjs';

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

test('0570 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(releaseKoreanLayer.rows)) {
    const source = beforeMusic(file, read(file)), old = beforeReleaseKorean(file, source);
    assert.equal(releaseKoreanHash(source), after, file);
    assert.equal(releaseKoreanHash(old), before, file);
    assert.equal(beforeReleaseKorean(file, old), old, file);
    assert.notEqual(releaseKoreanHash(beforeReleaseKorean(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeReleaseKorean(file, edited), edited, file);
    assert.equal(beforeReleaseKorean(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforeReleaseKorean('engine/seed.js', 'untouched'), 'untouched');
});
