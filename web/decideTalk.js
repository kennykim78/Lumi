// Decision chat rules (stage 6, mock 2026-12-23 22:03): the two questions, the three envelopes and the
// card inside each one. The cards are the drawn set; no day changes them yet. No DOM, no text.
import { SAJU_GREETING_KEYS } from './dayGreeting.js';

export const WHEN = Object.freeze(['today', 'week', 'free']);
export const WHY = Object.freeze(['money', 'time', 'person']);
export const ENVELOPES = Object.freeze([0, 1, 2]);
/** The envelope opened when the visitor asks the app to choose, as drawn. */
export const AUTO_ENVELOPE = 0;

/** The pack key of the card in envelope n. Without a reason yet, the drawing shows the time cards. */
export const cardKey = (why, n) => `card.${WHY.includes(why) ? why : 'time'}.${n}`;

const PACK_KEYS = [
  'title', 'tag', 'asked', ...SAJU_GREETING_KEYS, 'question.when', 'question.why', 'again.why', 'why.fill', 'why.ok',
  ...WHEN.flatMap(value => ['label', 'say', 'reply'].map(part => `when.${value}.${part}`)),
  ...WHY.flatMap(value => [`why.${value}.label`, `why.${value}.reply`, ...ENVELOPES.map(n => cardKey(value, n))]),
  ...ENVELOPES.map(n => `nth.${n}`),
  ...['question', 'tip', 'pickAria', 'skip', 'picked', 'openAria', 'out', 'cardAria'].map(key => `tool.${key}`),
];
export const decidePackReady = pack => !!pack && PACK_KEYS.every(key => typeof pack[key] === 'string' && pack[key].trim());
