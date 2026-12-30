import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforePrivacySentences, privacySentencesLayer } from './0584-privacy-sentences.mjs';
import { beforePushOn } from './0598-push-on.mjs';

test('0584 reverses exact blocks, rejects unregistered edits and adds no digests', () => {
  for (const [file, row] of Object.entries(privacySentencesLayer.rows)) {
    assert.deepEqual(Object.keys(row), ['reverse']);
    // 0598 (newer layer) added text next to these sentences, so it is reversed first.
    const source = beforePushOn(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));
    const old = beforePrivacySentences(file, source);
    assert.notEqual(old, source, file);
    assert.equal(beforePrivacySentences(file, old), old, file);
    let restored = old;
    for (const [now, previous, count] of [...row.reverse].reverse()) {
      assert.equal(restored.split(previous).length, count + 1, file);
      restored = restored.replaceAll(previous, () => now);
    }
    assert.equal(restored, source, file);
    const edited = source.replace(row.reverse[0][0], () => 'unregistered\n');
    assert.equal(beforePrivacySentences(file, edited), edited, file);
    assert.equal(beforePrivacySentences(file, source + ' '), old + ' ', file);
    if (file.endsWith('.json')) { // Read as an object by older tests.
      const value = JSON.parse(source);
      assert.deepEqual(beforePrivacySentences(file, value), JSON.parse(old), file);
      assert.deepEqual(beforePrivacySentences(file, { ...value, unrelated: 1 }), { ...JSON.parse(old), unrelated: 1 }, file);
    }
  }
  assert.equal(beforePrivacySentences('unrelated', 'untouched'), 'untouched');
});
