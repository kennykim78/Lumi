import { coworkerIndex } from '../engine/scenario.js';
import { toBand } from '../engine/score.js';
import { dailyTurn, pickWorkFocusContent } from './workFocus.js';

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
  // The fortune pack has a student sentence for the good band only; schoolLine covers all three.
  const headlines = school && Number.isFinite(daily?.scores?.work)
    ? [...schoolLines.map(cell => cell.text), ...(work?.schoolLine?.[toBand(daily.scores.work)] || [])]
    : [];
  return {
    detailed: true, daily, person, mode,
    colleagueScore,
    // Both lines take turns by day, so neither reads the same two days running.
    colleagueLine: !school && Array.isArray(pool) && pool.length
      ? pool[dailyTurn(date, `work:colleague:${toBand(colleagueScore)}:${person?.birth || ''}`, pool.length)] : '',
    ...(!school && work?.boss?.length
      ? { boss: work.boss[dailyTurn(date, `work:boss:${person?.birth || ''}`, work.boss.length)] } : {}),
    // Dedicated pools only: an absent school-compatible pool must not fall back to office copy.
    ...(school ? {
      headline: headlines.length ? headlines[dailyTurn(date, `work:school:${person?.birth || ''}`, headlines.length)] : '',
      preparation: work?.workDoFocus?.focus?.length ? focused.workDo : '',
      workDo: work?.workDoFocus?.decide?.length ? decision.workDo : '',
      workAvoid: work?.workAvoidFocus?.focus?.length ? focused.workAvoid : '',
      teacher: '',
      boss: '',
      ...(work?.mentFocus?.focus?.length ? {} : { ment: '', _mentCopy: '' }),
    } : { headline: daily?.fragments?.work || '' }),
  };
}
