/**
 * v2 리포트 × 윤달 「몰라요」 ∧ 두 후보인 나 — **원국 섹션째 없다 · 기둥 · 판단 · 대운 사유** 잠금(판정 `0364 §10` L5b · 03장 §2·§4 · 09장 §2-d).
 *
 * 앞 판: `openReport` 가 `{birth, hour, when}` 만 judge 에 넘겨 후보 · 달력 칸을 버렸다 ⇒ 평달 후보 단독 리포트가 노트 없이 섰다.
 * (그 입력으로 합친 트레이스를 직접 넣으면 `reportTexts` 가 `dayStem` 에서 던지고, 대운 줄은 `DAEUN_REASON` 에 `leap-unknown` 이 없어 던졌다.)
 *
 * 자:
 *   RL0 fixture — 959 쌍 · 25 한 후보 날.
 *   RL1 ★표본 ≥ 30(생시 없음 · 12 시 둘 다) — 던짐 0 · 맨 중괄호 0 · 「null」「undefined」 글자 0 · natal 섹션 0 ·
 *       섹션 차례 = 처분표 · 키(calendar .3 · judgment .leap · precision 첫 줄 .3 · 성별 줄 0) · 평달 후보 단독 리포트와 같은 셀 0.
 *       대조: 앞 판 꼴(judge 에 음력 칸을 안 싣는다)이면 평달 후보 단독과 같은 셀이 표본 전부(자가 실제로 무는지).
 *       ★대운 줄 문장(`daeunReasonText` · DOM 없음) = `step.daeun.9` — (136) 문장 자(0393 MU-RP3 이 여기서 운다).
 *   RL2 ★양력(표본 중) — `reportJudgeOf(person) === judgeToday` · 리포트 글자 동일. 윤달 확정 · 한 후보 날 — judge 가 음력 칸을 싣되
 *       계산 층 다섯 · 머리 · 입력 밖 글자는 양력 단독과 바이트 동일(0393 §2-4 C · (131) · 입력 줄 자체는 web/v2ReportCalendar.test.js RC4).
 *   RL3 ★핀 — 이미 박힌 핀(같은 키)을 다시 열면 핀이 이긴다(엔진 호출 0).
 *   RL4 ★글자 — 새 글자 둘 · 착지 하나 · 고침 하나가 처분표 글자 그대로(바이트).
 *   RL5 ★DOM(playwright 없으면 건너뜀) — 섹션 유무 · 부품 · `data-reason='leap-unknown'` · 입력 줄 음력 글자 · 맨 중괄호 0.
 *
 * ⚠️이 자가 못 보는 것: 색·크기(캡처) · vi(`_v2` 팩 없음) · 시 있는 판 중 12 시 외 · 959 쌍 전수 DOM(문장 표본 64 · DOM 3) · 판(`live-*.dc.html`) 글자.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { judgeToday } from '../engine/judge.js';
import { lunarToSolar, lunarMonthInfo } from '../engine/lunar.js';
import { LUNAR_TABLE } from '../locale/kr/lunarTable.js';
import { judgeInputOf } from './lunarJudgeInput.js';
import { openReport, _resetMemory } from './v2ReportPin.js';
import { isoToDisplay } from './ui/birthField.js';
import { reportTexts, reportJudgeOf, daeunReasonText } from './screens/v2-report-sections.js';
import { DAEUN_REASON as DAEUN_REASON_RAW } from './v2StepKeys.js';
import { strictKeys } from '../tools/_strict-keys.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const rd = (n) => JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2', n), 'utf8'));
const PACK = rd('report.json');
/* 껍데기(strictKeys) — 없는 키를 읽으면 조용히 undefined 가 되는 대신 터진다(silent read 자 · 0360 O1 선례). */
const STEP_RAW = rd('step.json');
const STEP = strictKeys(STEP_RAW, Object.keys(STEP_RAW), 'v2ReportLeapUnknown: STEP');
const DAEUN_REASON = strictKeys({ ...DAEUN_REASON_RAW }, Object.keys(DAEUN_REASON_RAW), 'v2ReportLeapUnknown: DAEUN_REASON');
const GANJI = rd('ganji.json');
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const WHEN = '2026-10-15';
const J = (x) => JSON.stringify(x);
const pad = (n) => String(n).padStart(2, '0');

