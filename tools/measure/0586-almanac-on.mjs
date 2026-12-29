// Kenny 12/29: the old almanac on in kr (v2Almanac). Newest layer, reversed inside 0578.
// Exact registered blocks only; no new or replaced digests.
import { readFileSync } from 'node:fs';

export const almanacOnLayer = JSON.parse(readFileSync(new URL('./fixtures/0586-almanac-on.json', import.meta.url), 'utf8'));

export function beforeAlmanacOn(file, source) {
  const row = almanacOnLayer.rows[file];
  if (!row) return source;
  if (typeof source !== 'string') {
    if (source?.features?.v2Almanac !== true) return source;
    const result = structuredClone(source);
    delete result.features.v2Almanac;
    return result;
  }
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old] of row.reverse) {
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
