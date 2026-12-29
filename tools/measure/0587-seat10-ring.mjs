// Kenny 12/29: 8-10 seat ring (approved mock 2026-12-29_seat10-ring). Newest layer, reversed inside 0578.
// Exact registered blocks only; no new or replaced digests.
import { readFileSync } from 'node:fs';

export const seatTenLayer = JSON.parse(readFileSync(new URL('./fixtures/0587-seat10-ring.json', import.meta.url), 'utf8'));

export function beforeSeatTen(file, source) {
  const row = seatTenLayer.rows[file];
  if (!row || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old] of row.reverse) {
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