const TWO = [];
const ONE = [];
const first = LUNAR_TABLE.firstYear;
for (let y = first; y < first + LUNAR_TABLE.years.length; y += 1) {
  const info = lunarMonthInfo(LUNAR_TABLE, y);
  if (info.status !== 'ok' || info.leapMonth === null) continue;
  for (let d = 1; d <= 30; d += 1) {
    const r = lunarToSolar(LUNAR_TABLE, { y, m: info.leapMonth, d, leap: null });
    if (r.status !== 'ok') continue;
    (r.dates.length === 2 ? TWO : ONE).push({ lunar: `${y}-${pad(info.leapMonth)}-${pad(d)}`, dates: r.dates });
  }
}
const personOf = (row, leap, hour) => {
  const cal = { cal: 'lunar', lunar: row.lunar, leap };
  const birth = leap === true ? row.dates[1] : row.dates[0];
  return { ...judgeInputOf({ birth, hour, cal }, LUNAR_TABLE), cal };
};

/** 화면 라우트(app.js)가 하는 그대로 — openReport 는 {birth, hour} 만 받고, judge 는 reportJudgeOf(person). */
function openAs(person, judge) {
  _resetMemory();
  return openReport({ birth: person.birth, hour: person.hour }, WHEN, {
    judge, packs: { report: PACK, ganji: GANJI }, savedAt: WHEN,
  });
}
const textsOf = (o) => reportTexts(PACK, o.trace, GANJI, (e) => e[0], o.pin);
const allLines = (texts) => texts.flatMap((s) => s.lines.map((l) => l.text));

test('RL0 fixture — 959 쌍 · 25 한 후보 날', () => {
  assert.equal(TWO.length, 959);
  assert.equal(ONE.length, 25);
});

test('RL1 ★두 후보인 나 — 던짐 0 · 원국 섹션 0 · 처분표 키 · 평달 후보 단독과 같은 셀 0 (표본 ≥ 30 × 생시 둘)', () => {
  const sample = TWO.filter((_, i) => i % 30 === 0);
  assert.ok(sample.length >= 30, `표본 ${sample.length}`);
  const bad = { thrown: 0, braces: 0, nullWord: 0, natal: 0, order: 0, keys: 0, genderLine: 0, sameAsNor: 0, daeunLine: 0 };
  let cells = 0;
  let ctlSame = 0;
  for (const row of sample) {
    for (const hour of [undefined, 12]) {
      const me = personOf(row, null, hour);
      assert.ok(Array.isArray(me.birthCandidates));
      let texts;
      try { texts = textsOf(openAs(me, reportJudgeOf(me))); } catch { bad.thrown += 1; continue; }
      cells += 1;
      const lines = allLines(texts);
      if (lines.some((x) => /\{[^}]*\}/.test(x))) bad.braces += 1;
      if (lines.some((x) => /null|undefined|NaN/.test(x))) bad.nullWord += 1;
      const ids = texts.filter((s) => !s.skipped).map((s) => s.id);
      if (ids.includes('natal')) bad.natal += 1;
      if (J(ids) !== J(['head', 'input', 'calendar', 'judgment', 'flow', 'today', 'precision', 'pin'])) bad.order += 1;
      const by = Object.fromEntries(texts.map((s) => [s.id, s.lines.map((l) => l.key)]));
      const want = hour === undefined ? ['report.r_precision.3', 'report.r_precision.birthTime'] : ['report.r_precision.3'];
      if (J(by.calendar) !== J(['report.r_calendar.3']) || J(by.judgment) !== J(['report.r_judgment.leap'])
        || J(by.today) !== J(['report.r_today.uncertain']) || J(by.precision) !== J(want)
        || J(by.flow) !== J(['report.r_flow.2', 'report.r_flow.3', 'report.r_flow.4'])) bad.keys += 1;
      if ((by.precision || []).includes('report.r_precision.gender')) bad.genderLine += 1;
      /* ★대운 줄 문장(OPEN-1 (136) · 0393 §3-1 MU-RP3) — DOM 자(RL5) 말고 이 문장 자도 대운 사유를 본다.
         DAEUN_REASON 에서 leap-unknown 이 빠지면 여기서 이름으로 운다. */
      const o = openAs(me, reportJudgeOf(me));
      let daeun = null;
      try { daeun = daeunReasonText(o.trace.flow.daeun.currentReason, STEP_RAW); } catch { daeun = null; }
      if (o.trace.flow.daeun.currentReason !== 'leap-unknown' || daeun !== STEP_RAW['step.daeun.9']) bad.daeunLine += 1;
      // 평달 후보 단독(앞 판 꼴) 리포트와 같으면 평달로 채운 것이다
      const nor = textsOf(openAs({ birth: row.dates[0], hour }, judgeToday));
      if (J(texts) === J(nor)) bad.sameAsNor += 1;
      // 대조 — 앞 판 꼴(음력 칸을 안 싣는 judge)은 평달 후보 단독과 같다(자가 무는지)
      if (J(textsOf(openAs(me, judgeToday))) === J(nor)) ctlSame += 1;
    }
  }
  assert.equal(cells, sample.length * 2);
  assert.deepEqual(bad, { thrown: 0, braces: 0, nullWord: 0, natal: 0, order: 0, keys: 0, genderLine: 0, sameAsNor: 0, daeunLine: 0 });
  assert.equal(ctlSame, cells, '대조가 무너졌다 — 앞 판 꼴이 평달 후보 단독과 같지 않다(자가 안 문다)');
});

