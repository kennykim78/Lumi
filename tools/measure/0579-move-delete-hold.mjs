// Kenny 12/28 A/B: hold server people deletion when a phone move is uncertain.
// Exact reversal only, before 0578; no new or replaced source digests.
import { readFileSync } from 'node:fs';

export const moveDeleteHoldLayer = JSON.parse(readFileSync(new URL('./fixtures/0579-move-delete-hold.json', import.meta.url), 'utf8'));

export function beforeMoveDeleteHold(file, source) {
  const row = moveDeleteHoldLayer.rows[file];
  if (!row || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old] of row.reverse) {
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
