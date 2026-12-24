// 12/24 chart motion (ORDERS 2026-12-24 09:49): marks on the chart pieces and the hooks that start them.
// Newest layer: reversed before 0558 and every older ledger, so their digests stay unchanged.
// Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeToolMotion } from './0560-tool-motion.mjs';

export const motionHash = source => createHash('sha256').update(source).digest('hex');
export const chartMotionLayer = JSON.parse(readFileSync(new URL('./fixtures/0559-chart-motion.json', import.meta.url), 'utf8'));

export function beforeChartMotion(file, source) {
  source = beforeToolMotion(file, source); // 0560 (newer layer) is reversed first.
  const row = chartMotionLayer.rows[file];
  if (!row || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  if (motionHash(text) === row.before) return source;
  for (const [now, old] of row.reverse) {
    // Each registered block has to be found exactly once; otherwise the source is left as it is.
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
