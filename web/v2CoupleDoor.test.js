/**
 * v2 궁합 **문**(플래그 `v2CoupleDoor`) · 상대 주입 · 상대 음력 — 판정 `0364 §3 DD` = `0362 §10-4 DD` 그대로 + 덧 ①~④
 *   (근거 `0362 §9-4` D-a~h · 03장 §1 :24 「평달 가정 금지」 · 11장 §2-b).
 *
 * 노드(DOM 0 · 화면 draw 가 부르는 같은 함수):
 *   N1 D-a 주소 갈음 — `#/couple`(쿼리 없음 · ?s=bond · ?s=date · ?p=) → `#/v2/couple`(face=friend|lover · p=) · 그 밖 ?s= = 면 없음.
 *   N2 v2 주소 쿼리 읽기 — face 는 friend|lover 만 · p 는 그대로.
 *   N3 ★?p= 상대 = 폼으로 친 상대와 **같은 judgePair 입력**(트레이스 바이트) — 저장된 시가 있으면 시까지 · 생일 꼴 아니면 null(폼으로).
 *   N4 ★(덧 ③) 상대 윤달 「몰라요」 ∧ 두 후보(959 중 표본 ≥ 30 × 나 3 × 면 4) — 노트 = coupleNullThem · aToB null ·
 *      화면 끝단 값이 상대 **평달 후보만의 값**과 같은 셀 0. 대조: 평달 후보 한 벌이면 노트 0 · 걸음이 선다.
 *      나도 몰라요면 coupleNullBoth.
 *   N5 ★양력 · 윤달 확정 상대 — judgeCouple 입력 = 앞 판 {birth, hour} 바이트 동일(L4 의 나 쪽과 같은 규칙).
 *   N6 플래그 — 기본 false · kr · vn 설정 false(⛔켜는 커밋 0 · K-022 Q1 ③).
 * 브라우저(playwright · 없으면 건너뜀 · 시계 · anonId 고정):
 *   B1 ★켠 판(lumi:flagOverrides) — #/couple 넷 → #/v2/couple 갈음 · 뒤로 가기 = 앞 화면(막다른 길 0) · ?s=bond → 「친구」 미리 골라짐.
 *   B2 ★꺼진 판 — 넷 다 #/couple 그대로 v1 · 홈 카드 bond/date = #/couple?s= (켠 판 = #/v2/couple?face=).
 *   B3 ★?p= 주입 = 손으로 친 같은 사람(걸음 글자 · 궁합 액션 레코드 같음) · 폼 없이 고르기에서 선다.
 *   B4 ★(D-h) KR 상대 칸에 달력 고르기 · VN 0 · 음력 윤달 「몰라요」 상대 → 노트 them 1 · 걸음 0.
 *   B5 ★(D-g · 0362 §9-4 · OPEN-1 (128)) v1 진입 폼으로 산 리포트 1 건 → 보관함 재열람이 켠 판 · 꺼진 판에서 같은 pair_key · 같은 화면.
 *
 * ⚠️★이 자가 못 보는 것: 꺼진 판의 v1 화면 **바이트**를 HEAD 와 대는 것(그건 일회 하네스 원자료 `_workspace/0364/DD/` 몫 —
 *   이 파일은 「v1 이 선다」까지만) · 959 전수(표본 36) · 시 있는 상대의 몰라요 · 360 뷰포트 · 다크 · 상대 보기(curious) 왕복에서
 *   상대 음력 후보가 넘어가는지 · 두 사람 방(DR 몫).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { judgePair } from '../engine/judge.js';
import { lunarToSolar, lunarMonthInfo } from '../engine/lunar.js';
import { LUNAR_TABLE } from '../locale/kr/lunarTable.js';
import { judgeInputOf } from './lunarJudgeInput.js';
import { savePartnerHour, _resetMemory as resetHour } from './partnerHour.js';
import * as couple from './screens/v2-couple-steps.js';
import * as flags from './flags.js';
/* 0394 SS — 상대 칸 선택 칸(부르는 이름 · 태어난 시)이 접힌 두 행으로 선다(판 RC29-S 20a ⓐ) · 행을 눌러 편 뒤 채운다. */
const OPEN_FOLD = () => { for (const r of [...document.querySelectorAll('[data-act="optRow"]')]) r.click(); if (document.activeElement) document.activeElement.blur(); };   // 편 칸이 가져간 포커스를 놓는다(앞 판 = 처음 포커스 0)

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
const TAROT = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/tarot.json'), 'utf8'));
const WHEN = '2026-10-15';
const J = (x) => JSON.stringify(x);
const FACES = [null, 'friend', 'lover', 'work'];
const MES = [{ birth: '1990-05-15' }, { birth: '1985-12-24', hour: 10 }, { birth: '2000-01-01' }];

