// 12/23 15:03 restore of the approved mock-home screens (die line, chart title, filled result, age note on
// the form). Reversed before 0548 and every older ledger, so their digests stay unchanged.
// Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeBirthlessForm } from './0550-birthless-form.mjs';
import { beforeZodiacCircle } from './0551-zodiac-circle.mjs';
import { beforeMerge1223 } from './0552-merge-1223.mjs';
import { beforeLate1223 } from './0553-late-1223.mjs';

export const mockRestoreHash = source => createHash('sha256').update(source).digest('hex');
export const mockRestore = JSON.parse(readFileSync(new URL('./fixtures/0549-mock-restore.json', import.meta.url), 'utf8'));

export function beforeMockRestore(file, source) {
  source = beforeLate1223(file, source); // 0553 (newest layer) is reversed first.
  source = beforeZodiacCircle(file, source); // then 0551.
  source = beforeMerge1223(file, source); // 0552 is reversed next.
  source = beforeBirthlessForm(file, source); // then 0550.
  const row = mockRestore.rows[file];
  if (!row || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  if (mockRestoreHash(text) === row.before) return source;
  // Each registered block has to be found exactly once; otherwise the source is left untouched.
  for (const [now, old] of row.reverse) {
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
