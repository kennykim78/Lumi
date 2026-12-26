// Korean-first release (Kenny 12/26): the Settings language row is gone and the release serves Korean.
// Newest layer: reversed before 0569 and every older ledger, so their digests stay unchanged.
// Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeMusic } from './0571-music.mjs';

export const releaseKoreanHash = source => createHash('sha256').update(source).digest('hex');
export const releaseKoreanLayer = JSON.parse(readFileSync(new URL('./fixtures/0570-release-korean.json', import.meta.url), 'utf8'));

export function beforeReleaseKorean(file, source) {
  source = beforeMusic(file, source); // 0571 (newer layer) is reversed first.
  const row = releaseKoreanLayer.rows[file];
  if (!row || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  if (releaseKoreanHash(text) === row.before) return source;
  for (const [now, old] of row.reverse) {
    // Each registered block has to be found exactly once; otherwise the source is left as it is.
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