/* ★RL2 갈림(0393 §2-4 C · (131)): 앞 판은 윤달 확정 · 한 후보 날도 judge = identity 로 잠갔다 — 그 잠금이 입력 줄이 양력으로 서는 결함을
   같이 얼렸다. 이제 양력만 identity · 음력 확정은 입력 층만 다르고 계산 층 · 입력 · 머리 밖 섹션 글자는 양력 단독과 바이트 동일. */
const calcLayers = (tr) => J({ calendar: tr.calendar, natal: tr.natal, judgment: tr.judgment, flow: tr.flow, today: tr.today });
test('RL2 ★양력 = judge 앞 판(identity) · 윤달 확정 · 한 후보 날 = 계산 층 · 입력 밖 글자 동일 (표본 ≥ 100)', () => {
  const people = [];
  for (const row of TWO.filter((_, i) => i % 40 === 0)) {
    people.push({ birth: row.dates[1] }, { birth: row.dates[1], hour: 7 });
    for (const leap of [false, true]) for (const hour of [undefined, 7]) people.push(personOf(row, leap, hour));
  }
  for (const row of ONE) people.push(personOf(row, null), personOf(row, null, 7));
  assert.ok(people.length >= 100, `표본 ${people.length}`);
  let lunar = 0;
  for (const person of people) {
    assert.equal(person.birthCandidates, undefined);
    const a = openAs(person, reportJudgeOf(person));
    const b = openAs({ birth: person.birth, hour: person.hour }, judgeToday);
    if (person.calendar === 'lunar') {
      lunar += 1;
      assert.notEqual(reportJudgeOf(person), judgeToday, `★음력인데 judge 가 안 감싸졌다 — ${J(person)}`);
      assert.equal(calcLayers(a.trace), calcLayers(b.trace), `★음력 확정의 계산 층이 바뀌었다 — ${J(person)}`);
      assert.equal(a.trace.input.calendar, 'lunar');
      const ta = textsOf(a).filter((s) => s.id !== 'head' && s.id !== 'input');
      const tb = textsOf(b).filter((s) => s.id !== 'head' && s.id !== 'input');
      assert.equal(J(ta), J(tb), `★입력 · 머리 밖 글자가 바뀌었다 — ${J(person)}`);
    } else {
      assert.equal(reportJudgeOf(person), judgeToday, `★양력인데 judge 가 감싸졌다 — ${J(person)}`);
      assert.equal(J(textsOf(a)), J(textsOf(b)));
    }
    const texts = textsOf(a);
    const ids = texts.filter((s) => !s.skipped).map((s) => s.id);
    assert.ok(ids.includes('natal'), '★일반 입력인데 원국이 빠졌다');
    assert.ok(!texts.find((s) => s.id === 'calendar').lines.some((l) => l.key === 'report.r_calendar.3'));
  }
  assert.ok(lunar >= 80, `음력 확정 표본 ${lunar}`);
});

