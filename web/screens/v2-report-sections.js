// 뼈대 — 리포트 면(층을 순서대로 펼친다) · 판정 0282 §3 · 규칙 0278 §4
//
// ★문 뒤에 세운다 — 링크 없는 별도 라우트(#/v2/report). ⛔v1 #/report 무접촉.
//
// ★이 면은 **걸음이 없다**(09장 §2-b·§2-d): 걸음 0 · 액션 0 · 도구 0.
//   층을 **차례대로** 펼치는 자리만 있다 ⇒ 하네스가 셀 「걸음」도 없다(완주 표에서 면이 다르다).
//
// ★★**리포트는 재렌더다**(15장 §0 v2 · 09장 §2-d 꼬리) — 슬롯들이 **저장된 트레이스**를 읽는다.
//   ⇒ 2026-09-23(0290 §2-①)에 그 자리가 섰다: web/v2ReportPin.js 가 여는 순간 답을 얼리고,
//     다시 열면 **엔진을 안 부르고** 그 트레이스를 다시 그린다(reportStored 표지가 내려갔다).
//   ★핀 줄의 자리표시(엔진 판·저장 시각)는 **레코드에서** 온다 — 지금 값을 넣으면 그건 핀이 아니다.
//
// ⚠️★이 파일 주석에 backtick 을 안 쓴다 — qa-gate 의 screen literal 검사가
//   backtick 을 문자열 구분자로 읽어서 주석 속 한글을 노출 리터럴로 센다.

import { t } from '../i18nClient.js';
import { loadV2Pack } from '../v2Pack.js';
import { judgeToday } from '../../engine/judge.js';
import { reportSections, fillOrMark, R_INPUT, R_FLOW } from '../v2ReportKeys.js';
import { pillarName, dayStemName, PACK as GANJI_PACK } from '../v2Ganji.js';
import { openReport } from '../v2ReportPin.js';
import { birthLabelOf } from '../lunarCalendar.js';
import { SCORE_BY_BAND, cardNameKey, DAEUN_REASON } from '../v2StepKeys.js';
import { SKELETON_ATTR, line, mark, ensureV2Styles, focusStepHeading } from './v2-skeleton-bits.js';

/** 이 화면이 쓰는 팩 이름 하나. */
export const PACK = 'report';

/** ★바깥이 읽는 자리 — 섹션 하나의 표지(하네스가 이 이름으로 센다). */
export const SECTION_ATTR = 'data-report-section';

export { SKELETON_ATTR };

/**
 * 섹션마다의 글자 — ⛔DOM 없음(그래서 시험이 이 함수를 바로 잰다).
 *
 * 돌려주는 줄: `{id, lines:[{text, unfilled}], skipped:boolean, why}`.
 * ★`skipped` = **섹션째 없다**(09장 §2-d 「빈 섹션 0」). ⛔빈 칸으로 그리지 않는다.
 *
 * @param {Record<string,string>} pack loadV2Pack('report') 결과
 * @param {object} trace 11장 트레이스
 */
