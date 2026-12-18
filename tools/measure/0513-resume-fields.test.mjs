import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resumeFieldsRows, resumeFieldsHash, beforeResumeFields } from './0513-resume-fields.mjs';

test('0513 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(resumeFieldsRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeResumeFields(file, current);
    assert.equal(resumeFieldsHash(old), row.beforeSha256, file);
    assert.equal(beforeResumeFields(file, old), old);
    assert.throws(() => beforeResumeFields(file, current + ' '), /0513 registered/);
  }
  assert.equal(beforeResumeFields('engine/board.js', 'untouched'), 'untouched');
});
