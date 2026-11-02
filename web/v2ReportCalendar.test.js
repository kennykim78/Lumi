/**
 * v2 리포트 × 달력 — 핀 키의 달력 칸 (130) · 윤달 확정 음력 「나」 입력 층 (131) · 후보 숫자 안 냄 (125)ⓒ
 * (판정 0393 §2-4 C · §3-1 행 RP · 0394 §3-2 RP).
 *
 * 자:
 *   RC1 ★(130) 양력 키 바이트 동일 — 양력 표본 ≥ 30 × 생시 셋 · 옛 키(정의대로 다시 지은 문자열)와 같다.
 *       잠그는 뮤턴트 = MU-RP2(양력 키에 칸을 붙임).
 *   RC2 ★(130) 겹침 0 — 윤달 959 쌍 + 한 후보 25 날 전수 · 같은 양력 X 를 쓰는 「나」 갈래(양력 · 음력 몰라요 · 음력 평달 확정 ·
 *       음력 윤달 확정)의 핀 키가 서로 다르다. 대조: 옛 꼴 키면 그 갈래들이 전부 겹친다(자가 무는지).
 *       잠그는 뮤턴트 = MU-RP1(키에서 달력 칸을 뺌).
 *   RC3 ★(130) M8 꼴 — 같은 기기 · 같은 날 양력 X 로 연 뒤 음력 몰라요(평달 후보 X)로 열면 옛 핀이 안 이긴다(새로 박힌다 · partial).
 *   RC4 ★(131) 윤달 확정 · 한 후보 확정 음력 「나」 — 리포트 머리 · 받은 것 줄이 음력 글자(birthLabelOf 꼴) · 트레이스 입력 달력 = lunar ·
 *       계산 층(입력 밖 다섯)은 양력 단독 계산과 바이트 동일 · 양력 「나」 리포트 글자는 앞 판 꼴과 바이트 동일.
 *   RC5 ★(125)ⓒ 리포트 글자에 세기 점수 · 부분 수가 안 나온다 — 표식 값(98765.4321 · 12345.678)을 심은 트레이스로 잰다.
 *
 * ⚠️이 자가 못 보는 것: DOM(받은 것 넷 줄의 달력 칸 · 부품 — 그건 RL5 · F0 M6 · M9 의 몫 · 여기선 트레이스 칸까지만) ·
 *   vi(_v2 팩 없음) · 진짜 브라우저 localStorage(가짜 저장소) · 화면이 이 함수를 부르는지(라우트 → renderV2ReportSections → openReportOf
 *   한 줄은 코드 읽기 · RL5 DOM 이 실제 길).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { judgeToday } from '../engine/judge.js';
import { lunarToSolar, lunarMonthInfo } from '../engine/lunar.js';
import { LUNAR_TABLE } from '../locale/kr/lunarTable.js';
import { v2PersonOf } from './lunarCalendar.js';
import { isoToDisplay } from './ui/birthField.js';
import { pinKey, _resetMemory } from './v2ReportPin.js';
import { reportTexts, receivedText, openReportOf } from './screens/v2-report-sections.js';
import { initI18n } from './i18nClient.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const rd = (n) => JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2', n), 'utf8'));
const PACK = rd('report.json');
const GANJI = rd('ganji.json');
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const WHEN = '2026-10-15';
const J = (x) => JSON.stringify(x);
const pad = (n) => String(n).padStart(2, '0');

/* i18n 을 실제 ko 사전으로 — 브라우저 밖 t() 는 키를 그대로 주므로(i18nClient 머리) 파일을 읽는 fetch 를 끼운다. */
const realFetch = globalThis.fetch;
globalThis.fetch = async (url) => {
  const u = new URL(String(url));
  if (u.protocol !== 'file:') throw new Error(`v2ReportCalendar.test: 바깥 요청 ${u}`);
  const body = readFileSync(fileURLToPath(u), 'utf8');
  return { ok: true, status: 200, json: async () => JSON.parse(body) };
};
await initI18n('ko');
globalThis.fetch = realFetch;

/** ★옛 키 — 판정 0364 §10-5 의 꼴을 **정의대로 다시 짓는다**(⛔구현을 베끼지 않는다). */
const oldKey = (birth, hour, when) => `lumi:v2report:${birth}${Number.isInteger(hour) ? `:h${hour}` : ''}:${when}`;

