// Background music behind v2Music (Kenny 12/26): player start calls, settings row, storage key, two copy lines.
// Newest layer: reversed before 0570 and every older ledger, so their digests stay unchanged.
// Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { beforeHomeLine } from './0572-home-line.mjs';
import { beforeSeatFaces } from './0573-seat-faces.mjs';
import { beforePushClient } from './0575-push-client.mjs';

export const musicHash = source => createHash('sha256').update(source).digest('hex');
export const musicLayer = JSON.parse(readFileSync(new URL('./fixtures/0571-music.json', import.meta.url), 'utf8'));

const isTree = value => value !== null && typeof value === 'object' && !Array.isArray(value);

// Parsed JSON: undo exactly the registered keys and values, and nothing that was edited since.
export function dropAdded(value, now, old) {
  if (!isTree(value) || !isTree(now) || !isTree(old)) return value;
  const copy = { ...value };
  for (const key of Object.keys(now)) {
    if (!(key in copy)) continue;
    if (key in old) {
      // A registered changed value (a list or a text) goes back only when it is exactly the registered one.
      const leaf = !isTree(now[key]) || !isTree(old[key]);
      copy[key] = !leaf ? dropAdded(copy[key], now[key], old[key])
        : isDeepStrictEqual(copy[key], now[key]) ? old[key] : copy[key];
    } else if (isDeepStrictEqual(copy[key], now[key])) delete copy[key];
  }
  return copy;
}

export function beforeMusic(file, source) {
  source = beforeSeatFaces(file, source); // 0573 (newest layer) comes first, also for files without a row here.
  const row = musicLayer.rows[file];
  if (!row) return source;
  source = beforeHomeLine(file, source); // 0572 (newer layer) is reversed first.
  if (typeof source !== 'string') {
    if (!file.endsWith('.json')) return source;
    const current = beforePushClient(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));
    if (musicHash(current) !== row.after) return source;
    return dropAdded(source, JSON.parse(current), JSON.parse(beforeMusic(file, current)));
  }
  let text = source.replaceAll('\r\n', '\n');
  if (musicHash(text) === row.before) return source;
  for (const [now, old] of row.reverse) {
    // Each registered block has to be found exactly once; otherwise the source is left as it is.
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