const has = (name) => typeof couple[name] === 'function';

/* 0360 L3 sweep.mjs:12-22 과 같은 집합 — 윤달이 있는 해의 그 달 · 두 후보 날(959). */
const pad = (n) => String(n).padStart(2, '0');
const TWO = [];
for (let y = LUNAR_TABLE.firstYear; y < LUNAR_TABLE.firstYear + LUNAR_TABLE.years.length; y += 1) {
  const info = lunarMonthInfo(LUNAR_TABLE, y);
  if (info.status !== 'ok' || info.leapMonth === null) continue;
  for (let d = 1; d <= 30; d += 1) {
    const r = lunarToSolar(LUNAR_TABLE, { y, m: info.leapMonth, d, leap: null });
    if (r.status === 'ok' && r.dates.length === 2) TWO.push({ lunar: `${y}-${pad(info.leapMonth)}-${pad(d)}`, dates: r.dates });
  }
}
/* 표본 — 고르게 36(앞 · 끝 포함 · 결정론). */
const SAMPLE = Array.from({ length: 36 }, (_, i) => TWO[Math.round((i * (TWO.length - 1)) / 35)]);

/** 화면 draw 의 비-DOM 부분 그대로 — 노트 · 걸음 글자 · 걸음 ① 두 {signal0}. */
function screenOf(me, them, face) {
  const tarot = { spread: couple.SPREAD, picks: couple.pickTwo(me.birth, them.birth, WHEN), face };
  const paired = couple.judgeCouple(me, them, WHEN, { tarot });
  const myBand = paired.a.today.favor ? paired.a.today.favor.band : null;
  const steps = couple.coupleStepTexts(PACK, paired.relation, couple.cardTexts(PACK, TAROT, paired.tarot), myBand, face);
  return { paired, note: couple.coupleNullNote(paired), steps };
}
/** 화면 끝단 셀 — 상대(관계)에서 오는 글자만(배지 = 나의 오늘이라 뺀다 · 셈 = 이름 붙은 칸). */
function cellsOf(s) {
  const out = [];
  for (const r of s.steps) {
    for (const k of ['q', 'body', 'interp', 'story']) if (r[k]) out.push(`${r.step}.${k}=${r[k]}`);
    if (r.card) out.push(`${r.step}.card=${r.card.cardName}|${r.card.meaning}|${r.card.reversed}`);
  }
  return out;
}

test('N1 D-a — #/couple 쿼리 → #/v2/couple 주소(face · p)', () => {
  assert.ok(has('coupleDoorHash'), '★coupleDoorHash 가 없다(문 주소 갈음 0)');
  const h = couple.coupleDoorHash;
  assert.equal(h({}), '#/v2/couple');
  assert.equal(h({ s: 'bond' }), '#/v2/couple?face=friend');
  assert.equal(h({ s: 'date' }), '#/v2/couple?face=lover');
  assert.equal(h({ p: 'p_00000000-0000-4000-8000-000000000002' }), '#/v2/couple?p=p_00000000-0000-4000-8000-000000000002');
  assert.equal(h({ s: 'date', p: 'p2' }), '#/v2/couple?face=lover&p=p2');
  assert.equal(h({ s: 'work' }), '#/v2/couple', '그 밖 상황은 면 없음');
  assert.equal(h({ s: 'party' }), '#/v2/couple');
  assert.equal(h({ p: 'a b&c' }), '#/v2/couple?p=a+b%26c', 'p 는 인코딩');
});

