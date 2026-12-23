// Class chat rules (stage 6, mock 2026-12-23 22:03): the two questions, the three places the book can be
// opened and the underlined line on each page. The lines are the drawn set; no day changes them yet.
// No DOM, no text.
import { GREETING_KEYS } from './dayGreeting.js';

export const CARES = Object.freeze(['turn', 'sleepy', 'hard']);
export const WAYS = Object.freeze(['listen', 'write']);
export const PARTS = Object.freeze([0, 1, 2]);
/** The place opened when the visitor asks the app to open the book, as drawn (the middle). */
export const AUTO_PART = 1;
/** Pages that turn before the book stops at each place. */
export const LEAVES = Object.freeze([3, 5, 7]);

const PACK_KEYS = [
  'title', 'tag', 'asked', ...GREETING_KEYS, 'question.care', 'again.care', 'question.way', 'way.skipReply',
  ...CARES.flatMap(value => ['label', 'say', 'reply'].map(part => `care.${value}.${part}`)),
  ...WAYS.flatMap(value => ['label', 'say', 'reply'].map(part => `way.${value}.${part}`)),
  ...PARTS.flatMap(n => [`part.${n}`, `line.${n}`]),
  ...['question', 'tip', 'cover', 'turning', 'stopped', 'skip'].map(key => `tool.${key}`),
  'result.art',
];
export const classPackReady = pack => !!pack && PACK_KEYS.every(key => typeof pack[key] === 'string' && pack[key].trim());
