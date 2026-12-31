// 2027-01-01 (Kenny) the vn screens are the new ones: feature flags in locale/vn/config.json only.
// Newest layer, reversed before 0600. Exact registered block with its exact count; no new digests.
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

export const vnScreensLayer = JSON.parse(readFileSync(new URL('./fixtures/0601-vn-screens.json', import.meta.url), 'utf8'));

const [nowFlags, oldFlags] = vnScreensLayer.rows['locale/vn/config.json'].reverse[0].slice(0, 2).map((block) => JSON.parse(`{${block}}`));
/** The vn flags as they were before 0601, for tests of the old screens (value of localStorage 'lumi:flagOverrides'). */
export const OLD_VN_FLAGS = Object.freeze(Object.fromEntries(
  Object.keys(nowFlags).filter((key) => nowFlags[key] !== oldFlags[key]).map((key) => [key, false])));

export function beforeVnScreens(file, source) {
  const row = vnScreensLayer.rows[file];
  if (!row) return source;
  if (typeof source !== 'string') {
    // Older tests read the config as an object: restore the features only when every registered flag is there.
    if (!source?.features) return source;
    if (Object.entries(nowFlags).some(([key, value]) => !isDeepStrictEqual(source.features[key], value))) return source;
    const result = structuredClone(source);
    for (const key of Object.keys(nowFlags)) if (key in oldFlags) result.features[key] = oldFlags[key]; else delete result.features[key];
    return result;
  }
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old, count] of row.reverse) {
    // A block found any other number of times leaves the source as it is.
    if (text.split(now).length !== count + 1) return source;
    text = text.replaceAll(now, () => old);
  }
  return text;
}
