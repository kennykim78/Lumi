// 12/23 17:40 Kenny: the zodiac art in the circles of the friend and blind-date results. Reversed before
// 0549 and every older ledger, so their digests stay unchanged. Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const zodiacCircleHash = source => createHash('sha256').update(source).digest('hex');
export const zodiacCircle = JSON.parse(readFileSync(new URL('./fixtures/0551-zodiac-circle.json', import.meta.url), 'utf8'));

export function beforeZodiacCircle(file, source) {
  const row = zodiacCircle.rows[file];
  if (!row || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  if (zodiacCircleHash(text) === row.before) return source;
  // Each registered block has to be found exactly once; otherwise the source is left untouched.
  for (const [now, old] of row.reverse) {
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
