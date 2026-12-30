// 12/29 privacy text: one sentence about unanswered invite links (276ceab1), and its copy exception.
// Newest layer, reversed inside 0578. Exact registered blocks with their exact count; no new digests.
import { readFileSync } from 'node:fs';
import { dropAdded } from './0571-music.mjs';
import { beforeBusinessName } from './0597-business-name.mjs';
import { beforePushOn } from './0598-push-on.mjs';

export const inviteLineLayer = JSON.parse(readFileSync(new URL('./fixtures/0592-invite-line.json', import.meta.url), 'utf8'));

export function beforeInviteLine(file, source) {
  const row = inviteLineLayer.rows[file];
  if (!row) return source;
  if (typeof source !== 'string') { // Read as an object by older tests: only exactly registered values go back.
    if (!file.endsWith('.json')) return source;
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
    // Compared with each registered state: the file with and without 0598 and 0597 (newer layers) reversed.
    return [current, beforePushOn(file, current)].flatMap((text) => [text, beforeBusinessName(file, text)]).reduce((value, state) =>
      dropAdded(value, JSON.parse(state), JSON.parse(beforeInviteLine(file, state))), source);
  }
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old, count] of row.reverse) {
    // A block found any other number of times leaves the source as it is.
    if (text.split(now).length !== count + 1) return source;
    text = text.replaceAll(now, () => old);
  }
  return text;
}
