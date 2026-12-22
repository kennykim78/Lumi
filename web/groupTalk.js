// Presentation-only rules. No randomness, persistence, requests or engine mutations.
import { topElementTally } from '../engine/aggregate.js';

export const MOODS = Object.freeze(['calm', 'easy', 'loud', 'new']);
export const GROUP_KINDS = Object.freeze(['praise', 'habit', 'odd', 'same']);
const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];
const EIGHT = Object.freeze(['0', '1', '2', '3', '4', '5', '6', '7']);
export const QUESTIONS = Object.freeze({ praise: ['calm', ...EIGHT], habit: EIGHT, odd: EIGHT, same: EIGHT });
const SENTENCES = ['open', 'count', 'pickMost', 'tie', 'raise', 'allDone', 'match', 'miss', 'sameMatch', 'sameMiss', 'soFar', 'next',
  'chooseKind', 'recommend', 'point', 'hands', 'unknown', 'groupAnswer', 'sajuAnswer', 'sajuGuess', 'votes', 'round', 'note',
  'countdown.3', 'countdown.2', 'countdown.1'];

export function kindOrder(mood) {
  const first = mood === 'new' ? 'same' : mood === 'loud' ? 'odd' : 'praise';
  return [first, ...GROUP_KINDS.filter(kind => kind !== first)].map(kind => ({ kind, recommended: kind === first }));
}

function question(pack, kind, id) {
  const key = `q.${kind}.${id}`;
  const element = pack[`${key}.element`];
  return { key, kind, text: pack[`${key}.text`], element: typeof element === 'string' ? element.split(',') : [],
    ...(kind === 'same' ? { a0: pack[`${key}.a0`], a1: pack[`${key}.a1`],
      guess: Object.fromEntries(ELEMENTS.map(e => [e, Number(pack[`${key}.guess.${e}`])])) } : {}) };
}

export function groupPackReady(pack) {
  if (!pack || typeof pack !== 'object') return false;
  const keys = [...SENTENCES, ...MOODS.flatMap(m => ['label', 'sub', 'echo'].map(k => `mood.${m}.${k}`)),
    ...GROUP_KINDS.flatMap(k => ['label', 'sub'].map(p => `kind.${k}.${p}`)), ...ELEMENTS.map(e => `why.${e}`)];
  if (!keys.every(k => typeof pack[k] === 'string' && pack[k].trim())) return false;
  return GROUP_KINDS.every(kind => QUESTIONS[kind].every(id => {
    const q = question(pack, kind, id);
    return typeof q.text === 'string' && q.text.trim() && q.element?.length === 5 && new Set(q.element).size === 5
      && q.element.every(e => ELEMENTS.includes(e)) && (kind !== 'same' ||
        (typeof q.a0 === 'string' && q.a0.trim() && typeof q.a1 === 'string' && q.a1.trim()
          && ELEMENTS.every(e => ['0', '1'].includes(pack[`${q.key}.guess.${e}`]))));
  }));
}

/** Returns the next state as well as the question; callers never mutate the input. */
export function nextQuestion(state = {}, kind, pack) {
  if (!GROUP_KINDS.includes(kind) || !groupPackReady(pack)) return null;
  const calm = kind === 'praise' && state.mood === 'calm' && !state.calmDone;
  const ids = QUESTIONS[kind].filter(id => id !== 'calm');
  const turn = Number.isSafeInteger(state.turns?.[kind]) && state.turns[kind] >= 0 ? state.turns[kind] : 0;
  return { question: question(pack, kind, calm ? 'calm' : ids[turn % ids.length]), state: {
    ...state, kind, calmDone: !!state.calmDone || calm,
    turns: { ...state.turns, [kind]: turn + (calm ? 0 : 1) },
  } };
}

const eligible = members => (members || []).filter(m => m?.id != null && m.birth && ELEMENTS.includes(m.element));

/** Prefer question element order, then roster order; finish a whole roster cycle first. */
export function sajuAnswer(members, q, used = []) {
  const people = eligible(members);
  if (people.length < 2 || q?.kind === 'same') return null;
  const order = Array.isArray(q?.element) ? q.element : [q?.element];
  const rank = e => order.includes(e) ? order.indexOf(e) : order.length;
  const ranked = people.map((m, index) => ({ m, index })).sort((a, b) => rank(a.m.element) - rank(b.m.element) || a.index - b.index);
  const seen = new Set(used);
  return (ranked.find(({ m }) => !seen.has(m.id)) || ranked[0]).m.id;
}

export function sameGuess(members, q) {
  const people = eligible(members);
  if (people.length < 2) return null;
  const top = topElementTally(people); // Includes the engine's deterministic tie order.
  const guess = q?.guess?.[top.traitKey];
  return guess === 0 || guess === 1 ? guess : null;
}

export function tally(state = {}) {
  const results = Array.isArray(state.results) ? state.results : [];
  return { round: results.length, same: results.filter(r => r.match === true).length };
}
