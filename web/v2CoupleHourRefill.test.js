/**
 * 궁합 상대 **태어난 시 다시 채우기** · **데이터 삭제의 인메모리 폴백** 잠금 — ★`0332 §9-1` D5 qa 틈 1 · 틈 4 · K-002(「이 기기에만 저장」 = 다시 쓴다).
 *
 *   R0 ★순수 — 같은 생일로 저장한 시를 `partnerHourOf` 가 돌려준다 · 다른 생일은 없음(노드 · 가짜 저장소).
 *   R1 ★★저장 → 새로 고침 → 같은 생일 → 시 칸 = 「14시」(상태 set · 값 14) · 다른 생일 → 빈 칸 · 같은 생일 다시 → 14.
 *   R2 ★빈 저장소 = 그대로 — 생일을 넣어도 시 칸 상태 · 값 · 저장소가 생일 넣기 전과 바이트 동일(손 안 댄 판 = HEAD).
 *   R3 ★사람 손은 안 덮는다 — 먼저 고른 시(9) · 「몰라요」 는 저장된 시가 있는 생일을 넣어도 그대로.
 *   R4 ★`clearPartnerHours` — 저장소가 막힌 환경의 인메모리 폴백까지 비운다 · 저장소의 이 접두 키만 지운다.
 *   R5 ★`clearCallNames` — 부르는 이름도 같은 꼴(같은 틈 · 같은 처방).
 *
 * ★대조군 = R1 의 「다른 생일 → 빈 칸」(채우기가 아무 생일에나 서는 고장을 가른다) · R2(채우기가 없는 값을 지어내는 고장).
 * ⚠️★**이 자가 안 보는 것**: 생일 칸이 붙여넣기 · 자동 완성으로 채워지는 길(input 사건이 안 나면 안 채운다 — 이 칸은 타자 칸이다) ·
 *   vi · 다크 · 「그 사람 보기」 면(시 칸이 없다) · 부르는 이름 칸의 다시 채우기(이 회차 밖 — 지금도 안 채운다).
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 listen(0) + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { savePartnerHour, partnerHourOf, partnerHourKey, clearPartnerHours, _resetMemory } from './partnerHour.js';
import { saveCallName, callNameOf, callNameKey, clearCallNames, _resetMemory as _resetNames } from './callName.js';
/* 0394 SS — 상대 칸 선택 칸(부르는 이름 · 태어난 시)이 접힌 두 행으로 선다(판 RC29-S 20a ⓐ) · 행을 눌러 편 뒤 채운다. */
const OPEN_FOLD = () => { for (const r of [...document.querySelectorAll('[data-act="optRow"]')]) r.click(); if (document.activeElement) document.activeElement.blur(); };   // 편 칸이 가져간 포커스를 놓는다(앞 판 = 처음 포커스 0)

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const ME = { birth: '1990-05-12', hour: 10 };
const TARGET = '1993-08-21';
const OTHER = '1988-02-03';
const HOUR = 14;

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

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

/** 전역 localStorage 를 잠시 바꿔 끼운다(undefined = 막힌 환경) — 끝나면 되돌린다. */
function withStorage(store, fn) {
  const had = Object.prototype.hasOwnProperty.call(globalThis, 'localStorage');
  const prev = globalThis.localStorage;
  if (store === undefined) delete globalThis.localStorage; else globalThis.localStorage = store;
  try { return fn(); } finally {
    if (had) globalThis.localStorage = prev; else delete globalThis.localStorage;
  }
}

/* ── R0 · R4 · R5 노드 ─────────────────────────────────────────────── */

test('R0 ★순수 — 같은 생일 = 저장한 시 · 다른 생일 = 없음', () => {
  const store = fakeStorage();
  _resetMemory();
  withStorage(store, () => {
    assert.equal(savePartnerHour(TARGET, String(HOUR)), HOUR);
    assert.equal(partnerHourOf(TARGET), HOUR);
    assert.equal(partnerHourOf(OTHER), null, '★다른 생일에 시가 섰다');
  });
  _resetMemory();
});

