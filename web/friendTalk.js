// Presentation only: answers never change the supplied judgment, cards or existing seeds.
import { pairScore } from '../engine/relation-judgment.js';
import { toBand } from '../engine/score.js';
import { hashSeed, rng } from '../engine/seed.js';
import { dayIndex } from '../engine/element.js';

/** A star-sign day takes turns: zodiac, then star signs (result-replan-1223.md: 24 December is a star-sign turn). */
export const starTurn = when => Math.floor((dayIndex(when) + 1) / 5) % 2 !== 0;

/** Two wordings of the same steps take turns by day. */
const SETS = ['a', 'b'];
export const friendSet = when => SETS[Math.abs(dayIndex(when)) % SETS.length];
/**
 * Advice sentences have several wordings: the key itself, then `.w2`, `.w3` and so on. The day picks
 * one, so the same answers do not bring the same advice again soon. Shared by the talk plays:
 * friend, presentation and exam have WEEK wordings, the lover chat has three.
 */
export const WEEK = 7;
const wordings = (key, count) => Array.from({ length: count }, (_, i) => i ? `${key}.w${i + 1}` : key);
export const dayWording = (key, when, count = 3) => wordings(key, count)[((dayIndex(when) % count) + count) % count];
export const withWordings = (keys, count = 3) => keys.flatMap(key => wordings(key, count));
/** Dice jobs `face.1` to `face.35`; five of them join the friend-kind job each day. */
const JOBS = Array.from({ length: 35 }, (_, i) => i + 1);

export const FRIEND_KINDS = Object.freeze(['often', 'longtime', 'new']);
const VARIED = [
  ...['good', 'mid', 'caution'].map(band => `meaning.${band}`), ...['lead', 'even', 'follow'].map(level => `talkLine.${level}`),
  ...['up', 'even', 'down'].map(step => `today.${step}`), ...['msg', 'msgPlain'].flatMap(kind => [0, 1, 2].map(i => `${kind}.${i}`)),
  ...FRIEND_KINDS.map(kind => `kind.${kind}.face1`),
];
/** The pack key to show on that day. */
export const friendKey = (key, when) => VARIED.includes(key) ? dayWording(key, when, WEEK) : key;
export const TALK_LEVELS = Object.freeze([0, 1, 2, 3, 4]);
export const GUESS = Object.freeze(['yes', 'no', 'unsure']);
const STEPS = ['kind', 'talk', 'guess', 'dice', 'keep', 'result'];
const DIRECTION_BANDS = ['good', 'smooth', 'neutral', 'caution', 'hard'];
const MEANING_BANDS = { good: 'good', smooth: 'good', neutral: 'mid', mid: 'mid', caution: 'caution', hard: 'caution' };

const PACK_KEYS = [
  'fold.more', ...['wood', 'fire', 'earth', 'metal', 'water'].map(el => `element.${el}`),
  ...['kind', 'talk', 'guess', 'dice', 'keep'].map(step => `question.${step}`),
  ...FRIEND_KINDS.flatMap(kind => ['label', 'sub', 'echo', 'face1'].map(key => `kind.${kind}.${key}`)),
  ...TALK_LEVELS.flatMap(level => ['label', 'reply'].map(key => `talk.${level}.${key}`)),
  ...GUESS.map(value => `guessReply.${value}`),
  ...[...DIRECTION_BANDS, 'unknown'].map(band => `guess.${band}`),
  ...JOBS.map(face => `face.${face}`),
  ...['kind', 'talk', 'guess', 'dice', 'keep'].map(step => `b.question.${step}`),
  ...FRIEND_KINDS.flatMap(kind => ['label', 'sub', 'echo'].map(key => `b.kind.${kind}.${key}`)),
  ...TALK_LEVELS.flatMap(level => ['label', 'reply'].map(key => `b.talk.${level}.${key}`)),
  ...GUESS.flatMap(value => [`b.answer.${value}`, `b.guessReply.${value}`]),
  ...['natal', 'directional', 'unknown'].map(axis => `faceWhy.${axis}`),
  ...['lead', 'even', 'follow', 'unknown'].map(level => `talkLine.${level}`),
  ...['good', 'mid', 'caution', 'unknown'].map(band => `meaning.${band}`),
  'opening', 'openingPlain', 'resultIntro', 'keptMine', 'head.aToB', 'head.bToA',
  'scoreNote', 'scoreUnknown', 'disagree', 'msg.0', 'msg.1', 'msg.2', 'msgPlain.0', 'msgPlain.1', 'msgPlain.2', 'nudge',
  'title', 'end.me', 'end.even', 'end.friend', 'head.today', 'today.up', 'today.even', 'today.down', 'messagesNote', 'again',
  ...withWordings(VARIED, WEEK),
];
export function friendPackReady(pack) {
  return !!pack && PACK_KEYS.every(key => typeof pack[key] === 'string' && pack[key].trim());
}

