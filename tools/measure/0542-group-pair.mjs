// P1/P2 exact reversal. Old 0541/0540 digests remain unchanged; no visual coverage.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const groupPairHash = source => createHash('sha256').update(source).digest('hex');
export const groupPairRows = JSON.parse(readFileSync(new URL('./fixtures/0542-group-pair.json', import.meta.url), 'utf8'));

export function beforeGroupPair(file, source, { ifCurrent = false } = {}) {
  const row = groupPairRows[file];
  if (row && typeof source !== 'string' && /^i18n\//.test(file)) {
    // Older copy ledgers compare parsed JSON: drop the keys added after them.
    if (source?.people?.editTitle === undefined && source?.people?.editDuplicate === undefined
      && source?.board?.replay?.emptyStart === undefined && source?.settings?.whereUsed === undefined) return source;
    const copy = structuredClone(source);
    delete copy.people?.editTitle;
    delete copy.people?.editDuplicate;
    delete copy.board?.replay?.emptyStart;
    for (const key of ['whereUsed', 'clearAnswers', 'clearAnswersAgain', 'clearAnswersDone']) delete copy.settings?.[key];
    return copy;
  }
  if (!row || typeof source !== 'string') return source;
  const text = source.replaceAll('\r\n', '\n'), digest = groupPairHash(text);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent) {
    let probe = text;
    for (const [next, old] of row.reverse) {
      if (probe.split(next).length !== 2) return source;
      probe = probe.replace(next, () => old);
    }
  }
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0542 registered file: ' + file);
  let before = text;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0542 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(groupPairHash(before), row.beforeSha256, '0542 restored file: ' + file);
  return before;
}
