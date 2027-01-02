import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeViJoinLines, viJoinLinesLayer } from './0602-vi-join-lines.mjs';
import { beforePlayTest } from './0605-play-test.mjs';

const read = (file) => beforePlayTest(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));

test('0602 reverses the two exact vi lines and leaves unregistered edits alone', () => {
  for (const [file, row] of Object.entries(viJoinLinesLayer.rows)) {
    const source = read(file);
    let restored = beforeViJoinLines(file, source);
    const old = restored;
    assert.notEqual(old, source, file);
    assert.equal(beforeViJoinLines(file, old), old, file);
    for (const [now, previous, count] of [...row.reverse].reverse()) {
      assert.equal(restored.split(previous).length, count + 1, file);
      restored = restored.replaceAll(previous, () => now);
    }
    assert.equal(restored, source, file);
    const edited = source.replace(row.reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeViJoinLines(file, edited), edited, file);
  }
  assert.equal(beforeViJoinLines('unrelated', 'untouched'), 'untouched');
});
