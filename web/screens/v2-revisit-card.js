// v2 오늘 면 「다시 열기」 카드 — 판 RC33-W 23a(회수 · 묻기 · 답한 뒤) · 판정 0428 §5 R5-23a · 장 09 §2-g · 10장 §3.
//
// ★걸음이 아니다 · 새 슬롯 0 — 같은 날 ④ 를 마친 면을 **다시 열었을 때** ④ 아래(작은 카드 셋 다음)에 한 장이 선다. 진행 막대 4 / 4 그대로.
// ★플래그 features.v2Revisit(코드 기본 false · kr 설정 true[2026-11-21 Kenny 「고지 없이 켜기」] · vn false) — 꺼지면 DOM 0 · 저장 쓰기 0.
// ★닿는 길 = v2 오늘 면(renderV2TodaySteps)뿐. 옛 ritual 갈래 · 회사 3b · 생일 폼에는 붙이지 않는다.
// ★글자 = i18n v2revisit.* (컴프 23a 원문 · vi 는 번역 대기 표식). 본문 = 그날 이미 본 {final} 을 다시 쓴다(새 문장 0).
// ★시계 0 — 날짜 문자열(그 면의 날)만 받는다. 아침 · 저녁 글자 0.
// ⛔서버 0 · GA4 0 · 시드 · 트레이스 · plan 입력 0.
//
// ⚠️이 파일 주석에 backtick 을 안 쓴다 — qa-gate 의 screen literal 검사가 backtick 을 문자열 구분자로 읽는다.
// ⚠️던지는 글자에 한글을 안 쓴다(screen literal 검사).

import { t } from '../i18nClient.js';
import { flag, v2ArtRun } from '../flags.js';
import { decide } from '../revisit.js';
import { recordRevisitPending, answerRevisit, listRevisit } from '../revisitStore.js';

/** 플래그 이름 하나 — 읽는 쪽(시험)이 이 상수를 수입한다. */
export const REVISIT_FLAG = 'v2Revisit';

/** 손잡이 셋 — 답 글자 · 기호 키 · 글자 키(차례 = 컴프 23a). */
const HANDLES = Object.freeze([
  Object.freeze({ answer: 'o', glyph: 'v2revisit.glyphYes', label: 'v2revisit.askYes' }),
  Object.freeze({ answer: 't', glyph: 'v2revisit.glyphSome', label: 'v2revisit.askSome' }),
  Object.freeze({ answer: 'x', glyph: 'v2revisit.glyphNo', label: 'v2revisit.askNo' }),
]);

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

/** 답한 뒤 — 「기억해 둘게요」 한 줄(컴프 23a 접힘). */
function doneCard() {
  const d = el('div', 'v2-revisit v2-revisit--done');
  d.setAttribute('data-role', 'revisit');
  const mark = el('span', 'v2-revisit__done-mark', t('v2revisit.glyphDone'));
  mark.setAttribute('aria-hidden', 'true');
  d.appendChild(mark);
  d.appendChild(el('span', 'v2-revisit__done-text', t('v2revisit.doneText')));
  return d;
}

/** 묻기 — 그날 문장 · 물음 · 손잡이 셋 · 안내(컴프 23a). */
function askCard(decision, today) {
  const c = el('div', 'v2-revisit v2-revisit--ask');
  c.setAttribute('data-role', 'revisit');
  c.appendChild(el('div', 'v2-revisit__sentence', decision.text));
  c.appendChild(el('div', 'v2-revisit__question', t('v2revisit.askQuestion')));
  const handles = el('div', 'v2-revisit__handles');
  handles.setAttribute('data-role', 'handles');
  for (const h of HANDLES) {
    const b = el('button', 'v2-revisit__handle');
    b.type = 'button';
    b.setAttribute('data-answer', h.answer);
    const g = el('span', 'v2-revisit__glyph', t(h.glyph));
    g.setAttribute('aria-hidden', 'true');
    b.appendChild(g);
    b.appendChild(el('span', 'v2-revisit__label', t(h.label)));
    b.addEventListener('click', () => {
      if (!answerRevisit(decision.date, today, h.answer)) return;   // 이미 답했거나 저장이 막혔다 — 접지 않는다(거짓 확인 0)
      const done = doneCard();
      c.replaceWith(done);
      if (flag('v2Art')) {
        for (const button of handles.children) button.disabled=true;
        v2ArtRun(done,done,'fade',()=>{},{duration:160});
      }
    });
    handles.appendChild(b);
  }
  c.appendChild(handles);
  c.appendChild(el('div', 'v2-revisit__note', t('v2revisit.askNote')));
  return c;
}