export function reportTexts(pack, trace, ganjiPack = null, elementLabel = undefined, pin = null) {
  if (!pack || typeof pack !== 'object') throw new TypeError('v2-report-sections: pack is required');
  const pick = (key) => {
    const v = pack[key];
    /* ★모르면 터진다 — 팩에 없는 키를 빈 칸으로 때우지 않는다. */
    if (typeof v !== 'string') throw new Error(`v2-report-sections: pack key missing '${key}'`);
    return v;
  };
  /* ★채울 수 있는 것만 채운다 — **사실을 옮기는 것**이지 고르는 것이 아니다(제4조).
     ★★간지 이름이 **04장에 박혔다**(2026-09-22 · `0286` §1-ⓑ) ⇒ `{pillar}`·`{dayStem}` 도 채운다
     (`web/v2Ganji.js` · 팩 `ganji` · 오행 글자는 i18n 에 이미 있다). ⛔글자를 지어내지 않았다. */
  const values = { birthDate: birthShown(trace), when: trace.when || trace.input.when };
  /* ⚠️오행 글자는 **주입**이다(기본값 = i18n) — `t()` 는 브라우저 밖에서 키를 그대로 준다(`v2Ganji` 머리).
     ★원국이 비면(윤달 몰라요 · 03장 §2) 일간이 없다 — natal 섹션이 설 때만 계산한다(0364 §10). */
  if (ganjiPack && Number.isInteger(trace.natal && trace.natal.dayStem)) {
    values.dayStem = elementLabel
      ? dayStemName(ganjiPack, trace.natal.dayStem, elementLabel)
      : dayStemName(ganjiPack, trace.natal.dayStem);
  }
  /* ★★자리표시 **이름을 팩에서 읽는다**(⛔코드가 한글을 들지 않는다 · 불변 #2).
     `{r_input}` 문장은 자리가 하나다 — 그 이름이 무엇이든 **받은 것**으로 채운다.
     ⚠️자리가 둘 이상이 되면 **첫 자리만** 채워지고 나머지는 「빈 값」 자가 센다(조용히 안 넘어간다). */
  const inputSlot = (String(pack[R_INPUT] || '').match(/\{([^{}]+)\}/) || [])[1];
  if (inputSlot) values[inputSlot] = receivedText(trace);

  /* ★★**운 네 줄은 줄마다 다른 기둥**이다(09장 §2-d `{r_flow}`: 대운·세운·월운·일진) ⇒
     `{pillar}` 를 **줄마다** 채운다. ⛔한 값으로 네 줄을 채우면 네 줄이 같은 것을 말한다.
     ⚠️대운 줄은 `flow.daeun.current` 가 있을 때만 서고(`reportSections` 가 건다),
     `{startAge}`·`{endAge}` 는 그때 **그 줄에서만** 쓰인다. */
  const flowValue = (key) => {
    if (!ganjiPack) return {};
    const f = trace.flow;
    const cur = f.daeun && f.daeun.current;
    if (key === R_FLOW[0] && cur) {
      return { pillar: pillarName(ganjiPack, cur.pillar), startAge: cur.startAge, endAge: cur.endAge };
    }
    if (key === R_FLOW[1]) return { pillar: pillarName(ganjiPack, f.year.pillar) };
    if (key === R_FLOW[2]) return { pillar: pillarName(ganjiPack, f.month.pillar) };
    if (key === R_FLOW[3]) return { pillar: pillarName(ganjiPack, f.day.pillar) };
    return {};
  };

  /* ★★핀 줄의 자리표시는 **레코드에서** 온다(15장 §0-1 ①) — ⛔지금 값을 넣으면 핀이 아니다. */
  if (pin) {
    values.engineVersion = pin.engineVersion || undefined;
    values.savedAt = pin.savedAt || undefined;
  }

  return reportSections(trace, pin).map((s) => {
    const keys = s.keys || (s.key ? [s.key] : []);
    return {
      id: s.id,
      skipped: keys.length === 0,
      why: s.why || null,
      lines: keys.map((k) => ({ key: k, ...fillOrMark(pick(k), { ...values, ...flowValue(k) }) })),
    };
  });
}

/**
 * ★**받은 것** — `{받은 항목}` 자리에 들어갈 글자(09장 §2-d `{r_input}` 「받은 것을 그대로」).
 *
 * ★11-3o — 라벨 나열이 아니라 **완결 문장**을 공백으로 잇는다(i18n `v2steps.reportReceived`).
 *   생시 이름은 `saju.hourOptions` 의 12 시진 = 사람이 **고른 그 목록**이다.
 * ⛔안 받은 것은 **안 적는다** — 「모른다고 한 것」은 `{r_precision}` 이 맡는다(같은 말을 두 곳에서 안 한다).
 * ⚠️시진 번호는 엔진 규약 `((h+1)>>1)%12` 로 낸다 — 라벨 차례가 그 차례다(`web/app.js HOUR_BRANCH_VALUES`).
 */
export function receivedText(trace) {
  const got = [t('v2steps.reportReceived.birth', { date: birthShown(trace) })];
  const name = hourName(trace.input.birthTime);
  /* ⛔이름을 못 찾으면 **번호를 쓰지 않는다** — 그 자리는 비워 두고 자가 세게 둔다(조용한 오답 금지). */
  if (name) got.push(t('v2steps.reportReceived.hour', { hour: name }));
  return got.join(' ');
}