export function friendScore(paired) {
  const score = paired?.relation ? pairScore(paired.relation) : null;
  const value = Number.isFinite(score?.value) ? Math.max(0, Math.min(100, Math.round(score.value))) : null;
  const directions = Object.values(paired?.relation?.directional || {}).filter(Boolean);
  const weaker = directions.reduce((a, b) => !a || b.value < a.value ? b : a, null);
  return { value, band: value === null ? (DIRECTION_BANDS.includes(weaker?.band) ? weaker.band : null) : toBand(value) };
}

export function friendRules(answers = {}, paired) {
  const state = restoreFriend(answers);
  const score = friendScore(paired);
  const why = paired?.relation ? pairScore(paired.relation)?.why : null;
  const axis = why ? (why.natalFill >= why.directionalSum ? 'natal' : 'directional') : 'unknown';
  const band = paired?.relation?.directional?.aToB?.band;
  // Today against the usual day, already judged by the engine. At the end of the scale it cannot move.
  const flow = paired?.relation?.flowStep;
  const today = !flow ? null : flow.to === flow.from ? 'even' : flow.step > 0 ? 'up' : 'down';
  return {
    today: today && `today.${today}`,
    meaning: `meaning.${MEANING_BANDS[score.band] || 'unknown'}`,
    guess: `guess.${DIRECTION_BANDS.includes(band) ? band : 'unknown'}`,
    guessReply: state.guess ? `guessReply.${state.guess}` : null,
    talkLine: `talkLine.${state.talk === null ? 'unknown' : state.talk < 2 ? 'lead' : state.talk > 2 ? 'follow' : 'even'}`,
    faceWhy: `faceWhy.${axis}`,
    // aToB = what the friend gives me, bToA = what I give (engine/relation-judgment.js). "Me to friend"
    // first unless the friend talks more. A guess the visitor rejects goes last.
    order: state.guess !== 'no' && state.talk > 2 ? ['aToB', 'bToA'] : ['bToA', 'aToB'],
  };
}

/**
 * `daily` = { pairId, when }. Each pair has its own order of all jobs and the days walk through it
 * five at a time, so no `face` job comes back within seven days.
 * Without `daily`: the six jobs a record saved before the rotation showed.
 */
export function diceFaces(kind, paired, daily) {
  const jobs = [...JOBS];
  let start = 0;
  if (daily) {
    const random = rng(hashSeed(`friendJobs:${daily.pairId}`));
    for (let i = jobs.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [jobs[i], jobs[j]] = [jobs[j], jobs[i]];
    }
    const days = jobs.length / 5;
    start = ((dayIndex(daily.when) % days) + days) % days * 5;
  }
  const first = `kind.${FRIEND_KINDS.includes(kind) ? kind : 'often'}.face1`;
  return [daily ? friendKey(first, daily.when) : first, ...jobs.slice(start, start + 5).map(i => `face.${i}`)];
}

export function throwDice(pairId, when) {
  const random = rng(hashSeed(`friendDice:${pairId}:${when}`));
  return [Math.floor(random() * 6), Math.floor(random() * 6)];
}

export function restoreFriend(saved) {
  const s = saved && typeof saved === 'object' ? saved : {};
  const dice = Array.isArray(s.dice) && s.dice.length === 2 && s.dice.every(n => Number.isInteger(n) && n >= 0 && n < 6) ? [...s.dice] : null;
  const state = {
    step: STEPS.includes(s.step) ? s.step : 'kind',
    kind: FRIEND_KINDS.includes(s.kind) ? s.kind : null,
    talk: TALK_LEVELS.includes(s.talk) ? s.talk : null,
    guess: GUESS.includes(s.guess) ? s.guess : null,
    dice, keep: dice && [0, 1].includes(s.keep) ? s.keep : null,
    msg: [0, 1, 2].includes(s.msg) ? s.msg : null,
    // Where the chat was left for the result: "see now", or a skip on a dice step.
    ...(['now', 'dice', 'keep'].includes(s.left) ? { left: s.left } : {}),
    // Wording set of this conversation. Absent in a record saved before the rotation.
    ...(SETS.includes(s.set) ? { set: s.set } : {}),
  };
  if (state.step === 'keep' && !dice) state.step = 'dice';
  return state;
}