/** 답 글자 → 기호 키(칸 7 이 그 주 답 그대로를 적는다). */
const GLYPH_OF = Object.freeze({ o: 'v2revisit.glyphYes', t: 'v2revisit.glyphSome', x: 'v2revisit.glyphNo' });

/** 주간 회고 — 그 주 마지막으로 ○ 를 누른 문장 + 응답 7칸(컴프 23b · 읽기 · 손잡이 0 · 숫자 · % 0). */
function weekCard(decision) {
  const c = el('div', 'v2-revisit v2-revisit--week');
  c.setAttribute('data-role', 'revisit');
  c.appendChild(el('div', 'v2-revisit__week-label', t('v2revisit.weekLabel')));
  c.appendChild(el('div', 'v2-revisit__week-sentence', t('v2revisit.quote').replace('{text}', decision.text)));
  const row = el('div', 'v2-revisit__week-row');
  for (const cell of decision.cells) {
    const empty = !cell.answer;
    const n = el('span', empty ? 'v2-revisit__week-cell v2-revisit__week-cell--empty' : 'v2-revisit__week-cell',
      empty ? t('v2revisit.glyphEmpty') : t(GLYPH_OF[cell.answer]));
    row.appendChild(n);
  }
  c.appendChild(row);
  return c;
}

/** 「처음 {o}를 누른 문장」 — 글자 · ○ 굵게 · 글자 세 조각(컴프 23c 가 ○ 만 굵게 둔다). 템플릿은 i18n 이고 {o} 자리만 코드가 채운다. */
function pairLabel(key) {
  const [pre, post] = t(key).split('{o}');
  const label = el('div', 'v2-revisit__pair-label');
  const o = el('span', 'v2-revisit__pair-o', t('v2revisit.glyphYes'));
  label.append(pre, o, post);
  return label;
}

/** 30일 회고 — 그 기간 처음 ○ 를 누른 문장 · 마지막으로 ○ 를 누른 문장 두 칸(문장은 따옴표 없이 그대로 — 컴프 23c .tws 에 바깥 따옴표가 없다 · 같은 틀 · 같은 크기 · 화살표 · 선 · 해석 0 · 컴프 23c). */
function monthCard(decision) {
  const c = el('div', 'v2-revisit v2-revisit--month');
  c.setAttribute('data-role', 'revisit');
  c.appendChild(el('div', 'v2-revisit__week-label v2-revisit__month-label', t('v2revisit.monthLabel')));
  for (const [key, one] of [['v2revisit.monthFirst', decision.first], ['v2revisit.monthLast', decision.last]]) {
    const box = el('div', 'v2-revisit__pair-box');
    box.appendChild(pairLabel(key));
    box.appendChild(el('div', 'v2-revisit__pair-sentence', one.text));
    c.appendChild(box);
  }
  return c;
}

/**
 * ④ 에 닿았다 = 그날 문장을 봤다 — 그 문장을 남긴다(다음 날 한 번 더 보이려면 문장이 있어야 한다 · 한 날 한 줄).
 * 플래그가 꺼져 있으면 아무것도 안 쓴다. 카드는 안 만든다(방금 마친 것은 「다시 열기」 가 아니다).
 * @param {string} today 그 면의 날(plan 의 날 · 시계 아님)
 * @param {string} finalText 화면에 선 그날 {final}
 */
export function v2RevisitMark(today, finalText) {
  if (!flag(REVISIT_FLAG)) return;
  recordRevisitPending(today, finalText);
}

/**
 * ④ 에서 멈춘 면을 **다시 열었을 때** 부른다. 플래그가 꺼져 있으면 null(쓰기도 0).
 *
 * @param {string} today 그 면의 날(plan 의 날 · 시계 아님)
 * @param {string} finalText 화면에 선 그날 {final}
 * @returns {HTMLElement|null} 구분선 + 카드를 든 한 덩어리 — 그날 보일 것이 없으면 null
 */
export function v2RevisitCard(today, finalText) {
  if (!flag(REVISIT_FLAG)) return null;
  v2RevisitMark(today, finalText);
  const d = decide(listRevisit(), today);
  if (d.state === 'none') return null;
  const slot = el('div', 'v2-revisit-slot');
  slot.setAttribute('data-role', 'revisit-slot');
  const seam = el('div', 'v2-revisit-seam');
  seam.setAttribute('data-role', 'seam');
  slot.appendChild(seam);
  const body = { done: () => doneCard(), weekly: () => weekCard(d), month: () => monthCard(d), ask: () => askCard(d, today) }[d.state];
  slot.appendChild(body());
  return slot;
}
