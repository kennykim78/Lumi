// 12/29 long names (approved mock 2026-12-29_long-names, 12-letter limit on the 1:1 screen and the pair room).
// Newest layer, reversed inside 0578. Exact registered blocks only; no new or replaced digests.
import { readFileSync } from 'node:fs';

export const longNamesLayer = JSON.parse(readFileSync(new URL('./fixtures/0585-long-names.json', import.meta.url), 'utf8'));

// Older tests read the i18n files as objects: only values that equal the current file go back.
function revertValues(target, now, old) {
  if (!target || !now || typeof target !== 'object' || typeof now !== 'object') return target;
  for (const key of Object.keys(now)) {
    if (typeof now[key] === 'string') {
      if (now[key] !== old[key] && target[key] === now[key]) target[key] = old[key];
    } else revertValues(target[key], now[key], old[key]);
  }
  return target;
}

export function beforeLongNames(file, source) {
  const row = longNamesLayer.rows[file];
  if (!row) return source;
  if (typeof source !== 'string') {
    if (!file.endsWith('.json') || !source || typeof source !== 'object') return source;
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
    return revertValues(structuredClone(source), JSON.parse(current), JSON.parse(beforeLongNames(file, current)));
  }
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old] of row.reverse) {
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
