import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { replayArrowRows, replayArrowHash, beforeReplayArrow } from './0520-history-replay-arrow.mjs';

test('0520 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(replayArrowRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeReplayArrow(file, current);
    assert.equal(replayArrowHash(old), row.beforeSha256, file);
    assert.equal(beforeReplayArrow(file, old), old);
    assert.throws(() => beforeReplayArrow(file, current + ' '), /0520 registered/);
  }
  assert.equal(beforeReplayArrow('engine/board.js', 'untouched'), 'untouched');
});
