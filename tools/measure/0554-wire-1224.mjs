// 12/24 wiring of the decision and focus chats behind off flags. Newest layer: reversed before 0553
// and every older ledger, so their digests stay unchanged. Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeLanes1224 } from './0555-lanes-1224.mjs';

export const wire1224Hash = source => createHash('sha256').update(source).digest('hex');
export const wire1224 = JSON.parse(readFileSync(new URL('./fixtures/0554-wire-1224.json', import.meta.url), 'utf8'));

export function beforeWire1224(file, source) {
  source = beforeLanes1224(file, source); // 0555 (newer layer) is reversed first.
  const row = wire1224.rows[file];
  if (!row || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  if (wire1224Hash(text) === row.before) return source;
  // Each registered block has to be found exactly once; otherwise the source is left as it is.
  for (const [now, old] of row.reverse) {
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
