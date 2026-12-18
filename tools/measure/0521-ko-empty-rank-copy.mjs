// Job 127: reverse the two-sentence empty-ranking copy before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeViEmptyRankCopy } from './0522-vi-empty-rank-copy.mjs';

export const emptyRankHash = source => createHash('sha256').update(source).digest('hex');
export const emptyRankRows = JSON.parse(readFileSync(new URL('./fixtures/0521-ko-empty-rank-copy.json', import.meta.url), 'utf8'));

export function beforeEmptyRankCopy(file, source, { ifCurrent = false } = {}) {
  source = beforeViEmptyRankCopy(file, source, { ifCurrent: true });
  const row = emptyRankRows[file];
  if (!row) return source;
  // The older copy ledgers compare parsed JSON: put the previous sentences back in the object too.
  if (typeof source !== 'string') {
    let copy = source;
    for (const hunk of row.reverse) {
      const [next, old] = hunk.map(line => Object.entries(JSON.parse('{' + line.trim().replace(/,$/, '') + '}'))[0]);
      const section = next[0] === 'nudgeOne' ? 'dailyPeople' : 'people';
      if (copy?.[section]?.[next[0]] !== next[1]) continue;
      if (copy === source) copy = structuredClone(source);
      copy[section][next[0]] = old[1];
    }
    return copy;
  }
  const digest = emptyRankHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0521 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0521 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(emptyRankHash(before), row.beforeSha256, '0521 restored file: ' + file);
  return before;
}
