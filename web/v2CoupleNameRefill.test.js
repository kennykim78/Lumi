/**
 * 궁합 상대 **부르는 이름 다시 채우기** 잠금 — ★`0334 §3` A3(2-12) · partnerHour 선례(`web/v2CoupleHourRefill.test.js`).
 *
 *   N1 ★★저장 → 새로 고침 → 같은 생일 = 이름 칸에 저장된 이름 · 다른 생일 = 빈 칸 · 같은 생일 다시 = 이름.
 *   N2 ★빈 저장소 = 그대로 — 생일을 넣어도 이름 칸 · 저장소가 넣기 전과 같다(HEAD 와 바이트 동일).
 *   N3 ★사람 손은 안 덮는다 — 먼저 친 이름은 저장된 생일을 넣어도 그대로 · 다시 채운 뒤 사람이 고친 이름은 생일이 바뀌어도 안 지운다.
 *   N4 ★읽기만 한다 — 다시 채우기 동안 저장소가 바뀌지 않는다(N1 의 저장소 == 시작 저장소).
 *
 * ⚠️★**이 자가 안 보는 것**: 붙여넣기·자동 완성(input 사건이 안 나면 안 채운다) · vi · 다크 · 그 사람 보기 면 · 보드 이름 칸.
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 listen(0) + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { callNameKey } from './callName.js';
import { lunarToSolar } from '../engine/lunar.js';
import { LUNAR_TABLE } from '../locale/kr/lunarTable.js';
/* 0394 SS — 상대 칸 선택 칸(부르는 이름 · 태어난 시)이 접힌 두 행으로 선다(판 RC29-S 20a ⓐ) · 행을 눌러 편 뒤 채운다. */
const OPEN_FOLD = () => { for (const r of [...document.querySelectorAll('[data-act="optRow"]')]) r.click(); if (document.activeElement) document.activeElement.blur(); };   // 편 칸이 가져간 포커스를 놓는다(앞 판 = 처음 포커스 0)

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const ME = { birth: '1990-05-12', hour: 10 };
const TARGET = '1993-08-21';
const OTHER = '1988-02-03';
const NAME = '하늘';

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

/** 이름 칸 원자료(페이지 안 · 바깥 변수 0). */
function cellInPage() {
  const store = {};
  for (let i = 0; i < localStorage.length; i += 1) {
    const k = localStorage.key(i);
    store[k] = localStorage.getItem(k);
  }
  return { name: document.querySelector('#v2c-target-name').value, store };
}

const SEED = { 'lumi:anonId': 'anon_fixed_0334a3', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': ME.birth, 'lumi:selfBirthHour': String(ME.hour) };

async function openCouple(browser, base, seed) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await fixClock(ctx);
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem('__0334a3')) return;
    sessionStorage.setItem('__0334a3', '1');
    localStorage.clear();
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
  }, seed);
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  // 0449 §5-6: 동시 3 에서도 goto 시한 초과 — page.goto 만 30초(단언 시한 그대로)
  await page.goto(base + '/public/index.html#/v2/couple', { waitUntil: 'domcontentloaded', timeout: 30000 });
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

