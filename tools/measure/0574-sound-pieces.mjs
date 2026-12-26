// The six delivered sound pieces (Kenny 12/26, answer 11): tap, result and friend-joins calls in the locked screens.
// Newest layer: reversed before 0573 and every older ledger, so their digests stay unchanged.
// Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforePushClient } from './0575-push-client.mjs';

export const soundPiecesHash = source => createHash('sha256').update(source).digest('hex');
export const soundPiecesLayer = JSON.parse(readFileSync(new URL('./fixtures/0574-sound-pieces.json', import.meta.url), 'utf8'));

export function beforeSoundPieces(file, source) {
  source = beforePushClient(file, source); // 0575 (newest layer) comes first, also for files without a row here.
  const row = soundPiecesLayer.rows[file];
  if (!row || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  if (soundPiecesHash(text) === row.before) return source;
  for (const [now, old] of row.reverse) {
    // Each registered block has to be found exactly once; otherwise the source is left as it is.
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
