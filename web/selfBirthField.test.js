/**
 * 「나」의 생일 칸 실렌더 — 온보딩 4b · 설정 4e(판 RC25-M 17a~17c-6 · 판정 `0360` §3 O1 · §9-5 · §10-3 ⑤ · §10-5 · §10-7).
 *
 *   R1 안 B — 처음 펼침(양력 골라짐 · 요일 줄 있음) · 8 자리 유효 → 접힘(「달력으로 고르기」 한 줄 · aria-expanded false)
 *      · 「시작하기」 아래 끝 ≤ innerHeight(430×932 · 390×844 · 360×800 절대수 셋) · 저장 = 양력 하나 · 메타 키 0 · v2 오늘 착지.
 *   R2 음력 · 윤달 없는 달(1997 음 6월) — 요일 줄 없음 · 날 칸 29 · 1 일이 첫 칸 · 날을 누르면 접힘 · 윤달 줄 없음
 *      · 저장 양력 = 원표(KASI)에서 따로 찾은 날 · 메타 leap false.
 *   R3 음력 · 윤달 있는 달(1995 음 8월) × 아니요 / 윤달이에요 / 몰라요 — 윤달 줄 보임(안 고름 = checked 0 · 칸 셋 같은 폭)
 *      · 저장 양력 = 원표의 평달/윤달 날 · 몰라요 = 평달 후보 + 메타 leap null · v2 오늘 착지 · pageerror 0.
 *   R4 오류 두 줄 — 음력 1997.06.30(그달 29 일) = lunarInvalid · 1938.03.10 = lunarOutOfRange · 1995.08.30 + 윤달이에요 = lunarInvalid
 *      · 오류 동안 안 접음 · 칸 글자 그대로(자동 고침 0) · 「시작하기」 = 저장 0.
 *   R5 양력 ↔ 음력 전환 — 칸 글자 유지 · 다시 검사.
 *   R6 설정 다시 열기 — 행 값 = 「음력 1995.08.15 (윤달)」 · 칸 = 음력 날짜 글자 · 음력 골라짐 · 윤달 답 복원.
 *   R7 ★다른 넷(상대 · 방 · join · 수동추가)엔 달력 고르기 0 · 음력 칸에서 digitsToISO 직행 읽기 0(소스).
 *   R8 서버로 나가는 생일 = 양력 하나 — 온보딩 · v2 오늘 동안 요청 본문/주소에 음력 날짜 · 메타 키 0.
 *   R9 「몰라요 ∧ 윤달 ∧ 생시 모름」 만세력 — 빠진 일주 칸 = 시주 빈 칸과 같은 상태(빈 카드 · 라벨 0 · aria-hidden) · 노트 `.3` 먼저.
 * ⚠️안 보는 것: 픽셀(캡처는 `_workspace/0360/O1/capture.mjs`) · 다크 · vi · 실기기 키보드(visualViewport 는 캡처 쪽 별도) ·
 *   VN 칸 없음(브라우저 판 아님 — `lunarCalendar.test.js` C7) · 시계 고정 2026-08-05(harness-clock).
 * ⚠️무겁다(브라우저). playwright 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const RAW = JSON.parse(readFileSync(join(ROOT, 'tests/fixtures/external/kasi-lunar-1940-2030.json'), 'utf8'));

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

/** 원표에서 음력 좌표 → 양력(모듈을 안 부른다). */
function rawSolar(y, m, d, leap) {
  const hit = RAW.days.filter((r) => Number(r.lunYear) === y && Number(r.lunMonth) === m && Number(r.lunDay) === d
    && r.lunLeapmonth === (leap ? '윤' : '평'));
  return hit.length === 1 ? hit[0].date : null;
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2',
};
function serve() {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent((req.url || '/').split('?')[0]);
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT) || file.endsWith('.php')) { res.writeHead(404).end('not found'); return; }
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(body);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      resolve({ server, base: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

const VIEWPORTS = [[430, 932], [390, 844], [360, 800]];

async function openOnboarding(browser, base, vp, seed = null) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: vp[0], height: vp[1] } }));
  await fixClock(ctx);
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem('sbfSeeded')) return;
    sessionStorage.setItem('sbfSeeded', '1');
    localStorage.clear();
    localStorage.setItem('lumi:anonId', 'anon_fixed_0360o1');
    for (const [k, v] of Object.entries(s || {})) localStorage.setItem(k, v);
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
  }, seed);
  await ctx.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); } catch { /* 저장 불가 시험 */ } }); // 첫 소개 3장은 introCards.test.js 가 본다
  await ctx.addInitScript(() => { try { localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), ageOneTap: false })); } catch { /* storage blocked */ } }); // the one-tap age screen has its own test
  const page = await ctx.newPage();
  page.setDefaultTimeout(60000); // full-suite load: waits only, a failing walk fails every test in this file
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  const sent = [];
  page.on('request', (r) => sent.push(`${r.method()} ${r.url()} ${r.postData() || ''}`));
  return { ctx, page, errors, sent };
}

