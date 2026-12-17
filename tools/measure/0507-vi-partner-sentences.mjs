// Jobs 38/39: reverse registered sentence-name edits before the 0506 source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeViRosterName } from './0508-vi-roster-name.mjs';

export const partnerSentencesHash = source => createHash('sha256').update(source).digest('hex');
export const partnerSentences = JSON.parse(readFileSync(new URL('./fixtures/0507-vi-partner-sentences.json', import.meta.url), 'utf8'));

export function beforeViPartnerSentences(file, source, { ifCurrent = false } = {}) {
  source = beforeViRosterName(file, source, { ifCurrent: true });
  const row = partnerSentences.files[file];
  if (!row || typeof source !== 'string') return source;
  const digest = partnerSentencesHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && digest !== row.afterSha256) {
    if (!row.reverse.every(([next]) => source.split(next).length === 2)) return source;
    return row.reverse.reduce((text, [next, old]) => text.replace(next, () => old), source);
  }
  assert.equal(digest, row.afterSha256, '0507 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0507 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  assert.equal(partnerSentencesHash(before), row.beforeSha256, '0507 restored file: ' + file);
  return before;
}