test('N2 v2 주소 쿼리 — face 는 friend|lover · p 그대로', () => {
  assert.ok(has('v2CoupleQueryOf'), '★v2CoupleQueryOf 가 없다(v2 라우트가 쿼리를 못 받는다)');
  const q = couple.v2CoupleQueryOf;
  assert.deepEqual(q(''), { face: null, p: null });
  assert.deepEqual(q('face=friend'), { face: 'friend', p: null });
  assert.deepEqual(q('face=lover&p=p2'), { face: 'lover', p: 'p2' });
  assert.deepEqual(q('face=work'), { face: null, p: null });
  assert.deepEqual(q('face=bogus&p='), { face: null, p: null });
});

test('N3 ★?p= 상대 = 폼으로 친 상대와 같은 judgePair 입력 · 시 · 생일 꼴', () => {
  assert.ok(has('partnerFromSaved'), '★partnerFromSaved 가 없다(?p= 주입 0)');
  resetHour();
  savePartnerHour('1994-03-02', 14);
  const cases = [
    [{ id: 'p2', birth: '1994-03-02', nickname: 'SY' }, { birth: '1994-03-02', hour: 14 }],
    [{ id: 'p3', birth: '1990-05-15', nickname: '' }, { birth: '1990-05-15' }],
  ];
  for (const [saved, typed] of cases) {
    const injected = couple.partnerFromSaved(saved);
    assert.ok(injected, `주입 상대가 안 섰다 ${J(saved)}`);
    for (const me of MES) for (const face of FACES) {
      const tarot = { spread: couple.SPREAD, picks: couple.pickTwo(me.birth, typed.birth, WHEN), face };
      const want = judgePair({ birth: me.birth, hour: me.hour }, typed, WHEN, null, { tarot });
      assert.equal(J(couple.judgeCouple(me, injected, WHEN, { tarot })), J(want), `트레이스가 다르다 ${J(saved)} ${face}`);
    }
  }
  assert.equal(couple.partnerFromSaved({ id: 'x', birth: '1994' }), null, '부분 생일 = 폼으로');
  assert.equal(couple.partnerFromSaved({ id: 'x', birth: '1994-02-30' }), null, '없는 날 = 폼으로');
  assert.equal(couple.partnerFromSaved(null), null);
  resetHour();
});

test('N4 ★(덧 ③) 상대 윤달 몰라요 ∧ 두 후보 — 노트 them · aToB null · 평달 후보만의 값 새는 셀 0', () => {
  assert.ok(has('partnerOf'), '★partnerOf 가 없다(상대 음력 입력 0)');
  assert.equal(TWO.length, 959, `두 후보 날 수가 959 가 아니다(${TWO.length}) — 집합이 다르면 멈춤`);
  assert.equal(new Set(SAMPLE.map((r) => r.lunar)).size, 36);
  let n = 0;
  let leak = 0;
  let ctlSteps = 0;
  for (const row of SAMPLE) {
    const meta = { v: 1, cal: 'lunar', lunar: row.lunar, leap: null, solar: row.dates[0] };
    const them = couple.partnerOf({ birth: row.dates[0], hour: null, meta }, LUNAR_TABLE);
    assert.deepEqual(them.birthCandidates, row.dates, '후보가 안 실렸다');
    for (const me of MES) for (const face of FACES) {
      const s = screenOf(me, them, face);
      assert.equal(s.note && s.note.key, couple.COUPLE_NULL_KEY.them, `노트가 them 이 아니다 ${row.lunar} ${face}`);
      assert.equal(s.paired.relation.directional.aToB, null, '★상대 일주(평달 후보)를 읽는 방향이 섰다');
      assert.equal(s.paired.relation.natal.aToB, null, '★상대 원국(평달 후보)을 세는 방향이 섰다');
      const ctl = screenOf(me, { birth: row.dates[0] }, face);
      assert.equal(ctl.note, null, '대조가 무너졌다 — 평달 후보 한 벌이 노트를 낸다');
      ctlSteps += ctl.steps.length;
      const ctlCells = new Set(cellsOf(ctl));
      leak += cellsOf(s).filter((c) => ctlCells.has(c)).length;
      n += 1;
    }
  }
  assert.equal(n, 36 * MES.length * FACES.length);
  assert.ok(ctlSteps > 0, '대조가 무너졌다 — 평달 후보 한 벌도 걸음 0');
  assert.equal(leak, 0, `★평달 후보만의 값과 같은 셀 ${leak}`);
  // 둘 다 몰라요 = both
  const row = SAMPLE[0];
  const meU = { ...judgeInputOf({ birth: row.dates[0], cal: { cal: 'lunar', lunar: row.lunar, leap: null } }, LUNAR_TABLE), cal: { cal: 'lunar', lunar: row.lunar, leap: null } };
  const themU = couple.partnerOf({ birth: row.dates[0], hour: null, meta: { v: 1, cal: 'lunar', lunar: row.lunar, leap: null, solar: row.dates[0] } }, LUNAR_TABLE);
  assert.equal(screenOf(meU, themU, null).note.key, couple.COUPLE_NULL_KEY.both);
});