const state = (page) => page.evaluate(() => {
  const vis = (e) => !!e && !e.hidden && !!e.offsetParent;
  const root = document.querySelector('.onb-birth') || document.querySelector('[data-slot="birth"]');
  const q = (s) => root && root.querySelector(s);
  const panel = q('.birth-picker__panel');
  const toggle = q('.birth-picker__toggle');
  const leap = q('.birth-picker__leap');
  const cal = q('.birth-picker__calendar');
  const err = q('.feedback-field-error');
  const start = document.querySelector('[data-act="start"]');
  return {
    text: (q('input[inputmode="numeric"]') || {}).value,
    panel: vis(panel),
    toggle: vis(toggle) ? toggle.textContent : null,
    toggleExpanded: toggle ? toggle.getAttribute('aria-expanded') : null,
    weekdays: vis(q('.birth-picker__weekdays')),
    days: panel ? [...panel.querySelectorAll('button.birth-picker__day')].map((b) => b.textContent) : [],
    firstCellIsDay: panel ? !!panel.querySelector('.birth-picker__grid > :first-child.birth-picker__day') : null,
    cal: cal ? [...cal.querySelectorAll('[role="radio"]')].map((b) => `${b.textContent}:${b.getAttribute('aria-checked')}`) : null,
    calGroup: cal ? cal.getAttribute('aria-label') : null,
    leap: vis(leap) ? [...leap.querySelectorAll('[role="radio"]')].map((b) => `${b.textContent}:${b.getAttribute('aria-checked')}`) : null,
    leapWidths: vis(leap) ? [...leap.querySelectorAll('[role="radio"]')].map((b) => Math.round(b.getBoundingClientRect().width)) : null,
    /* 0360 §13 D2 — 읽어 주기는 늘 DOM 에 있는 시각 숨김 live 노드가 맡고 윤달 줄 자신은 aria-live 0(두 번 읽기 방지). */
    leapLive: (q('.sr-only[aria-live]') || { getAttribute: () => null }).getAttribute('aria-live'),
    leapLiveText: (q('.sr-only[aria-live]') || { textContent: null }).textContent,
    leapWrapLive: leap ? leap.getAttribute('aria-live') : 'nowrap',
    leapQ: vis(leap) ? (leap.querySelector('.birth-picker__leap-q') || {}).textContent : null,
    error: err ? err.textContent.replace(/^!/, '') : null,
    startBottom: start ? Math.round(start.getBoundingClientRect().bottom * 10) / 10 : null,
    innerHeight: window.innerHeight,
    stored: { birth: localStorage.getItem('lumi:selfBirth'), cal: localStorage.getItem('lumi:selfBirthCal') },
  };
});

async function typeBirth(page, digits) {
  const input = page.locator('#onb-birth');
  await input.fill('');
  await input.type(digits, { delay: 5 });
}
const clickCal = (page, label) => page.locator('.onb-birth .birth-picker__calendar [role="radio"]', { hasText: label }).click();
const clickLeap = (page, label) => page.locator('.onb-birth .birth-picker__leap [role="radio"]', { hasText: new RegExp(`^${label}$`) }).click();