/**
 * ★생일 글자 한 곳 — 윤달 「몰라요」 ∧ 두 후보(`confidence.calendar === 'partial'`)면 `input.birthDate` 가 null 이다(11장 §2-b).
 * 그때는 「나」의 생일 글자와 같은 함수(`birthLabelOf` · Q-3)로 음력 글자를 낸다. 그 밖은 앞 판 그대로 `input.birthDate`.
 */
function birthShown(trace) {
  const inp = trace.input;
  const conf = inp.confidence || {};
  if (conf.calendar === 'partial' && typeof inp.lunarDate === 'string' && Array.isArray(inp.birthCandidates)) {
    const solar = inp.birthCandidates[0];
    return birthLabelOf(solar, { cal: 'lunar', lunar: inp.lunarDate, leap: null, solar }, (iso) => iso, t);
  }
  /* ★윤달 확정 · 한 후보 확정 음력(0393 §2-4 C · (131)) — 같은 함수로 음력 글자(윤달이면 표지). 윤달 답 = 트레이스 입력 그대로. */
  if (inp.calendar === 'lunar' && typeof inp.lunarDate === 'string' && typeof inp.birthDate === 'string') {
    const solar = inp.birthDate;
    return birthLabelOf(solar, { cal: 'lunar', lunar: inp.lunarDate, leap: inp.leapMonth === true, solar }, (iso) => iso, t);
  }
  return inp.birthDate;
}

/** 생시 → 12 시진 이름(사람이 고른 그 목록). 없거나 못 찾으면 `null`. */
function hourName(h) {
  if (typeof h !== 'number') return null;
  const names = t('saju.hourOptions');
  return Array.isArray(names) ? (names[((h + 1) >> 1) % 12] || null) : null;
}

/** 윤달 「몰라요」 ∧ 두 후보일 때 judge 로 넘기는 음력 칸(v2-today-steps.js 의 LUNAR_KEYS · v2-board-lenses.js 의 LEAP_UNKNOWN_KEYS 와 같은 이름). */
const LUNAR_KEYS = Object.freeze(['calendar', 'leapMonth', 'lunarDate', 'birthCandidates']);

/**
 * ★리포트가 첫 핀을 만들 때 부르는 judge — openReport 가 넘기는 입력은 늘 {birth, hour, when} 이다.
 * 사람이 음력이면 음력 칸을 싣는다:
 *   윤달 「몰라요」 ∧ 두 후보(birthCandidates) — 엔진이 한 벌로 합친다(11장 §2-b · 판정 0364 §10).
 *   윤달 확정 · 한 후보 확정 — 입력 층(달력 · 윤달 답 · 음력 날짜)만 받은 그대로 선다 · 계산 층은 양력 단독과 바이트 동일
 *     (판정 0393 §2-4 C · OPEN-1 (131) · 시험 web/v2ReportCalendar.test.js RC4).
 * 양력은 judge 입력이 앞 판과 바이트 동일(감싸지 않는다).
 * @param {{birth:string, hour?:number, calendar?:string, birthCandidates?:string[]}} person
 * @param {function} judge 기본 judgeToday
 */
export function reportJudgeOf(person, judge = judgeToday) {
  if (!person || person.calendar !== 'lunar') return judge;
  return (input, opts) => {
    const wide = { ...input };
    for (const k of LUNAR_KEYS) if (person[k] !== undefined) wide[k] = person[k];
    return judge(wide, opts);
  };
}

/**
 * ★리포트를 연다 — 화면이 부르는 **유일한 자리**(시험 web/v2ReportCalendar.test.js 가 이 함수를 바로 잰다 · DOM 없음).
 * @param {{birth:string, hour?:number}} person 라우트의 v2PersonOf 결과
 * @param {string} when 'YYYY-MM-DD'
 * @param {{packs:object, savedAt?:string, judge?:function}} deps
 */
