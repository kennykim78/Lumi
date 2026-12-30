// 12/28 privacy text: three sentences approved by Kenny, the date, and their copy exception.
// Newest layer, reversed inside 0578. Exact registered blocks with their exact count; no new digests.
import { readFileSync } from 'node:fs';
import { dropAdded } from './0571-music.mjs';
import { beforeInviteLine } from './0592-invite-line.mjs';
import { beforeBusinessName } from './0597-business-name.mjs';
import { beforePushOn } from './0598-push-on.mjs';

export const privacySentencesLayer = JSON.parse(readFileSync(new URL('./fixtures/0584-privacy-sentences.json', import.meta.url), 'utf8'));

export function beforePrivacySentences(file, source) {
  const row = privacySentencesLayer.rows[file];
  if (!row) return source;
  if (typeof source !== 'string') { // Read as an object by older tests: only exactly registered values go back.
    if (!file.endsWith('.json')) return source;
    const disk = readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
    // A list goes back only as a whole, so the value is compared with each registered state:
    // the file with and without 0598, 0597 and 0592 (newer layers) reversed. Those three are not undone here.
    const states = [disk, beforePushOn(file, disk)].flatMap((text) => [text, beforeBusinessName(file, text)])
      .flatMap((text) => [text, beforeInviteLine(file, text)]);
    return states.reduce((value, current) =>
      dropAdded(value, JSON.parse(current), JSON.parse(beforePrivacySentences(file, current))), source);
  }
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old, count] of row.reverse) {
    // A block found any other number of times leaves the source as it is.
    if (text.split(now).length !== count + 1) return source;
    text = text.replaceAll(now, () => old);
  }
  return text;
}
