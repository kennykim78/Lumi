// Plan 12/30 step 3: one locale list, Korean fallback, legal always Korean. Newest layer, reversed inside 0578 before 0588.
// Exact registered blocks only; no new or replaced digests.
import { readFileSync } from 'node:fs';

export const localeListLayer = JSON.parse(readFileSync(new URL('./fixtures/0589-locale-list.json', import.meta.url), 'utf8'));

export function beforeLocaleList(file, source) {
  const row = localeListLayer.rows[file];
  if (!row || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old] of row.reverse) {
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
