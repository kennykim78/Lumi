// 12/30 app push messages on in kr (v2Push) with their privacy text (Kenny, K-043), and the exact copy exceptions.
// web/presentTalk.test.js repeats the source notes of those exceptions; its K-042 note was missed by 0597 and is registered here.
// Newest layer, reversed inside 0578. Exact registered blocks with their exact count; no new digests.
import { readFileSync } from 'node:fs';
import { dropAdded } from './0571-music.mjs';

export const pushOnLayer = JSON.parse(readFileSync(new URL('./fixtures/0598-push-on.json', import.meta.url), 'utf8'));

export function beforePushOn(file, source) {
  const row = pushOnLayer.rows[file];
  if (!row) return source;
  if (typeof source !== 'string') { // Read as an object by older tests: only exactly registered values go back.
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
    return dropAdded(source, JSON.parse(current), JSON.parse(beforePushOn(file, current)));
  }
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old, count] of row.reverse) {
    // A block found any other number of times leaves the source as it is.
    if (text.split(now).length !== count + 1) return source;
    text = text.replaceAll(now, () => old);
  }
  return text;
}
