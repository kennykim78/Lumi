// 2027-01-02 (Kenny 01/02 error check) the two Korean age lines call the service by its Korean name, like the other lines,
// and savedPeople.js no longer sends a name-only person to the server.
// Newest layer, reversed inside 0603. Exact registered lines with their exact count; no new digests.
import { readFileSync } from 'node:fs';
import { beforePlayTest } from './0605-play-test.mjs';

export const koAgeNameLayer = JSON.parse(readFileSync(new URL('./fixtures/0604-ko-age-name.json', import.meta.url), 'utf8'));

// Older tests read ko.json as an object: only a value that equals the current line goes back.
const pair = (line) => Object.entries(JSON.parse(`{${line.trim().replace(/,$/, '')}}`))[0];

function revertValues(node, key, now, old) {
  if (!node || typeof node !== 'object') return;
  if (node[key] === now) node[key] = old;
  for (const child of Object.values(node)) revertValues(child, key, now, old);
}

export function beforeKoAgeName(file, source) {
  source = beforePlayTest(file, source); // 0605 (newer layer) comes first.
  const row = koAgeNameLayer.rows[file];
  if (!row) return source;
  if (typeof source !== 'string') {
    if (!source || typeof source !== 'object') return source;
    const copy = structuredClone(source);
    for (const [now, old] of row.reverse) revertValues(copy, ...pair(now), pair(old)[1]);
    return copy;
  }
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old, count] of row.reverse) {
    // A line found any other number of times leaves the source as it is.
    if (text.split(now).length !== count + 1) return source;
    text = text.replaceAll(now, () => old);
  }
  return text;
}
