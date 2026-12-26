// Group play: one character per person from the waiting room to the games (Kenny 12/26, answer 7).
// Newest layer: reversed before 0572 and every older ledger, so their digests stay unchanged.
// Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeSoundPieces } from './0574-sound-pieces.mjs';

export const seatFacesHash = source => createHash('sha256').update(source).digest('hex');
export const seatFacesLayer = JSON.parse(readFileSync(new URL('./fixtures/0573-seat-faces.json', import.meta.url), 'utf8'));

export function beforeSeatFaces(file, source) {
  source = beforeSoundPieces(file, source); // 0574 (newest layer) comes first, also for files without a row here.
  const row = seatFacesLayer.rows[file];
  if (!row || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  if (seatFacesHash(text) === row.before) return source;
  for (const [now, old] of row.reverse) {
    // Each registered block has to be found exactly once; otherwise the source is left as it is.
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
