// 2027-01-02 play-test rows A8.1, A8.2, A8.5 and the room-create button name (A13).
// Newest layer, reversed inside 0604. Exact registered lines with their exact count; no new digests.
import { readFileSync } from 'node:fs';
import { beforeKennyDecisions } from './0606-kenny-0102.mjs';

export const playTestLayer = JSON.parse(readFileSync(new URL('./fixtures/0605-play-test.json', import.meta.url), 'utf8'));

const ADDED = ['topicShortMoney', '/v2talk/topicShortMoney'];

function dropAdded(node) {
  if (!node || typeof node !== 'object') return;
  for (const key of ADDED) delete node[key];
  for (const child of Object.values(node)) dropAdded(child);
}

export function beforePlayTest(file, source) {
  source = beforeKennyDecisions(file, source);
  const row = playTestLayer.rows[file];
  if (!row) return source;
  if (typeof source !== 'string') {
    // Older tests read the JSON files as objects: only the added keys are taken out.
    if (!source || typeof source !== 'object') return source;
    const copy = structuredClone(source);
    dropAdded(copy);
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
