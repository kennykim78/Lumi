/**
 * LUMI - Category scenario blocks (portable JS - country / locale agnostic) * P11 W1
 *
 * Per-category solo scenario blocks (bored / work). Each block is PURE and
 * DETERMINISTIC and returns STRUCTURE ONLY (index / key / bounded index) - never
 * locale text. Locale text (place names, direction labels, advice copy) lives in
 * content/ and web/ (invariant #1). Zodiac / element labels (KR rabbit / VN cat)
 * live in locale/{country} (invariant #1 / #2).
 *
 * Isolation (invariant #3 - freeze): every block seeds its OWN isolated stream
 *   hashSeed('scenario:<block>:...:<date>')
 * so it never consumes the daily / pairwise / board rng streams. This file is a
 * NEW module and touches none of the existing engine outputs (byte-identical
 * freeze of generateDaily / generatePairwise / generateBoard is preserved).
 *
 * Purity: no DOM, no network, no persistent storage, no wall-clock or
 * nondeterministic sources. All randomness derives from rng(hashSeed(...)).
 * No hangul (structure keys only).
 *
 * @module engine/scenario
 * @typedef {import('./types').Person} Person
 * @typedef {import('./types').Element} Element
 * @typedef {import('./types').Relation} Relation
 * @typedef {import('./types').SummonType} SummonType
 * @typedef {import('./types').ScenarioDirection} ScenarioDirection
 * @typedef {import('./types').WorkTasks} WorkTasks
 * @typedef {import('./types').BossForecast} BossForecast
 */

import { hashSeed, rng } from './seed.js';
import {
  relation,
  elementDirection,
  elementFeeder,
  dayElement,
  REL_WEIGHT,
} from './element.js';
import { clamp } from './score.js';
import { bestChemistryType } from './summon.js';
import { personFromRaw } from './person.js';

/**
 * Five elements -> five directions (classic wuxing/ohaeng bangwi). Single source of truth for
 * the element->direction mapping used by goodDirection. Structure keys only.
 * wood=east, fire=south, earth=center, metal=west, water=north.
 * @type {Record<Element, ScenarioDirection>}
 */
export const ELEMENT_DIRECTION = {
  wood: 'east',
  fire: 'south',
  earth: 'center',
  metal: 'west',
  water: 'north',
};

/**
 * Element valid-key set (defensive fallback guard).
 * @type {Element[]}
 */
const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];

/**
 * Directed element-relation weight for the work-luck index. a = self element,
 * b = day element (elementDirection key space). bFeedsA (day nourishes me) is the
 * strongest boon; bControlsA (day presses me) the strongest drag.
 * @type {Record<'aFeedsB'|'bFeedsA'|'aControlsB'|'bControlsA'|'same'|'neutral', number>}
 */
const DIRECTION_WEIGHT = {
  bFeedsA: 12,
  aControlsB: 6,
  same: 6,
  neutral: 0,
  aFeedsB: -6,
  bControlsA: -12,
};

/** Default pool sizes (defensive fallbacks only - callers pass real content pool sizes). */
const DEFAULT_POOL = 8;

/**
 * Coerce an alleged pool size to a safe non-negative integer.
 * @param {number} n candidate pool size
 * @returns {number} floored positive int, or 0 when invalid / non-positive
 */
