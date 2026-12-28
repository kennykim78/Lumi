// 12/28 a296c031: the judged list case (S10) and two owner names in the silent-read test.
// Reversed inside 0578, before every older ledger. Exact registered blocks only; no new or replaced digests.
import { readFileSync } from 'node:fs';

export const silentJudgedLayer = JSON.parse(readFileSync(new URL('./fixtures/0582-silent-judged.json', import.meta.url), 'utf8'));

export function beforeSilentJudged(file, source) {
  const row = silentJudgedLayer.rows[file];
  if (!row || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old] of row.reverse) {
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
