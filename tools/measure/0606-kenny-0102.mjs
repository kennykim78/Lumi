// Kenny decisions 01/02: A4 host reload keeps the card session, A8.7 guest button opens the 1:1 match, A11 solar/lunar in add-person.
// Newest layer, reversed inside 0605. Exact registered lines with their exact count; no new digests.
import { readFileSync } from 'node:fs';

export const kennyDecisionsLayer = JSON.parse(readFileSync(new URL('./fixtures/0606-kenny-0102.json', import.meta.url), 'utf8'));

export function beforeKennyDecisions(file, source) {
  const row = kennyDecisionsLayer.rows[file];
  if (!row || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old, count] of row.reverse) {
    // A line found any other number of times leaves the source as it is.
    if (text.split(now).length !== count + 1) return source;
    text = text.replaceAll(now, () => old);
  }
  return text;
}