test('N5 ★양력 · 윤달 확정 상대 — judgeCouple = judgePair(나, {birth, hour}) 바이트 동일', () => {
  assert.ok(has('partnerOf'), '★partnerOf 가 없다');
  const row = SAMPLE[3];
  const known = [
    [{ birth: '1993-08-21', hour: null, meta: null }, { birth: '1993-08-21' }],
    [{ birth: '1993-08-21', hour: 14, meta: null }, { birth: '1993-08-21', hour: 14 }],
    [{ birth: row.dates[0], hour: null, meta: { v: 1, cal: 'lunar', lunar: row.lunar, leap: false, solar: row.dates[0] } }, { birth: row.dates[0] }],
    [{ birth: row.dates[1], hour: 7, meta: { v: 1, cal: 'lunar', lunar: row.lunar, leap: true, solar: row.dates[1] } }, { birth: row.dates[1], hour: 7 }],
  ];
  for (const [entry, plain] of known) {
    const them = couple.partnerOf(entry, LUNAR_TABLE);
    for (const me of MES) for (const face of FACES) {
      const tarot = { spread: couple.SPREAD, picks: couple.pickTwo(me.birth, plain.birth, WHEN), face };
      const want = judgePair({ birth: me.birth, hour: me.hour }, plain, WHEN, null, { tarot });
      assert.equal(J(couple.judgeCouple(me, them, WHEN, { tarot })), J(want), `바이트가 달라졌다 ${J(entry)} ${face}`);
    }
  }
});

// K-023 ①(2026-10-27 · 0366 §6 K3) — kr 만 켠다 · vn 은 꺼진 채(문 · 두 사람 방 VN 미개방) · 기본값은 false 그대로(설정 없는 나라 = 꺼짐).
test('N6 플래그 v2CoupleDoor — 기본 false · kr 설정 true(K-023 ①) · vn 설정 false', () => {
  flags._resetFlags();
  assert.equal(flags.parseFeatures({}).v2CoupleDoor, false, '★기본값에 v2CoupleDoor 가 없다');
  for (const [c, want] of [['kr', true], ['vn', false]]) {
    const cfg = JSON.parse(readFileSync(join(ROOT, `locale/${c}/config.json`), 'utf8'));
    assert.equal(cfg.features.v2CoupleDoor, want, `${c} 설정 v2CoupleDoor 가 ${want} 가 아니다`);
  }
  assert.equal(couple.COUPLE_DOOR_FLAG, 'v2CoupleDoor');
});

/* ── 브라우저 ─────────────────────────────────────────────────────── */

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }
const OPTS = { skip: SKIP, timeout: 600000 };

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
};
function serve() {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent((req.url || '/').split('?')[0]);
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(body);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => { server.off('error', reject); resolve({ server, base: `http://127.0.0.1:${server.address().port}` }); });
  });
}

