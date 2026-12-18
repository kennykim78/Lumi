import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { replayWrapRows, replayWrapHash, beforeReplayWrap } from './0517-history-replay-wrap.mjs';

test('0517 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(replayWrapRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeReplayWrap(file, current);
    assert.equal(replayWrapHash(old), row.beforeSha256, file);
    assert.equal(beforeReplayWrap(file, old), old);
    assert.throws(() => beforeReplayWrap(file, current + ' '), /0517 registered/);
  }
  assert.equal(beforeReplayWrap('engine/board.js', 'untouched'), 'untouched');
});
