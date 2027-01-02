// 2027-01-01 (Kenny) helpline lines say which country a number belongs to (vi adds the Vietnam numbers).
// Newest layer, reversed inside 0602. Exact registered lines with their exact count; no new digests.
import { readFileSync } from 'node:fs';
import { beforeKoAgeName } from './0604-ko-age-name.mjs';

export const helpLinesLayer = JSON.parse(readFileSync(new URL('./fixtures/0603-help-lines.json', import.meta.url), 'utf8'));

// Older tests read the packs as objects: only a value that equals the current line goes back.
const pair = (line) => Object.entries(JSON.parse(`{${line.trim().replace(/,$/, '')}}`))[0];

function revertValues(node, key, now, old) {
  if (!node || typeof node !== 'object') return;
  if (node[key] === now) node[key] = old;
  for (const child of Object.values(node)) revertValues(child, key, now, old);
}

export function beforeHelpLines(file, source) {
  source = beforeKoAgeName(file, source); // 0604 (newer layer) comes first.
  const row = helpLinesLayer.rows[file];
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
