// 12/28 group board seat ring. Basis: drawing 3d (5 seats, unchanged); 7+ seats use a smaller circle
// and a wider ring so names do not cover neighbours.
// Exact reversal only, before 0569; no new or replaced source digests.
import { readFileSync } from 'node:fs';

export const seatRingLayer = JSON.parse(readFileSync(new URL('./fixtures/0580-seat-ring.json', import.meta.url), 'utf8'));

export function beforeSeatRing(file, source) {
  const row = seatRingLayer.rows[file];
  if (!row || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old] of row.reverse) {
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
