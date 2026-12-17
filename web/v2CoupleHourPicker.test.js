/**
 * 궁합 상대 **태어난 시 다시 채우기가 달력 고름에 따라온다** 잠금 — ★`0364 §13` DD3 (qa-DD2 615b864 LOW ①).
 *
 *   P1 ★넷 모드(양력 · 음력 윤달 아니요 · 윤달이에요 · 몰라요) — 시 칸 값 == 제출 읽기 키에 저장된 시 ·
 *      제출 뒤 시 저장소 전체가 시작과 같다(읽는 키 == 저장 키 · 음력 글자를 양력으로 읽은 키의 시는 안 채워진다).
 *   P2 ★qa 재현 (a) 아니요 날=8 · 윤달 날=15 · 음력 2023.02.10 → 윤달이에요 → 시 칸 15 → 다음 → 윤달 날 키 15 그대로.
 *   P3 ★qa 재현 (b) 윤달 날 저장 없음 → 윤달이에요 → 시 칸 빈 칸 · 제출 뒤 그 키가 새로 생기지 않는다.
 *   P4 ★사람이 고른 시 · 「몰라요」는 달력 고름 뒤에도 그대로.
 *
 * ⚠️★**이 자가 안 보는 것**: 붙여넣기 · 자동 완성 · vi · 다크 · 「나」 칸 · 그 사람 보기 면 · 시 칸의 모양(값과 상태만 본다).
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { partnerHourKey } from './partnerHour.js';
import { lunarToSolar } from '../engine/lunar.js';
import { LUNAR_TABLE } from '../locale/kr/lunarTable.js';
/* 0394 SS — 상대 칸 선택 칸(부르는 이름 · 태어난 시)이 접힌 두 행으로 선다(판 RC29-S 20a ⓐ) · 행을 눌러 편 뒤 채운다. */
const OPEN_FOLD = () => { for (const r of [...document.querySelectorAll('[data-act="optRow"]')]) r.click(); if (document.activeElement) document.activeElement.blur(); };   // 편 칸이 가져간 포커스를 놓는다(앞 판 = 처음 포커스 0)

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const ME = { birth: '1990-05-12', hour: 10 };
const TARGET = '1993-08-21';

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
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
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      resolve({ server, base: 'http://127.0.0.1:' + server.address().port });
    });
  });
}

/** 시 칸 원자료(페이지 안 · 바깥 변수 0) — 시 저장소(lumi:v2hour:*)만 담는다. */
function cellInPage() {
  const row = document.querySelector('.v2-steps--couple [data-role="hourRow"]');
  const sel = row.querySelector('select');
  const store = {};
  for (let i = 0; i < localStorage.length; i += 1) {
    const k = localStorage.key(i);
    if (k.startsWith('lumi:v2hour:')) store[k] = localStorage.getItem(k);
  }
  return {
    state: row.getAttribute('data-hour-state'),
    pressed: row.querySelector('.v2-couple__hour-unknown').getAttribute('aria-pressed'),
    value: sel.value,
    store,
  };
}

const SEED = { 'lumi:anonId': 'anon_fixed_0364dd3', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': ME.birth, 'lumi:selfBirthHour': String(ME.hour) };

async function openCouple(browser, base, seed) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await fixClock(ctx);
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem('__0364dd3')) return;
    sessionStorage.setItem('__0364dd3', '1');
    localStorage.clear();
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
  }, seed);
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  await page.goto(base + '/public/index.html#/v2/couple', { waitUntil: 'domcontentloaded' });
  await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
  await page.evaluate(OPEN_FOLD);
  return { ctx, page, errors };
}

async function typeBirth(page, birth) {
  const input = page.locator('#v2c-target');
  await input.fill('');
  await input.click();
  await input.type(birth.replace(/-/g, ''), { delay: 5 });
}
const TGT = '.v2-skeleton__target';
const pickLunar = (page) => page.locator(`${TGT} .birth-picker__calendar [data-value="lunar"]`).click();
const pickLeap = (page, v) => page.locator(`${TGT} .birth-picker__leap [data-value="${v}"]`).click();
async function go(page) {
  await page.locator('.v2-skeleton__go').click();
  await page.locator('.v2-steps__picker').waitFor({ state: 'attached' });
}

