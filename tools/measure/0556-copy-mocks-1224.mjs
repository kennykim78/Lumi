// Exact copy exceptions for sentences drawn in the approved mocks (12/24). Newest layer: reversed before 0555
// and every older ledger, so their digests stay unchanged. Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { beforeChat1224 } from './0557-chat-wire-1224.mjs';

export const copy1224Hash = source => createHash('sha256').update(source).digest('hex');
export const copy1224 = JSON.parse(readFileSync(new URL('./fixtures/0556-copy-mocks-1224.json', import.meta.url), 'utf8'));

const lf = text => text.replaceAll('\r\n', '\n');

// Each registered block has to be found exactly once; otherwise null.
function apply(row, text) {
  for (const [now, old] of row.reverse) {
    if (text.split(now).length !== 2) return null;
    text = text.replace(now, () => old);
  }
  return text;
}

export function beforeCopy1224(file, source) {
  source = beforeChat1224(file, source); // 0557 (newer layer) is reversed first.
  const row = copy1224.rows[file];
  if (!row) return source;
  if (typeof source === 'string') {
    const text = lf(source);
    if (copy1224Hash(text) === row.before) return source;
    return apply(row, text) ?? source;
  }
  // Parsed JSON: only the exception list changed, and only the exact registered list is undone.
  const current = beforeChat1224(file, lf(readFileSync(new URL('../../' + file, import.meta.url), 'utf8')));
  if (copy1224Hash(current) !== row.after) return source;
  if (!isDeepStrictEqual(source.exceptions, JSON.parse(current).exceptions)) return source;
  return { ...source, exceptions: JSON.parse(apply(row, current)).exceptions };
}
