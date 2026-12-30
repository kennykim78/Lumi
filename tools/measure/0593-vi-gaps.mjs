// Plan 12/30 step 2: the Korean-only keys of the vi today talk are filled, and the two vi early returns
// of web/v2Pack.js are gone. Newest layer, reversed inside 0578 before 0592. No digests.
import { readFileSync } from 'node:fs';
import { dropAdded } from './0571-music.mjs';

/** The lines appended to the pack: right after `after`, exactly `count` one-string lines. */
export const VI_TALK = Object.freeze({
  file: 'content/vi/_talk/today-talk.json', after: 'pos.act',
  first: 'yut.nobirth.opening', last: 'shuffle.enough.w3', count: 163,
});
export const LOADER = Object.freeze({
  'web/v2Pack.js': [
    ["export function loadTalkCardsPack(locale) {\n  return talkPack(",
      "export function loadTalkCardsPack(locale) {\n  // No Korean stand-in in the Vietnamese chat: it runs without the card sentences.\n  if (locale === 'vi') return Promise.resolve(null);\n  return talkPack("],
    ["locale);\n  // Chart words of the result.",
      "locale);\n  if (locale === 'vi') return talk;\n  // Chart words of the result."],
  ],
  // Older layers register the parity test too: every changed block of it goes back.
  'tools/vi-content-parity.test.mjs': [
    ["// Packs with no vi file yet. Empty: every Korean pack has one.\nconst KO_ONLY = [];\nconst packs = locale => allPacks(locale).filter(name => !KO_ONLY.includes(name));\n",
      `// Vietnam paused by Kenny 12/22; remove entries on resume.
const KO_ONLY = ['_talk/couple-start.json', '_talk/exam-talk.json', '_talk/frame-talk.json', '_talk/today-cards.json', '_talk/lover-talk.json', '_talk/present-talk.json', '_talk/friend-result.json', '_talk/decide-talk.json', '_talk/focus-talk.json',
  '_talk/class-talk.json', '_talk/project-talk.json', '_talk/schoolmate-talk.json', '_talk/collab-talk.json', '_talk/coworker-talk.json',
  '_talk/school-result.json', '_talk/work-days.json', '_talk/keep.json', '_talk/today-extras.json', '_talk/p1-tools.json',
  '_talk/wordings.json'];
// Group play packs are shown in Korean only; the whole folder is Korean-only.
const packs = locale => allPacks(locale).filter(name => !KO_ONLY.includes(name) && !name.startsWith('_play/'));
`],
    [`  'scenario.json': 13,
};`, `  'scenario.json': 13,
  // Day-rotation wordings (.w2/.w3) added in ko only; vi falls back to the base key.
  // Plus 15 approved-mock lines (sizeSay, sizeEcho, sizeDay, auto, fold): vi keeps the old screen.
  // Plus 14 result chart lines (13 chart.* and why.saju), ko only; Vietnam paused 12/22.
  // Plus 8 today number and star chart lines (chart.numbers.*, chart.star.* and their titles), ko only.
  // Plus 7 to-do tag lines (todo.tag.* and the care-first chart sentences), ko only.
  '_talk/today-talk.json': 166,
};`],
    [String.raw`  /^_v2\/report\.json \.report\.r_input\.1$/,
  // Privacy sentence, legal text: Korean until legal review. Keep works in Korean only.
  /^_talk\/keep\.json \.privacy\.line$/,
];
// Play lines translated with Korean won amounts. Open: the Vietnamese wording is not decided.
// The list must match exactly: fix a line, then remove it here. Never add one.
const KNOWN_MONEY = [
  '_play/bomb.close.json .buckets.close.items[11].text',
  '_play/guess-my-mind.close.json .buckets.close.items[0].text',
  '_play/guess-my-mind.close.json .buckets.close.items[0].options[3]',
  '_play/guess-my-mind.close.json .buckets.close.items[11].options[0]',
  '_play/how-alike.close.json .buckets.close.items[0].options[0]',
  '_play/ideal-type.close.json .buckets.close-money.items[2].text',
  '_play/ideal-type.close.json .buckets.close-money.items[26].text',
  '_play/together.json .buckets.outside.items[11].text',
  '_play/together.json .buckets.next-time.items[11].text',
];
`, String.raw`  /^_v2\/report\.json \.report\.r_input\.1$/,
];
`],
    ["  const bad = [], money = [];\n", "  const bad = [];\n"],
    [`      // {won} is the number of wins in the surprise box, not money.
      if (KOREAN_MONEY.test(text.replaceAll('{won}', ''))) money.push(where);
`, "      if (KOREAN_MONEY.test(text)) bad.push('money ' + where);\n"],
    ["  assert.deepEqual(bad, []);\n  assert.deepEqual(money.sort(), [...KNOWN_MONEY].sort());\n", "  assert.deepEqual(bad, []);\n"],
  ],
});

const LINE = /^ {2}("(?:[^"\\]|\\.)*"): "(?:[^"\\]|\\.)*",?$/;

/** The pack text without the appended block; unchanged when the block is not exactly as registered. */
function withoutBlock(text) {
  const lines = text.split('\n');
  const from = lines.findIndex(line => line.startsWith(`  "${VI_TALK.after}": `)) + 1;
  const end = from + VI_TALK.count;
  if (!from || lines[end] !== '}' || lines.slice(end + 1).join('') !== '') return text;
  const keys = lines.slice(from, end).map(line => LINE.exec(line)?.[1]);
  if (keys.includes(undefined) || new Set(keys).size !== VI_TALK.count) return text;
  if (keys[0] !== `"${VI_TALK.first}"` || keys.at(-1) !== `"${VI_TALK.last}"`) return text;
  return [...lines.slice(0, from - 1), lines[from - 1].replace(/,$/, ''), ...lines.slice(end)].join('\n');
}

export function beforeViGaps(file, source) {
  if (file !== VI_TALK.file && !LOADER[file]) return source;
  if (typeof source !== 'string') { // Read as an object by older tests: only exactly registered values go back.
    if (file !== VI_TALK.file) return source;
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
    return dropAdded(source, JSON.parse(current), JSON.parse(withoutBlock(current)));
  }
  let text = source.replaceAll('\r\n', '\n');
  if (file === VI_TALK.file) return withoutBlock(text);
  for (const [now, old] of LOADER[file]) {
    // A block found any other number of times leaves the source as it is.
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
