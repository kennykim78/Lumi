/**
 * v2 오늘 면 「다시 열기」 저장 — 판정 `0428 §5` R5 · 10장 §3 「회수 · 회고 답」 행.
 *
 * 자리 = `lumi:journal`(기존 키 재사용 · `kind:'revisit'` 하나 추가 · 새 키 0). 수명 = 「내 데이터 삭제」 까지(`clearRitual` 이 지운다).
 * ⛔서버 0 · GA4 0 · 시드 · 트레이스 · plan 입력 0. 저장하는 문장은 사용자가 **이미 본** {final} 이고 답은 ○ △ × 글자 하나다.
 */
import { listJournal, addJournal, patchJournal } from './ritualStore.js';
import { KIND, ANSWERS } from './revisit.js';

/** 그날 ④ 를 마친 문장을 남긴다 — 한 날 한 줄(첫 문장이 그날의 문장이다). @returns {boolean} 새로 남겼으면 true */
export function recordRevisitPending(date, text) {
  if (!date || typeof text !== 'string' || !text) return false;
  if (listJournal().some((e) => e.kind === KIND && e.date === date)) return false;
  return addJournal({ date, kind: KIND, text, at: date });
}

/**
 * 답을 남긴다 — 하루에 하나 · 문장당 한 번 · ○ △ × 만.
 * @param {string} sentenceDate 문장이 선 날
 * @param {string} today 답한 날(그 면의 날)
 * @param {string} answer 'o'|'t'|'x'
 * @returns {boolean}
 */
export function answerRevisit(sentenceDate, today, answer) {
  if (!ANSWERS.includes(answer) || !sentenceDate || !today) return false;
  const rows = listJournal().filter((e) => e.kind === KIND);
  if (rows.some((e) => e.answer && e.answeredOn === today)) return false;
  const row = rows.find((e) => e.date === sentenceDate);
  if (!row || row.answer) return false;
  return patchJournal(sentenceDate, KIND, { answer, answeredOn: today });
}

/** 회수 항목만(읽기). */
export function listRevisit() {
  return listJournal().filter((e) => e.kind === KIND);
}
