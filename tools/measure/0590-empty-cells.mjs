// Plan 12/30 step 4: '' is a valid translated cell. Newest layer, reversed inside 0578 before 0589.
// Exact registered blocks only; no new or replaced digests.
import { readFileSync } from 'node:fs';

export const emptyCellsLayer = JSON.parse(readFileSync(new URL('./fixtures/0590-empty-cells.json', import.meta.url), 'utf8'));

export function beforeEmptyCells(file, source) {
  const row = emptyCellsLayer.rows[file];
  if (!row || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old] of row.reverse) {
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
