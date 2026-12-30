// 12/30 the Korean-only plays open in every language behind their flags (same screens, same words), with the tests that pinned Korean only.
// Newest layer, reversed inside 0578. Exact registered blocks with their exact count; no new digests.
import { readFileSync } from 'node:fs';

export const koGateLayer = JSON.parse(readFileSync(new URL('./fixtures/0599-ko-gate.json', import.meta.url), 'utf8'));

export function beforeKoGate(file, source) {
  const row = koGateLayer.rows[file];
  if (!row || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old, count] of row.reverse) {
    // A block found any other number of times leaves the source as it is.
    if (text.split(now).length !== count + 1) return source;
    text = text.replaceAll(now, () => old);
  }
  return text;
}