test('RL3 ★핀 — 이미 박힌 핀(같은 키)을 다시 열면 핀이 이긴다(엔진 호출 0)', () => {
  const me = personOf(TWO[0], null, undefined);
  _resetMemory();
  const person = { birth: me.birth, hour: me.hour };
  const opts = { packs: { report: PACK, ganji: GANJI }, savedAt: WHEN };
  const a = openReport(person, WHEN, { ...opts, judge: reportJudgeOf(me) });
  assert.equal(a.fresh, true);
  let calls = 0;
  const b = openReport(person, WHEN, { ...opts, judge: () => { calls += 1; throw new Error('핀이 있는데 엔진을 불렀다'); } });
  assert.equal(b.fresh, false);
  assert.equal(b.engineCalls, 0);
  assert.equal(calls, 0);
  assert.equal(J(b.trace), J(a.trace));
  assert.equal(b.trace.input.confidence.calendar, 'partial');
  _resetMemory();
});

test('RL4 ★글자 — 새 글자 둘 · 착지 하나 · 고침 하나가 처분표 글자 그대로 · 대운 사유 키', () => {
  assert.equal(PACK['report.r_calendar.3'], '절기로 나눈 달을 기준으로, 하나로 정해지는 기둥만 세웠어요.');
  assert.equal(PACK['report.r_judgment.leap'], '세기를 하나로 정하지 못했어요. 용신 자리는 비워 둡니다.');
  assert.equal(PACK['report.r_precision.3'], '윤달 생일인지 몰라서 태어난 날이 두 날로 갈려요. 두 날에서 같게 나오는 것만 적었어요.');
  assert.equal(STEP['step.daeun.9'], '윤달 생일인지 몰라서 10년 운을 정할 수 없어요.');
  assert.equal(DAEUN_REASON['leap-unknown'], 'step.daeun.9');
  // 판정 글자 ⛔ uncertain 키를 빌리지 않는다
  assert.notEqual(PACK['report.r_judgment.leap'], PACK['report.r_judgment.uncertain']);
  // 그 밖 키 바이트 무변경(키 집합 = 앞 판 + 둘)
  assert.equal(Object.keys(PACK).length, 38);
});

/* ── DOM ─────────────────────────────────────────────────────────────── */
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };
function serve() {
  const server = createServer(async (req, res) => {
    const file = normalize(join(ROOT, decodeURIComponent((req.url || '/').split('?')[0])));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(body);
  });
  return new Promise((r, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => { server.off('error', reject); r(server); });
  });
}

