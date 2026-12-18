import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeViReportPlaceholder } from './0516-vi-report-placeholder.mjs';
import { sharePlaceholderRows, sharePlaceholderHash, beforeViSharePlaceholder } from './0515-vi-share-placeholder.mjs';

test('0515 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(sharePlaceholderRows)) {
    const current = beforeViReportPlaceholder(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8'));
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeViSharePlaceholder(file, current);
    assert.equal(sharePlaceholderHash(old), row.beforeSha256, file);
    assert.equal(beforeViSharePlaceholder(file, old), old);
    assert.deepEqual(beforeViSharePlaceholder(file, JSON.parse(current)), JSON.parse(old));
    assert.throws(() => beforeViSharePlaceholder(file, current + ' '), /0515 registered/);
  }
  assert.equal(beforeViSharePlaceholder('engine/board.js', 'untouched'), 'untouched');
});
