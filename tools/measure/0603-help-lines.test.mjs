import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeHelpLines, helpLinesLayer } from './0603-help-lines.mjs';

const read = (file) => readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

test('0603 reverses the exact helpline lines and leaves unregistered edits alone', () => {
  for (const [file, row] of Object.entries(helpLinesLayer.rows)) {
    const source = read(file);
    let restored = beforeHelpLines(file, source);
    const old = restored;
    assert.notEqual(old, source, file);
    assert.equal(beforeHelpLines(file, old), old, file);
    for (const [now, previous, count] of [...row.reverse].reverse()) {
      assert.equal(restored.split(previous).length, count + 1, file);
      restored = restored.replaceAll(previous, () => now);
    }
    assert.equal(restored, source, file);
    const edited = source.replace(row.reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeHelpLines(file, edited), edited, file);
  }
  assert.equal(beforeHelpLines('unrelated', 'untouched'), 'untouched');
});