test('R4 ★clearPartnerHours — 막힌 저장소의 인메모리 폴백까지 비운다 · 이 접두 키만 지운다', () => {
  _resetMemory();
  withStorage(undefined, () => {
    assert.equal(savePartnerHour(TARGET, String(HOUR)), HOUR);
    assert.equal(partnerHourOf(TARGET), HOUR, '대조군 — 폴백에 값이 섰다(안 서면 이 시험은 아무것도 안 잰다)');
    clearPartnerHours();
    assert.equal(partnerHourOf(TARGET), null, '★데이터 삭제 뒤 인메모리 폴백에 시가 남았다');
  });
  const store = fakeStorage();
  store.setItem('lumi:selfBirth', ME.birth);
  store.setItem('lumi:v2hourx', 'keep');
  withStorage(store, () => {
    savePartnerHour(TARGET, String(HOUR));
    savePartnerHour(OTHER, '3');
    assert.equal(store.map.size, 4);
    clearPartnerHours();
    assert.equal(partnerHourOf(TARGET), null);
    assert.equal(store.getItem(partnerHourKey(OTHER)), null);
    assert.deepEqual([...store.map.keys()].sort(), ['lumi:selfBirth', 'lumi:v2hourx'], '★남의 키를 지웠거나 제 키를 남겼다');
  });
  _resetMemory();
});

test('R5 ★clearCallNames — 부르는 이름도 같은 꼴(막힌 저장소 폴백 · 이 접두 키만)', () => {
  _resetNames();
  withStorage(undefined, () => {
    assert.equal(saveCallName(TARGET, '하늘'), '하늘');
    assert.equal(callNameOf(TARGET), '하늘', '대조군 — 폴백에 값이 섰다');
    clearCallNames();
    assert.equal(callNameOf(TARGET), null, '★데이터 삭제 뒤 인메모리 폴백에 이름이 남았다');
  });
  const store = fakeStorage();
  store.setItem('lumi:selfName', '나');
  withStorage(store, () => {
    saveCallName(TARGET, '하늘');
    clearCallNames();
    assert.equal(store.getItem(callNameKey(TARGET)), null);
    assert.deepEqual([...store.map.keys()], ['lumi:selfName']);
  });
  _resetNames();
});

/* ── 브라우저 ─────────────────────────────────────────────────────── */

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

/** 시 칸 원자료(페이지 안 · 바깥 변수 0). */
function cellInPage() {
  const row = document.querySelector('.v2-steps--couple [data-role="hourRow"]');
  const sel = row.querySelector('select');
  const store = {};
  for (let i = 0; i < localStorage.length; i += 1) {
    const k = localStorage.key(i);
    store[k] = localStorage.getItem(k);
  }
  return {
    state: row.getAttribute('data-hour-state'),
    pressed: row.querySelector('.v2-couple__hour-unknown').getAttribute('aria-pressed'),
    value: sel.value,
    shown: sel.options[sel.selectedIndex].textContent,
    store,
  };
}