/* 2023 음력 2월 10일(그해 윤2월 있음) — 양력 날을 엔진으로 구한다(손으로 박지 않는다). */
const LUNAR_TYPED = '2023-02-10';
const solarOf = (leap) => lunarToSolar(LUNAR_TABLE, { y: 2023, m: 2, d: 10, leap }).dates;
const [FLAT, LEAP] = [solarOf(null)[0], solarOf(null)[1]];
const WRONG = LUNAR_TYPED;   // 음력 글자를 양력으로 잘못 읽은 날
const HOURS = { [TARGET]: 5, [FLAT]: 8, [LEAP]: 15, [WRONG]: 21 };
const MODES = [
  { id: 'solar', lunar: false, typed: TARGET, leap: null, key: TARGET },
  { id: 'lunar-no', lunar: true, typed: LUNAR_TYPED, leap: 'no', key: FLAT },
  { id: 'lunar-leap', lunar: true, typed: LUNAR_TYPED, leap: 'yes', key: LEAP },
  { id: 'lunar-unknown', lunar: true, typed: LUNAR_TYPED, leap: 'unknown', key: FLAT },
];
const seedOf = (hours) => ({ ...SEED, ...Object.fromEntries(Object.entries(hours).map(([b, h]) => [partnerHourKey(b), String(h)])) });
const hourKeys = (s) => Object.fromEntries(Object.entries(s).filter(([k]) => k.startsWith('lumi:v2hour:')));

let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const out = { modes: {} };
      for (const mode of MODES) {
        const { ctx, page, errors } = await openCouple(browser, base, seedOf(HOURS));
        try {
          out.modes[mode.id] = { tracks: await page.locator(`${TGT} .birth-picker__calendar`).count() };
          if (mode.lunar) await pickLunar(page);
          await typeBirth(page, mode.typed);
          if (mode.leap) await pickLeap(page, mode.leap);
          out.modes[mode.id].cell = await page.evaluate(cellInPage);
          await go(page);
          out.modes[mode.id].after = await page.evaluate(cellInPage);
          out.modes[mode.id].errors = errors;
        } finally { await ctx.close(); }
      }
      /* P2 — 아니요(8) → 윤달이에요(15) → 다음. */
      {
        const { ctx, page, errors } = await openCouple(browser, base, seedOf({ [FLAT]: 8, [LEAP]: 15 }));
        try {
          await pickLunar(page);
          await typeBirth(page, LUNAR_TYPED);
          await pickLeap(page, 'no');
          out.p2no = await page.evaluate(cellInPage);
          await pickLeap(page, 'yes');
          out.p2yes = await page.evaluate(cellInPage);
          await go(page);
          out.p2after = await page.evaluate(cellInPage);
          out.p2Errors = errors;
        } finally { await ctx.close(); }
      }
      /* P3 — 윤달 쪽 시 저장 없음. */
      {
        const { ctx, page, errors } = await openCouple(browser, base, seedOf({ [FLAT]: 8 }));
        try {
          await pickLunar(page);
          await typeBirth(page, LUNAR_TYPED);
          await pickLeap(page, 'no');
          await pickLeap(page, 'yes');
          out.p3yes = await page.evaluate(cellInPage);
          await go(page);
          out.p3after = await page.evaluate(cellInPage);
          out.p3Errors = errors;
        } finally { await ctx.close(); }
      }
      /* P4 — 사람 손(9) · 「몰라요」는 고름 뒤에도 그대로. */
      {
        const { ctx, page, errors } = await openCouple(browser, base, seedOf({ [FLAT]: 8, [LEAP]: 15 }));
        try {
          await pickLunar(page);
          await typeBirth(page, LUNAR_TYPED);
          await page.locator('#v2c-target-hour').selectOption('9');
          await pickLeap(page, 'no');
          await pickLeap(page, 'yes');
          out.p4manual = await page.evaluate(cellInPage);
          await page.locator('.v2-couple__hour-unknown').click();
          await pickLeap(page, 'no');
          out.p4unknown = await page.evaluate(cellInPage);
          out.p4Errors = errors;
        } finally { await ctx.close(); }
      }
      return out;
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return walked;
}

