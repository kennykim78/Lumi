// The school chats' greeting that follows the day. The sentences are the today chat's own greetings
// without the time of day (Kenny 12/24), copied into each pack, with the same three wordings taking
// turns. The {slot} below fills packs that do name one. The decide, focus and collab chats
// greet by the saju verdict instead (sajuGreeting in ui/workResultBlocks.js, lines in work-days.json).
import { toBand } from '../engine/score.js';
import { dayWording, withWordings } from './friendTalk.js';
import { t } from './i18nClient.js';

export const GREETING_KEYS = Object.freeze(withWordings(['good', 'mid', 'caution'].map(band => `opening.${band}`)));
export const SAJU_GREETING_KEYS = Object.freeze(['good', 'normal', 'caution']
  .flatMap(face => [0, 1, 2, 3, 4, 5, 6].map(day => `hello.${face}.${day}`)));

/** True when the greeting of `daily` calls the day a low one. */
export const lowDay = daily => Number.isFinite(daily?.scores?.overall) && toBand(daily.scores.overall) === 'caution';

/**
 * `daily` is the generateDaily() result of `when`, the same numbers as the today screen.
 * @returns {string|null} null without them: no greeting is better than one that does not follow the day.
 */
export function dayGreeting(pack, when, daily) {
  if (!Number.isFinite(daily?.scores?.overall) || !daily.timeline?.length) return null;
  const best = daily.timeline.reduce((a, b) => b.score > a.score ? b : a);
  return pack[dayWording(`opening.${toBand(daily.scores.overall)}`, when)].replaceAll('{slot}', t(`today.slot.${best.slot}`));
}