export function openReportOf(person, when, deps = {}) {
  /* ★핀 키의 달력 칸(0393 §2-4 C · (130)) — 음력일 때만 세 칸을 싣는다 · 양력 = 앞 판 {birth, hour} 그대로(키 바이트 동일). */
  const keyPerson = person.calendar === 'lunar'
    ? { birth: person.birth, hour: person.hour, calendar: 'lunar', leapMonth: person.leapMonth, lunarDate: person.lunarDate }
    : { birth: person.birth, hour: person.hour };
  /* ★성별 칸(0394 §3-3 EN ⓓ) — F/M 일 때만 싣는다(핀 키 :gF/:gM · judge 입력 gender) · 없음 = 위 꼴 그대로(키 바이트 동일). */
  if (person.gender === 'F' || person.gender === 'M') keyPerson.gender = person.gender;
  return openReport(keyPerson, when, {
    judge: reportJudgeOf(person, deps.judge), packs: deps.packs, savedAt: deps.savedAt,
  });
}

/* 날짜(YYYY-MM-DD)는 좁은 화면에서 하이픈 자리에서 갈린다 — 날짜만 한 덩어리로 묶는다(글자는 그대로). */
function keepDates(p) {
  const parts = p.textContent.split(/([0-9]{4}-[0-9]{2}-[0-9]{2})/);
  if (parts.length === 1) return p;
  p.textContent = '';
  parts.forEach((part, i) => {
    if (i % 2 === 0) { p.append(part); return; }
    const date = document.createElement('span');
    date.className = 'v2-report__date';
    date.textContent = part;
    p.append(date);
  });
  return p;
}

/**
 * 화면을 그린다. ⛔라우터 말고는 아무도 안 부른다(링크 0).
 *
 * @param {{birth:string, hour?:number}} person
 * @param {string} when 'YYYY-MM-DD'
 */
export function renderV2ReportSections(person, when) {
  const root = document.createElement('section');
  root.className = 'v2-report';
  root.setAttribute('data-subject', 'self');            // 주어 격자 — 혼자 보는 리포트는 1인칭
  ensureV2Styles(document, 'report');                   // ★v2 옷(토큰 + 공용 + 이 면의 층 카드)

  /* ★★리포트 **머리는 `{r_head}`** 다(2026-09-23 · `0293` · 7판 7h 판정 1) —
     앞 판의 `{reportTitle}` 은 **뼈대의 표지 이름**이었고 그것이 의뢰로 옮겨 적혔다(감독 결함).
     ⇒ 제목 자리를 따로 두지 않는다 — 아래 `head` 섹션이 그 자리다. 표지(`reportChrome`)가 내려갔다. */

  const body = document.createElement('div');
  body.className = 'v2-report__body';
  root.appendChild(body);

  /* One message with a retry (failed packs are not cached). Focus follows: the button again, or the first line of the report. */
  const showMissing = () => {
    const missing = line('t-body', t('v2steps.packMissing'));
    missing.setAttribute('role', 'alert');
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'btn btn--ghost tap';
    retry.setAttribute('data-act', 'v2-pack-retry');
    retry.textContent = t('common.retry');
    retry.addEventListener('click', () => {
      load().then(() => {
        const again = body.querySelector('[data-act="v2-pack-retry"]');
        if (again) again.focus(); else focusStepHeading(body.querySelector('.v2-report__line'));
      });
    });
    body.replaceChildren(missing, retry);
  };

  const open = ([pack, ganjiPack, stepPack, tarotPack]) => {
    if (!pack || !ganjiPack || !stepPack || !tarotPack) { showMissing(); return; }
    body.replaceChildren();
    /* ★★**핀**(15장 §0-1 · `0290` §2-①) — 있으면 **그 트레이스를 다시 그리고**(엔진 호출 0),
       없으면 **한 번 계산해서 박는다**. ⛔이 화면은 판단을 안 만든다 — 얼린 답을 편다.
       ⚠️저장이 실패해도(용량·차단) **화면은 선다** — 그 사실을 속성으로 든다(⛔말없이 넘어가지 않는다). */
    const opened = openReportOf(person, when, { packs: { report: pack, ganji: ganjiPack }, savedAt: when });
    if (!opened.saved) root.setAttribute('data-pin-unsaved', opened.reason || '1');
    root.setAttribute('data-pin', opened.fresh ? 'fresh' : 'stored');

    for (const s of reportTexts(pack, opened.trace, ganjiPack, undefined, opened.pin)) {
      /* ★★**섹션째 없다**(09장 §2-d · 규약 7 · `0295 §2`) — ⛔자국을 **하나도** 안 남긴다.
         ⚠️앞 판은 빈 `div` 에 표지(`[{tarot}]` 꼴)를 달았고 **그것이 캡처에 보였다** — 규칙 위반이었다.
         ⇒ 표지도, 빈 칸도, 속성도 없다. 없는 층은 **DOM 에서도 없다**(노드를 만들지도 않는다). */
      if (s.skipped) continue;
      const sec = document.createElement('div');
      sec.className = `v2-report__section v2-report__section--${s.id}`;
      sec.setAttribute(SECTION_ATTR, s.id);
      /* ★★층 머리 줄(0309 §2-2 · 컴프 6a~6c · RC16-D 8e) — **이름 한 줄**. ⛔층 번호 0(없는 층이 빈 번호로 드러난다)
         · ⛔오른쪽 mono 슬롯 이름 0(컴프 주석이다). 머리·핀 층은 머리 줄이 **없다**(카드가 곧 머리 · 한 줄). */
      if (LAYER_HEAD.includes(s.id)) sec.appendChild(layerHead(s.id));
      sec.append(...layerHelp(s.id, opened.saved));
      for (const l of s.lines) {
        sec.appendChild(keepDates(line('t-body v2-report__line', l.text)));
        /* ★못 채운 자리표시는 **이름을 세어** 표지로 낸다(⛔간지 이름을 지어내지 않는다). */
        for (const name of l.unfilled) sec.appendChild(mark('reportFills', name));
      }
      /* ★★**문장이 가리키는 부품**(0309 §3-3 3-b) — 줄 **아래**에 선다. 값은 전부 트레이스에서 온다. */
      for (const node of layerParts(s.id, opened.trace, { ganji: ganjiPack, step: stepPack, tarot: tarotPack })) {
        sec.appendChild(node);
      }
      body.appendChild(sec);
    }
  };

  const load = () => {
    const waiting = line('t-caption t-faint', t('common.loading'));
    waiting.setAttribute('role', 'status');
    body.replaceChildren(waiting);
    return Promise.all([loadV2Pack(PACK), loadV2Pack(GANJI_PACK), loadV2Pack('step'), loadV2Pack('tarot')])
      .then(open)
      .catch((error) => { console.error(error); showMissing(); });
  };
  load();

  return root;
}

