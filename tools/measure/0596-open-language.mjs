// Open languages (plan 12/30): 53 missing vi UI keys and two overflow fixes for ja/ru/zh-Hans/vi.
// Newest layer, reversed inside 0578 before 0595. Exact keys and blocks only; no new or replaced digests.
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

export const openLanguageAdded = JSON.parse(readFileSync(new URL('./fixtures/0596-open-language.json', import.meta.url), 'utf8')).added;

const CSS = [
  [`
/* Japanese and Chinese have no spaces between words; keep-all would push sentences off the screen. */
html:lang(ja) body,
html:lang(zh) body {
  word-break: normal;
}
`, ''],
];

const CHARTS = [
  [`  // Rough width in ems: full-width scripts 1, others about half.
  const ems = s => Array.from(String(s || '')).reduce((a, c) => a + (c.codePointAt(0) >= 0x2E80 ? 1 : 0.52), 0);
`, ''],
  [`      > tagSpace - Math.min(Array.from(String(it.label || '').normalize('NFC')).length, 6) * 14)
    // Korean keeps the rule above. Other scripts also stack when label and tag cannot share the rail.
    || (!list.some(it => /\\p{Script=Hangul}/u.test(it?.label))
      && list.some(it => ems(it?.label) * 14 + ems(it?.keyLabel) * 11 > tagSpace - 10));
`, `      > tagSpace - Math.min(Array.from(String(it.label || '').normalize('NFC')).length, 6) * 14);
`],
  [`    // A label longer than the stacked line is narrowed to fit (long non-Korean sentences).
    const room = W - labX - 4;
    const fit = stacked && !/\\p{Script=Hangul}/u.test(label) && ems(label) * 14 > room
      ? ' textLength="' + room + '" lengthAdjust="spacingAndGlyphs"' : '';
`, ''],
  [`      + \`fill="var(--color-text)"\${fit}>\${esc(label)}\${stacked ? '' : foot}</text>\`;
`, `      + \`fill="var(--color-text)">\${esc(label)}\${stacked ? '' : foot}</text>\`;
`],
];

// The Korean-only exception lists in three tests are empty once vi has the words.
const RESUMED = `// Vietnamese resumed with the open-language plan (12/30): no waiting room word falls back to Korean.
const KO_ONLY = [];
`;
const koOnly = key => [[RESUMED, `// Approved waiting room words (mock-group frames 167/168) are Korean only: Vietnam paused (Kenny 12/22).
// Exact keys, shown through the ko fallback; remove them on resume.
const KO_ONLY = ['${key}'];
`]];

export const OPEN_LANGUAGE_BLOCKS = Object.freeze({
  'web/joinWaitingI18n.test.js': koOnly('party.seatWaiting'),
  'web/rc39B4.test.js': koOnly('party.seatWaiting'),
  'web/rc39RoomState.test.js': koOnly('join.tauntLine'),
  'public/assets/base.css': CSS,
  'web/ui/charts.js': CHARTS,
});

export const OPEN_LANGUAGE_DICT = 'i18n/vi.json';

// Removes the added keys, only those that still hold exactly the registered value.
function dropKeys(value) {
  const copy = structuredClone(value);
  for (const [path, added] of openLanguageAdded) {
    const parent = path.slice(0, -1).reduce((node, key) => node?.[key], copy);
    const key = path.at(-1);
    if (parent && isDeepStrictEqual(parent[key], added)) delete parent[key];
  }
  return copy;
}

export function beforeOpenLanguage(file, source) {
  if (file === OPEN_LANGUAGE_DICT) {
    if (source && typeof source === 'object') return dropKeys(source);
    if (typeof source !== 'string') return source;
    const text = source.replaceAll('\r\n', '\n');
    let value;
    try { value = JSON.parse(text); } catch { return source; }
    // Only the canonical serialization goes back; any other form is left as it is.
    if (JSON.stringify(value, null, 2) + '\n' !== text) return source;
    const before = JSON.stringify(dropKeys(value), null, 2) + '\n';
    return before === text ? source : before;
  }
  const pairs = OPEN_LANGUAGE_BLOCKS[file];
  if (!pairs || typeof source !== 'string') return source;
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old] of pairs) {
    // A block found any other number of times leaves the source as it is.
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
