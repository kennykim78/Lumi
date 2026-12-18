// Job 128: reverse the two-sentence vi empty-ranking copy before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeMeetupsEmptyCopy } from './0523-ko-meetups-empty.mjs';

export const viEmptyRankHash = source => createHash('sha256').update(source).digest('hex');
export const viEmptyRankRows = JSON.parse(readFileSync(new URL('./fixtures/0522-vi-empty-rank-copy.json', import.meta.url), 'utf8'));

export function beforeViEmptyRankCopy(file, source, { ifCurrent = false } = {}) {
  source = beforeMeetupsEmptyCopy(file, source, { ifCurrent: true });
  const row = viEmptyRankRows[file];
  if (!row) return source;
  // The older copy ledgers compare parsed JSON: put the previous sentence back in the object too.
  if (typeof source !== 'string') {
    const [next, old] = row.reverse[0].map(line => JSON.parse('{' + line.trim().replace(/,$/, '') + '}').todayEmptyWithBirth);
    if (source?.people?.todayEmptyWithBirth !== next) return source;
    const copy = structuredClone(source);
    copy.people.todayEmptyWithBirth = old;
    return copy;
  }
  const digest = viEmptyRankHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0522 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0522 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(viEmptyRankHash(before), row.beforeSha256, '0522 restored file: ' + file);
  return before;
}