/* ── 층 머리 줄 · 부품(0309 §3-3 3-b · 컴프 6a~6c · RC16-D 8e) ─────────────────────────
   ★바깥이 읽는 자리 — 부품은 data-report-part 로만 센다(web/v2ReportParts.test.js · 모양·글자로 안 찾는다).
   ⛔여기 한글 0 — 글자는 전부 t(v2steps.report*) · element.* · v2steps.reversed 와 팩(ganji·step·tarot)이다.
   ⛔점수 숫자 0 — 배지는 밴드 글자(step.score.*)이고 수는 오행 개수뿐이다(분포 = 사실).
   ★★0311 §5 3-b 로 선 것: 받은 것 줄 넷(생일 · 시각 · 곳 · 달력 — 8e) · 모르는 것 칩(8e ②) ·
   십성·십이운성 줄 이름(04장) · 대운 두 줄 이름 + 이유 한 줄(팩 step.daeun.6~8).
   ⚠️이 조각이 안 하는 것: 세기 배지(0311 3b-2 보류 — 글자 동음이의) ·
   성별 모름 두 줄의 **지금 대운 값**(트레이스에 없다 — 11장 §2 는 성별 null 이면 current: null · ⛔화면이 계산 안 한다). */

/** 부품 속성 — 시험이 이 이름으로 센다. */
export const PART_ATTR = 'data-report-part';
/** 층 머리 줄 속성. */
export const HEAD_ATTR = 'data-report-head';

/** 머리 줄이 서는 층(0309 §2-2 표 · r_head·r_pin 은 머리 줄 없음). ⛔글자는 i18n v2steps.reportLayer. */
const LAYER_HEAD = Object.freeze(['input', 'calendar', 'natal', 'judgment', 'flow', 'today', 'tarot', 'final', 'relation', 'precision']);

/** 기둥 차례 — 연주 · 월주 · 일주 · 시주(04장). */
const PILLAR_ORDER = Object.freeze(['year', 'month', 'day', 'hour']);