function poolInt(n) {
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/**
 * Stable per-person seed key. Prefers id, falls back to birth, then 'anon'.
 * Never leaks: only feeds the hash (no output text).
 * @param {Person|{id?:string,birth?:string}} p person-like
 * @returns {string} seed key segment
 */
function personKey(p) {
  if (!p) return 'anon';
  if (p.id != null) return String(p.id);
  if (p.birth != null) return String(p.birth);
  return 'anon';
}

/**
 * Resolve a person-like input to a Person with zodiac + element, defensively.
 * Already-derived Person passes through; birth-only input is derived; missing
 * birth falls back to a neutral profile (no crash - graceful).
 * @param {Person|{id?:string,birth?:string,zodiac?:number,element?:Element}} person input
 * @returns {Person} person with numeric zodiac + valid element
 */
function resolvePerson(person) {
  if (
    person &&
    typeof person.zodiac === 'number' &&
    !Number.isNaN(person.zodiac) &&
    typeof person.element === 'string' &&
    ELEMENTS.includes(person.element)
  ) {
    return /** @type {Person} */ (person);
  }
  if (person && person.birth && String(person.birth).length >= 4) {
    const derived = personFromRaw({ id: personKey(person), birth: person.birth });
    if (ELEMENTS.includes(derived.element) && !Number.isNaN(derived.zodiac)) return derived;
  }
  return { id: personKey(person), birth: '2000-01-01', zodiac: 0, element: 'earth' };
}

/**
 * Person's element, resolved defensively (valid element key always).
 * @param {Person|object} person person-like
 * @returns {Element} valid element key
 */
function personElement(person) {
  return resolvePerson(person).element;
}

/* ===================== BORED blocks ===================== */

/**
 * Lucky place pick - a good place to drop by today. Element-biased + isolated seed.
 * Salt: hashSeed('scenario:place:' + element + ':' + personKey + ':' + date).
 * Element is folded into the salt so the same person on the same date always
 * yields the same pick while different elemental profiles diverge.
 * @param {Person} person person-like (element derived defensively)
 * @param {string} date 'YYYY-MM-DD'
 * @param {number} [poolSize] content pool length (defensive default; <=0 -> 0)
 * @returns {number} index in 0..poolSize-1 (0 when pool invalid)
 */
export function luckyPlace(person, date, poolSize = DEFAULT_POOL) {
  const n = poolInt(poolSize);
  if (n <= 0) return 0;
  const el = personElement(person);
  const seed = hashSeed('scenario:place:' + el + ':' + personKey(person) + ':' + String(date));
  return Math.floor(rng(seed)() * n);
}

/**
 * Good direction for today (one of 5 direction keys). PURE (rng-free).
 * Rule: if the day's element generates/matches my element, go toward the day's
 * direction (ride today's supportive energy); otherwise go toward the direction
 * of the element that feeds me (elementFeeder). Deterministic by element + date.
 * @param {Person} person person-like (element derived defensively)
 * @param {string} date 'YYYY-MM-DD'
 * @returns {ScenarioDirection} 'east'|'west'|'south'|'north'|'center'
 */
export function goodDirection(person, date) {
  const el = personElement(person);
  const day = dayElement(String(date));
  const rel = relation(el, day);
  const target = rel === 'generate' || rel === 'same' ? day : elementFeeder(el);
  return ELEMENT_DIRECTION[target];
}

/**
 * Person type worth meeting today (zodiac index + element, no id / birth). Reuses
 * bestChemistryType (yukhap partner zodiac + element that feeds me). PURE (rng-free).
 * `date` is accepted for API symmetry and reserved for future day-pillar (iljin) wrapping.
 * @param {Person} person person-like (zodiac + element derived defensively)
 * @param {string} date 'YYYY-MM-DD' (reserved - currently unused)
 * @returns {SummonType} { zodiac:0..11, element } - type only, no identity
 */
export function personToMeet(person, date) {
  void date;
  return bestChemistryType(resolvePerson(person));
}

/**
 * Mindset hint index - a helpful frame of mind to hold today. The self/day element
 * relation is folded into the salt (element-based bias) + isolated seed.
 * Salt: hashSeed('scenario:mindset:' + relation + ':' + personKey + ':' + date).
 * @param {Person} person person-like (element derived defensively)
 * @param {string} date 'YYYY-MM-DD'
 * @param {number} [poolSize] content pool length (defensive default; <=0 -> 0)
 * @returns {number} index in 0..poolSize-1 (0 when pool invalid)
 */
export function mindsetHint(person, date, poolSize = DEFAULT_POOL) {
  const n = poolInt(poolSize);
  if (n <= 0) return 0;
  const el = personElement(person);
  const rel = relation(el, dayElement(String(date)));
  const seed = hashSeed('scenario:mindset:' + rel + ':' + personKey(person) + ':' + String(date));
  return Math.floor(rng(seed)() * n);
}

/* ===================== WORK blocks ===================== */

/**
 * Work tasks - one thing to do, one thing to avoid today. Two DISTINCT isolated
 * salts so the two picks are independent.
 * Salts: hashSeed('scenario:workdo:'  + personKey + ':' + date)
 *        hashSeed('scenario:workavoid:'+ personKey + ':' + date).
 * @param {Person} person person-like
 * @param {string} date 'YYYY-MM-DD'
 * @param {number} [doSize] do-pool length (defensive default; <=0 -> index 0)
 * @param {number} [avoidSize] avoid-pool length (defensive default; <=0 -> index 0)
 * @returns {WorkTasks} { doIndex, avoidIndex }
 */
export function workTasks(person, date, doSize = DEFAULT_POOL, avoidSize = DEFAULT_POOL) {
  const dn = poolInt(doSize);
  const an = poolInt(avoidSize);
  const key = personKey(person);
  const d = String(date);
  const doSeed = hashSeed('scenario:workdo:' + key + ':' + d);
  const avoidSeed = hashSeed('scenario:workavoid:' + key + ':' + d);
  return {
    doIndex: dn <= 0 ? 0 : Math.floor(rng(doSeed)() * dn),
    avoidIndex: an <= 0 ? 0 : Math.floor(rng(avoidSeed)() * an),
  };
}

/**
 * Boss forecast - the relation between self element and the day element drives the
 * advice framing; the index picks the advice line from the pool.
 * `rel` is a structure key (Relation: generate|control|same|neutral).
 * Salt: hashSeed('scenario:boss:' + relation + ':' + personKey + ':' + date).
 * @param {Person} person person-like (element derived defensively)
 * @param {string} date 'YYYY-MM-DD'
 * @param {number} [poolSize] advice pool length (defensive default; <=0 -> index 0)
 * @returns {BossForecast} { rel, index }
 */
export function bossForecast(person, date, poolSize = DEFAULT_POOL) {
  const n = poolInt(poolSize);
  const el = personElement(person);
  const rel = relation(el, dayElement(String(date)));
  const seed = hashSeed('scenario:boss:' + rel + ':' + personKey(person) + ':' + String(date));
  const index = n <= 0 ? 0 : Math.floor(rng(seed)() * n);
  return { rel, index };
}

/**
 * Coworker chemistry index (1..100). Center-biased deterministic base + undirected
 * element-relation weight (REL_WEIGHT), mirroring the pairwise score style. Uses
 * clamp() -> range [1,100] (engine score convention).
 * Salt: hashSeed('scenario:coworker:' + personKey + ':' + date).
 * @param {Person} person person-like (element derived defensively)
 * @param {string} date 'YYYY-MM-DD'
 * @returns {number} 1..100 (clamp)
 */
export function coworkerIndex(person, date) {
  const el = personElement(person);
  const rel = relation(el, dayElement(String(date)));
  const seed = hashSeed('scenario:coworker:' + personKey(person) + ':' + String(date));
  const rand = rng(seed);
  const base = Math.round(((rand() + rand()) / 2) * 99) + 1;
  return clamp(base + REL_WEIGHT[rel]);
}

/**
 * Work-luck index (1..100). Re-homes the P10 SITUATION_WEIGHT 'work' concept as a
 * dedicated deterministic index. Center-biased base + DIRECTED element weight
 * (elementDirection self-vs-day: day-feeds-me is the strongest boon). Uses clamp()
 * -> range [1,100]. Distinct salt / weighting from coworkerIndex.
 * Salt: hashSeed('scenario:workluck:' + personKey + ':' + date).
 * @param {Person} person person-like (element derived defensively)
 * @param {string} date 'YYYY-MM-DD'
 * @returns {number} 1..100 (clamp)
 */
export function workLuckIndex(person, date) {
  const el = personElement(person);
  const day = dayElement(String(date));
  const dir = elementDirection(el, day).key;
  const seed = hashSeed('scenario:workluck:' + personKey(person) + ':' + String(date));
  const rand = rng(seed);
  const base = Math.round(((rand() + rand()) / 2) * 99) + 1;
  return clamp(base + (DIRECTION_WEIGHT[dir] || 0));
}
