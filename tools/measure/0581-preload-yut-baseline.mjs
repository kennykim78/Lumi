// 12/28 preload line for moveDeleteHold.js, the parsed copy baseline keys of the yut sentences (0578 reverses
// its text only), and the 0580 seat ring for ledgers that do not pass through 0569.
// Reversed inside 0577, before every older ledger. Exact registered blocks only; no new or replaced digests.
import { readFileSync } from 'node:fs';
import { beforeSeatRing } from './0580-seat-ring.mjs';

export const preloadBaselineLayer = JSON.parse(readFileSync(new URL('./fixtures/0581-preload-yut-baseline.json', import.meta.url), 'utf8'));

export function beforePreloadBaseline(file, source) {
  source = beforeSeatRing(file, source);
  const row = preloadBaselineLayer.rows[file];
  if (!row) return source;
  if (typeof source !== 'string') {
    if (!row.added || !source || typeof source !== 'object') return source;
    const result = structuredClone(source);
    const target = row.addedAt.reduce((tree, key) => tree?.[key], result);
    for (const [key, value] of Object.entries(row.added)) if (target?.[key] === value) delete target[key];
    return result;
  }
  if (!row.reverse) return source;
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old] of row.reverse) {
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
