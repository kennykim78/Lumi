// 12/23 evening merge of lanes a, b, c. Reversed after 0551 and before 0550 and every older ledger,
// so their digests stay unchanged. Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { beforeLate1223 } from './0553-late-1223.mjs';

export const merge1223Hash = source => createHash('sha256').update(source).digest('hex');
export const merge1223 = JSON.parse(readFileSync(new URL('./fixtures/0552-merge-1223.json', import.meta.url), 'utf8'));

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

export function beforeMerge1223(file, source) {
  const row = merge1223.rows[file];
  if (!row) return source;
  if (typeof source === 'string') {
    const text = lf(source);
    if (merge1223Hash(text) === row.before) return source;
    return apply(row, text) ?? source;
  }
  if (!file.endsWith('.json')) return source;
  const current = lf(beforeLate1223(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8'))); // newer layers first
  if (merge1223Hash(current) !== row.after) return source;
  return reverse(source, JSON.parse(current), JSON.parse(apply(row, current)));
}
