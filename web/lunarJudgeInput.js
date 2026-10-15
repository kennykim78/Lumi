/**
 * LUMI — ★**음력 메타 → 판정 입력 하나**(판정 `0360` §9 Q-4 · §11-5 · 03장 §2 · 11장 §2 input 행).
 *
 * ★한 줄: 「나」의 생일·생시·음력 메타에서 `judgeToday` · `planFor` 가 받는 입력을 **한 곳에서** 짓는다.
 *   ⛔호출부가 각자 조립하지 않는다(v2 넷 자리 전부 이것 · 배선은 O1).
 *
 * 갈래:
 *   · 메타 없음 · `cal:'solar'` → `{birth, hour}` 그대로(지금 입력 · 양력 바이트 동일).
 *   · 음력 · 윤달 답 있음(`true`/`false`) → `calendar:'lunar'` · `leapMonth` · `lunarDate`.
 *   · 음력 · 「몰라요」(`null`):
 *       그해 그달에 윤달이 없음 → `leapMonth:false` 로 확정(03장 §2 첫 줄).
 *       그 날이 한 달에만 있음(실측 25 일 · 30 일) → `leapMonth` = **있는 쪽 값**으로 확정(03장 §2 · 가정이 아니라 표의 답).
 *       두 후보 → `leapMonth:null` · `birthCandidates:[평달, 윤달]`(엔진이 한 벌로 합친다 · 11장 §2-b).
 *
 * ⛔저장소 0 · DOM 0 · 시계 0 — 순수 함수. 음력 표는 **인자**로 받는다(`locale/<c>/lunarTable.js` · 표를 이 모듈이 싣지 않는다).
 * ⛔모르면 터진다 — 표 밖 · 없는 날 · 저장된 양력과 안 맞는 메타는 `TypeError`(조용히 양력으로 떨어지지 않는다).
 *   (`lumi:selfBirthCal` 의 `solar !== getSelfBirth()` 버리기는 읽기 함수 몫 — O1.)
 * @module web/lunarJudgeInput
 */
import { lunarToSolar } from '../engine/lunar.js';

const isIsoDate = (s) => typeof s === 'string' && s.length === 10 && s[4] === '-' && s[7] === '-'
  && [0, 1, 2, 3, 5, 6, 8, 9].every((i) => s.charCodeAt(i) >= 48 && s.charCodeAt(i) <= 57);

/**
 * @param {{birth:string, hour?:number, cal?:{cal:'solar'|'lunar', lunar?:string, leap?:boolean|null}|null}} who
 * @param {object} [table] 음력 표 — 음력 메타일 때만 필요하다
 * @returns {{birth:string, hour?:number, calendar?:'lunar', leapMonth?:boolean|null, lunarDate?:string, birthCandidates?:string[]}}
 */
export function judgeInputOf({ birth, hour, cal }, table) {
  if (cal === undefined || cal === null || (typeof cal === 'object' && cal.cal === 'solar')) return { birth, hour };
  if (typeof cal !== 'object' || cal.cal !== 'lunar' || !isIsoDate(cal.lunar)) {
    throw new TypeError('judgeInputOf: unknown calendar meta');
  }
  if (cal.leap !== true && cal.leap !== false && cal.leap !== null) {
    throw new TypeError('judgeInputOf: lunar meta leap must be true, false or null');
  }
  const [y, m, d] = cal.lunar.split('-').map(Number);
  const ask = (leap) => lunarToSolar(table, { y, m, d, leap });
  const r = ask(cal.leap);
  if (r.status !== 'ok') throw new TypeError(`judgeInputOf: lunar date ${cal.lunar} is ${r.status}`);
  const base = { birth, hour, calendar: 'lunar' };

  if (r.dates.length === 2) {
    if (r.dates[0] !== birth) throw new TypeError('judgeInputOf: stored birth is not the normal-month candidate');
    return { ...base, leapMonth: null, lunarDate: cal.lunar, birthCandidates: [r.dates[0], r.dates[1]] };
  }
  if (r.dates[0] !== birth) throw new TypeError('judgeInputOf: stored birth does not match the lunar meta');
  let leapMonth = cal.leap;
  if (leapMonth === null) {
    // 한 날짜로 떨어졌다 — 윤달이 없는 해이거나 그 날이 한쪽 달에만 있다. 어느 쪽인지 표에 다시 묻는다.
    const normal = ask(false);
    leapMonth = !(normal.status === 'ok' && normal.dates[0] === r.dates[0]);
  }
  return { ...base, leapMonth, lunarDate: cal.lunar };
}
