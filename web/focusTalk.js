// Focus chat rules (stage 6, mock 2026-12-23 22:03): the two questions and the three hourglass sizes
// for each time the visitor has. No size is longer than that time. No DOM, no text.
import { GREETING_KEYS } from './dayGreeting.js';

export const TIMES = Object.freeze(['10', '25', '60']);
export const THINGS = Object.freeze(['phone', 'paper', 'screen']);
const SIZES = Object.freeze({ 10: Object.freeze([3, 5, 10]), 25: Object.freeze([5, 15, 25]), 60: Object.freeze([15, 30, 50]) });
export const MINUTES = Object.freeze([...new Set(TIMES.flatMap(time => SIZES[time]))]);
/** Small, middle, large. Without an answer the drawing shows the 10 minute sizes. */
export const sizesFor = time => SIZES[time] || SIZES[10];

const PACK_KEYS = [
  'title', 'tag', 'asked', ...GREETING_KEYS, 'question.time', 'question.thing', 'again.thing',
  ...TIMES.flatMap(value => ['label', 'say', 'reply'].map(part => `time.${value}.${part}`)),
  ...THINGS.flatMap(value => ['label', 'say', 'reply'].map(part => `thing.${value}.${part}`)),
  ...['question', 'tip', 'size.0', 'size.1', 'size.2', 'minutes', 'flipAria', 'ready', 'falling', 'done', 'skip', 'toResult'].map(key => `tool.${key}`),
];
export const focusPackReady = pack => !!pack && PACK_KEYS.every(key => typeof pack[key] === 'string' && pack[key].trim());
