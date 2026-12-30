import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEmptyCells, emptyCellsLayer } from './0590-empty-cells.mjs';

const ROOT = new URL('../../', import.meta.url);

test('0590 reverses exact blocks, rejects unregistered edits and adds no digests', () => {
  for (const [file, row] of Object.entries(emptyCellsLayer.rows)) {
    assert.deepEqual(Object.keys(row), ['reverse']);
    const source = readFileSync(new URL(file, ROOT), 'utf8').replaceAll('\r\n', '\n');
    const old = beforeEmptyCells(file, source);
    assert.notEqual(old, source, file);
    assert.equal(beforeEmptyCells(file, old), old, file);
    const edited = source.replace(row.reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeEmptyCells(file, edited), edited, file);
    assert.equal(beforeEmptyCells(file, source + ' '), old + ' ', file);
  }
  assert.equal(beforeEmptyCells('unrelated', 'untouched'), 'untouched');
});