/** 시기별 운 줄 차례 — 대운 · 세운 · 월운 · 일진(09장 §2-d). */
const FLOW_ORDER = Object.freeze(['daeun', 'year', 'month', 'day']);

function node(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined && text !== null) el.textContent = String(text);
  return el;
}

function part(tag, cls, name, text) {
  const el = node(tag, cls, text);
  el.setAttribute(PART_ATTR, name);
  return el;
}

/** 팩에서 한 글자 — ★모르면 터진다(빈 칸으로 때우지 않는다). */
function packText(pack, key) {
  const v = pack && pack[key];
  if (typeof v !== 'string' || !v) throw new Error(`v2-report-sections: pack key missing '${key}'`);
  return v;
}

/**
 * 층 설명(0451③ P2-3) — 서는 층에만. 머리 줄이 없는 두 층(head · pin)은 제목 한 줄을 따로 둔다.
 * 저장에 실패했으면 pin 층은 저장 설명 대신 실패 설명을 낸다.
 */
function layerHelp(id, saved) {
  const out = [];
  if (id === 'head') out.push(node('h2', 'v2-report__title', t('v2steps.reportTitle')));
  if (id === 'pin') out.push(node('h2', 'v2-report__title', t('v2steps.reportPinTitle')));
  const key = id === 'pin' && !saved ? 'unsaved' : id;
  out.push(node('p', 'v2-report__help', t(`v2steps.reportHelp.${key}`)));
  return out;
}

function layerHead(id) {
  const head = node('div', 'v2-report__head');
  head.setAttribute(HEAD_ATTR, id);
  head.appendChild(node('span', 'v2-report__head-name', t(`v2steps.reportLayer.${id}`)));
  return head;
}

/**
 * ★밴드 배지 — favor 밴드 다섯은 **한 배지**(컴프 6a 주석 · 시기별 운 · 오늘 · 관계).
 * 밴드가 없으면 **빈 배지 자리**(컴프 6b 「밴드 자리 · 빔」 — 그 주석 글자는 안 쓴다).
 */
function bandBadge(favor, stepPack, flow) {
  const el = part('span', 'v2-report__band', 'band');
  if (flow) el.setAttribute('data-flow', flow);
  if (!favor) {
    el.classList.add('v2-report__band--empty');
    el.setAttribute('data-empty', '');
    return el;
  }
  const key = SCORE_BY_BAND[favor.band];
  if (!key) throw new Error(`v2-report-sections: unknown favor band '${favor.band}'`);
  el.setAttribute('data-band', favor.band);
  el.textContent = packText(stepPack, key);
  return el;
}

/** 층 id → 그 층 카드 안 부품들(줄 아래). 없으면 빈 배열. */
function layerParts(id, trace, packs) {
  if (id === 'input') return [inputParts(trace)];
  if (id === 'precision') return unknownChips(trace);
  if (id === 'calendar') return [calendarParts(trace, packs)];
  if (id === 'natal') return natalParts(trace, packs);
  if (id === 'judgment') return trace.judgment.yongshin ? [] : [bandBadge(null, packs.step, null)];
  if (id === 'flow') return [flowParts(trace, packs)];
  if (id === 'today') return [bandBadge(trace.today.favor, packs.step, null)];
  if (id === 'tarot') return trace.tarot ? [tarotParts(trace, packs)] : [];
  return [];
}

/**
 * 받은 것 줄 넷 — 생일 · 시각 · 곳 · 달력(컴프 8e · 판정 0311 3b-1). 값은 **입력 그대로**(트레이스 input) ·
 * 모르는 칸은 「모름」(8e ②). ⛔새 값 0 — 시각은 사람이 고른 12 시진 이름 · 달력은 03장 두 갈래.
 */
function inputParts(trace) {
  const inp = trace.input;
  const box = node('div', 'v2-report__inputs');
  const rows = [
    ['birth', birthShown(trace) || null],
    ['hour', hourName(inp.birthTime)],
    ['place', inp.birthPlace || null],
    ['calendar', inp.calendar ? t(`v2steps.reportCalendarValue.${inp.calendar}`) : null],
  ];
  for (const [k, v] of rows) {
    const row = part('div', 'v2-report__input-row', 'input-row');
    row.setAttribute('data-input', k);
    row.appendChild(node('span', 'v2-report__input-label', t(`v2steps.reportInput.${k}`)));
    const value = node('span', 'v2-report__input-value', v === null ? t('v2steps.reportInput.unknown') : v);
    if (v === null) { value.classList.add('v2-report__input-value--unknown'); row.setAttribute('data-unknown', ''); }
    row.appendChild(value);
    box.appendChild(row);
  }
  return box;
}

