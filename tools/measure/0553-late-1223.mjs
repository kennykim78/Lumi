// Commits after fac895a2 on 12/23 (direction headings, mascot faces, talk art, same-name numbers).
// Reversed before 0551 and every older ledger, so their digests stay unchanged. Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { beforeWire1224 } from './0554-wire-1224.mjs';
import { beforeLoader1223 } from './0555-lanes-1224.mjs';

export const late1223Hash = source => createHash('sha256').update(source).digest('hex');
export const late1223 = JSON.parse(readFileSync(new URL('./fixtures/0553-late-1223.json', import.meta.url), 'utf8'));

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

export function beforeLate1223(file, source) {
  source = beforeWire1224(file, source); // newer layer first
  source = beforeLoader1223(file, source); // 0555 gap under 0554
  const row = late1223.rows[file];
  if (!row) return source;
  if (typeof source === 'string') {
    const text = lf(source);
    if (late1223Hash(text) === row.before) return source;
    return apply(row, text) ?? source;
  }
  if (!file.endsWith('.json')) return source;
  const current = lf(beforeLoader1223(file, beforeWire1224(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8')))); // newer layers first
  if (late1223Hash(current) !== row.after) return source;
  return reverse(source, JSON.parse(current), JSON.parse(apply(row, current)));
}