test('P1 ★넷 모드 — 시 다시 채우기가 읽는 키 == 제출 저장 키 · 시 저장소가 제출 뒤에도 그대로', { skip: SKIP }, async () => {
  const o = await walk();
  assert.equal(new Set([FLAT, LEAP, TARGET]).size, 3, '대조 — 세 양력 날이 달라야 키 구분이 선다');
  assert.equal(new Set(Object.values(HOURS)).size, 4, '대조 — 네 시가 달라야 어느 키를 읽었는지 가려진다');
  for (const mode of MODES) {
    const m = o.modes[mode.id];
    assert.deepEqual(m.errors, [], `${mode.id} pageerror`);
    assert.equal(m.tracks, 1, `${mode.id} 대조 — 달력 고르기 칸이 서야 이 시험이 뜻을 가진다`);
    assert.equal(m.cell.value, String(HOURS[mode.key]), `★${mode.id} 시 칸이 제출 읽기 키(${mode.key})의 시가 아니다`);
    assert.notEqual(m.cell.value, String(HOURS[WRONG]), `★${mode.id} 음력 글자를 양력으로 읽은 키의 시가 채워졌다`);
    assert.deepEqual(hourKeys(m.after.store), hourKeys(seedOf(HOURS)), `★${mode.id} 제출이 시 저장소를 바꿨다(읽는 키 ≠ 저장 키)`);
  }
});

test('P2 ★(a) 아니요 8 → 윤달이에요 → 15 → 다음 = 윤달 날 키 15 그대로 · 아니요 날 8 그대로', { skip: SKIP }, async () => {
  const o = await walk();
  assert.deepEqual(o.p2Errors, [], 'pageerror');
  assert.equal(o.p2no.value, '8', '대조군 — 아니요 쪽 시가 안 채워졌다(채우기가 죽었다)');
  assert.equal(o.p2yes.value, '15', '★윤달이에요를 골랐는데 시 칸이 그대로 8 이다');
  assert.equal(o.p2after.store[partnerHourKey(LEAP)], '15');
  assert.equal(o.p2after.store[partnerHourKey(FLAT)], '8', '★아니요 날 키가 바뀌었다');
});

test('P3 ★(b) 윤달 쪽 저장 없음 → 시 칸 빈 칸 · 제출이 새 키를 안 만든다', { skip: SKIP }, async () => {
  const o = await walk();
  assert.deepEqual(o.p3Errors, [], 'pageerror');
  assert.equal(o.p3yes.state, 'empty', '★남의 날 시(8)가 윤달 날 칸에 남았다');
  assert.equal(o.p3yes.value, '');
  assert.equal(o.p3after.store[partnerHourKey(LEAP)], undefined, '★남의 시가 윤달 날 키로 저장됐다');
  assert.equal(o.p3after.store[partnerHourKey(FLAT)], '8');
});

test('P4 ★사람 손은 달력 고름 뒤에도 그대로 — 고른 9 · 「몰라요」', { skip: SKIP }, async () => {
  const o = await walk();
  assert.deepEqual(o.p4Errors, [], 'pageerror');
  assert.equal(o.p4manual.state, 'set');
  assert.equal(o.p4manual.value, '9', '★사람이 고른 시를 달력 고름이 덮었다');
  assert.equal(o.p4unknown.state, 'unknown', '★「몰라요」를 달력 고름이 덮었다');
  assert.equal(o.p4unknown.pressed, 'true');
});
