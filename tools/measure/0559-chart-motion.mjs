// 12/24 chart motion (ORDERS 2026-12-24 09:49): marks on the chart pieces and the hooks that start them.
// Newest layer: reversed before 0558 and every older ledger, so their digests stay unchanged.
// Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { beforeToolMotion } from './0560-tool-motion.mjs';

export const motionHash = source => createHash('sha256').update(source).digest('hex');
export const chartMotionLayer = JSON.parse(readFileSync(new URL('./fixtures/0559-chart-motion.json', import.meta.url), 'utf8'));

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

export function beforeChartMotion(file, source) {
  source = beforeToolMotion(file, source); // 0560 (newer layer) is reversed first.
  const row = chartMotionLayer.rows[file];
  if (!row) return source;
  if (typeof source !== 'string') {
    if (!file.endsWith('.json')) return source;
    const current = beforeToolMotion(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n')); // newer layers first
    if (motionHash(current) !== row.after) return source;
    return reverseTree(source, JSON.parse(current), JSON.parse(beforeChartMotion(file, current)));
  }
  let text = source.replaceAll('\r\n', '\n');
  if (motionHash(text) === row.before) return source;
  for (const [now, old] of row.reverse) {
    // Each registered block has to be found exactly once; otherwise the source is left as it is.
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