const BASE_SEED = {
  'lumi:anonId': 'anon_fixed_0364dd', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-05-17', 'lumi:selfBirthHour': '10',
  'lumi:people': JSON.stringify([{ id: 'p2', nickname: 'SY', birth: '1994-03-02', relation: 'friend' }]),
  'lumi:v2hour:1994-03-02': '14',
};
/* 옛 홈 타일(bond · date)을 누르는 시험이라 네 분류(v2Category4)는 끈 판에 고정한다. 네 분류는 category4.test.js 가 본다. */
const ON = { 'lumi:flagOverrides': JSON.stringify({ v2CoupleDoor: true, v2Category4: false }) };
/* ★0366 OF — 꺼진 갈래(B2 · B5)는 플래그를 **명시적으로 끈다**: 나라 설정이 true 가 된 판에서도 「꺼진 판」 이어야 한다. */
const OFF = { 'lumi:flagOverrides': JSON.stringify({ v2CoupleDoor: false, v2Category4: false }) };

/* 시험마다 서버 · 브라우저 하나(끝나면 닫는다 — 공용 after 훅이 앞 시험 도중 브라우저를 닫은 일이 있다). */
let ENV = null;
async function withEnv(fn) {
  const { server, base } = await serve();
  const browser = await (await import('playwright')).chromium.launch();
  ENV = { base, browser };
  try {
    return await fn();
  } finally {
    ENV = null;
    await browser.close();
    server.close();
  }
}

async function withPage(seed, fn) {
  const { base, browser } = ENV;
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await fixClock(ctx);
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem('__seeded')) return;
    localStorage.clear();
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    sessionStorage.setItem('__seeded', '1');
  }, seed);
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  try {
    return await fn(page, base, errors);
  } finally {
    await ctx.close();
  }
}
const hashNow = (page) => page.evaluate(() => location.hash);
const v2Up = (page) => page.evaluate(() => !!document.querySelector('.v2-steps--couple'));
async function goHash(page, h) {
  await page.evaluate((x) => { location.hash = x; }, h);
  await page.waitForTimeout(400);
}

const ROUTES = ['#/couple', '#/couple?s=bond', '#/couple?s=date', '#/couple?p=p2'];
const WANT = ['#/v2/couple', '#/v2/couple?face=friend', '#/v2/couple?face=lover', '#/v2/couple?p=p2'];

test('B1 ★켠 판 — #/couple 넷 → #/v2/couple 갈음 · 뒤로 가기 = 앞 화면 · 면 미리 고름', OPTS, () => withEnv(async () => {
  for (let i = 0; i < ROUTES.length; i += 1) {
    const r = await withPage({ ...BASE_SEED, ...ON }, async (page, base, errors) => {
      await page.goto(`${base}/public/index.html#/people`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(600);
      await goHash(page, ROUTES[i]);
      const out = { hash: await hashNow(page), v2: await v2Up(page) };
      await page.goBack();
      await page.waitForTimeout(500);
      out.backHash = await hashNow(page);
      out.backV2 = await v2Up(page);
      out.errors = errors;
      return out;
    });
    assert.deepEqual(r, { hash: WANT[i], v2: true, backHash: '#/people', backV2: false, errors: [] }, `${ROUTES[i]}`);
  }
  const chosen = await withPage({ ...BASE_SEED, ...ON }, async (page, base) => {
    await page.goto(`${base}/public/index.html#/couple?s=bond`, { waitUntil: 'domcontentloaded' });
    await page.locator('#v2c-target').waitFor({ state: 'visible' });
    await page.evaluate(OPEN_FOLD);
    await page.locator('#v2c-target').fill('19930821');
    await page.locator('.v2-skeleton__go').click();
    await page.locator('.v2-steps__picker [data-face="friend"]').waitFor({ state: 'visible' });
    return page.evaluate(() => [...document.querySelectorAll('.v2-steps__picker [aria-checked="true"]')].map((e) => e.getAttribute('data-face')));
  });
  assert.deepEqual(chosen, ['friend'], '?s=bond → 「친구」 미리 골라짐');
}));

test('B2 ★꺼진 판 — #/couple 넷 = v1 그대로 · 홈 카드 bond/date 주소(꺼짐 v1 · 켬 v2)', OPTS, () => withEnv(async () => {
  for (const route of ROUTES) {
    const r = await withPage({ ...BASE_SEED, ...OFF }, async (page, base, errors) => {
      await page.goto(`${base}/public/index.html#/people`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(600);
      await goHash(page, route);
      return { hash: await hashNow(page), v2: await v2Up(page), errors };
    });
    assert.deepEqual(r, { hash: route, v2: false, errors: [] }, `꺼진 판 ${route}`);
  }
  for (const [seed, want] of [[{ ...BASE_SEED, ...OFF }, ['#/couple?s=bond', '#/couple?s=date']], [{ ...BASE_SEED, ...ON }, ['#/v2/couple?face=friend', '#/v2/couple?face=lover']]]) {
    const got = [];
    for (const s of ['bond', 'date']) {
      got.push(await withPage(seed, async (page, base) => {
        await page.goto(`${base}/public/index.html#/`, { waitUntil: 'domcontentloaded' });
        await page.locator(`[data-act="category"][data-situation="${s}"]`).click();
        await page.waitForTimeout(500);
        return hashNow(page);
      }));
    }
    assert.deepEqual(got, want, '홈 카드 주소');
  }
}));

/** 걸음 글자 + 궁합 액션 레코드 — 「고르지 않는 길」 로 선 뒤. */
async function stepsAndStore(page) {
  await page.locator('.v2-steps__picker [data-face="none"]').click();
  await page.locator('[data-couple-step]').first().waitFor({ state: 'attached' });
  return page.evaluate(() => {
    const recs = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k.startsWith('lumi:action:couple:')) recs.push([k, localStorage.getItem(k)]);
    }
    return { text: document.querySelector('.v2-steps__steps').innerText, recs: recs.sort() };
  });
}

