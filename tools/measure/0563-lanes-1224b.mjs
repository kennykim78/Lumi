// 12/24 lane A 571746da and lane B 5bdc6d1a (approved page 3, low-day school lines, kept coworker threads)
// on top of lane C 8a2cc00a, as merged in main 71a3760c, plus the compare fixes merged after it:
// lane A 72bf2360 (slider block), lane B 235f8e8d (caution day answer), lane C d7e3430f (closing line),
// lane B ddd30a7f (see-now crash, strict lover words), lane C 30621b91 (Korean-only waiting words in tests).
// Reversed after 0564 and before 0562 and every older ledger, so their digests stay unchanged.
// Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { beforeSeasonSound } from './0564-season-sound.mjs';

export const lanes1224cHash = source => createHash('sha256').update(source).digest('hex');
export const lanes1224cLayer = JSON.parse(readFileSync(new URL('./fixtures/0563-lanes-1224b.json', import.meta.url), 'utf8'));

const isTree = value => value !== null && typeof value === 'object' && !Array.isArray(value);

// Parsed JSON: undo only values that are exactly what this layer registered.
function reverseTree(value, now, old) {
  if (!isTree(value) || !isTree(now) || !isTree(old)) return isDeepStrictEqual(value, now) ? structuredClone(old) : value;
  const copy = { ...value };
  for (const key of new Set([...Object.keys(now), ...Object.keys(old)])) {
    if (isDeepStrictEqual(now[key], old[key])) continue;
    if (!(key in old)) { if (isDeepStrictEqual(copy[key], now[key])) delete copy[key]; }
    else if (key in copy) copy[key] = reverseTree(copy[key], now[key], old[key]);
    else if (!(key in now)) copy[key] = structuredClone(old[key]);
  }
  return copy;
}

export function beforeLanes1224c(file, source) {
  source = beforeSeasonSound(file, source); // 0564 (newer layer) is reversed first.
  const row = lanes1224cLayer.rows[file];
  if (!row) return source;
  if (typeof source !== 'string') {
    if (!file.endsWith('.json')) return source;
    const current = beforeSeasonSound(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));
    if (lanes1224cHash(current) !== row.after) return source;
    return reverseTree(source, JSON.parse(current), JSON.parse(beforeLanes1224c(file, current)));
  }
  let text = source.replaceAll('\r\n', '\n');
  if (lanes1224cHash(text) === row.before) return source;
  for (const [now, old] of row.reverse) {
    // Each registered block has to be found exactly once; otherwise the source is left as it is.
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