async function startAndLand(page) {
  await page.locator('[data-act="start"]').click();
  const saved = await page.waitForFunction(() => !!localStorage.getItem('lumi:selfBirth'), null, { timeout: 30000 }).then(() => true, () => false);
  const stored = await page.evaluate(() => ({ birth: localStorage.getItem('lumi:selfBirth'), cal: localStorage.getItem('lumi:selfBirthCal'),
    keys: Object.keys(localStorage).filter((k) => k.startsWith('lumi:')).sort() }));
  const next = page.getByRole('button', { name: '다음', exact: true }); // 0451③ 환영 안내는 눌러야 홈으로 간다
  if (saved) await next.click();
  await page.waitForTimeout(300);
  await page.evaluate(() => { location.hash = '#/today'; });
  const landed = await page.locator('.v2-steps').first().waitFor({ state: 'visible', timeout: 60000 }).then(() => true, () => false);
  return { stored, landed, saved };
}

let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    const r = {};
    try {
      /* R1 양력 × 세 폭 */
      r.solar = [];
      for (const vp of VIEWPORTS) {
        const { ctx, page, errors, sent } = await openOnboarding(browser, base, vp);
        await page.goto(`${base}/public/index.html#/`, { waitUntil: 'domcontentloaded' });
        await page.locator('#onb-birth').waitFor({ state: 'visible', timeout: 60000 });
        const initial = await state(page);
        await typeBirth(page, '19970715');
        const after = await state(page);
        const land = await startAndLand(page);
        r.solar.push({ vp, initial, after, land, errors, sent: sent.filter((s) => !s.startsWith('GET ')) });
        await ctx.close();
      }

      /* R2 음력 · 윤달 없는 달 (390) */
      {
        const { ctx, page, errors } = await openOnboarding(browser, base, [390, 844]);
        await page.goto(`${base}/public/index.html#/`, { waitUntil: 'domcontentloaded' });
        await page.locator('#onb-birth').waitFor({ state: 'visible', timeout: 60000 });
        await clickCal(page, KO.onboarding.calendarLunar);
        await page.locator('.onb-birth .birth-picker__year').selectOption('1997');
        await page.locator('.onb-birth .birth-picker__month').selectOption('6');
        const panel = await state(page);
        await page.locator('.onb-birth .birth-picker__day[data-day="15"]').click();
        const after = await state(page);
        const land = await startAndLand(page);
        r.lunarNoLeap = { panel, after, land, errors };
        await ctx.close();
      }

      /* R3 윤달 있는 달 × 답 셋 + 안 고름 (390) · R9 몰라요 만세력 */
      r.leap = {};
      for (const [k, label] of [['no', KO.onboarding.leapNo], ['yes', KO.onboarding.leapYes], ['unknown', KO.onboarding.leapUnknown], ['none', null]]) {
        const { ctx, page, errors, sent } = await openOnboarding(browser, base, [390, 844]);
        await page.goto(`${base}/public/index.html#/`, { waitUntil: 'domcontentloaded' });
        await page.locator('#onb-birth').waitFor({ state: 'visible', timeout: 60000 });
        await clickCal(page, KO.onboarding.calendarLunar);
        await typeBirth(page, '19950815');
        const shown = await state(page);
        if (label) await clickLeap(page, label);
        const picked = await state(page);
        const land = await startAndLand(page);
        let almanac = null;
        if (k === 'unknown' && land.landed) {
          await page.locator('.v2-step__next').first().click();
          await page.locator('.v2-step__act').first().click();
          const pillarsShown = await page.locator('.v2-step__pillars').first().waitFor({ state: 'visible', timeout: 10000 }).then(() => true, () => false);
          almanac = await page.evaluate((shown) => {
            const row = document.querySelector('.v2-step__pillars');
            if (!row) return null;
            return {
              pillarsShown: shown,
              cards: [...row.children].map((c) => ({ cls: c.className, hidden: c.getAttribute('aria-hidden'), text: c.textContent })),
              notes: [...document.querySelectorAll('.v2-step__precision')].map((n) => n.textContent),
            };
          }, pillarsShown);
        }
        r.leap[k] = { shown, picked, land, errors, almanac, sent: sent.filter((s) => !s.startsWith('GET ')) };
        await ctx.close();
      }

      /* R4 오류 · R5 전환 (390) */
      {
        const { ctx, page, errors } = await openOnboarding(browser, base, [390, 844]);
        await page.goto(`${base}/public/index.html#/`, { waitUntil: 'domcontentloaded' });
        await page.locator('#onb-birth').waitFor({ state: 'visible', timeout: 60000 });
        await typeBirth(page, '19970630');
        const solar0630 = await state(page);
        await clickCal(page, KO.onboarding.calendarLunar);
        const lunar0630 = await state(page); // R5 전환 = 글자 유지 · 다시 검사(음력 6월 29 일)
        await page.locator('[data-act="start"]').click();
        await page.waitForTimeout(300);
        const afterStart = await state(page);
        await typeBirth(page, '19380310');
        const outOfRange = await state(page);
        await typeBirth(page, '19950830');
        await clickLeap(page, KO.onboarding.leapYes);
        const leapMissing = await state(page);
        await clickLeap(page, KO.onboarding.leapUnknown);
        const leapUnknown30 = await state(page);
        await clickCal(page, KO.onboarding.calendarSolar);
        const backSolar = await state(page);
        r.errors = { solar0630, lunar0630, afterStart, outOfRange, leapMissing, leapUnknown30, backSolar, errors };
        await ctx.close();
      }

      /* R6 설정 다시 열기 (430) */
      {
        const solar = rawSolar(1995, 8, 15, true);
        const meta = JSON.stringify({ v: 1, cal: 'lunar', lunar: '1995-08-15', leap: true, solar });
        const { ctx, page, errors } = await openOnboarding(browser, base, [430, 932],
          { 'lumi:ageConfirmed': '1', 'lumi:selfBirth': solar, 'lumi:selfBirthCal': meta });
        await page.goto(`${base}/public/index.html#/settings`, { waitUntil: 'domcontentloaded' });
        await page.locator('[data-row="birth"]').waitFor({ state: 'visible', timeout: 60000 });
        const rowValue = (await page.locator('[data-row="birth"] .settings-row__value').textContent()).trim();
        await page.locator('[data-row="birth"]').click();
        await page.locator('[data-slot="birth"]').waitFor({ state: 'visible' });
        const editor = await state(page);
        r.settings = { solar, rowValue, editor, errors };
        await ctx.close();
      }

      /* R7 다른 넷 — 달력 고르기 0 */
      {
        /* ★0366 OF — v1 갈래 고정: `couple date` 는 v1 진입 폼이어야 한다(켠 판에선 v2 로 갈음돼 달력 칸 수가 달라진다). */
        const seed = { 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-01-01', 'lumi:flagOverrides': JSON.stringify({ v2CoupleDoor: false }) };
        const out = {};
        for (const [id, url, act] of [
          ['couple date', '/public/index.html#/couple?s=date', null],
          ['people add', '/public/index.html#/people', 'add'],
          ['party', '/public/index.html#/party', null],
          ['join.html', '/public/join.html', null],
        ]) {
          const { ctx, page } = await openOnboarding(browser, base, [430, 932], seed);
          await page.goto(`${base}${url}`, { waitUntil: 'domcontentloaded' });
          await page.waitForTimeout(1500);
          if (act === 'add') { await page.evaluate(() => { const b = document.querySelector('[data-act="add"]'); if (b) b.click(); }); await page.waitForTimeout(500); }
          out[id] = await page.evaluate(() => ({
            pickers: document.querySelectorAll('.birth-picker').length,
            tracks: document.querySelectorAll('.birth-picker__track').length,
            self: document.querySelectorAll('.birth-picker--self').length,
          }));
          await ctx.close();
        }
        r.others = out;
      }
    } finally {
      await browser.close();
      server.close();
    }
    if (process.env.SBF_DUMP) {
      const { writeFileSync } = await import('node:fs');
      writeFileSync(process.env.SBF_DUMP, JSON.stringify(r, null, 2));
    }
    return r;
  })();
  return walked;
}