async function openCouple(browser, base, seed) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  let opened = false;
  try {
    await fixClock(ctx);
    /* ★처음 한 번만 심는다 — 새로 고침 뒤에는 저장소가 남아야 「다시 채우기」를 잰다. */
    await ctx.addInitScript((s) => {
      if (sessionStorage.getItem('__0332d5r')) return;
      sessionStorage.setItem('__0332d5r', '1');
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
    opened = true;
    return { ctx, page, errors };
  } finally {
    if (!opened) await ctx.close();
  }
}

async function typeBirth(page, birth) {
  const input = page.locator('#v2c-target');
  await input.fill('');
  await input.click();
  await input.type(birth.replace(/-/g, ''), { delay: 5 });
}

const SEED = { 'lumi:anonId': 'anon_fixed_0332d5r', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': ME.birth, 'lumi:selfBirthHour': String(ME.hour) };

let walked = null;
function walk() {
  walked ||= (async () => {
    let phase = '브라우저·정적 시험 준비';
    try {
      const { chromium } = await import('playwright');
      const { server, base } = await serve();
      let browser;
      try {
        browser = await chromium.launch();
        const out = {};
        phase = 'R1';
        /* R1 — 저장 → 새로 고침 → 같은 생일 · 다른 생일 · 같은 생일 다시. */
        {
          const { ctx, page, errors } = await openCouple(browser, base, SEED);
          try {
            await typeBirth(page, TARGET);
            await page.locator('#v2c-target-hour').selectOption(String(HOUR));
            await page.locator('.v2-skeleton__go').click();
            await page.locator('.v2-steps__picker [data-face="none"]').waitFor({ state: 'visible', timeout: 20000 });
            out.savedStore = (await page.evaluate(cellInPage)).store;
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
            out.r1Errors = errors;
          } finally { await ctx.close(); }
        }
        phase = 'R2';
        /* R2 — 빈 저장소에서 생일만 넣는다. */
        {
          const { ctx, page, errors } = await openCouple(browser, base, SEED);
          try {
            out.emptyBefore = await page.evaluate(cellInPage);
            await typeBirth(page, TARGET);
            out.emptyAfter = await page.evaluate(cellInPage);
            out.r2Errors = errors;
          } finally { await ctx.close(); }
        }
        phase = 'R3';
        /* R3 — 저장된 시가 있는 생일이라도 사람이 먼저 정한 것은 그대로. */
        {
          const stored = { ...SEED, [partnerHourKey(TARGET)]: String(HOUR) };
          const { ctx, page, errors } = await openCouple(browser, base, stored);
          try {
            await page.locator('#v2c-target-hour').selectOption('9');
            await typeBirth(page, TARGET);
            out.manual = await page.evaluate(cellInPage);
            await page.locator('.v2-couple__hour-unknown').click();
            await typeBirth(page, OTHER);
            await typeBirth(page, TARGET);
            out.unknown = await page.evaluate(cellInPage);
            out.r3Errors = errors;
          } finally { await ctx.close(); }
        }
        return out;
      } finally {
        try { await browser?.close(); } finally { await new Promise((resolve, reject) => server.close((e) => e ? reject(e) : resolve())); }
      }
    } catch (cause) {
      throw new Error(`공통 준비 실패 [v2CoupleHourRefill: ${phase}] — R1/R2/R3가 공유한 한 번의 측정 실패(재실행 없음): ${cause.message}`, { cause });
    }
  })();
  return walked;
}

const SHOWN = KO.v2steps.hourValue.replace('{h}', String(HOUR));

test('R1 ★★저장 → 새로 고침 → 같은 생일 = 「14시」 · 다른 생일 = 빈 칸 · 같은 생일 다시 = 14', { skip: SKIP }, async (t) => {
  const o = await walk();
  assert.deepEqual(o.r1Errors, [], 'pageerror');
  assert.equal(o.savedStore[partnerHourKey(TARGET)], String(HOUR), '대조군 — 저장이 안 됐다(이 시험의 전제)');
  assert.equal(o.fresh.state, 'empty', '새로 고친 직후(생일 전)는 빈 칸');
  assert.equal(o.same.state, 'set', '★같은 생일인데 시 칸이 안 채워졌다');
  assert.equal(o.same.value, String(HOUR));
  assert.equal(o.same.shown, SHOWN, '★시 칸 보기 글자');
  assert.equal(o.other.state, 'empty', '★다른 생일에 시가 남았다');
  assert.equal(o.other.value, '');
  assert.equal(o.again.state, 'set');
  assert.equal(o.again.value, String(HOUR));
  t.diagnostic('같은 생일 ' + o.same.shown + ' · 다른 생일 ' + o.other.state + ' · 다시 ' + o.again.value);
});

test('R2 ★빈 저장소 = 그대로 — 생일을 넣어도 시 칸 · 저장소가 넣기 전과 같다', { skip: SKIP }, async () => {
  const o = await walk();
  assert.deepEqual(o.r2Errors, [], 'pageerror');
  assert.deepEqual(o.emptyAfter, o.emptyBefore, '★저장 값이 없는데 시 칸이나 저장소가 움직였다');
  assert.equal(o.emptyAfter.state, 'empty');
});

test('R3 ★사람 손은 안 덮는다 — 먼저 고른 9 · 「몰라요」 는 그대로', { skip: SKIP }, async () => {
  const o = await walk();
  assert.deepEqual(o.r3Errors, [], 'pageerror');
  assert.equal(o.manual.state, 'set');
  assert.equal(o.manual.value, '9', '★사람이 고른 시를 저장 값이 덮었다');
  assert.equal(o.unknown.state, 'unknown', '★「몰라요」를 저장 값이 덮었다');
  assert.equal(o.unknown.pressed, 'true');
  assert.equal(o.unknown.value, '');
});