test('RL5 ★DOM — 두 후보인 나(생시 없음 · 12 시) · 윤달 확정 · 양력', { skip: SKIP, timeout: 240000 }, async () => {
  const { chromium } = await import('playwright');
  const server = await serve();
  const port = server.address().port;
  const browser = await chromium.launch();
  const row = { lunar: '1941-06-01', dates: ['1941-06-25', '1941-07-24'] };
  const label = KO.birth.lunarDateLabel.replace('{date}', isoToDisplay(row.lunar));
  const cases = [
    { id: 'partial-nohour', birth: row.dates[0], hour: undefined, cal: { v: 1, cal: 'lunar', lunar: row.lunar, leap: null, solar: row.dates[0] } },
    { id: 'partial-hour12', birth: row.dates[0], hour: 12, cal: { v: 1, cal: 'lunar', lunar: row.lunar, leap: null, solar: row.dates[0] } },
    { id: 'solar', birth: '1990-05-17', hour: undefined, cal: null },
  ];
  try {
    for (const c of cases) {
      const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, locale: 'ko-KR' });
      const seed = { 'lumi:anonId': 'anon_fixed_harness', 'lumi:selfBirth': c.birth };
      if (Number.isInteger(c.hour)) seed['lumi:selfBirthHour'] = String(c.hour);
      if (c.cal) seed['lumi:selfBirthCal'] = JSON.stringify(c.cal);
      await ctx.addInitScript((kv) => { try { for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, v); } catch { /* 차단 */ } }, seed);
      const page = await ctx.newPage();
      await page.clock.setFixedTime(new Date(`${WHEN}T09:00:00`));
      await page.goto(`http://127.0.0.1:${port}/public/index.html#/v2/report`, { waitUntil: 'domcontentloaded' });
      await page.locator('[data-report-section]').first().waitFor({ state: 'attached', timeout: 20000 });
      await page.waitForTimeout(200);
      const got = await page.evaluate(() => ({
        ids: [...document.querySelectorAll('[data-report-section]')].map((s) => s.getAttribute('data-report-section')),
        text: document.body.innerText,
        lines: Object.fromEntries([...document.querySelectorAll('[data-report-section]')].map((s) => [
          s.getAttribute('data-report-section'), [...s.querySelectorAll('.v2-report__line')].map((l) => l.textContent.trim())])),
        reason: [...document.querySelectorAll('[data-report-part="daeun-reason"]')].map((e) => ({ r: e.getAttribute('data-reason'), t: e.textContent.trim() })),
        inputs: Object.fromEntries([...document.querySelectorAll('[data-report-part="input-row"]')].map((e) => [e.getAttribute('data-input'), e.querySelector('.v2-report__input-value').textContent.trim()])),
        pillars: [...document.querySelectorAll('[data-report-part="pillar"]')].map((e) => e.hasAttribute('data-empty')),
        emptyBand: document.querySelectorAll('[data-report-section="judgment"] [data-report-part="band"][data-empty]').length,
      }));
      assert.ok(!/\{[^}]*\}/.test(got.text), `${c.id}: 맨 중괄호`);
      assert.ok(!/\bnull\b|undefined|NaN/.test(got.text), `${c.id}: null 글자`);
      if (c.cal) {
        assert.ok(!got.ids.includes('natal'), `${c.id}: natal 섹션이 DOM 에 있다`);
        assert.deepEqual(got.lines.calendar, [PACK['report.r_calendar.3']]);
        assert.deepEqual(got.lines.judgment, [PACK['report.r_judgment.leap']]);
        assert.deepEqual(got.pillars, [false, true, true, true]);
        assert.equal(got.emptyBand, 1);
        assert.equal(got.lines.precision[0], PACK['report.r_precision.3']);
        assert.ok(!got.lines.precision.includes(PACK['report.r_precision.gender']));
        assert.equal(got.lines.precision.length, c.hour === undefined ? 2 : 1);
        assert.deepEqual(got.reason, [{ r: 'leap-unknown', t: STEP['step.daeun.9'] }]);
        assert.equal(got.lines.head[0], PACK['report.r_head.1'].replace('{birthDate}', label).replace('{when}', WHEN));
        assert.equal(got.inputs.birth, label);
        assert.equal(got.inputs.calendar, KO.v2steps.reportCalendarValue.lunar);
        assert.equal(got.lines.today[0], PACK['report.r_today.uncertain']);
      } else {
        assert.ok(got.ids.includes('natal'), `${c.id}: 일반 입력인데 원국이 빠졌다`);
        assert.ok(got.reason.every((x) => x.r !== 'leap-unknown'));
        assert.equal(got.lines.calendar[0], PACK['report.r_calendar.2']);
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
});