test('B3 ★?p= 주입 = 손으로 친 같은 사람 · 폼 없이 고르기에서 선다', OPTS, () => withEnv(async () => {
  const injected = await withPage({ ...BASE_SEED, ...ON }, async (page, base, errors) => {
    await page.goto(`${base}/public/index.html#/v2/couple?p=p2`, { waitUntil: 'domcontentloaded' });
    await page.locator('.v2-steps__picker [data-face="none"]').waitFor({ state: 'visible' });
    const formHidden = await page.evaluate(() => document.querySelector('.v2-skeleton__target').hidden);
    return { formHidden, ...(await stepsAndStore(page)), errors };
  });
  const typed = await withPage({ ...BASE_SEED, ...ON }, async (page, base, errors) => {
    await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
    await page.locator('#v2c-target').fill('19940302');
    await page.locator('#v2c-target').dispatchEvent('input');
    /* 틀 라벨 — 주입 길은 저장된 사람 별명(SY)을 라벨로 쓴다(판단 인자 아님) · 손 길도 같은 이름을 친다. */
    await page.evaluate(OPEN_FOLD);
    await page.locator('#v2c-target-name').fill('SY');
    await page.locator('.v2-skeleton__go').click();
    await page.locator('.v2-steps__picker [data-face="none"]').waitFor({ state: 'visible' });
    return { formHidden: true, ...(await stepsAndStore(page)), errors };
  });
  assert.equal(injected.formHidden, true, '?p= 인데 폼이 서 있다');
  assert.ok(injected.text.length > 50, '걸음 글자가 안 섰다');
  assert.equal(injected.recs.length, 1);
  assert.deepEqual(injected, typed, '★?p= 와 손으로 친 같은 사람이 다르다');
}));

const allStore = (page) => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])));

