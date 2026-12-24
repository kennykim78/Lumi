// Work person chat rules (stage 6, mock 2026-12-23 22:03): the relation, how differently the two work,
// and one knot on each thread. The answers never change a score or a seed. No DOM, no text.
import { dayIndex } from '../engine/element.js';
import { personalDayNumber } from '../engine/numerology.js';
import { signElement, starElementRelation, starSign } from '../engine/starsign.js';
import { zodiacHarmony } from '../engine/zodiacHarmony.js';
import { resultBasis } from './resultBasis.js';
import { starTurn } from './friendTalk.js';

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

// The result's sentences (approved page 2, items 21-26): which one stands is decided here.
const mod = (a, b) => ((a % b) + b) % b;
const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];
const HARMONY = { samhap: 'up', yukhap: 'up', chung: 'down', hyung: 'down', hae: 'down', none: 'none' };
/** Days whose big answer says to take care; the faces do not smile then. */
const CARE = { saju: ['cc', 'cn', 'nc', 'mixed'], monthYear: ['cc', 'cn', 'nc', 'mixed'], star: ['tension'], zodiac: ['down'] };
const sign = value => value > 0 ? 'g' : value < 0 ? 'c' : 'n';
const pairSign = (a, b) => { const both = sign(a.value) + sign(b.value); return both === 'gc' || both === 'cg' ? 'mixed' : both; };

/**
 * @param {object} paired judgePair(...)
 * @param {string} when 'YYYY-MM-DD'
 * turn = the day of the seven-day round (day one 2026-12-26); alt = which of the two wordings of the
 * day's basis (it comes back every five days); cls = the case of that basis, null when it is unknown.
 */
export function pairFacts(paired, when) {
  const since = dayIndex(when) - dayIndex('2026-12-26');
  const drawn = resultBasis(when, 'friend');
  const basis = drawn === 'star' && !starTurn(when) ? 'zodiac' : drawn;
  const relation = paired.relation || {};
  const { aToB, bToA } = relation.natal || {};
  const half = side => side.count * 2 >= side.total;
  const support = aToB && bToA ? (half(aToB) ? (half(bToA) ? 'both' : 'them') : half(bToA) ? 'me' : 'none') : null;
  const sides = [paired.a, paired.b];
  const facts = { basis, cls: null, variant: null, support, turn: mod(since, 7), alt: mod(Math.floor(since / 5), 2), step: null };
  if (basis === 'elements') {
    facts.cls = support;
    const counts = sides.map(side => side?.natal?.elements?.counts);
    // The elements each of the two holds least of.
    if (counts.every(Boolean)) facts.lows = counts.map(row => {
      const least = Math.min(...ELEMENTS.map(el => row[el] || 0));
      return ELEMENTS.filter(el => (row[el] || 0) === least);
    });
  } else if (basis === 'saju') {
    const { a, b } = relation.current || {};
    if (a && b) facts.variant = facts.cls = pairSign(a, b);
  } else if (basis === 'monthYear') {
    const { aToB: toMe, bToA: toThem } = relation.directional || {};
    if (toMe && toThem) { facts.cls = pairSign(toMe, toThem); facts.variant = facts.cls === 'nn' ? 'nn' : 'other'; }
  } else if (basis === 'numbers') {
    const [n, m] = sides.map(side => personalDayNumber(side?.input?.birthDate, when));
    if (n && m) { facts.variant = facts.cls = n === m ? 'same' : 'diff'; facts.numbers = [n, m]; }
  } else if (basis === 'star') {
    if (sides.every(side => side?.input?.birthDate)) {
      const signs = sides.map(side => starSign(side.input.birthDate));
      facts.cls = starElementRelation(...signs).key;
      facts.variant = facts.cls === 'same' ? 'same' : 'diff';
      facts.stars = signs.map(signElement);
    }
  } else {
    const branches = sides.map(side => side?.calendar?.pillars?.year?.branch);
    if (branches.every(Number.isInteger)) {
      facts.cls = HARMONY[zodiacHarmony(...branches).key];
      facts.variant = branches[0] === branches[1] ? 'same' : 'diff';
      facts.branches = branches;
    }
  }
  const flow = relation.flowStep;
  if (flow) facts.step = flow.to === flow.from ? 'even' : flow.step > 0 ? 'up' : 'down';
  facts.smile = support === 'both' && !CARE[basis]?.includes(facts.cls);
  return facts;
}

/** The needed elements a side's partner holds, from one direction of relation.natal. */
export const heldElements = ({ detail }) => ELEMENTS.filter(el => (el === detail.el && detail.yong) || (el === detail.hee && detail.heeCount));
