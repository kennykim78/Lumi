import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { reportPlaceholderRows, reportPlaceholderHash, beforeViReportPlaceholder } from './0516-vi-report-placeholder.mjs';

test('0516 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(reportPlaceholderRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeViReportPlaceholder(file, current);
    assert.equal(reportPlaceholderHash(old), row.beforeSha256, file);
    assert.equal(beforeViReportPlaceholder(file, old), old);
    assert.deepEqual(beforeViReportPlaceholder(file, JSON.parse(current)), JSON.parse(old));
    assert.throws(() => beforeViReportPlaceholder(file, current + ' '), /0516 registered/);
  }
  assert.equal(beforeViReportPlaceholder('engine/board.js', 'untouched'), 'untouched');
});