const CAL = (solar, lunar) => [`${KO.onboarding.calendarSolar}:${solar}`, `${KO.onboarding.calendarLunar}:${lunar}`];

test('R1 plan B — opens expanded · collapses on a valid date · start is on screen at 430/390/360 · solar save · lands on v2 today', { skip: SKIP }, async () => {
  const r = await walk();
  assert.equal(r.solar.length, 3);
  for (const s of r.solar) {
    const tag = `${s.vp[0]}×${s.vp[1]}`;
    assert.deepEqual(s.errors, [], `${tag} pageerror`);
    assert.equal(s.initial.panel, true, `${tag} 처음 펼침(10c)`);
    assert.equal(s.initial.toggle, null, `${tag} 펼친 동안 「접기」 줄 없음`);
    // RC39 17c-r2: 연/월 전에는 안내를 세우고 양력 요일 줄도 숨긴다.
    assert.equal(s.initial.weekdays, false);
    assert.deepEqual(s.initial.cal, CAL('true', 'false'), `${tag} 기본 = 양력`);
    assert.equal(s.initial.calGroup, KO.onboarding.calendarGroup);
    assert.equal(s.after.panel, false, `${tag} 8 자리 유효 → 접힘`);
    assert.equal(s.after.toggle, KO.birth.pickerOpen);
    assert.equal(s.after.toggleExpanded, 'false');
    assert.ok(s.after.startBottom <= s.after.innerHeight, `${tag} 시작하기 아래 끝 ${s.after.startBottom} > ${s.after.innerHeight}`);
    assert.equal(s.land.saved, true, `★(163) ${tag} 저장 기다림이 안 풀렸다`);
    assert.equal(s.land.stored.birth, '1997-07-15');
    assert.equal(s.land.stored.cal, null, `${tag} 양력 사용자 메타 키 0`);
    assert.ok(!s.land.stored.keys.includes('lumi:selfBirthCal'));
    assert.equal(s.land.landed, true, `${tag} v2 오늘 착지`);
    assert.deepEqual(s.sent, [], `${tag} GET 밖 요청 0`);
  }
});

