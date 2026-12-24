// 12/24 tool motion in the decide and presentation talks (ORDERS 2026-12-24 09:49 item 2).
// Newest layer: reversed before 0559 and every older ledger, so their digests stay unchanged.
// Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeLanesAb } from './0561-lanes-a-b.mjs';

export const toolMotionHash = source => createHash('sha256').update(source).digest('hex');
export const toolMotionLayer = JSON.parse(readFileSync(new URL('./fixtures/0560-tool-motion.json', import.meta.url), 'utf8'));

export function beforeToolMotion(file, source) {
  source = beforeLanesAb(file, source); // 0561 (newer layer) is reversed first.
  const row = toolMotionLayer.rows[file];
  if (!row || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  if (toolMotionHash(text) === row.before) return source;
  for (const [now, old] of row.reverse) {
    // Each registered block has to be found exactly once; otherwise the source is left as it is.
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