let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const out = {};
      /* N1 — 저장 → 새로 고침 → 같은 생일 · 다른 생일 · 같은 생일 다시. */
      {
        const stored = { ...SEED, [callNameKey(TARGET)]: NAME };
        const { ctx, page, errors } = await openCouple(browser, base, stored);
        try {
          out.start = await page.evaluate(cellInPage);
          await page.reload({ waitUntil: 'domcontentloaded' });
          await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
          await page.evaluate(OPEN_FOLD);
          out.fresh = await page.evaluate(cellInPage);
          await typeBirth(page, TARGET);
          out.same = await page.evaluate(cellInPage);
          await typeBirth(page, OTHER);
          out.other = await page.evaluate(cellInPage);
          await typeBirth(page, TARGET);
          out.again = await page.evaluate(cellInPage);
          out.n1Errors = errors;
        } finally { await ctx.close(); }
      }
      /* N2 — 빈 저장소에서 생일만 넣는다. */
      {
        const { ctx, page, errors } = await openCouple(browser, base, SEED);
        try {
          out.emptyBefore = await page.evaluate(cellInPage);
          await typeBirth(page, TARGET);
          out.emptyAfter = await page.evaluate(cellInPage);
          out.n2Errors = errors;
        } finally { await ctx.close(); }
      }
      /* N3 — 먼저 친 이름 · 다시 채운 뒤 사람이 고친 이름. */
      {
        const stored = { ...SEED, [callNameKey(TARGET)]: NAME };
        const { ctx, page, errors } = await openCouple(browser, base, stored);
        try {
          await page.locator('#v2c-target-name').fill('직접');
          await typeBirth(page, TARGET);
          out.typed = await page.evaluate(cellInPage);
          await page.locator('#v2c-target-name').fill('');
          await typeBirth(page, TARGET);                       // 비운 뒤엔 다시 채운다
          out.refilledAfterClear = await page.evaluate(cellInPage);
          await page.locator('#v2c-target-name').fill('고침');   // 사람이 고침 → 더는 다시 채운 값 아님
          await typeBirth(page, OTHER);
          out.editedThenOther = await page.evaluate(cellInPage);
          out.n3Errors = errors;
        } finally { await ctx.close(); }
      }
      /* N5 — 0364 §12-8 ② 네 모드(양력 · 음력 윤달 아니요 · 윤달이에요 · 몰라요). 다시 채우기 키 == 제출 저장 키.
         WRONG_KEY = 음력 글자를 양력으로 잘못 읽은 키(qa-DD LOW 919fa7e 재현: 2023-02-10). 거기 남의 이름을 심는다. */
      out.modes = {};
      for (const mode of MODES) {
        const { ctx, page, errors } = await openCouple(browser, base, MODE_SEED);
        try {
          const cal = page.locator('.v2-skeleton__target .birth-picker__calendar');
          out.modes[mode.id] = { tracks: await cal.count() };
          if (mode.lunar) await page.locator('.v2-skeleton__target .birth-picker__calendar [data-value="lunar"]').click();
          await typeBirth(page, mode.typed);
          if (mode.leap) await page.locator(`.v2-skeleton__target .birth-picker__leap [data-value="${mode.leap}"]`).click();
          out.modes[mode.id].cell = await page.evaluate(cellInPage);
          await page.locator('.v2-skeleton__go').click();
          await page.locator('.v2-steps__picker').waitFor({ state: 'attached' });
          out.modes[mode.id].after = await page.evaluate(cellInPage);
          out.modes[mode.id].errors = errors;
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

/* ── N5 의 장면: 2023 음력 2월 10일(그해 윤2월 있음). 세 양력 날을 엔진으로 구한다(손으로 박지 않는다). ── */
const WRONG_KEY = callNameKey('2023-02-10');
const solarOf = (leap) => lunarToSolar(LUNAR_TABLE, { y: 2023, m: 2, d: 10, leap }).dates;
const [FLAT_SOLAR, LEAP_SOLAR] = [solarOf(null)[0], solarOf(null)[1]];
const MODES = [
  { id: 'solar', lunar: false, typed: TARGET, leap: null, expectKey: callNameKey(TARGET) },
  { id: 'lunar-no', lunar: true, typed: '2023-02-10', leap: 'no', expectKey: callNameKey(FLAT_SOLAR) },
  { id: 'lunar-leap', lunar: true, typed: '2023-02-10', leap: 'yes', expectKey: callNameKey(LEAP_SOLAR) },
  { id: 'lunar-unknown', lunar: true, typed: '2023-02-10', leap: 'unknown', expectKey: callNameKey(FLAT_SOLAR) },
];
const MODE_NAMES = { [callNameKey(TARGET)]: 'SOLAR', [callNameKey(FLAT_SOLAR)]: 'FLAT', [callNameKey(LEAP_SOLAR)]: 'LEAP', [WRONG_KEY]: 'WRONGNAME' };
const MODE_SEED = { ...SEED, ...MODE_NAMES };
const nameKeys = (s) => Object.fromEntries(Object.entries(s).filter(([k]) => k.startsWith('lumi:v2name')));

test('N1 ★★저장 → 새로 고침 → 같은 생일 = 저장된 이름 · 다른 생일 = 빈 칸 · 같은 생일 다시 = 이름', { skip: SKIP }, async () => {
  const o = await walk();
  assert.deepEqual(o.n1Errors, [], 'pageerror');
  assert.equal(o.start.store[callNameKey(TARGET)], NAME, '대조군 — 저장이 안 심겼다(이 시험의 전제)');
  assert.equal(o.fresh.name, '', '새로 고친 직후(생일 전)는 빈 칸');
  assert.equal(o.same.name, NAME, '★같은 생일인데 이름 칸이 안 채워졌다');
  assert.equal(o.other.name, '', '★다른 생일에 이름이 남았다');
  assert.equal(o.again.name, NAME);
  /* ★N4 읽기만 — 이름 키만 비교한다(`lumi:visits` 는 새로 고침마다 앱이 올린다 · 이 시험의 대상이 아니다 · 좁힌 범위를 여기 적는다). */
  const names = (s) => Object.fromEntries(Object.entries(s).filter(([k]) => k.startsWith('lumi:v2name')));
  assert.deepEqual(names(o.again.store), names(o.start.store), '★N4 다시 채우기가 이름 저장소를 건드렸다(읽기만 해야 한다)');
});

test('N2 ★빈 저장소 = 그대로 — 생일을 넣어도 이름 칸 · 저장소가 넣기 전과 같다', { skip: SKIP }, async () => {
  const o = await walk();
  assert.deepEqual(o.n2Errors, [], 'pageerror');
  assert.deepEqual(o.emptyAfter, o.emptyBefore, '★저장 값이 없는데 이름 칸이나 저장소가 움직였다');
  assert.equal(o.emptyAfter.name, '');
});

test('N5 ★(0364 §12-8) 넷 모드 — 다시 채우기가 읽는 키 == 제출 때 저장 키 · 남의 이름이 이 사람 키에 안 저장된다', { skip: SKIP }, async () => {
  const o = await walk();
  assert.equal(new Set([FLAT_SOLAR, LEAP_SOLAR, TARGET]).size, 3, '대조 — 세 양력 날이 달라야 키 구분이 선다');
  assert.notEqual(WRONG_KEY, callNameKey(FLAT_SOLAR));
  for (const mode of MODES) {
    const m = o.modes[mode.id];
    assert.deepEqual(m.errors, [], `${mode.id} pageerror`);
    assert.equal(m.tracks, 1, `${mode.id} 대조 — 달력 고르기 칸이 서야 이 시험이 뜻을 가진다`);
    assert.equal(m.cell.name, MODE_NAMES[mode.expectKey], `★${mode.id} 다시 채운 이름이 제출 읽기 키(${mode.expectKey})의 이름이 아니다`);
    assert.notEqual(m.cell.name, 'WRONGN', `★${mode.id} 음력 글자를 양력으로 읽은 키의 이름이 채워졌다`);
    /* 제출 — 칸 값이 그대로 저장된다. 키가 다르면 다른 키가 덮이거나 지워진다 ⇒ 이름 저장소 전체가 시작과 같아야 한다. */
    assert.deepEqual(nameKeys(m.after.store), nameKeys(MODE_SEED), `★${mode.id} 제출이 이름 저장소를 바꿨다(다시 채우기 키 ≠ 저장 키)`);
  }
});

test('N3 ★사람 손은 안 덮는다 — 먼저 친 이름 · 사람이 고친 이름은 그대로', { skip: SKIP }, async () => {
  const o = await walk();
  assert.deepEqual(o.n3Errors, [], 'pageerror');
  assert.equal(o.typed.name, '직접', '★사람이 친 이름을 저장 값이 덮었다');
  assert.equal(o.refilledAfterClear.name, NAME, '대조군 — 비운 칸은 다시 채운다(채우기가 죽지 않았다)');
  assert.equal(o.editedThenOther.name, '고침', '★사람이 고친 이름을 생일 변경이 지웠다');
});
