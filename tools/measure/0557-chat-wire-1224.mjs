// 12/24 wiring of the class, group work, school friend, collaboration and work person chats and the four
// school drawers. Newest layer: reversed before 0556 and every older ledger, so their digests stay
// unchanged. Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { beforeLanes1224b } from './0558-lane-results-1224.mjs';

export const chat1224Hash = source => createHash('sha256').update(source).digest('hex');
export const chat1224 = JSON.parse(readFileSync(new URL('./fixtures/0557-chat-wire-1224.json', import.meta.url), 'utf8'));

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

export function beforeChat1224(file, source) {
  source = beforeLanes1224b(file, source); // 0558 (newer layer) is reversed first.
  const row = chat1224.rows[file];
  if (!row) return source;
  if (typeof source === 'string') {
    const text = lf(source);
    if (chat1224Hash(text) === row.before) return source;
    return apply(row, text) ?? source;
  }
  if (!file.endsWith('.json')) return source;
  const current = beforeLanes1224b(file, lf(readFileSync(new URL('../../' + file, import.meta.url), 'utf8')));
  if (chat1224Hash(current) !== row.after) return source;
  return reverse(source, JSON.parse(current), JSON.parse(apply(row, current)));
}