/* 윤달 있는 해의 윤달 날 전수 — 두 후보(959) · 한 후보(25). */
const TWO = [];
const ONE = [];
for (let y = LUNAR_TABLE.firstYear; y < LUNAR_TABLE.firstYear + LUNAR_TABLE.years.length; y += 1) {
  const info = lunarMonthInfo(LUNAR_TABLE, y);
  if (info.status !== 'ok' || info.leapMonth === null) continue;
  for (let d = 1; d <= 30; d += 1) {
    const r = lunarToSolar(LUNAR_TABLE, { y, m: info.leapMonth, d, leap: null });
    if (r.status !== 'ok') continue;
    (r.dates.length === 2 ? TWO : ONE).push({ lunar: `${y}-${pad(info.leapMonth)}-${pad(d)}`, dates: r.dates });
  }
}

/** 라우트가 하는 그대로 — 저장 메타(lumi:selfBirthCal 꼴) → v2PersonOf. */
const lunarMe = (row, leap, hour) => {
  const birth = leap === true ? row.dates[1] : row.dates[0];
  return v2PersonOf({ birth, hour, cal: { v: 1, cal: 'lunar', lunar: row.lunar, leap, solar: birth } });
};
const solarMe = (birth, hour) => v2PersonOf({ birth, hour, cal: null });

function fakeStorage() {
  const map = new Map();
  return {
    map,
    get length() { return map.size; },
    key(i) { return [...map.keys()][i] ?? null; },
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
  };
}
function withStorage(store, fn) {
  const had = Object.prototype.hasOwnProperty.call(globalThis, 'localStorage');
  const prev = globalThis.localStorage;
  globalThis.localStorage = store;
  _resetMemory();
  try { return fn(); } finally {
    if (had) globalThis.localStorage = prev; else delete globalThis.localStorage;
    _resetMemory();
  }
}
const PACKS = { report: PACK, ganji: GANJI };
const open = (person, when = WHEN) => openReportOf(person, when, { packs: PACKS, savedAt: when });
const textsOf = (o) => reportTexts(PACK, o.trace, GANJI, undefined, o.pin);

test('RC0 fixture — 959 쌍 · 25 한 후보 날', () => {
  assert.equal(TWO.length, 959);
  assert.equal(ONE.length, 25);
});

test('RC1 ★(130) 양력 「나」 핀 키 = 옛 키와 바이트 동일 (표본 ≥ 30 × 생시 셋)', () => {
  const births = [];
  for (let i = 0; i < 40; i += 1) {
    const y = 1950 + i;
    births.push(`${y}-${pad(1 + (i % 12))}-${pad(1 + ((i * 7) % 28))}`);
  }
  let n = 0;
  for (const birth of births) {
    for (const hour of [undefined, 0, 13]) {
      const me = solarMe(birth, hour);
      assert.equal(pinKey(me, WHEN), oldKey(birth, hour, WHEN), `★양력 키가 바뀌었다 — ${J(me)}`);
      assert.equal(pinKey({ ...me, calendar: 'solar' }, WHEN), oldKey(birth, hour, WHEN), '★calendar:solar 를 실은 양력 키가 바뀌었다');
      n += 1;
    }
  }
  assert.equal(n, 120);
});

test('RC2 ★(130) 같은 양력 X 를 쓰는 「나」 갈래 넷의 핀 키 겹침 0 (959 쌍 + 25 날 전수) · 대조 = 옛 꼴이면 전부 겹친다', () => {
  let groups = 0;
  let overlap = 0;
  let oldOverlap = 0;
  const seen = new Set();
  for (const hour of [undefined, 7]) {
    for (const row of TWO) {
      const x = row.dates[0];
      const y = row.dates[1];
      // 평달 후보 X 를 쓰는 셋 · 윤달 후보 Y 를 쓰는 둘
      const atX = [solarMe(x, hour), lunarMe(row, null, hour), lunarMe(row, false, hour)];
      const atY = [solarMe(y, hour), lunarMe(row, true, hour)];
      for (const g of [atX, atY]) {
        groups += 1;
        const keys = g.map((p) => pinKey(p, WHEN));
        if (new Set(keys).size !== keys.length) overlap += 1;
        const olds = g.map((p) => oldKey(p.birth, p.hour, WHEN));
        if (new Set(olds).size === 1) oldOverlap += 1;
        for (const k of keys.slice(1)) seen.add(k);
      }
    }
    for (const row of ONE) {
      const x = row.dates[0];
      const g = [solarMe(x, hour), lunarMe(row, null, hour)];
      groups += 1;
      const keys = g.map((p) => pinKey(p, WHEN));
      if (new Set(keys).size !== keys.length) overlap += 1;
      if (oldKey(g[0].birth, g[0].hour, WHEN) === oldKey(g[1].birth, g[1].hour, WHEN)) oldOverlap += 1;
    }
  }
  assert.equal(groups, 2 * (959 * 2 + 25));
  assert.equal(oldOverlap, groups, '대조가 무너졌다 — 옛 꼴 키가 갈래를 이미 가른다(자가 안 문다)');
  assert.equal(overlap, 0, `★핀 키가 겹친 묶음 ${overlap}/${groups}`);
  // 음력 「나」 키도 lumi: 접두 안(「내 데이터 삭제」 가 잡는다)
  for (const k of seen) assert.ok(k.startsWith('lumi:v2report:'), k);
});