test('B6 ★(0364 §12-8 ③ ⓐ) ?p= 주입 길 — 도착 ~ 결과까지 새 저장 키는 lumi:action:couple: 만 · 이름 · 시 키 0 · 시드 값 불변', OPTS, () => withEnv(async () => {
  const base0 = await withPage({ ...BASE_SEED, ...ON }, async (page, base) => {
    await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
    await page.locator('#v2c-target').waitFor({ state: 'visible' });
    await page.evaluate(OPEN_FOLD);
    return allStore(page);
  });
  const after = await withPage({ ...BASE_SEED, ...ON }, async (page, base, errors) => {
    await page.goto(`${base}/public/index.html#/v2/couple?p=p2`, { waitUntil: 'domcontentloaded' });
    await page.locator('.v2-steps__picker [data-face="none"]').waitFor({ state: 'visible' });
    await stepsAndStore(page);
    return { store: await allStore(page), errors };
  });
  assert.deepEqual(after.errors, []);
  const added = Object.keys(after.store).filter((k) => !(k in base0));
  assert.ok(added.some((k) => k.startsWith('lumi:action:couple:')), '대조 — 결과까지 갔다면 궁합 액션 레코드는 서야 한다');
  assert.deepEqual(added.filter((k) => !k.startsWith('lumi:action:couple:')), [], '★주입 길이 궁합 액션 밖의 새 키를 썼다');
  for (const k of Object.keys(BASE_SEED)) assert.equal(after.store[k], BASE_SEED[k], `★주입 길이 시드 키 ${k} 를 바꿨다`);
  assert.deepEqual(Object.keys(after.store).filter((k) => k.startsWith('lumi:v2name')), [], '★주입 길이 부르는 이름을 저장했다');
}));

test('B7 ★(0364 §12-8 ③ ⓑ) ?p= 주입 뒤 앱 안 뒤로 — 폼 칸 값 보존(같은 사람이 든 칸)', OPTS, () => withEnv(async () => {
  const r = await withPage({ ...BASE_SEED, ...ON }, async (page, base, errors) => {
    await page.goto(`${base}/public/index.html#/v2/couple?p=p2`, { waitUntil: 'domcontentloaded' });
    await page.locator('.v2-steps__picker [data-face="none"]').waitFor({ state: 'visible' });
    await page.locator('.v2-steps__back').first().click();
    await page.locator('#v2c-target').waitFor({ state: 'visible' });
    await page.evaluate(OPEN_FOLD);
    return page.evaluate((errs) => ({
      digits: document.querySelector('#v2c-target').value.replace(/\D/g, ''),
      formHidden: document.querySelector('.v2-skeleton__target').hidden,
      errors: errs,
    }), errors);
  });
  assert.deepEqual(r, { digits: '19940302', formHidden: false, errors: [] }, '★뒤로 가면 주입한 상대의 생일이 칸에 들어 있어야 한다');
}));

test('B8 ★(0364 §12-8 ③ ⓒ) 켠 판 홈 카드 bond · date — 카드 갈래가 v2 문 주소로 곧장 간다(v1 주소를 거치지 않는다)', OPTS, () => withEnv(async () => {
  /* 홈 카드엔 href 가 없다(div[data-act] · location.hash 대입). 갈래가 걷혀도 라우터가 갈음해 끝 주소는 같다(QM2) ⇒
     끝 주소가 아니라 「거쳐 간 주소」를 잠근다: hashchange 로 본 주소 열에 v1 #/couple 이 없어야 한다. */
  const want = { bond: '#/v2/couple?face=friend', date: '#/v2/couple?face=lover' };
  for (const s of ['bond', 'date']) {
    const r = await withPage({ ...BASE_SEED, ...ON }, async (page, base, errors) => {
      await page.goto(`${base}/public/index.html#/`, { waitUntil: 'domcontentloaded' });
      await page.locator(`[data-act="category"][data-situation="${s}"]`).waitFor({ state: 'visible' });
      await page.evaluate(() => {
        window.__seen = [];
        window.addEventListener('hashchange', (e) => window.__seen.push(new URL(e.newURL).hash));
      });
      await page.locator(`[data-act="category"][data-situation="${s}"]`).click();
      await page.waitForTimeout(500);
      return { seen: await page.evaluate(() => window.__seen), errors };
    });
    assert.deepEqual(r, { seen: [want[s]], errors: [] }, `홈 카드 ${s}`);
  }
}));

