import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeLocaleList, localeListLayer } from './0589-locale-list.mjs';
import { beforeViGaps } from './0593-vi-gaps.mjs';
import { beforeLegalTranslation } from './0600-legal-translation.mjs';

const ROOT = new URL('../../', import.meta.url);

test('0589 reverses exact blocks, rejects unregistered edits and adds no digests', () => {
  for (const [file, row] of Object.entries(localeListLayer.rows)) {
    assert.deepEqual(Object.keys(row), ['reverse']);
    const source = beforeViGaps(file, beforeLegalTranslation(file, readFileSync(new URL(file, ROOT), 'utf8').replaceAll('\r\n', '\n'))); // 0600 and 0593 (newer) first
    const old = beforeLocaleList(file, source);
    assert.notEqual(old, source, file);
    assert.equal(beforeLocaleList(file, old), old, file);
    const edited = source.replace(row.reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeLocaleList(file, edited), edited, file);
    assert.equal(beforeLocaleList(file, source + ' '), old + ' ', file);
  }
  assert.equal(beforeLocaleList('unrelated', 'untouched'), 'untouched');
});
