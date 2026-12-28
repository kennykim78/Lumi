// 12/24 lane A f0e88112 (group play mock fixes) and lane B 2e4f6b9d (old almanac, particle pairs).
// Newest layer: reversed before 0568 and every older ledger, so their digests stay unchanged.
// Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { beforeReleaseKorean } from './0570-release-korean.mjs';
import { beforeSeatRing } from './0580-seat-ring.mjs';

export const playAlmanacHash = source => createHash('sha256').update(source).digest('hex');
export const playAlmanacLayer = JSON.parse(readFileSync(new URL('./fixtures/0569-play-almanac.json', import.meta.url), 'utf8'));

const isTree = value => value !== null && typeof value === 'object' && !Array.isArray(value);

// A key this layer took out goes back to its old place: older ledgers digest the order of keys too.
function insertInOrder(tree, key, value, order) {
  const before = order.slice(0, order.indexOf(key)).reverse().find(k => k in tree);
  const entries = Object.entries(tree);
  entries.splice(before === undefined ? 0 : entries.findIndex(([k]) => k === before) + 1, 0, [key, value]);
  return Object.fromEntries(entries);
}

// Parsed JSON: undo only values that are exactly what this layer registered.
function reverseTree(value, now, old) {
  if (!isTree(value) || !isTree(now) || !isTree(old)) return isDeepStrictEqual(value, now) ? structuredClone(old) : value;
  let copy = { ...value };
  for (const key of new Set([...Object.keys(now), ...Object.keys(old)])) {
    if (isDeepStrictEqual(now[key], old[key])) continue;
    if (!(key in old)) { if (isDeepStrictEqual(copy[key], now[key])) delete copy[key]; }
    else if (key in copy) copy[key] = reverseTree(copy[key], now[key], old[key]);
    else if (!(key in now)) copy = insertInOrder(copy, key, structuredClone(old[key]), Object.keys(old));
  }
  return copy;
}

export function beforePlayAlmanac(file, source) {
  source = beforeReleaseKorean(file, source); // 0570 (newer layer) is reversed first.
  source = beforeSeatRing(file, source); // 0580 (newest charts.js layer).
  const row = playAlmanacLayer.rows[file];
  if (!row) return source;
  if (typeof source !== 'string') {
    if (!file.endsWith('.json')) return source;
    const current = beforeReleaseKorean(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));
    if (playAlmanacHash(current) !== row.after) return source;
    return reverseTree(source, JSON.parse(current), JSON.parse(beforePlayAlmanac(file, current)));
  }
  let text = source.replaceAll('\r\n', '\n');
  if (playAlmanacHash(text) === row.before) return source;
  // whole: this layer took out lines an older layer (0542) had added, so only the exact current file may be undone.
  if (row.whole && playAlmanacHash(text) !== row.after) return source;
  for (const [now, old] of row.reverse) {
    // Each registered block has to be found exactly once; otherwise the source is left as it is.
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