test('R2 lunar month without a leap — no weekday row · 29 days from the first cell · collapses · KASI solar saved', { skip: SKIP }, async () => {
  const { panel, after, land, errors } = (await walk()).lunarNoLeap;
  assert.deepEqual(errors, []);
  assert.deepEqual(panel.cal, CAL('false', 'true'));
  assert.equal(panel.weekdays, false, '음력 = 요일 줄 없음');
  assert.equal(panel.days.length, 29, '1997 음 6월 = 29 일');
  assert.equal(panel.firstCellIsDay, true, '1 일이 첫 칸(앞 빈칸 0)');
  assert.equal(panel.leap, null);
  assert.equal(after.panel, false);
  assert.equal(after.text, '1997.06.15', '칸 = 음력 날짜 글자');
  const want = rawSolar(1997, 6, 15, false);
  assert.equal(land.saved, true, '★(163) 음력 저장 기다림이 안 풀렸다');
  assert.equal(land.stored.birth, want);
  assert.deepEqual(JSON.parse(land.stored.cal), { v: 1, cal: 'lunar', lunar: '1997-06-15', leap: false, solar: want });
  assert.equal(land.landed, true);
});

test('R3 a leap month — the row shows unpicked · three answers save the right solar · v2 today lands', { skip: SKIP }, async () => {
  const L = (await walk()).leap;
  const normal = rawSolar(1995, 8, 15, false);
  const leap = rawSolar(1995, 8, 15, true);
  const want = { no: [normal, false], yes: [leap, true], unknown: [normal, null], none: [normal, null] };
  for (const k of Object.keys(want)) {
    const x = L[k];
    assert.deepEqual(x.errors, [], `${k} pageerror`);
    assert.equal(x.shown.leapQ, KO.onboarding.leapQuestion);
    assert.equal(x.shown.leapLive, 'polite', '나타날 때 읽어 준다');
    assert.equal(x.shown.leapLiveText, KO.onboarding.leapQuestion, 'live 노드에 윤달 물음이 들어갔다');
    assert.equal(x.shown.leapWrapLive, null, '윤달 줄 자신은 aria-live 0');
    assert.deepEqual(x.shown.leap, [`${KO.onboarding.leapNo}:false`, `${KO.onboarding.leapYes}:false`, `${KO.onboarding.leapUnknown}:false`], `${k} 안 고름 = checked 0`);
    assert.equal(new Set(x.shown.leapWidths).size, 1, `${k} 셋 같은 폭(몰라요 축소 0)`);
    assert.equal(x.land.saved, true, `★(163) ${k} 저장 기다림이 안 풀렸다`);
    assert.equal(x.land.stored.birth, want[k][0], `${k} 저장 양력`);
    const meta = JSON.parse(x.land.stored.cal);
    assert.equal(meta.leap, want[k][1], `${k} 메타 leap`);
    assert.equal(meta.lunar, '1995-08-15');
    assert.equal(x.land.landed, true, `${k} v2 오늘 착지`);
    assert.deepEqual(x.sent, [], `${k} GET 밖 요청 0`);
  }
  assert.deepEqual(L.unknown.picked.leap, [`${KO.onboarding.leapNo}:false`, `${KO.onboarding.leapYes}:false`, `${KO.onboarding.leapUnknown}:true`]);
});

