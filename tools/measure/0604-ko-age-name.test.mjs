import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeKoAgeName, koAgeNameLayer } from './0604-ko-age-name.mjs';
import { beforePlayTest } from './0605-play-test.mjs';

const read = (file) => beforePlayTest(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));

test('0604 reverses the exact age lines and leaves unregistered edits alone', () => {
  for (const [file, row] of Object.entries(koAgeNameLayer.rows)) {
    const source = read(file);
    let restored = beforeKoAgeName(file, source);
    const old = restored;
    assert.notEqual(old, source, file);
    assert.equal(beforeKoAgeName(file, old), old, file);
    for (const [now, previous, count] of [...row.reverse].reverse()) {
      assert.equal(restored.split(previous).length, count + 1, file);
      restored = restored.replaceAll(previous, () => now);
    }
    assert.equal(restored, source, file);
    const edited = source.replace(row.reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeKoAgeName(file, edited), edited, file);
  }
  assert.equal(beforeKoAgeName('unrelated', 'untouched'), 'untouched');
});