/**
 * 모르는 것 칩 — 「시각 모름」 · 「곳 모름」(컴프 8e ② · 판정 0311 3b-3). 트레이스 `input.confidence` 가 unknown 인 것만.
 * ⛔칩 글자가 없는 미지(성별)는 칩을 안 짓는다 — 그 사실은 이 층의 문장이 이미 말한다.
 */
function unknownChips(trace) {
  const conf = trace.input.confidence || {};
  const which = [['hour', conf.birthTime], ['place', conf.birthPlace]].filter(([, c]) => c === 'unknown');
  if (!which.length) return [];
  const row = node('div', 'v2-report__unknowns');
  for (const [k] of which) {
    const chip = part('span', 'v2-report__unknown', 'unknown-chip', t(`v2steps.reportUnknown.${k}`));
    chip.setAttribute('data-unknown', k);
    row.appendChild(chip);
  }
  return [row];
}

/** 네 기둥 — 時柱 없으면 **빈 카드**(칸은 선다 · 값만 없다 · 컴프 6b). */
function calendarParts(trace, packs) {
  const row = node('div', 'v2-report__pillars');
  for (const k of PILLAR_ORDER) {
    const p = trace.calendar.pillars[k];
    const cell = part('span', 'v2-report__pillar', 'pillar');
    cell.setAttribute('data-pillar', k);
    cell.appendChild(node('span', 'v2-report__pillar-label', t(`v2steps.reportPillar.${k}`)));
    if (p) cell.appendChild(node('span', 'v2-report__pillar-value', pillarName(packs.ganji, p)));
    else {
      cell.classList.add('v2-report__pillar--empty');
      cell.setAttribute('data-empty', '');
    }
    row.appendChild(cell);
  }
  return row;
}

/** 오행 분포 · 십성 · 십이운성 나열 — 차례는 트레이스가 준 차례 그대로. */
function natalParts(trace, packs) {
  const n = trace.natal;
  const elements = node('div', 'v2-report__elements');
  for (const [el, count] of Object.entries(n.elements.counts)) {
    const chip = part('span', 'v2-report__element', 'element');
    chip.setAttribute('data-element', el);
    chip.appendChild(node('span', 'v2-report__element-name', t(`element.${el}`)));
    chip.appendChild(part('span', 'v2-report__element-count', 'element-count', count));
    elements.appendChild(chip);
  }
  /* ★★줄 이름이 섰다(0311 §2-2 R3 · 04장 글자) — 표: 머리 줄(기둥 이름) · 「십성」 줄 · 「십이운성」 줄.
     ⚠️차례는 트레이스 차례(기둥마다 한 칸) · 그 기둥에 운성이 없으면 **빈 칸**(값을 짓지 않는다). */
  const grid = node('div', 'v2-report__natal-grid');
  grid.setAttribute('data-cols', String(n.tenGods.length));
  const stageOf = Object.fromEntries(n.twelveStages.map((s) => [s.pillar, s.stage]));
  grid.appendChild(node('span', 'v2-report__natal-rowname'));
  for (const g of n.tenGods) {
    const head = node('span', 'v2-report__natal-label', t(`v2steps.reportPillar.${g.pillar}`));
    head.setAttribute('data-pillar', g.pillar);
    grid.appendChild(head);
  }
  const rowName = (k) => {
    const el = part('span', 'v2-report__natal-rowname', 'natal-row', t(`v2steps.reportNatalRow.${k}`));
    el.setAttribute('data-row', k);
    return el;
  };
  grid.appendChild(rowName('tenGod'));
  for (const g of n.tenGods) {
    const gods = [g.stem, g.branch].filter(Boolean).map((k) => packText(packs.ganji, `ganji.tenGod.${k}`));
    const cell = part('span', 'v2-report__ten-god', 'tenGod', gods.join(' · '));
    cell.setAttribute('data-pillar', g.pillar);
    grid.appendChild(cell);
  }
  grid.appendChild(rowName('stage'));
  for (const g of n.tenGods) {
    const s = stageOf[g.pillar];
    const cell = s ? part('span', 'v2-report__stage', 'stage', packText(packs.ganji, `ganji.stage.${s}`)) : node('span', 'v2-report__stage');
    cell.setAttribute('data-pillar', g.pillar);
    grid.appendChild(cell);
  }
  return [elements, grid];
}

