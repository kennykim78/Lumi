// V1: reverse only the Vietnamese friend/group chat changes before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeGroupPair } from './0542-group-pair.mjs';

export const vietnameseTalkHash = source => createHash('sha256').update(source).digest('hex');
export const vietnameseTalkRows = JSON.parse(readFileSync(new URL('./fixtures/0541-vietnamese-talk.json', import.meta.url), 'utf8'));

export function beforeVietnameseTalk(file, source, { ifCurrent = false } = {}) {
  source = beforeGroupPair(file, source, { ifCurrent: true });
  const row = vietnameseTalkRows[file];
  if (!row) return source;
  if (typeof source !== 'string') {
    if (file !== 'i18n/vi.json' || !source) return source;
    const copy = structuredClone(source);
    for (const [next, old] of row.reverse) {
      const parse = block => JSON.parse('{' + block.replace(/,\s*$/, '') + '}');
      const current = parse(next), previous = parse(old), key = Object.keys(previous)[0];
      if (JSON.stringify(copy[key]) === JSON.stringify(current[key])) copy[key] = previous[key];
    }
    return copy;
  }
  const text = source.replaceAll('\r\n', '\n'), digest = vietnameseTalkHash(text);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent) {
    let probe = text;
    for (const [next, old] of row.reverse) {
      if (probe.split(next).length !== 2) return source;
      probe = probe.replace(next, () => old);
    }
  }
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0541 registered file: ' + file);
  let before = text;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0541 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(vietnameseTalkHash(before), row.beforeSha256, '0541 restored file: ' + file);
  return before;
}
