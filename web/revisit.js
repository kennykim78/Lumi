/**
 * v2 오늘 면 「다시 열기」 상태 판 — 회수 · (주간 · 30일 은 뒤 판) — 장 09 §2-g · 10장 §3 · 판정 `0428 §5` R5.
 *
 * 순수 — DOM · 저장소 · 전역 · 시계 0. 받는 것 = journal 항목 + 그 면의 날짜 문자열(YYYY-MM-DD). 시 · 분을 읽는 코드는 이 파일에 없다.
 * ★걸음이 아니다 · 새 슬롯 0 · 시드 · 트레이스 · plan 입력 0(갈래 = 10장 ⓒ 진행도). 이 파일은 시드 닫힘 안에서 import 되지 않는다(시험 A10).
 *
 * 항목 꼴(`lumi:journal` · kind 하나 추가): `{ date, kind:'revisit', text, at, answer?, answeredOn? }`
 *   date = 문장이 선 날(④ 를 마친 날) · text = 그날 {final}(이미 본 문장) · answer = 'o'|'t'|'x' · answeredOn = 답한 날.
 *
 * 판 하나(하루에 하나):
 *   done — 오늘 답했다(같은 날 두 번 묻지 않는다 · 접힘)
 *   ask  — 아직 답 없는 문장 중 **그날(D) 또는 다음 날(D+1)** 인 것 가운데 가장 오래된 하나
 *   none — 그 밖(무응답 문장은 D+1 이 지나면 사라진다)
 */

export const KIND = 'revisit';
export const ANSWERS = Object.freeze(['o', 't', 'x']);

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** 'YYYY-MM-DD' → 일 번호(UTC 자정 기준 · 시계 아님). 형식이 아니면 null. */
function dayNo(s) {
  if (typeof s !== 'string' || !ISO.test(s)) return null;
  return Math.round(Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10))) / 86400000);
}

/**
 * @param {Array<object>} entries `listJournal()` 결과(다른 kind 가 섞여 있어도 된다)
 * @param {string} today 그 면의 날(plan 의 날)
 * @returns {{state:'none'}|{state:'done', answer:string}|{state:'ask', date:string, text:string}}
 */
export function decide(entries, today) {
  const T = dayNo(today);
  if (T === null) throw new Error('revisit.decide: today must be YYYY-MM-DD');
  const mine = (Array.isArray(entries) ? entries : []).filter((e) => e && e.kind === KIND && dayNo(e.date) !== null);
  const doneToday = mine.find((e) => ANSWERS.includes(e.answer) && dayNo(e.answeredOn) === T);
  if (doneToday) return { state: 'done', answer: doneToday.answer };
  const open = mine
    .filter((e) => !e.answer && typeof e.text === 'string' && e.text && (T - dayNo(e.date) === 0 || T - dayNo(e.date) === 1))
    .sort((a, b) => dayNo(a.date) - dayNo(b.date));
  return open.length ? { state: 'ask', date: open[0].date, text: open[0].text } : { state: 'none' };
}
