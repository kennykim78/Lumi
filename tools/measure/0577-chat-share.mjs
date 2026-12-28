// The share button back on chat results (Kenny 12/28): existing button at the bottom, first sentence only.
// Newest layer: reversed inside 0576, before every older ledger, so their digests stay unchanged.
// Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeYutRelease } from './0578-yut-release.mjs';
import { beforePreloadBaseline } from './0581-preload-yut-baseline.mjs';

export const chatShareHash = source => createHash('sha256').update(source).digest('hex');
export const chatShareLayer = JSON.parse(readFileSync(new URL('./fixtures/0577-chat-share.json', import.meta.url), 'utf8'));

export function beforeChatShare(file, source) {
  source = beforeYutRelease(file, source);
  source = beforePreloadBaseline(file, source); // 0581: preload line, parsed baseline keys, seat ring.
  const row = chatShareLayer.rows[file];
  if (!row || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  if (chatShareHash(text) === row.before) return source;
  for (const [now, old] of row.reverse) {
    // Each registered block has to be found exactly once; otherwise the source is left as it is.
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
