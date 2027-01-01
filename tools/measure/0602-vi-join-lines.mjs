// 2027-01-01 two vi join lines now say what the Korean says (sent to the server; no switch on that screen).
// Newest layer, reversed inside 0600. Exact registered lines with their exact count; no new digests.
import { readFileSync } from 'node:fs';
import { beforeHelpLines } from './0603-help-lines.mjs';

export const viJoinLinesLayer = JSON.parse(readFileSync(new URL('./fixtures/0602-vi-join-lines.json', import.meta.url), 'utf8'));

// Older tests read vi.json as an object: only a value that equals the current line goes back.
const pair = (line) => Object.entries(JSON.parse(`{${line.trim().replace(/,$/, '')}}`))[0];

function revertValues(node, key, now, old) {
  if (!node || typeof node !== 'object') return;
  if (node[key] === now) node[key] = old;
  for (const child of Object.values(node)) revertValues(child, key, now, old);
}

export function beforeViJoinLines(file, source) {
  source = beforeHelpLines(file, source); // 0603 (newer layer) comes first.
  const row = viJoinLinesLayer.rows[file];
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