test('B4 ★(D-h) KR 상대 칸 달력 고르기 · VN 0 · 음력 윤달 몰라요 상대 → 노트 them · 걸음 0', OPTS, () => withEnv(async () => {
  const vn = await withPage({ ...BASE_SEED, ...ON, 'lumi:lang': 'vi' }, async (page, base) => {
    await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
    await page.locator('#v2c-target').waitFor({ state: 'visible' });
    await page.evaluate(OPEN_FOLD);
    return page.evaluate(() => document.querySelectorAll('.v2-skeleton__target .birth-picker__calendar').length);
  });
  assert.equal(vn, 0, 'VN 에 달력 고르기가 섰다');
  const kr = await withPage({ ...BASE_SEED, ...ON }, async (page, base, errors) => {
    await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
    await page.locator('#v2c-target').waitFor({ state: 'visible' });
    await page.evaluate(OPEN_FOLD);
    const tracks = await page.evaluate(() => document.querySelectorAll('.v2-skeleton__target .birth-picker__calendar').length);
    if (tracks !== 1) return { tracks };
    await page.locator('.v2-skeleton__target .birth-picker__calendar [data-value="lunar"]').click();
    await page.locator('#v2c-target').fill('1941.06.01');
    await page.locator('#v2c-target').dispatchEvent('input');
    await page.locator('.v2-skeleton__target .birth-picker__leap [data-value="unknown"]').click();
    await page.locator('.v2-skeleton__go').click();
    await page.locator('.v2-steps__picker [data-face="none"]').click();
    await page.locator('[data-role="coupleNull"]').waitFor({ state: 'attached' });
    return page.evaluate((errs) => ({
      tracks: 1,
      notes: [...document.querySelectorAll('[data-role="coupleNull"]')].map((e) => e.textContent),
      steps: document.querySelectorAll('[data-couple-step]').length,
      errors: errs,
    }), errors);
  });
  assert.deepEqual(kr, { tracks: 1, notes: [KO.v2steps.coupleNullThem], steps: 0, errors: [] });
}));

test('B5 ★(D-g) v1 진입 폼으로 산 리포트 → 보관함 재열람 pair_key · 화면 켠 판 = 꺼진 판', OPTS, () => withEnv(async () => {
  const PREMIUM = { premiumEnabled: true, v2CoupleDoor: false }; // ★0366 OF — 산 길(v1 진입 폼) · 꺼진 재열람 모두 명시적으로 끈다
  const bought = await withPage({ ...BASE_SEED, 'lumi:flagOverrides': JSON.stringify(PREMIUM) }, async (page, base, errors) => {
    await page.goto(`${base}/public/index.html#/couple?s=date`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-role="partnerBirth"]').fill('1994.03.02');
    await page.locator('[data-role="partnerBirth"]').dispatchEvent('input');
    await page.locator('[data-act="submit"]').click();
    await page.locator('[data-act="report"]').first().click();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('lumi:reports') || '[]').length === 1);
    const all = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])));
    return { all, errors };
  });
  assert.deepEqual(bought.errors, []);
  const store = bought.all;
  const pairKey = JSON.parse(store['lumi:reports'])[0].pairKey;
  assert.ok(pairKey, '산 리포트에 pairKey 가 없다');
  const reopen = (on) => withPage({ ...store, 'lumi:flagOverrides': JSON.stringify(on ? { ...PREMIUM, v2CoupleDoor: true } : PREMIUM) },
    async (page, base, errors) => {
      await page.goto(`${base}/public/index.html#/report`, { waitUntil: 'domcontentloaded' });
      await page.locator('[data-pin="stored"]').waitFor({ state: 'attached' });
      return page.evaluate((errs) => ({
        pairKey: JSON.parse(localStorage.getItem('lumi:reports'))[0].pairKey,
        reports: localStorage.getItem('lumi:reports'),
        html: document.getElementById('app').innerHTML,
        errors: errs,
      }), errors);
    });
  const off = await reopen(false);
  const on = await reopen(true);
  assert.equal(off.pairKey, pairKey);
  assert.equal(off.reports, store['lumi:reports'], '재열람이 레코드를 바꿨다');
  assert.deepEqual(on, off, '★켠 판 재열람이 꺼진 판과 다르다');
}));
