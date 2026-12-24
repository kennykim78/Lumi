// Collaboration chat rules (stage 6, mock 2026-12-23 22:03): the two questions, the two dice of the day
// and the method written on each face. No DOM, no text.
import { hashSeed, rng } from '../engine/seed.js';
import { dayIndex } from '../engine/element.js';
import { SAJU_GREETING_KEYS } from './dayGreeting.js';

export const WORRIES = Object.freeze(['talk', 'speed', 'share']);
export const FACES = Object.freeze([0, 1, 2, 3, 4, 5]);
/** Slider of the drawing: 1 (very close) to 5 (very far). */
export const nearness = value => value === undefined || value === null ? null : value < 3 ? 'near' : value === 3 ? 'mid' : 'far';
/** The pack key of the method on face n. Without a worry yet, the drawing shows the sharing methods. */
export const faceKey = (worry, n) => `face.${WORRIES.includes(worry) ? worry : 'share'}.${n}`;

/** Seven methods per worry (approved page 2, item 20); the sentences of the page turn every seven days. */
export const METHODS = 7;
/** The day of that round: day one is 2026-12-24. */
export const dayTurn = when => (((dayIndex(when) - dayIndex('2026-12-24')) % METHODS) + METHODS) % METHODS;
/** The method on die face n that day: the same face moves to the next method each day. */
export const methodOf = (n, when) => (n + dayTurn(when)) % METHODS;

/** Two different faces, fixed for the day however the dice are rolled. */
export function dayDice(who, when) {
  const next = rng(hashSeed(`collabDice:${who}:${when}`));
  const first = Math.floor(next() * FACES.length);
  const second = (first + 1 + Math.floor(next() * (FACES.length - 1))) % FACES.length;
  return [first, second].sort((a, b) => a - b);
}

const PACK_KEYS = [
  'title', 'tag', 'asked', ...SAJU_GREETING_KEYS,'question.dist', 'question.what', 'again.what', 'dist.me', 'dist.them', 'dist.ok',
  ...[0, 1, 2].map(n => `dist.end.${n}`), ...[1, 2, 3, 4, 5].map(n => `dist.level.${n}`),
  ...['near', 'mid', 'far'].map(value => `dist.reply.${value}`),
  ...WORRIES.flatMap(worry => [...['label', 'say', 'reply'].map(part => `what.${worry}.${part}`), ...Array.from({ length: METHODS }, (_, n) => faceKey(worry, n))]),
  ...['question', 'tip', 'roll', 'skip', 'rolling', 'two', 'chosen', 'keep', 'keptAria'].map(key => `tool.${key}`),
];
export const collabPackReady = pack => !!pack && PACK_KEYS.every(key => typeof pack[key] === 'string' && pack[key].trim());
