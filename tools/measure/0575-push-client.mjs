// Push messages behind v2Push (Kenny 12/26, answers 1 and 16): the calls in app.js, the flag, four sentences, preload list.
// Reversed after 0576 (newest) and before 0574 and every older ledger, so their digests stay unchanged.
// Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dropAdded } from './0571-music.mjs';
import { beforeMovePhone } from './0576-move-phone.mjs';

export const pushClientHash = source => createHash('sha256').update(source).digest('hex');
export const pushClientLayer = JSON.parse(readFileSync(new URL('./fixtures/0575-push-client.json', import.meta.url), 'utf8'));

export function beforePushClient(file, source) {
  source = beforeMovePhone(file, source); // 0576 comes first, also for files without a row here.
  const row = pushClientLayer.rows[file];
  if (!row) return source;
  if (typeof source !== 'string') {
    if (!file.endsWith('.json')) return source;
    const current = beforeMovePhone(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));
    if (pushClientHash(current) !== row.after) return source;
    return dropAdded(source, JSON.parse(current), JSON.parse(beforePushClient(file, current)));
  }
  let text = source.replaceAll('\r\n', '\n');
  if (pushClientHash(text) === row.before) return source;
  for (const [now, old] of row.reverse) {
    // Each registered block has to be found exactly once; otherwise the source is left as it is.
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
