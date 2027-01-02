import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforePlayTest, playTestLayer } from './0605-play-test.mjs';
import { beforeKennyDecisions } from './0606-kenny-0102.mjs';

const read = (file) => beforeKennyDecisions(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));

test('0605 reverses the exact play-test lines and leaves unregistered edits alone', () => {
  for (const [file, row] of Object.entries(playTestLayer.rows)) {
    const source = read(file);
    const restored = beforePlayTest(file, source);
    assert.notEqual(restored, source, file);
    assert.equal(beforePlayTest(file, restored), restored, file);
    for (const [now, , count] of row.reverse) {
      assert.equal(source.split(now).length, count + 1, file);
      assert.equal(restored.includes(now), false, file);
    }
    const edited = source.replace(row.reverse[0][0], () => 'unregistered\n');
    assert.equal(beforePlayTest(file, edited), edited, file);
  }
  assert.equal(beforePlayTest('unrelated', 'untouched'), 'untouched');
});
