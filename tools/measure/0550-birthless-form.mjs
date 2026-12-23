// 12/23 16:08 birthless result chart and later birth form as the frozen page. Reversed before 0549 and
// every older ledger, so their digests stay unchanged. Exact registered blocks only. No screen check.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const birthlessFormHash = source => createHash('sha256').update(source).digest('hex');
export const birthlessForm = JSON.parse(readFileSync(new URL('./fixtures/0550-birthless-form.json', import.meta.url), 'utf8'));

export function beforeBirthlessForm(file, source) {
  const row = birthlessForm.rows[file];
  if (!row || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  if (birthlessFormHash(text) === row.before) return source;
  // Each registered block has to be found exactly once; otherwise the source is left untouched.
  for (const [now, old] of row.reverse) {
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
