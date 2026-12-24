// 12/24 lane A (82a38426..ada3ebc1) and lane B (c1575458, 96e5a51e) on top of lane C.
// Reversed after 0562 and before 0560 and every older ledger, so their digests stay unchanged.
// Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforePage1 } from './0562-page1-decide-focus.mjs';

export const lanesAbHash = source => createHash('sha256').update(source).digest('hex');
export const lanesAbLayer = JSON.parse(readFileSync(new URL('./fixtures/0561-lanes-a-b.json', import.meta.url), 'utf8'));

export function beforeLanesAb(file, source) {
  source = beforePage1(file, source); // 0562 (newer layer) is reversed first.
  const row = lanesAbLayer.rows[file];
  if (!row || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  if (lanesAbHash(text) === row.before) return source;
  for (const [now, old] of row.reverse) {
    // Each registered block has to be found exactly once; otherwise the source is left as it is.
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
