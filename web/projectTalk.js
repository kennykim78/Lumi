// Group project chat rules (stage 6, mock 2026-12-23 22:03): the two questions and the ladder. The four
// jobs under the ladder are the drawn set for each stage; no day changes them yet. No DOM, no text.
import { GREETING_KEYS } from './dayGreeting.js';

export const STAGES = Object.freeze(['before', 'mid', 'late']);
export const HARDS = Object.freeze(['speak', 'share', 'time']);
export const LANES = Object.freeze([0, 1, 2, 3]);
/** The start number taken when the visitor asks the app to choose, as drawn. */
export const AUTO_LANE = 1;
/** Rungs from top to bottom as [left line, height 0..1]. */
export const RUNGS = Object.freeze([[0, .2], [2, .27], [1, .38], [0, .52], [2, .6], [1, .7], [0, .82]].map(rung => Object.freeze(rung)));

/** The way down from start n: { end, pts:[[line, height]] }. */
export function trace(n) {
  let at = n;
  const pts = [[at, 0]];
  for (const [left, height] of RUNGS) {
    const to = left === at ? at + 1 : left === at - 1 ? at - 1 : null;
    if (to === null) continue;
    pts.push([at, height], [to, height]); at = to;
  }
  pts.push([at, 1]);
  return { end: at, pts };
}

/** The pack keys of the four boxes. Without a stage yet, the drawing shows the sharing stage. */
export const boxKeys = stage => LANES.map(i => `box.${STAGES.includes(stage) ? stage : 'mid'}.${i}`);

const PACK_KEYS = [
  'title', 'tag', 'asked', ...GREETING_KEYS, 'question.stage', 'question.hard', 'again.hard', 'hard.fill', 'hard.ok',
  ...STAGES.flatMap(value => [...['label', 'say', 'reply'].map(part => `stage.${value}.${part}`), ...boxKeys(value)]),
  ...HARDS.flatMap(value => [`hard.${value}.label`, `hard.${value}.reply`]),
  ...['question', 'tip', 'startAria', 'cover', 'skip', 'walking', 'done'].map(key => `tool.${key}`),
  'result.art',
];
export const projectPackReady = pack => !!pack && PACK_KEYS.every(key => typeof pack[key] === 'string' && pack[key].trim());
