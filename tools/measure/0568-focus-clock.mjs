// 12/24 lane A 7c5532bf (card word, focus clock, P1 tool fixes, group project sentences).
// Reversed after 0569 and before 0567 and every older ledger, so their digests stay unchanged.
// Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { beforePlayAlmanac } from './0569-play-almanac.mjs';

export const focusClockHash = source => createHash('sha256').update(source).digest('hex');
export const focusClockLayer = JSON.parse(readFileSync(new URL('./fixtures/0568-focus-clock.json', import.meta.url), 'utf8'));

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

export function beforeFocusClock(file, source) {
  source = beforePlayAlmanac(file, source); // 0569 (newer layer) is reversed first.
  const row = focusClockLayer.rows[file];
  if (!row) return source;
  if (typeof source !== 'string') {
    if (!file.endsWith('.json')) return source;
    const current = beforePlayAlmanac(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));
    if (focusClockHash(current) !== row.after) return source;
    return reverseTree(source, JSON.parse(current), JSON.parse(beforeFocusClock(file, current)));
  }
  let text = source.replaceAll('\r\n', '\n');
  if (focusClockHash(text) === row.before) return source;
  // whole: this layer took out lines an older layer (0542) had added, so only the exact current file may be undone.
  if (row.whole && focusClockHash(text) !== row.after) return source;
  for (const [now, old] of row.reverse) {
    // Each registered block has to be found exactly once; otherwise the source is left as it is.
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
