// Home today line follows the verdict the today conversation answers from (12/26): one block in web/app.js.
// Newest layer: reversed before 0571 and every older ledger, so their digests stay unchanged.
// Exact registered block only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const homeLineHash = source => createHash('sha256').update(source).digest('hex');
export const homeLineLayer = JSON.parse(readFileSync(new URL('./fixtures/0572-home-line.json', import.meta.url), 'utf8'));

export function beforeHomeLine(file, source) {
  const row = homeLineLayer.rows[file];
  if (!row || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  if (homeLineHash(text) === row.before) return source;
  for (const [now, old] of row.reverse) {
    // Each registered block has to be found exactly once; otherwise the source is left as it is.
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
