// Lane commits of 12/23-12/24 that no ledger registered (stage 6 chats, mock matching, charts, REC_BUILD_1224).
// Newest layer: reversed before 0554 and every older ledger, so their digests stay unchanged. Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { beforeCopy1224 } from './0556-copy-mocks-1224.mjs';

export const lanes1224Hash = source => createHash('sha256').update(source).digest('hex');
export const lanes1224 = JSON.parse(readFileSync(new URL('./fixtures/0555-lanes-1224.json', import.meta.url), 'utf8'));

const lf = text => text.replaceAll('\r\n', '\n');
const isTree = value => value !== null && typeof value === 'object' && !Array.isArray(value);

// Each registered block has to be found exactly once; otherwise null.
function apply(row, text) {
  for (const [now, old] of row.reverse) {
    if (text.split(now).length !== 2) return null;
    text = text.replace(now, () => old);
  }
  return text;
}

// Parsed JSON: undo only values that are exactly what this layer registered.
function reverse(value, now, old) {
  if (!isTree(value) || !isTree(now) || !isTree(old)) return isDeepStrictEqual(value, now) ? structuredClone(old) : value;
  const copy = { ...value };
  for (const key of new Set([...Object.keys(now), ...Object.keys(old)])) {
    if (isDeepStrictEqual(now[key], old[key])) continue;
    if (!(key in old)) { if (isDeepStrictEqual(copy[key], now[key])) delete copy[key]; }
    else if (key in copy) copy[key] = reverse(copy[key], now[key], old[key]);
    else if (!(key in now)) copy[key] = structuredClone(old[key]);
  }
  return copy;
}

// A loader change from before 0554 that no ledger registered (friend result pack). It sits under the 0554 blocks,
// so 0553 applies it right after 0554.
export function beforeLoader1223(file, source) {
  const row = lanes1224.gap[file];
  if (!row || typeof source !== 'string') return source;
  const text = lf(source);
  if (lanes1224Hash(text) === row.before) return source;
  return apply(row, text) ?? source;
}

export function beforeLanes1224(file, source) {
  source = beforeCopy1224(file, source); // 0556 (newer layer) is reversed first.
  const row = lanes1224.rows[file];
  if (!row) return source;
  if (typeof source === 'string') {
    const text = lf(source);
    if (lanes1224Hash(text) === row.before) return source;
    return apply(row, text) ?? source;
  }
  if (!file.endsWith('.json')) return source;
  const current = beforeCopy1224(file, lf(readFileSync(new URL('../../' + file, import.meta.url), 'utf8')));
  if (lanes1224Hash(current) !== row.after) return source;
  return reverse(source, JSON.parse(current), JSON.parse(apply(row, current)));
}
