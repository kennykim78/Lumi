// Kenny 2026-12-23 14:3x copy (together-play name, intro cards back on after the age check, frozen
// page wording, privacy link, two-line no-birth cell). Reversed before 0546 and every older ledger,
// so their digests stay unchanged. Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { beforeMockRestore } from './0549-mock-restore.mjs';

export const kennyCopyHash = source => createHash('sha256').update(source).digest('hex');
export const kennyCopy = JSON.parse(readFileSync(new URL('./fixtures/0548-kenny-copy.json', import.meta.url), 'utf8'));
const lf = text => text.replaceAll('\r\n', '\n');
const isTree = value => value !== null && typeof value === 'object' && !Array.isArray(value);

// Each registered block has to be found exactly once; otherwise null.
function apply(row, text) {
  for (const [now, old] of row.reverse) {
    if (text.split(now).length !== 2) return null;
    text = text.replace(now, () => old);
  }
  return text;
}

// Parsed JSON: undo only values that are exactly what this layer registered.
function reverse(value, now, old) {
  if (!isTree(value) || !isTree(now) || !isTree(old)) return isDeepStrictEqual(value, now) ? structuredClone(old) : value;
  const copy = { ...value };
  for (const key of new Set([...Object.keys(now), ...Object.keys(old)])) {
    if (isDeepStrictEqual(now[key], old[key])) continue;
    if (!(key in old)) { if (isDeepStrictEqual(copy[key], now[key])) delete copy[key]; }
    else if (key in copy) copy[key] = reverse(copy[key], now[key], old[key]);
    else if (!(key in now)) copy[key] = structuredClone(old[key]);
  }
  return copy;
}

export function beforeKennyCopy(file, source) {
  source = beforeMockRestore(file, source); // 0549 (newer layer) is reversed first.
  const row = kennyCopy.rows[file];
  if (!row) return source;
  if (typeof source === 'string') {
    const text = lf(source);
    if (kennyCopyHash(text) === row.before) return source;
    // An in-memory edit elsewhere stays in place for the older ledgers to judge; an edit inside a
    // registered block leaves the source untouched.
    return apply(row, text) ?? source;
  }
  if (!file.endsWith('.json')) return source;
  const current = lf(beforeMockRestore(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8'))); // newer layers first
  if (kennyCopyHash(current) !== row.after) return source;
  return reverse(source, JSON.parse(current), JSON.parse(apply(row, current)));
}
