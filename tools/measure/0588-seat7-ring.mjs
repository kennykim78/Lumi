// Kenny 12/29 ~18:1x: the 8-10 seat layout also for 7 seats. Newest layer, reversed inside 0578 before 0587.
// Exact registered blocks only; no new or replaced digests.
import { readFileSync } from 'node:fs';

export const seatSevenLayer = JSON.parse(readFileSync(new URL('./fixtures/0588-seat7-ring.json', import.meta.url), 'utf8'));

export function beforeSeatSeven(file, source) {
  const row = seatSevenLayer.rows[file];
  if (!row || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old] of row.reverse) {
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
