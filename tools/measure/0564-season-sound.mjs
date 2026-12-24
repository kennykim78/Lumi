// 12/24 lane B p4: season day tools (동지 porridge, 정월대보름 moon) and the sound/vibration setting,
// both behind flags that are off (approved page drafts/2026-12-24-p4-season-sound.html).
// Reversed after 0565 and before 0563 and every older ledger, so their digests stay unchanged.
// Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { beforeToneYut } from './0565-tone-yut.mjs';

export const seasonSoundHash = source => createHash('sha256').update(source).digest('hex');
export const seasonSoundLayer = JSON.parse(readFileSync(new URL('./fixtures/0564-season-sound.json', import.meta.url), 'utf8'));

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

export function beforeSeasonSound(file, source) {
  source = beforeToneYut(file, source); // 0565 (newer layer) is reversed first.
  const row = seasonSoundLayer.rows[file];
  if (!row) return source;
  if (typeof source !== 'string') {
    if (!file.endsWith('.json')) return source;
    const current = beforeToneYut(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));
    if (seasonSoundHash(current) !== row.after) return source;
    return reverseTree(source, JSON.parse(current), JSON.parse(beforeSeasonSound(file, current)));
  }
  let text = source.replaceAll('\r\n', '\n');
  if (seasonSoundHash(text) === row.before) return source;
  for (const [now, old] of row.reverse) {
    // Each registered block has to be found exactly once; otherwise the source is left as it is.
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
