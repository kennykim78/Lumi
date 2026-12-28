// 12/28 CI static checks: chat share sentence parser moved out of the screen; two move promise assertions.
// Exact reversal only, before 0579; no new or replaced source digests.
import { readFileSync } from 'node:fs';

export const ciStaticLayer = JSON.parse(readFileSync(new URL('./fixtures/0583-ci-static.json', import.meta.url), 'utf8'));

export function beforeCiStatic(file, source) {
  const row = ciStaticLayer.rows[file];
  if (!row || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old] of row.reverse) {
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