test('RC3 ★(130) M8 꼴 — 같은 기기 · 같은 날 양력 X → 음력 몰라요(평달 후보 X) 로 바꿔 열면 옛 핀이 안 이긴다', () => {
  const rows = TWO.filter((_, i) => i % 100 === 0);
  assert.ok(rows.length >= 9);
  withStorage(fakeStorage(), () => {
    for (const row of rows) {
      const a = open(solarMe(row.dates[0], undefined));
      assert.equal(a.fresh, true);
      assert.equal(a.trace.input.confidence.calendar, 'confirmed');
      const b = open(lunarMe(row, null, undefined));
      assert.equal(b.fresh, true, `★옛 양력 핀이 이겼다 — ${row.lunar}`);
      assert.equal(b.engineCalls, 1);
      assert.equal(b.trace.input.confidence.calendar, 'partial');
      // 되돌려 열면 각자 자기 핀(엔진 호출 0)
      assert.equal(open(solarMe(row.dates[0], undefined)).engineCalls, 0);
      assert.equal(open(lunarMe(row, null, undefined)).engineCalls, 0);
    }
  });
});

/** 계산 층(입력 밖) — 이 자는 「입력 줄만 바뀌고 셈은 안 바뀐다」를 본다. */
const calcLayers = (tr) => J({ calendar: tr.calendar, natal: tr.natal, judgment: tr.judgment, flow: tr.flow, today: tr.today });

test('RC4 ★(131) 윤달 확정 · 한 후보 확정 음력 「나」 — 머리 · 받은 것 줄 = 음력 글자 · 입력 달력 lunar · 계산 층 바이트 동일', () => {
  const people = [];
  for (const row of TWO.filter((_, i) => i % 60 === 0)) {
    for (const leap of [false, true]) for (const hour of [undefined, 7]) people.push({ row, leap, me: lunarMe(row, leap, hour) });
  }
  for (const row of ONE) people.push({ row, leap: null, me: lunarMe(row, null, undefined) });
  assert.ok(people.length >= 3 * 20, `표본 ${people.length}`);
  const bad = { calendar: 0, lunarDate: 0, head: 0, input: 0, solarShown: 0, calc: 0, natal: 0 };
  for (const { row, me } of people) {
    assert.equal(me.birthCandidates, undefined);
    _resetMemory();
    const o = open(me);
    const inp = o.trace.input;
    if (inp.calendar !== 'lunar' || inp.confidence.calendar !== 'confirmed') bad.calendar += 1;
    if (inp.lunarDate !== row.lunar) bad.lunarDate += 1;
    const label = KO.birth.lunarDateLabel.replace('{date}', isoToDisplay(row.lunar))
      + (inp.leapMonth === true ? ` ${KO.birth.leapMonthMark}` : '');
    const texts = textsOf(o);
    const head = texts.find((s) => s.id === 'head').lines[0].text;
    if (!head.includes(label)) bad.head += 1;
    if (!receivedText(o.trace).includes(label)) bad.input += 1;
    if (head.includes(me.birth)) bad.solarShown += 1;
    const plain = judgeToday({ birth: me.birth, hour: me.hour, when: WHEN }, {});
    if (calcLayers(o.trace) !== calcLayers(plain)) bad.calc += 1;
    if (!texts.some((s) => s.id === 'natal' && !s.skipped)) bad.natal += 1;
  }
  _resetMemory();
  assert.deepEqual(bad, { calendar: 0, lunarDate: 0, head: 0, input: 0, solarShown: 0, calc: 0, natal: 0 });
});

