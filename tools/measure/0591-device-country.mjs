// Plan 12/30 step 5: language is not country; zh-Hans is sent as zh. Newest layer, reversed inside 0578 before 0590.
// Exact registered blocks only; no new or replaced digests.
import { readFileSync } from 'node:fs';

export const deviceCountryLayer = JSON.parse(readFileSync(new URL('./fixtures/0591-device-country.json', import.meta.url), 'utf8'));

export function beforeDeviceCountry(file, source) {
  const row = deviceCountryLayer.rows[file];
  if (!row || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old] of row.reverse) {
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
