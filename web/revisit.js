/**
 * v2 오늘 면 「다시 열기」 상태 판 — 회수 · 주간 · 30일 — 장 09 §2-g · 10장 §3 · 판정 `0428 §5` R5.
 *
 * 순수 — DOM · 저장소 · 전역 · 시계 0. 받는 것 = journal 항목 + 그 면의 날짜 문자열(YYYY-MM-DD). 시 · 분을 읽는 코드는 이 파일에 없다.
 * ★걸음이 아니다 · 새 슬롯 0 · 시드 · 트레이스 · plan 입력 0(갈래 = 10장 ⓒ 진행도). 이 파일은 시드 닫힘 안에서 import 되지 않는다(시험 A10).
 *
 * 항목 꼴(`lumi:journal` · kind 하나 추가): `{ date, kind:'revisit', text, at, answer?, answeredOn? }`
 *   date = 문장이 선 날(④ 를 마친 날) · text = 그날 {final}(이미 본 문장) · answer = 'o'|'t'|'x' · answeredOn = 답한 날.
 *
 * 판 하나(하루에 하나):
 *   done   — 오늘 답했다(같은 날 두 번 묻지 않는다 · 접힘 · 주간이 되돌아 덮지 않는다)
 *   month  — 30 · 60 · 90일째 ∧ 그 기간 ○ 를 누른 날 ≥ 2(회수 자리의 갈음 · 읽기 · 문장 대비만) — 판 23c
 *   weekly — 7 의 배수 날 ∧ 그 주 ○ ≥ 1(회수 자리의 갈음 · 읽기) — 판 23b
 *   ask    — 아직 답 없는 문장 중 **그날(D) 또는 다음 날(D+1)** 인 것 가운데 가장 오래된 하나
 *   none   — 그 밖(무응답 문장은 D+1 이 지나면 사라진다)
 */

import { shiftDate } from './dateUtil.js';

export const KIND = 'revisit';
export const ANSWERS = Object.freeze(['o', 't', 'x']);

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** 'YYYY-MM-DD' → 일 번호(UTC 자정 기준 · 시계 아님). 형식이 아니면 null. */
function dayNo(s) {
  if (typeof s !== 'string' || !ISO.test(s)) return null;
  return Math.round(Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10))) / 86400000);
}

/** 한 주 = 그날을 포함한 앞 7일 · 응답 칸 = 7. */
export const WEEK = 7;

/**
 * 1일째 = 그 기기 journal 에 v2 회수 답이 **처음 적힌 날**(답 0 이면 없다 · 회수만 선다) · n일째 = 오늘 − 1일째 + 1(달력 날 · 연 날만 세지 않는다).
 * @returns {number|null} n(1 이상) — 1일째가 없거나 기기 날이 1일째보다 앞서면 null(시계가 되돌아간 것 · 주간 판을 지어내지 않는다)
 */
function dayCount(answeredRows, T) {
  if (!answeredRows.length) return null;
  const first = Math.min(...answeredRows.map((e) => dayNo(e.answeredOn)));
  const n = T - first + 1;
  return n >= 1 ? n : null;
}

/**
 * 주간 회고(판 23b) — 7 의 배수 날 ∧ 그 주(오늘 포함 앞 7일) ○ ≥ 1. ○ 0 이면 null(회수로 떨어진다).
 * 본문 = 그 주 **마지막으로 ○ 를 누른 날**의 문장 · 칸 7 = 그 주 답 그대로(빈 날 null · 오늘 칸은 늘 null — 오늘 답은 접힘이 이긴다).
 */
function weeklyCard(answeredRows, T, today) {
  const n = dayCount(answeredRows, T);
  if (n === null || n % WEEK !== 0) return null;
  const inWeek = answeredRows.filter((e) => dayNo(e.answeredOn) > T - WEEK && dayNo(e.answeredOn) <= T);
  const os = inWeek.filter((e) => e.answer === 'o');
  if (!os.length) return null;
  const last = os.reduce((a, b) => (dayNo(b.answeredOn) > dayNo(a.answeredOn) ? b : a));
  const cells = [];
  for (let k = WEEK - 1; k >= 0; k -= 1) {
    const on = shiftDate(today, -k);
    const hit = inWeek.find((e) => e.answeredOn === on);
    cells.push({ on, answer: hit ? hit.answer : null });
  }
  return { state: 'weekly', text: last.text, on: last.answeredOn, cells };
}

/** 30일 회고가 서는 날 — 30 · 60 · 90일째만(91일째 뒤 0 · 7 의 배수가 아니라 주간과 같은 날 안 겹친다). */
export const MONTH_DAYS = Object.freeze([30, 60, 90]);
/** 「그 기간」 = 그날을 포함한 앞 30일. */
const MONTH_SPAN = 30;

/**
 * 30일 회고(판 23c) — 30 · 60 · 90일째 ∧ 그 기간 ○ 를 누른 날 ≥ 2. ○ 한 날뿐이면 「처음」 과 「마지막」 이 같은 문장이라
 * 대비가 아니라 같은 말 두 번이다 → null(그날 주간 조건을 보고 · 아니면 회수). 해석 · 기간 낱말 · 축 · 태그 이동 0 — 두 문장만.
 */
function monthCard(answeredRows, T) {
  const n = dayCount(answeredRows, T);
  if (n === null || !MONTH_DAYS.includes(n)) return null;
  const os = answeredRows
    .filter((e) => e.answer === 'o' && dayNo(e.answeredOn) > T - MONTH_SPAN && dayNo(e.answeredOn) <= T)
    .sort((a, b) => dayNo(a.answeredOn) - dayNo(b.answeredOn));
  if (os.length < 2) return null;
  const pick = (e) => ({ text: e.text, on: e.answeredOn });
  return { state: 'month', first: pick(os[0]), last: pick(os[os.length - 1]) };
}

/**
 * @param {Array<object>} entries `listJournal()` 결과(다른 kind 가 섞여 있어도 된다)
 * @param {string} today 그 면의 날(plan 의 날)
 * @returns {{state:'none'}|{state:'done', answer:string}|{state:'ask', date:string, text:string}|{state:'month', first:{text:string, on:string}, last:{text:string, on:string}}|{state:'weekly', text:string, on:string, cells:{on:string, answer:string|null}[]}}
 */
export function decide(entries, today) {
  const T = dayNo(today);
  if (T === null) throw new Error('revisit.decide: today must be YYYY-MM-DD');
  const mine = (Array.isArray(entries) ? entries : []).filter((e) => e && e.kind === KIND && dayNo(e.date) !== null);
  const doneToday = mine.find((e) => ANSWERS.includes(e.answer) && dayNo(e.answeredOn) === T);
  if (doneToday) return { state: 'done', answer: doneToday.answer };
  const answeredRows = mine.filter((e) => ANSWERS.includes(e.answer) && dayNo(e.answeredOn) !== null);
  const month = monthCard(answeredRows, T);
  if (month) return month;
  const weekly = weeklyCard(answeredRows, T, today);
  if (weekly) return weekly;
  const open = mine
    .filter((e) => !e.answer && typeof e.text === 'string' && e.text && (T - dayNo(e.date) === 0 || T - dayNo(e.date) === 1))
    .sort((a, b) => dayNo(a.date) - dayNo(b.date));
  return open.length ? { state: 'ask', date: open[0].date, text: open[0].text } : { state: 'none' };
}
