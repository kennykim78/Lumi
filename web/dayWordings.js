// The day picks one wording of a sentence out of several (Kenny 12/25 item 3, page 2026-12-25_repeat7-wordings).
// content/ko/_talk/wordings.json lists, per sentence, the wordings already in the app first and the new ones
// after them. Consecutive days walk through the list in order, so n wordings give n days without a repeat.
// The pack keeps its base sentences; a pack that does not hold a listed sentence (another locale) is returned as it is.
import { dayIndex } from '../engine/element.js';

/** Which `groups` of the wordings file each work chat reads. */
export const WORDING_GROUPS = Object.freeze({
  v2DecideTalk: ['decide'],
  v2FocusTalk: ['focus'],
  v2CollabTalk: ['collab'],
  v2ClassTalk: ['class', 'school'],
  v2ProjectTalk: ['project', 'school'],
  v2SchoolmateTalk: ['schoolmate', 'school'],
  coworker: ['coworker'],
  today: ['today', 'todayLeaf'],
});

/** Index of the wording of `row` on `when`; the list order is the order of days. */
export const wordingIndex = (row, when) => {
  const n = row.s.length;
  return ((dayIndex(when) % n) + n) % n;
};

/** Start offsets of `sentence` inside `text` where it stands as a whole sentence. */
export function sentenceStarts(text, sentence) {
  const found = [];
  for (let from = text.indexOf(sentence); from >= 0; from = text.indexOf(sentence, from + 1)) {
    const before = text.slice(0, from);
    const after = text.slice(from + sentence.length);
    // Japanese and Chinese full stops end a sentence with no space after them.
    if ((from === 0 || /[.?!」”]\s+$|[。！？]$/.test(before))
      && (after === '' || /^\s/.test(after) || /[。！？]$/.test(sentence))) found.push(from);
  }
  return found;
}

const FAMILY = /^(.*?)(?:\.w(\d+))?$/;

/**
 * Returns a pack where each listed sentence reads as the wording of the day. A row that already had
 * several wordings in the pack (`e` of them: the key, then `.w2`, `.w3`) applies only to that key family.
 * @param {Record<string, unknown>} pack
 * @param {string} when YYYY-MM-DD
 * @param {Array<{e:number,s:string[]}>} rows
 */
export function withDayWordings(pack, when, allRows) {
  if (!pack || !allRows?.length) return pack;
  const rows = allRows.filter(row => !row.key);
  pack = withDayLeaves(pack, when, allRows.filter(row => row.key));
  if (!rows.length) return pack;
  const entries = Object.entries(pack).filter(([, value]) => typeof value === 'string');
  const out = { ...pack };
  const whole = (row, base) => Array.from({ length: row.e }, (_, i) => i ? `${base}.w${i + 1}` : base)
    .every((member, i) => typeof pack[member] === 'string' && sentenceStarts(pack[member], row.s[i]).length > 0);
  for (const [key, text] of entries) {
    const [, base, number] = FAMILY.exec(key);
    const slot = number ? Number(number) - 1 : 0;
    const spots = [];
    for (const row of rows) {
      const own = row.e === 1 ? [row.s[0]] : slot < row.e ? [row.s[slot]] : [];
      for (const sentence of own) {
        if (row.e > 1 && !whole(row, base)) continue;
        for (const at of sentenceStarts(text, sentence)) spots.push({ at, length: sentence.length, to: row.s[wordingIndex(row, when)] });
      }
    }
    if (!spots.length) continue;
    spots.sort((a, b) => a.at - b.at || b.length - a.length);
    let result = '', cursor = 0;
    for (const spot of spots) {
      if (spot.at < cursor) continue;
      result += text.slice(cursor, spot.at) + spot.to;
      cursor = spot.at + spot.length;
    }
    out[key] = result + text.slice(cursor);
  }
  return out;
}

/**
 * Leaf rows `{key, e: 3, s}`: whole leaves. `s` holds the leaves of the pack first (key, .w2, .w3, unchanged), then
 * the new ones. The day picks one leaf and all three keys of the family carry it, so the pack's own pick of
 * key / .w2 / .w3 by day can neither show another leaf nor skip one. A family that no longer matches is left as it is.
 */
function withDayLeaves(pack, when, rows) {
  if (!rows.length) return pack;
  const out = { ...pack };
  for (const row of rows) {
    const keys = [row.key, `${row.key}.w2`, `${row.key}.w3`];
    if (!keys.every((key, i) => pack[key] === row.s[i])) continue;
    for (const key of keys) out[key] = row.s[wordingIndex(row, when)];
  }
  return out;
}

/** The rows of the given groups of a loaded wordings file; nothing when the file did not arrive. */
export const rowsOf = (table, groups) => (table ? groups.flatMap(group => (Array.isArray(table[group]) ? table[group] : [])) : []);
