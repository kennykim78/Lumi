import { coworkerIndex } from '../engine/scenario.js';
import { toBand } from '../engine/score.js';
import { pickWorkFocusContent } from './workFocus.js';

// School is a presentation mode of work. No new engine situation, seed or cache key.
export function workDetailContext({ daily, person, date, scenarioPack, fortunePack, mode = 'work' }) {
  const school = mode === 'school';
  const work = scenarioPack?.work;
  const colleagueScore = school ? null : coworkerIndex(person, date);
  const pool = work?.coworkerLine?.[toBand(colleagueScore)];
  const focused = school ? pickWorkFocusContent(person, date, scenarioPack, 'focus') : null;
  const decision = school ? pickWorkFocusContent(person, date, scenarioPack, 'decide') : null;
  const schoolLines = school && Number.isFinite(daily?.scores?.work)
    ? (fortunePack?.fragments || []).filter(cell => cell.domain === 'work' && cell.persona === 'student' && cell.band === toBand(daily.scores.work))
    : [];
  return {
    detailed: true, daily, person, mode,
    colleagueScore,
    colleagueLine: !school && Array.isArray(pool) && pool.length ? pool[colleagueScore % pool.length] : '',
    // Dedicated pools only: an absent school-compatible pool must not fall back to office copy.
    ...(school ? {
      // The loaded pack has one student sentence for good and none for other bands.
      // No new selection stream; ambiguous/missing pools remain omitted.
      headline: schoolLines.length === 1 ? schoolLines[0].text : '',
      preparation: work?.workDoFocus?.focus?.length ? focused.workDo : '',
      workDo: work?.workDoFocus?.decide?.length ? decision.workDo : '',
      workAvoid: work?.workAvoidFocus?.focus?.length ? focused.workAvoid : '',
      teacher: '',
      boss: '',
      ...(work?.mentFocus?.focus?.length ? {} : { ment: '', _mentCopy: '' }),
    } : { headline: daily?.fragments?.work || '' }),
  };
}
