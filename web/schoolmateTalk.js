// School friend chat rules (stage 6, mock 2026-12-23 22:03): the distance and way questions, the three
// cookies and the note inside each one. The notes are the drawn set; no day changes them yet. No DOM, no text.
import { GREETING_KEYS } from './dayGreeting.js';

export const DIST = Object.freeze([1, 2, 3, 4, 5]);
export const WAYS = Object.freeze(['go', 'wait']);
export const COOKIES = Object.freeze([0, 1, 2]);
/** The cookie cracked when the visitor asks the app to choose, as drawn. */
export const AUTO_COOKIE = 0;

/** The side of the slider an answer is on: under the middle is near, over it is far. */
export const nearOf = value => (value < 3 ? 'near' : value === 3 ? 'mid' : 'far');

/** The pack key of the note in cookie n. The middle shares the near notes, and no way yet means "go". */
export const noteKey = (dist, way, n) => `note.${nearOf(dist) === 'far' ? 'far' : 'near'}.${WAYS.includes(way) ? way : 'go'}.${n}`;

const PACK_KEYS = [
  'title', 'tag', 'asked', ...GREETING_KEYS, 'question.dist', 'question.go', 'again.go', 'dist.ok', 'who.me', 'who.friend',
  ...DIST.map(value => `dist.level.${value}`),
  ...['left', 'middle', 'right'].map(end => `dist.end.${end}`),
  ...['near', 'mid', 'far'].map(side => `dist.reply.${side}`),
  ...WAYS.flatMap(way => [`go.${way}.label`, `go.${way}.reply`, ...COOKIES.map(n => noteKey(1, way, n)), ...COOKIES.map(n => noteKey(5, way, n))]),
  ...COOKIES.map(n => `nth.${n}`),
  ...['question', 'tip', 'pickAria', 'skip', 'picked', 'openAria', 'out', 'noteAria'].map(key => `tool.${key}`),
  'result.art', 'result.copy',
];
export const schoolmatePackReady = pack => !!pack && PACK_KEYS.every(key => typeof pack[key] === 'string' && pack[key].trim());
