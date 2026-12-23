// Lover chat rules: the seven cards, their order for one pair and day, and which pack sentences to
// show. Answers and cards never change the supplied score. No DOM, no text.
import { hashSeed, rng } from '../engine/seed.js';
import { dayIndex } from '../engine/element.js';
import { dayWording, friendScore, withWordings } from './friendTalk.js';

export const WANT = Object.freeze(['heart', 'quarrel', 'future']);
export const OFTEN = Object.freeze(['yes', 'no', 'unsure']);
/** Major arcana numbers; all seven pictures show clothed figures. */
export const CARDS = Object.freeze([0, 1, 2, 8, 9, 11, 14]);
/** Cards that start the talk; the others think first. */
const GOES = Object.freeze([0, 1, 8]);
const SETS = ['a', 'b'];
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
  'head.answer', 'head.pair', 'head.score', 'head.todo', 'scoreNote', 'scoreSeed', 'fixed',
  'feel.myEasy', 'feel.theirEasy', 'pair.tag.goWait', 'why.first', 'why.same',
];
export const loverPackReady = pack => !!pack && PACK_KEYS.every(key => typeof pack[key] === 'string' && pack[key].trim());

/** The two question sets take turns by day. */
export const loverSet = when => SETS[Math.abs(dayIndex(when)) % SETS.length];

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
