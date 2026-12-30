// 12/30 legal text: business name only, no personal name (Kenny, K-042), and its copy exception.
// Newest layer, reversed inside 0578. Exact registered blocks with their exact count; no new digests.
import { readFileSync } from 'node:fs';
import { dropAdded } from './0571-music.mjs';
import { beforePushOn } from './0598-push-on.mjs';

export const businessNameLayer = JSON.parse(readFileSync(new URL('./fixtures/0597-business-name.json', import.meta.url), 'utf8'));

export function beforeBusinessName(file, source) {
  const row = businessNameLayer.rows[file];
  if (!row) return source;
  if (typeof source !== 'string') { // Read as an object by older tests: only exactly registered values go back.
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
    // Compared with both registered states: the file as it is, and after 0598 (newer layer) was reversed.
    return [current, beforePushOn(file, current)].reduce((value, state) =>
      dropAdded(value, JSON.parse(state), JSON.parse(beforeBusinessName(file, state))), source);
  }
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old, count] of row.reverse) {
    // A block found any other number of times leaves the source as it is.
    if (text.split(now).length !== count + 1) return source;
    text = text.replaceAll(now, () => old);
  }
  return text;
}