test('R4 · R5 errors inline · no collapse during an error · no auto-fix · no save · switching keeps the text', { skip: SKIP }, async () => {
  const e = (await walk()).errors;
  assert.deepEqual(e.errors, []);
  assert.equal(e.solar0630.error, null, '양력 6/30 은 있는 날');
  assert.equal(e.lunar0630.text, '1997.06.30', '전환 = 칸 글자 유지');
  assert.equal(e.lunar0630.error, KO.onboarding.lunarInvalid);
  assert.equal(e.afterStart.stored.birth, null, '오류면 저장 0');
  assert.equal(e.afterStart.text, '1997.06.30', '자동 고침 0');
  assert.equal(e.outOfRange.error, KO.onboarding.lunarOutOfRange);
  assert.equal(e.leapMissing.error, KO.onboarding.lunarInvalid, '1995 윤8월 = 29 일');
  assert.deepEqual(e.leapMissing.leap, [`${KO.onboarding.leapNo}:false`, `${KO.onboarding.leapYes}:true`, `${KO.onboarding.leapUnknown}:false`], '고른 답을 안 지운다');
  assert.equal(e.leapUnknown30.error, null, '몰라요 = 있는 쪽 하나');
  assert.equal(e.backSolar.text, '1995.08.30');
  assert.equal(e.backSolar.leap, null, '양력 = 윤달 줄 없음');
});

test('R6 settings reopen — row label · lunar text · lunar picked · leap answer restored', { skip: SKIP }, async () => {
  const s = (await walk()).settings;
  assert.deepEqual(s.errors, []);
  assert.equal(s.rowValue, `${KO.birth.lunarDateLabel.replace('{date}', '1995.08.15')} ${KO.birth.leapMonthMark}`);
  assert.equal(s.editor.text, '1995.08.15');
  assert.deepEqual(s.editor.cal, CAL('false', 'true'));
  assert.deepEqual(s.editor.leap, [`${KO.onboarding.leapNo}:false`, `${KO.onboarding.leapYes}:true`, `${KO.onboarding.leapUnknown}:false`]);
});

test('R7 of the other four only add-person has the calendar choice · no direct digitsToISO read of the self field', { skip: SKIP }, async () => {
  const o = (await walk()).others;
  assert.deepEqual(Object.keys(o).sort(), ['couple date', 'join.html', 'party', 'people add']);
  let pickersSeen = 0;
  for (const [id, x] of Object.entries(o)) {
    const lunar = id === 'people add' ? 1 : 0; // Kenny 01/02 A11
    assert.equal(x.tracks, lunar, `${id} 달력 고르기`);
    assert.equal(x.self, lunar, `${id} 「나」 칸 꼴`);
    pickersSeen += x.pickers;
  }
  assert.ok(pickersSeen >= 2, `대조군 — 피커가 실제로 섰다(${pickersSeen})`);
  const app = readFileSync(join(ROOT, 'web/app.js'), 'utf8');
  assert.equal(/normalizeBirth/.test(app), false, '온보딩 옛 양력 직행 읽기가 남았다');
  assert.equal((app.match(/readSelfBirthEntry\(/g) || []).length, 3, '정의 1 + 온보딩 1 + 설정 1');
});

test('R9 unknown leap + unknown hour — the missing day pillar stands like the empty hour slot · .3 note first', { skip: SKIP }, async () => {
  const a = (await walk()).leap.unknown.almanac;
  assert.ok(a, '만세력 걸음이 안 섰다');
  assert.equal(a.pillarsShown, true, '★(163) 만세력 행이 안 보였다');
  const day = a.cards.find((c) => c.cls.includes('--day'));
  const hour = a.cards.find((c) => c.cls.includes('--hour'));
  assert.ok(day.cls.includes('v2-step__pillar--empty'), '빠진 일주 = 빈 카드');
  assert.equal(day.hidden, hour.hidden);
  assert.equal(day.text, '');
  assert.equal(a.notes[0], JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'))['step.precisionNote-fillLater.3']);
});
