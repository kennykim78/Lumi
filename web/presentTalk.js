// Presentation chat rules: which pack sentences to show. Answers never change the supplied daily
// numbers. No DOM, no text.
import { toBand } from '../engine/score.js';
import { hashSeed, rng } from '../engine/seed.js';
import { dayIndex } from '../engine/element.js';
import { WEEK, dayWording, withWordings } from './friendTalk.js';

export const WHO = Object.freeze(['boss', 'team', 'guest']);
export const WORRIES = Object.freeze(['stuck', 'ask', 'clock']);
export const WHEN = Object.freeze(['soon', 'am', 'pm', 'eve']);
export const READY = Object.freeze(['yes', 'no', 'unsure']);
export const SLIPS = Object.freeze(Array.from({ length: 21 }, (_, i) => i + 1));
// Kenny 12/24, approved-mocks/2026-12-24-p5-group-parts.html part 5: one tag per slip, as the table.
export const SLIP_TAGS = Object.freeze(Object.fromEntries(
  'start less check keep start keep start check start less less less keep check start start check keep less check keep'
    .split(' ').map((tag, i) => [i + 1, tag])));
export const BANDS = Object.freeze(['good', 'mid', 'caution']);
const SLOT_WORD = Object.freeze({ morning: 'am', afternoon: 'pm', evening: 'eve', night: 'night' });
const SETS = ['a', 'b'];
const STEPS = Object.freeze({ who: WHO, worry: WORRIES, when: WHEN, ready: READY });

const VARIED = [
  ...[...WHEN, 'unknown', 'care'].map(value => `answer.${value}`), 'best.low', ...['am', 'eve', 'soon'].map(value => `reason.${value}`),
  'rest.other', 'rest.ready', ...WORRIES.flatMap(worry => ['close', ...WHO].map(part => `word.${worry}.${part}`)), 'todo.soon', 'todo.later',
];
const PACK_KEYS = [
  'title', 'tag', 'asked', 'skipReply', 'again.worry',
  ...BANDS.map(band => `opening.${band}`),
  ...SETS.flatMap(set => Object.entries(STEPS).flatMap(([step, values]) => [`set.${set}.question.${step}`,
    ...values.flatMap(value => [`set.${set}.${step}.${value}.reply`, ...(step === 'who' || step === 'worry' ? [`set.${set}.${step}.${value}.label`] : [])])])),
  ...WHEN.map(value => `when.${value}.label`), ...READY.map(value => `guess.${value}`),
  'tool.question', 'tool.jar', 'tool.shakeAria', 'tool.shake.0', 'tool.shake.1', 'tool.shake.2', 'tool.shake.3',
  'tool.pick', 'tool.stick', 'tool.draw', 'tool.open', 'tool.skip', 'tool.paper', 'tool.art',
  ...SLIPS.flatMap(n => ['text', 'use', 'quick'].map(part => `slip.${n}.${part}`)),
  'slipLead', ...[...WHEN, 'unknown', 'care'].map(value => `answer.${value}`), ...WHEN.map(value => `why.${value}`),
  ...['am', 'pm', 'eve', 'night', 'low'].map(value => `best.${value}`), ...['am', 'eve', 'soon'].map(value => `reason.${value}`),
  'rest.other', 'rest.ready', 'slot.am', 'slot.pm', 'slot.eve', 'slot.night', 'slot.score',
  ...WORRIES.flatMap(worry => ['lead', 'close', ...WHO].map(part => `word.${worry}.${part}`)),
  'head.answer', 'head.why', 'head.word', 'head.use', 'head.todo', 'todo.soon', 'todo.later', 'scoreSeed', 'fixed',
  ...withWordings(VARIED, WEEK),
];
/** The pack key to show on that day: advice has seven wordings, facts and labels have one. */
export const presentKey = (key, when) => VARIED.includes(key) ? dayWording(key, when, WEEK) : key;
export const presentPackReady = pack => !!pack && PACK_KEYS.every(key => typeof pack[key] === 'string' && pack[key].trim());

/** The two question sets take turns by day. */
export const presentSet = when => SETS[Math.abs(dayIndex(when)) % SETS.length];

/**
 * The three sticks that rise from the jar. Each birth has its own order of all slips, and the days
 * walk through it three at a time, so neighbouring days share no slip.
 */
export function daySticks(birth, when) {
  const next = rng(hashSeed(`presentSticks:${birth}`)), left = [...SLIPS];
  const order = SLIPS.map(() => left.splice(Math.floor(next() * left.length), 1)[0]);
  const days = SLIPS.length / 3, start = ((dayIndex(when) % days) + days) % days * 3;
  return order.slice(start, start + 3).sort((a, b) => a - b);
}

/** Used only when the visitor asks for the result without shaking: one of the sticks of that day. */
export function autoSlip(birth, when) {
  return daySticks(birth, when)[Math.floor(rng(hashSeed(`presentSlip:${birth}:${when}`))() * 3)];
}

/**
 * Keys for the result. `daily` is the generateDaily() result of the same day as the today screen;
 * every "good time" line follows its numbers. Without a timeline no such line is shown.
 */
export function presentModel(answers = {}, daily) {
  const when = WHEN.includes(answers.when) ? answers.when : null;
  const worry = WORRIES.includes(answers.worry) ? answers.worry : null;
  const who = WHO.includes(answers.who) ? answers.who : null;
  const overall = daily?.scores?.overall;
  const band = Number.isFinite(overall) ? toBand(overall) : null;
  const rows = (daily?.timeline || []).filter(row => SLOT_WORD[row.slot] && Number.isFinite(row.score));
  const top = rows.length ? rows.reduce((a, b) => b.score > a.score ? b : a) : null;
  return {
    opening: band ? `opening.${band}` : null,
    answer: band === 'caution' ? 'answer.care' : `answer.${when || 'unknown'}`,
    why: when ? `why.${when}` : null,
    bars: rows.map(row => ({ slot: SLOT_WORD[row.slot], score: row.score, best: row === top })),
    best: top ? (toBand(top.score) === 'caution' ? 'best.low' : `best.${SLOT_WORD[top.slot]}`) : null,
    reason: ['am', 'eve', 'soon'].includes(when) ? `reason.${when}` : null,
    rest: answers.ready === 'yes' ? 'rest.ready' : 'rest.other',
    word: worry ? [`word.${worry}.lead`, ...(who ? [`word.${worry}.${who}`] : []), `word.${worry}.close`] : null,
    use: when === 'soon' ? 'quick' : 'use',
    todo: when === 'soon' ? 'todo.soon' : 'todo.later',
  };
}
