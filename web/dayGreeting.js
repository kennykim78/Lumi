// The chat greeting that follows the day, shared by the decision, focus and school chats. The sentences
// are the today chat's own greetings, copied into each pack, with the same three wordings taking turns.
import { toBand } from '../engine/score.js';
import { dayWording, withWordings } from './friendTalk.js';
import { t } from './i18nClient.js';

export const GREETING_KEYS = Object.freeze(withWordings(['good', 'mid', 'caution'].map(band => `opening.${band}`)));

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
