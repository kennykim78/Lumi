// 12/24 approved page 1: decide, focus and the shared other days
// (yeona/approved-mocks/2026-12-24-1130_page1-decide-focus.html, APPROVED_DESIGNS page 1).
// Reversed after 0563 and before 0561 and every older ledger, so their digests stay unchanged.
// Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { beforeLanes1224c } from './0563-lanes-1224b.mjs';

export const page1Hash = source => createHash('sha256').update(source).digest('hex');
export const page1Layer = JSON.parse(readFileSync(new URL('./fixtures/0562-page1-decide-focus.json', import.meta.url), 'utf8'));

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

export function beforePage1(file, source) {
  source = beforeLanes1224c(file, source); // 0563 (newer layer) is reversed first.
  const row = page1Layer.rows[file];
  if (!row) return source;
  if (typeof source !== 'string') {
    if (!file.endsWith('.json')) return source;
    const current = beforeLanes1224c(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));
    if (page1Hash(current) !== row.after) return source;
    return reverseTree(source, JSON.parse(current), JSON.parse(beforePage1(file, current)));
  }
  let text = source.replaceAll('\r\n', '\n');
  if (page1Hash(text) === row.before) return source;
  for (const [now, old] of row.reverse) {
    // Each registered block has to be found exactly once; otherwise the source is left as it is.
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
