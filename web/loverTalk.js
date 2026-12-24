// Lover chat rules: the seven cards, their order for one pair and day, and which pack sentences to
// show. Answers and cards never change the supplied score. No DOM, no text.
import { hashSeed, rng } from '../engine/seed.js';
import { dayIndex } from '../engine/element.js';
import { dayWording, friendScore, withWordings } from './friendTalk.js';
import { RESULT_BASES } from './resultBasis.js';

export const WANT = Object.freeze(['heart', 'quarrel', 'future']);
export const OFTEN = Object.freeze(['yes', 'no', 'unsure']);
/** Major arcana numbers; all seven pictures show clothed figures. */
export const CARDS = Object.freeze([0, 1, 2, 8, 9, 11, 14]);
/** Cards that start the talk; the others think first. */
const GOES = Object.freeze([0, 1, 8]);
const SETS = ['a', 'b'];
const TONES = ['good', 'normal', 'caution'];
/** Every ordered pair of different cards, as "mine-theirs". */
export const PICKS = Object.freeze(CARDS.flatMap(me => CARDS.filter(you => you !== me).map(you => `${me}-${you}`)));
export const cardsOf = pick => pick.split('-').map(Number);

const PAIRS = ['goGo', 'goWait', 'waitGo', 'waitWait'];
const PACK_KEYS = [
  'title', 'tag', 'asked', 'skipReply', 'again.want',
  ...SETS.flatMap(set => ['want', 'often'].map(step => `set.${set}.question.${step}`)
    .concat(WANT.flatMap(value => [`set.${set}.want.${value}.label`, `set.${set}.want.${value}.reply`]),
      OFTEN.map(value => `set.${set}.often.${value}.reply`))),
  ...OFTEN.map(value => `guess.${value}`),
  ...['question', 'pickMe', 'pickYou', 'flipMe', 'flipYou', 'done', 'skip', 'deck', 'choose', 'turnMe', 'turnYou', 'emptyMe', 'emptyYou', 'me', 'you'].map(key => `tool.${key}`),
  ...CARDS.flatMap(n => ['name', 'pic', 'me', 'you'].map(part => `card.${n}.${part}`)),
  ...withWordings([...WANT, 'none'].map(value => `answer.${value}`)), ...WANT.map(value => `why.${value}`),
  ...withWordings([...PAIRS.map(pair => `pair.${pair}`), 'differ.waitWait']),
  ...withWordings([...PAIRS.map(pair => `todo.${pair}`), 'todo.lowContact']),
  'head.answer', 'head.pair', 'head.score', 'head.todo', 'scoreNote', 'scoreSeed', 'fixed', 'help.quarrel',
  ...TONES.flatMap(a => TONES.flatMap(b => [`feel.${a}.${b}`, `feel.${a}.${b}.b`])),
  ...PAIRS.map(pair => `pair.tag.${pair}`),
  ...['saju', 'elements', 'numbers', 'monthYear'].flatMap(basis => [`why.${basis}.first`, `why.${basis}.from`]),
  'why.zodiac', 'why.star', 'why.same', 'why.sameScore', 'wheels.line', 'need.both',
  ...['differ', 'same'].flatMap(kind => [`numbers.${kind}.yeyo`, `numbers.${kind}.ieyo`]),
  'star.differ', 'star.same', 'week.title',
  ...['caution', 'good'].flatMap(kind => ['', '.among', '.today', '.today.among'].map(tail => `week.${kind}${tail}`)),
  'stair.line.same', 'stair.down', 'stair.line.down',
];
export const loverPackReady = pack => !!pack && PACK_KEYS.every(key => typeof pack[key] === 'string' && pack[key].trim());

/** The two question sets take turns by day. */
export const loverSet = when => SETS[Math.abs(dayIndex(when)) % SETS.length];

/** The day's chart and its wording. Basis and turn follow the approved page (2026-12-24, items 27-34). */
export function loverDay(when) {
  const basis = RESULT_BASES[(((dayIndex(when) + 3) % 5) + 5) % 5]; // three steps after the today result
  const turn = ((Math.floor((dayIndex(when) + 3) / 5) % 2) + 2) % 2;
  // The arrows day takes the two forms of its reason in the other order. The sign day has one form each.
  const why = basis === 'star' ? `why.${turn ? 'star' : 'zodiac'}`
    : `why.${basis}.${(basis === 'monthYear') === (turn === 1) ? 'from' : 'first'}`;
  return { basis, turn, why };
}

/** The one day of the next seven that stands out: the most worrying, else the most helpful; else null. */
export function loverWeek(week = [], turn = 0) {
  const values = week.map(day => day.value);
  if (!values.length || !values.every(Number.isFinite)) return null;
  const only = value => values.indexOf(value) === values.lastIndexOf(value);
  const low = Math.min(...values), high = Math.max(...values);
  const [kind, value] = low < 0 && only(low) ? ['caution', low] : high > 0 && only(high) ? ['good', high] : [null];
  if (!kind) return null;
  const at = values.indexOf(value);
  return { key: `week.${kind}${at ? '' : '.today'}${turn ? '' : '.among'}`, day: Number(week[at].date.slice(8)) };
}

/** The face-down order for one pair and day. Its own seed name: no existing draw changes. */
export function loverDeck(pairId, when) {
  const random = rng(hashSeed(`loverDeck:${pairId}:${when}`));
  const deck = [...CARDS];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/** Fills the cards the visitor has not chosen from the top of the deck. */
export function autoPick(deck, chosen = []) {
  return [...chosen, ...deck.filter(card => !chosen.includes(card))].slice(0, 2).join('-');
}

/**
 * Keys for the result. `paired` is the existing couple judgment; its score is shown unchanged.
 * `differ` speaks only when the birth score is good but both cards wait. `when` picks the advice wording.
 */
export function loverModel(answers = {}, pick, paired, when) {
  const [me, you] = cardsOf(pick);
  const want = WANT.includes(answers.want) ? answers.want : null;
  const pair = `${GOES.includes(me) ? 'go' : 'wait'}${GOES.includes(you) ? 'Go' : 'Wait'}`;
  const { value, band } = friendScore(paired);
  const todo = [`todo.${pair}`, ...(answers.often === 'no' ? ['todo.lowContact'] : [])];
  const worded = key => (when ? dayWording(key, when) : key);
  return {
    me, you,
    answer: worded(`answer.${want || 'none'}`),
    why: want ? `why.${want}` : null,
    pair: worded(`pair.${pair}`),
    differ: pair === 'waitWait' && band === 'good' ? worded('differ.waitWait') : null,
    todo: todo.map(worded),
    score: value,
  };
}
