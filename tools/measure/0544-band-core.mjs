// Friend report band core lines no longer name an element/zodiac relation. Test-only exact reversal; older ledgers stay unchanged.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

export const bandCoreHash = source => createHash('sha256').update(source).digest('hex');
export const bandCore = JSON.parse(readFileSync(new URL('./fixtures/0544-band-core.json', import.meta.url), 'utf8'));

// Object form. All registered lines current -> old; none current -> pass through; a partial state is rejected.
export function beforeBandCore(file, value) {
  if (file !== bandCore.file) return value;
  const old = new Map(bandCore.reverse);
  const seen = new Set();
  const walk = node => {
    if (typeof node === 'string') {
      if (!old.has(node)) return node;
      seen.add(node);
      return old.get(node);
    }
    if (Array.isArray(node)) return node.map(walk);
    if (!node || typeof node !== 'object') return node;
    return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, walk(v)]));
  };
  const copy = walk(value);
  if (!seen.size) return value;
  assert.equal(seen.size, bandCore.reverse.length, '0544 registered lines');
  return copy;
}

// Raw-bytes form for the byte locks.
export function beforeBandCoreSource(file, source) {
  if (file !== bandCore.file || bandCoreHash(source) !== bandCore.afterSha256) return source;
  let before = source;
  for (const [next, old] of bandCore.reverse) {
    assert.equal(before.split(next).length, 2, '0544 registered hunk');
    before = before.replace(next, () => old);
  }
  assert.equal(bandCoreHash(before), bandCore.beforeSha256, '0544 restored file');
  return before;
}
