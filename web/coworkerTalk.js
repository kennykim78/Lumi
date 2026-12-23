// Work person chat rules (stage 6, mock 2026-12-23 22:03): the relation, how differently the two work,
// and one knot on each thread. The answers never change a score or a seed. No DOM, no text.
export const RELS = Object.freeze(['boss', 'peer', 'junior']);
export const KNOTS = Object.freeze(['work', 'talk', 'time']);
export const DIFF = Object.freeze({ min: 1, max: 5, initial: 3 });
/** Tool values: my knot, then their knot. */
export const TIES = Object.freeze(KNOTS.flatMap(mine => KNOTS.map(yours => `${mine}-${yours}`)));
/** The drawn "do it for me" button ties the first knot of mine to the second of theirs. */
export const AUTO_TIE = 'work-talk';
/** Which of the three drawn replies answers a level. */
export const diffBand = level => level < 3 ? 'same' : level === 3 ? 'half' : 'far';

const PACK_KEYS = [
  'title', 'tag', 'asked', 'question.rel', 'question.diff', 'again.diff', 'diff.ok',
  ...RELS.flatMap(value => ['label', 'say', 'reply'].map(part => `rel.${value}.${part}`)),
  ...[1, 2, 3, 4, 5].map(level => `diff.${level}`), ...[0, 1, 2].map(i => `diff.end.${i}`),
  ...['same', 'half', 'far'].map(band => `diff.reply.${band}`),
  ...KNOTS.map(knot => `tool.knot.${knot}`),
  ...['question', 'tip', 'mine', 'yours', 'knotMine', 'knotYours', 'note', 'next', 'first', 'done', 'skip'].map(key => `tool.${key}`),
];
// The result's charts speak with the friend result's approved lines, so those are read, not copied.
const CHART_KEY = /^(wheels|need|arrows|step|bars|numbers|star|join|element)\./;
/** The chart lines of the friend packs (friend-talk, friend-result). */
export const chartLines = (...packs) => Object.fromEntries(packs.flatMap(pack => Object.entries(pack || {})).filter(([key]) => CHART_KEY.test(key)));

export const coworkerPackReady = pack => !!pack && PACK_KEYS.every(key => typeof pack[key] === 'string' && pack[key].trim());