test('RC4b ★양력 「나」 리포트 글자 = 앞 판 꼴(judge 에 {birth,hour,when}) 과 바이트 동일 (표본 ≥ 30)', () => {
  let n = 0;
  for (let i = 0; i < 32; i += 1) {
    const birth = `${1960 + i}-${pad(1 + (i % 12))}-${pad(2 + (i % 26))}`;
    const me = solarMe(birth, i % 2 ? 9 : undefined);
    _resetMemory();
    const a = textsOf(open(me));
    const plain = judgeToday({ birth: me.birth, hour: me.hour, when: WHEN }, {});
    plain.when = WHEN;
    _resetMemory();
    const pin = open(me).pin;
    assert.equal(J(a), J(reportTexts(PACK, plain, GANJI, undefined, pin)), `★양력 리포트 글자가 바뀌었다 — ${birth}`);
    n += 1;
  }
  _resetMemory();
  assert.equal(n, 32);
});

test('RC5 ★(125)ⓒ 리포트 글자에 세기 점수 · 부분 수가 안 나온다 — 표식 값을 심은 트레이스(양력 · uncertain · 윤달 몰라요)', () => {
  const SCORE = 98765.4321;
  const PART = 12345.678;
  // uncertain 판(용신 null) 하나를 찾아 둔다 — 05 §6
  let uncertain = null;
  for (let i = 0; i < 4000 && !uncertain; i += 1) {
    const d = new Date(Date.UTC(1950, 0, 1) + i * 86400000 * 7).toISOString().slice(0, 10);
    const tr = judgeToday({ birth: d, when: WHEN }, {});
    if (!tr.judgment.yongshin) uncertain = { birth: d };
  }
  assert.ok(uncertain, 'uncertain 판을 못 찾았다(표본 창을 넓혀라)');
  const people = [solarMe('1990-05-17', 10), solarMe(uncertain.birth, undefined), lunarMe(TWO[0], null, undefined)];
  let seenNumbers = 0;
  for (const me of people) {
    _resetMemory();
    const o = open(me);
    const tr = JSON.parse(J(o.trace));
    // 원래 수가 화면에 나오는지 — 소수 값만(정수는 날짜 · 나이와 겹친다)
    const s = tr.judgment.strength;
    if (s && typeof s.score === 'number' && !Number.isInteger(s.score)) {
      const shown = J(reportTexts(PACK, tr, GANJI, undefined, o.pin));
      if (shown.includes(String(s.score))) seenNumbers += 1;
    }
    if (tr.judgment.strength) {
      tr.judgment.strength.score = SCORE;
      tr.judgment.strength.parts = Object.fromEntries(Object.keys(tr.judgment.strength.parts || { a: 0 }).map((k) => [k, PART]));
    }
    const out = J(reportTexts(PACK, tr, GANJI, undefined, o.pin)) + receivedText(tr);
    assert.ok(!out.includes('98765') && !out.includes('12345'), `★세기 숫자가 글자에 섰다 — ${me.birth}`);
  }
  _resetMemory();
  assert.equal(seenNumbers, 0);
});

test('RC6 ★(130) 화면 길(openReportOf)로 연 저장 키 — 같은 양력 X 의 양력 · 음력 몰라요 · 음력 평달 확정이 서로 다른 키 (959 쌍 전수) · QA-5', () => {
  /* RC2 는 pinKey(v2PersonOf) 를 직접 재서 openReportOf 의 keyPerson 조립(leapMonth 칸)을 못 본다 — 이 자는 실제 저장소에 쓰인 키 개수를 센다.
     기대는 정의대로: 세 사람이 서로 달라야 하므로 열고 나면 lumi:v2report: 키 정확히 3개. */
  let groups = 0;
  let collide = 0;
  withStorage(fakeStorage(), () => {
    const store = globalThis.localStorage;
    for (const row of TWO) {
      store.map.clear(); _resetMemory();
      const ps = [solarMe(row.dates[0], undefined), lunarMe(row, null, undefined), lunarMe(row, false, undefined)];
      for (const p of ps) open(p);
      groups += 1;
      const keys = [...store.map.keys()].filter((k) => k.startsWith('lumi:v2report:'));
      if (keys.length !== 3) collide += 1;
    }
  });
  assert.equal(groups, 959);
  assert.equal(collide, 0, `★화면 길 키가 겹친 묶음 ${collide}/${groups}`);
});
