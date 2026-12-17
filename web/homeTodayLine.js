/**
 * LUMI — 홈 「오늘 한 줄」의 밴드 하나(0452 판정 · 14번).
 *
 * ★한 줄: 오늘 면 걸음 ② 가 읽는 값(`judgeToday(...).today.favor.band`)을 **같은 입력 · 같은 함수**로 한 번 더 읽는다.
 *   ⛔새 계산 0 · 새 시드 0 · 저장 0 · DOM 0 · 시계 0 — `when` 은 인자로 받는다(엔진이 시계를 안 읽는다).
 *   ⛔모르면 null: 생일이 없거나 `today.favor === null`(헌법 제3조) 이면 null — 호출부가 줄을 그리지 않는다.
 *   ⛔글자 0 — 밴드 이름만 돌려준다(글자는 i18n 키 `home.todayLine.<band>` 몫).
 * @module web/homeTodayLine
 */
import { judgeToday } from '../engine/judge.js';
import { generateDaily } from '../engine/fortune.js';
import { toBand } from '../engine/score.js';

/** 점수 밴드(`toBand`) → 홈 문장 밴드. */
const LINE_BY_SCORE_BAND = Object.freeze({ good: 'good', mid: 'neutral', caution: 'caution' });

/**
 * 새 결과 화면(`v2Category4`)의 머리 점수와 같은 값으로 홈 문장을 고른다 — 한 날에 판정 하나.
 * 두 생일 후보면 머리에 점수가 없으므로 `todayLineBand` 로 떨어진다.
 * @param {object|null} person `v2PersonOf` 의 결과
 * @param {string} when `YYYY-MM-DD`
 * @param {object|null} fortunePack 아직 못 실었으면 null → 줄 없음
 */
export function todayLineFromScore(person, when, fortunePack) {
  if (!person || typeof person.birth !== 'string' || person.birth === '') return null;
  if (person.birthCandidates) return todayLineBand(person, when);
  if (!fortunePack) return null;
  const score = generateDaily({ ...person, mode: person.mode || 'general' }, when, fortunePack)?.scores?.overall;
  return Number.isFinite(score) ? LINE_BY_SCORE_BAND[toBand(score)] : null;
}

/** 오늘 면(`v2-today-steps.js judgeInput`)과 같은 칸만 넘긴다. */
const LUNAR_KEYS = Object.freeze(['calendar', 'leapMonth', 'lunarDate', 'birthCandidates']);
export const TODAY_LINE_BANDS = Object.freeze(['good', 'smooth', 'neutral', 'caution', 'hard']);

/**
 * @param {{birth?:string, hour?:number}|null} person `v2PersonOf` 의 결과(음력 칸 포함)
 * @param {string} when `YYYY-MM-DD`
 * @returns {'good'|'smooth'|'neutral'|'caution'|'hard'|null}
 */
export function todayLineBand(person, when) {
  if (!person || typeof person.birth !== 'string' || person.birth === '') return null;
  const input = { birth: person.birth, hour: person.hour, when };
  for (const k of LUNAR_KEYS) if (person[k] !== undefined) input[k] = person[k];
  const favor = judgeToday(input, {}).today.favor;
  if (!favor) return null;
  if (!TODAY_LINE_BANDS.includes(favor.band)) throw new TypeError(`homeTodayLine: unknown band ${String(favor.band)}`);
  return favor.band;
}
