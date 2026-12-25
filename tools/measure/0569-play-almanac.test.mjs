import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { playAlmanacLayer, playAlmanacHash, beforePlayAlmanac } from './0569-play-almanac.mjs';
import { beforeReleaseKorean } from './0570-release-korean.mjs';

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

test('0569 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(playAlmanacLayer.rows)) {
    const source = beforeReleaseKorean(file, read(file)), old = beforePlayAlmanac(file, source); // 0570 (newer) first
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

test('0569 puts removed text keys back in their old place', () => {
  for (const file of ['i18n/ko.json', 'i18n/vi.json']) {
    const source = read(file);
    const parsed = beforePlayAlmanac(file, JSON.parse(source)), old = JSON.parse(beforePlayAlmanac(file, source));
    assert.deepEqual(parsed, old, file);
    for (const group of ['today', 'couple', 'party', 'settings']) {
      if (old[group]) assert.deepEqual(Object.keys(parsed[group]), Object.keys(old[group]), file + ' ' + group);
    }
  }
});