/**
 * 시기별 운 네 줄 + 밴드 배지. ★대운은 **지금 선 대운**이 있으면 한 줄(배지 채움).
 * ★★없으면(0311 §5 3-b · 3b-4 · §11 판정 B 한 줄) — ⛔빈 배지 0 · ⛔간지 열 나열 0:
 *   「대운」 한 줄 + 배지 자리에 **이유 한 줄**(팩 step.daeun.6~9 · `currentReason` 4 — 0364 §11-2).
 *   ★성별 모름도 **같은 모양**이다(이유 키만 gender-unknown) — 시각 모름과 한 모양.
 *     트레이스의 방향 둘(`direction`·`age`·`sequence` 2-배열)은 화면에 안 낸다(09장 `{daeun}` · 11장 §2 current: null).
 *     ⛔방향을 고르지 않는다 · ⛔방향별 「지금」을 말하지 않는다(가정 밴드 둘 중 하나는 거짓 — 제3조).
 */
function flowParts(trace, packs) {
  const box = node('div', 'v2-report__flow');
  const f = trace.flow;
  for (const k of FLOW_ORDER) {
    if (k === 'daeun') {
      const d = f.daeun;
      if (d.current) {
        box.appendChild(flowRow(k, bandBadge(d.current.favor, packs.step, k)));
        continue;
      }
      box.appendChild(flowRow(k, daeunReason(d.currentReason, packs.step)));
      continue;
    }
    box.appendChild(flowRow(k, bandBadge(f[k].favor, packs.step, k)));
  }
  return box;
}

/**
 * 지금 대운이 없는 이유 **문장**(DOM 없음 · 문장 자 RL1 이 바로 잰다 — OPEN-1 (136) · 0393 §3-1 MU-RP3).
 * ★모르면 터진다(이유 표에 없는 이유 · 팩에 없는 키).
 */
export function daeunReasonText(currentReason, stepPack) {
  const key = DAEUN_REASON[currentReason];
  if (!key) throw new Error(`v2-report-sections: unknown daeun currentReason '${currentReason}'`);
  return packText(stepPack, key);
}

/** 지금 대운이 없는 이유 한 줄(팩 step.daeun.6~9 · 이유 4 — 0364 §11-2) — ★모르면 터진다. */
function daeunReason(currentReason, stepPack) {
  const el = part('span', 'v2-report__daeun-reason', 'daeun-reason', daeunReasonText(currentReason, stepPack));
  el.setAttribute('data-reason', currentReason);
  return el;
}

function flowRow(k, badge) {
  const row = part('div', 'v2-report__flow-row', 'flow-row');
  row.setAttribute('data-flow', k);
  row.appendChild(node('span', 'v2-report__flow-label', t(`v2steps.reportFlow.${k}`)));
  if (badge) row.appendChild(badge);
  return row;
}

/** 카드 — 뽑은 수만큼(컴프 6a 세 장). 역방향이면 그 배지(오늘 면과 같은 글자). */
function tarotParts(trace, packs) {
  const row = node('div', 'v2-report__cards');
  for (const p of trace.tarot.positions) {
    const card = part('span', 'v2-report__card', 'card');
    card.appendChild(node('span', 'v2-report__card-name', packText(packs.tarot, cardNameKey(p.card.id))));
    /* ★★정방향도 알약으로 적는다(2026-09-28 · `0313 §3` 리포트-3 · 오늘 면 T3 와 같은 고침 · 같은 글자 키 둘). */
    if (p.reversed) card.appendChild(node('span', 'v2-report__card-reversed', t('v2steps.reversed')));
    else card.appendChild(node('span', 'v2-report__card-upright', t('tarot.upright')));
    row.appendChild(card);
  }
  return row;
}
