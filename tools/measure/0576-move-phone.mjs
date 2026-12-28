// Move to a new phone behind v2Move (Kenny 12/26, build as drawn): route, settings row, first page button, flag, copy.
// Reversed after 0577 (newest) and inside 0575, before every older ledger, so their digests stay unchanged.
// Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dropAdded } from './0571-music.mjs';
import { beforeChatShare } from './0577-chat-share.mjs';

export const movePhoneHash = source => createHash('sha256').update(source).digest('hex');
export const movePhoneLayer = JSON.parse(readFileSync(new URL('./fixtures/0576-move-phone.json', import.meta.url), 'utf8'));

export function beforeMovePhone(file, source) {
  source = beforeChatShare(file, source); // 0577 comes first, also for files without a row here.
  const row = movePhoneLayer.rows[file];
  if (!row) return source;
  if (typeof source !== 'string') {
    if (!file.endsWith('.json')) return source;
    const current = beforeChatShare(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));
    if (movePhoneHash(current) !== row.after) return source;
    return dropAdded(source, JSON.parse(current), JSON.parse(beforeMovePhone(file, current)));
  }
  let text = source.replaceAll('\r\n', '\n');
  if (movePhoneHash(text) === row.before) return source;
  for (const [now, old] of row.reverse) {
    // Each registered block has to be found exactly once; otherwise the source is left as it is.
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
