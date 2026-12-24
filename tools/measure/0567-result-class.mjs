// 12/24 lane A 8c9ced28 (today result as drawn, company talk last line) and lane C 6f9d0bb4 (class texts, greetings).
// Reversed after 0568 and before 0566 and every older ledger, so their digests stay unchanged.
// Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { beforeFocusClock } from './0568-focus-clock.mjs';

export const resultClassHash = source => createHash('sha256').update(source).digest('hex');
export const resultClassLayer = JSON.parse(readFileSync(new URL('./fixtures/0567-result-class.json', import.meta.url), 'utf8'));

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

export function beforeResultClass(file, source) {
  source = beforeFocusClock(file, source); // 0568 (newer layer) is reversed first.
  const row = resultClassLayer.rows[file];
  if (!row) return source;
  if (typeof source !== 'string') {
    if (!file.endsWith('.json')) return source;
    const current = beforeFocusClock(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));
    if (resultClassHash(current) !== row.after) return source;
    return reverseTree(source, JSON.parse(current), JSON.parse(beforeResultClass(file, current)));
  }
  let text = source.replaceAll('\r\n', '\n');
  if (resultClassHash(text) === row.before) return source;
  // whole: this layer took out lines an older layer (0542) had added, so only the exact current file may be undone.
  if (row.whole && resultClassHash(text) !== row.after) return source;
  for (const [now, old] of row.reverse) {
    // Each registered block has to be found exactly once; otherwise the source is left as it is.
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
