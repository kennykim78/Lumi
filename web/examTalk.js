// Exam chat rules: which pack sentences to show. Answers never change the supplied daily numbers.
// No DOM, no text.
import { toBand } from '../engine/score.js';
import { hashSeed, rng } from '../engine/seed.js';
import { dayIndex } from '../engine/element.js';
import { WEEK, dayWording, withWordings } from './friendTalk.js';

export const KINDS = Object.freeze(['memo', 'solve', 'write']);
export const DAYS = Object.freeze(['today', 'tomorrow', 'week', 'later']);
export const SIZES = Object.freeze([1, 2, 3, 4, 5]);
export const FACES = Object.freeze([0, 1, 2, 3, 4, 5]);
// A pick is a face (0 to 5), plus 6 when the second way of doing it is shown.
export const PICKS = Object.freeze(Array.from({ length: FACES.length * 2 }, (_, i) => i));
export const faceOf = pick => pick % FACES.length;
export const howKey = (kind, pick) => `face.${kind}.${faceOf(pick)}.${pick < FACES.length ? 'how' : 'how2'}`;
// Kenny 12/24, approved-mocks/2026-12-24-p5-group-parts.html part 5: one tag per pencil face, `<kind>.<face>`.
export const FACE_TAGS = Object.freeze(Object.fromEntries(Object.entries({
  memo: 'start keep keep less check check',
  solve: 'start check check keep keep check',
  write: 'start start start check keep less',
}).flatMap(([kind, tags]) => tags.split(' ').map((tag, face) => [`${kind}.${face}`, tag]))));
export const BANDS = Object.freeze(['good', 'mid', 'caution']);
const SLOT_WORD = Object.freeze({ morning: 'am', afternoon: 'pm', evening: 'eve', night: 'night' });
const SETS = ['a', 'b'];
const SIZE_WORDS = ['big', 'mid', 'small'];

const VARIED = [
  ...['today', 'near', 'far', 'care'].map(value => `answer.${value}`), 'best.low', 'rest.today', 'rest.other',
  ...SIZE_WORDS.map(size => `word.${size}`), 'todo.today', 'todo.tomorrow', 'todo.later',
];
const PACK_KEYS = [
  'title', 'tag', 'asked', 'skipReply', 'again.worry',
  ...BANDS.map(band => `opening.${band}`),
  ...SETS.flatMap(set => [...['kind', 'day', 'size'].map(step => `set.${set}.question.${step}`),
    ...KINDS.flatMap(kind => ['label', 'sub', 'reply'].map(part => `set.${set}.kind.${kind}.${part}`)),
    ...DAYS.map(day => `set.${set}.day.${day}.reply`), ...SIZE_WORDS.map(size => `set.${set}.size.${size}.reply`)]),
  ...DAYS.flatMap(day => [`day.${day}.label`, `day.${day}.said`, `why.${day}`]),
  ...SIZES.map(size => `size.${size}`), 'size.ok',
  'tool.question', 'tool.hint', 'tool.left', 'tool.right', 'tool.rollingLeft', 'tool.rollingRight', 'tool.stopped', 'tool.skip',
  ...KINDS.flatMap(kind => FACES.flatMap(face => [`face.${kind}.${face}.name`, `face.${kind}.${face}.how`, `face.${kind}.${face}.how2`])),
  'faceLead', 'answer.today', 'answer.near', 'answer.far', 'answer.care',
  ...['am', 'pm', 'eve', 'night', 'low'].map(value => `best.${value}`),
  'rest.today', 'rest.other', ...SIZE_WORDS.map(size => `word.${size}`),
  'todo.today', 'todo.tomorrow', 'todo.later', 'slot.am', 'slot.pm', 'slot.eve', 'slot.night', 'slot.score',
  'head.answer', 'head.use', 'head.why', 'head.word', 'head.todo', 'scoreSeed', 'fixed', 'help.worry',
  ...[1, 2, 3].flatMap(step => [`prep.${step}.title`, `prep.${step}.text`]),
  ...withWordings(VARIED, WEEK),
];
/** The pack key to show on that day: advice has seven wordings, facts and labels have one. */
export const examKey = (key, when) => VARIED.includes(key) ? dayWording(key, when, WEEK) : key;
export const examPackReady = pack => !!pack && PACK_KEYS.every(key => typeof pack[key] === 'string' && pack[key].trim());

/** The two question sets take turns by day. */
export const examSet = when => SETS[Math.abs(dayIndex(when)) % SETS.length];

/**
 * The pencil pick of the day for a roll to the left (-1) or right (1). The starting place moves on by one
 * each day from a place set by the birth. Left takes the first pick from there that was not among
 * `recent` (the picks of the last six days); right takes the next such pick on another side of the pencil.
 */
export function examFace(birth, when, direction = -1, recent = []) {
  const start = Math.floor(rng(hashSeed(`examFace:${birth}`))() * PICKS.length);
  const today = (((dayIndex(when) + start) % PICKS.length) + PICKS.length) % PICKS.length;
  const open = PICKS.map(step => (today + step) % PICKS.length).filter(pick => !recent.includes(pick));
  const left = open[0] ?? today;
  return direction < 0 ? left : open.find(pick => faceOf(pick) !== faceOf(left)) ?? left;
}

export const sizeWord = size => size > 3 ? 'big' : size < 3 ? 'small' : 'mid';

/**
 * Keys for the result. `daily` is the generateDaily() result of the same day as the today screen;
 * every "good time" or "good day" line follows its numbers.
 */
export function examModel(answers = {}, daily) {
  const day = DAYS.includes(answers.day) ? answers.day : null;
  const near = day === 'today' || day === 'tomorrow';
  const overall = daily?.scores?.overall;
  const band = Number.isFinite(overall) ? toBand(overall) : null;
  const rows = (daily?.timeline || []).filter(row => SLOT_WORD[row.slot] && Number.isFinite(row.score));
  const top = rows.length ? rows.reduce((a, b) => b.score > a.score ? b : a) : null;
  return {
    kind: KINDS.includes(answers.kind) ? answers.kind : KINDS[0],
    opening: band ? `opening.${band}` : null,
    answer: day === 'today' ? 'answer.today' : near ? 'answer.near' : band === 'good' || band === 'mid' ? 'answer.far' : 'answer.care',
    why: day ? `why.${day}` : null,
    bars: rows.map(row => ({ slot: SLOT_WORD[row.slot], score: row.score, best: row === top })),
    best: top ? (toBand(top.score) === 'caution' ? 'best.low' : `best.${SLOT_WORD[top.slot]}`) : null,
    rest: day === 'today' ? 'rest.today' : 'rest.other',
    word: SIZES.includes(answers.size) ? `word.${sizeWord(answers.size)}` : null,
    todo: near ? `todo.${day}` : 'todo.later',
    // The only case the approved mock draws: its three study steps belong to it alone.
    drawn: answers.kind === 'memo' && day === 'tomorrow',
  };
}
