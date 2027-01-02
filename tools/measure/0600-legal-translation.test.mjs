import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeLegalTranslation, legalTranslationLayer } from './0600-legal-translation.mjs';
import { beforePlayTest } from './0605-play-test.mjs';

const read = (file) => beforePlayTest(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));

test('0600 reverses exact blocks, rejects unregistered edits and adds no digests', () => {
  for (const [file, row] of Object.entries(legalTranslationLayer.rows)) {
    assert.deepEqual(Object.keys(row), ['reverse']);
    const source = read(file);
    const old = beforeLegalTranslation(file, source);
    assert.notEqual(old, source, file);
    assert.equal(beforeLegalTranslation(file, old), old, file);
    let restored = old;
    for (const [now, previous, count] of [...row.reverse].reverse()) {
      assert.equal(restored.split(previous).length, count + 1, file);
      restored = restored.replaceAll(previous, () => now);
    }
    assert.equal(restored, source, file);
    const edited = source.replace(row.reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeLegalTranslation(file, edited), edited, file);
    assert.equal(beforeLegalTranslation(file, source + ' '), old + ' ', file);
  }
  assert.equal(beforeLegalTranslation('unrelated', 'untouched'), 'untouched');
});
