// 12/29 privacy text: one sentence about unanswered invite links (276ceab1), and its copy exception.
// Newest layer, reversed inside 0578. Exact registered blocks with their exact count; no new digests.
import { readFileSync } from 'node:fs';
import { dropAdded } from './0571-music.mjs';

export const inviteLineLayer = JSON.parse(readFileSync(new URL('./fixtures/0592-invite-line.json', import.meta.url), 'utf8'));

export function beforeInviteLine(file, source) {
  const row = inviteLineLayer.rows[file];
  if (!row) return source;
  if (typeof source !== 'string') { // Read as an object by older tests: only exactly registered values go back.
    if (!file.endsWith('.json')) return source;
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
    return dropAdded(source, JSON.parse(current), JSON.parse(beforeInviteLine(file, current)));
  }
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old, count] of row.reverse) {
    // A block found any other number of times leaves the source as it is.
    if (text.split(now).length !== count + 1) return source;
    text = text.replaceAll(now, () => old);
  }
  return text;
}
