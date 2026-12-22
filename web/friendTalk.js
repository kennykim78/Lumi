// Presentation only: answers never change the supplied judgment, cards or existing seeds.
import { pairScore } from '../engine/relation-judgment.js';
import { toBand } from '../engine/score.js';
import { hashSeed, rng } from '../engine/seed.js';

export const FRIEND_KINDS = Object.freeze(['often', 'longtime', 'new']);
export const TALK_LEVELS = Object.freeze([0, 1, 2, 3, 4]);
export const GUESS = Object.freeze(['yes', 'no', 'unsure']);
const STEPS = ['kind', 'talk', 'guess', 'dice', 'keep', 'result'];
const DIRECTION_BANDS = ['good', 'smooth', 'neutral', 'caution', 'hard'];
const MEANING_BANDS = { good: 'good', smooth: 'good', neutral: 'mid', mid: 'mid', caution: 'caution', hard: 'caution' };

const PACK_KEYS = [
  ...['kind', 'talk', 'guess', 'dice', 'keep'].map(step => `question.${step}`),
  ...FRIEND_KINDS.flatMap(kind => ['label', 'sub', 'echo', 'face1'].map(key => `kind.${kind}.${key}`)),
  ...TALK_LEVELS.flatMap(level => ['label', 'reply'].map(key => `talk.${level}.${key}`)),
  ...GUESS.map(value => `guessReply.${value}`),
  ...[...DIRECTION_BANDS, 'unknown'].map(band => `guess.${band}`),
  ...[1, 2, 3, 4, 5].map(face => `face.${face}`),
  ...['natal', 'directional', 'unknown'].map(axis => `faceWhy.${axis}`),
  ...['lead', 'even', 'follow', 'unknown'].map(level => `talkLine.${level}`),
  ...['good', 'mid', 'caution', 'unknown'].map(band => `meaning.${band}`),
  'opening', 'openingPlain', 'resultIntro', 'keptMine', 'head.aToB', 'head.bToA',
  'scoreNote', 'scoreUnknown', 'disagree', 'msg.0', 'msg.1', 'msg.2', 'msgPlain.0', 'msgPlain.1', 'msgPlain.2', 'nudge',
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
  const band = paired?.relation?.directional?.bToA?.band;
  return {
    meaning: `meaning.${MEANING_BANDS[score.band] || 'unknown'}`,
    guess: `guess.${DIRECTION_BANDS.includes(band) ? band : 'unknown'}`,
    guessReply: state.guess ? `guessReply.${state.guess}` : null,
    talkLine: `talkLine.${state.talk === null ? 'unknown' : state.talk < 2 ? 'lead' : state.talk > 2 ? 'follow' : 'even'}`,
    faceWhy: `faceWhy.${axis}`,
    // "Me to friend" first unless the friend talks more. A guess the visitor rejects goes last.
    order: state.guess !== 'no' && state.talk > 2 ? ['bToA', 'aToB'] : ['aToB', 'bToA'],
  };
}

export function diceFaces(kind, paired) {
  return [`kind.${FRIEND_KINDS.includes(kind) ? kind : 'often'}.face1`, ...[1, 2, 3, 4, 5].map(i => `face.${i}`)];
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
  };
  if (state.step === 'keep' && !dice) state.step = 'dice';
  return state;
}
