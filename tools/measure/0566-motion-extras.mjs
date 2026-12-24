// 12/24 lane A a48a4777 (motion, to-do tags, P2 off, verdict lines) and lane B 0772be27 (phone lines, P1 tools off).
// Reversed after 0567 and before 0565 and every older ledger, so their digests stay unchanged.
// Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { beforeResultClass } from './0567-result-class.mjs';

export const motionExtrasHash = source => createHash('sha256').update(source).digest('hex');
export const motionExtrasLayer = JSON.parse(readFileSync(new URL('./fixtures/0566-motion-extras.json', import.meta.url), 'utf8'));

const isTree = value => value !== null && typeof value === 'object' && !Array.isArray(value);

// Parsed JSON: undo only values that are exactly what this layer registered.
function reverseTree(value, now, old) {
  if (!isTree(value) || !isTree(now) || !isTree(old)) return isDeepStrictEqual(value, now) ? structuredClone(old) : value;
  const copy = { ...value };
  for (const key of new Set([...Object.keys(now), ...Object.keys(old)])) {
    if (isDeepStrictEqual(now[key], old[key])) continue;
    if (!(key in old)) { if (isDeepStrictEqual(copy[key], now[key])) delete copy[key]; }
    else if (key in copy) copy[key] = reverseTree(copy[key], now[key], old[key]);
    else if (!(key in now)) copy[key] = structuredClone(old[key]);
  }
  return copy;
}

export function beforeMotionExtras(file, source) {
  source = beforeResultClass(file, source); // 0567 (newer layer) is reversed first.
  const row = motionExtrasLayer.rows[file];
  if (!row) return source;
  if (typeof source !== 'string') {
    if (!file.endsWith('.json')) return source;
    const current = beforeResultClass(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));
    if (motionExtrasHash(current) !== row.after) return source;
    return reverseTree(source, JSON.parse(current), JSON.parse(beforeMotionExtras(file, current)));
  }
  let text = source.replaceAll('\r\n', '\n');
  if (motionExtrasHash(text) === row.before) return source;
  // whole: this layer took out lines an older layer (0542) had added, so only the exact current file may be undone.
  if (row.whole && motionExtrasHash(text) !== row.after) return source;
  for (const [now, old] of row.reverse) {
    // Each registered block has to be found exactly once; otherwise the source is left as it is.
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
