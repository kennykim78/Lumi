// 12/31 (Kenny) the terms and privacy text is translated into en ja ru zh-Hans vi and the legal pages follow the page language.
// Newest layer, reversed before 0599. Exact registered blocks with their exact count; no new digests.
import { readFileSync } from 'node:fs';
import { beforeViJoinLines } from './0602-vi-join-lines.mjs';

export const legalTranslationLayer = JSON.parse(readFileSync(new URL('./fixtures/0600-legal-translation.json', import.meta.url), 'utf8'));

export function beforeLegalTranslation(file, source) {
  source = beforeViJoinLines(file, source); // 0602 (newer layer) comes first.
  const row = legalTranslationLayer.rows[file];
  if (!row || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old, count] of row.reverse) {
    // A block found any other number of times leaves the source as it is.
    if (text.split(now).length !== count + 1) return source;
    text = text.replaceAll(now, () => old);
  }
  return text;
}
