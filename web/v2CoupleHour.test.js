/**
 * 궁합 상대 **태어난 시 칸** 잠금 — ★`0332 §9-1` D5 · B9 · K-011(성별 칸 0) · K-002(선택 · 「몰라요」 1급 · 이 기기에만 · 서버 전송 0) ·
 *   컴프 `_comp-import/incoming/RC21-I-couple.dc.html` `13e` ⓞⓐⓑ · 불변 #3(시는 시드에 안 들어간다 · 사주 축만 정밀화).
 *
 *   H0 순수 — 엔진에 넘어가는 값 ∈ {0..23, 없음} · 저장 키 `lumi:` 접두 · 이 모듈은 `engine/`·네트워크를 수입하지 않는다.
 *   H1 ★서버 0 — 시를 고른 판의 요청(메서드 · 주소 · 본문) 목록 = 안 고른 판의 목록(그대로 같다) · 본문 든 요청 0 · 웹소켓 0.
 *   H2 ★빈 칸 = 그대로 — 손 안 댄 판 · 「몰라요」 판 · 「시를 골랐다가 몰라요」 판의 걸음 DOM · 트레이스가 바이트 동일 ·
 *      상대 인자가 `{birth}` 하나(열쇠 hour 없음) · 트레이스 = 노드에서 `judgePair(나, {birth}, …)` 로 다시 계산한 값(이 칸 이전 입력).
 *   H3 ★시가 관계를 바꾼다 — 시 14 판의 `relation` ≠ 빈 판(알려진 쌍) · 상대 인자 = `{birth, hour: 14}`.
 *   H4 ★시드 무접촉 — `pairDeckId` · `deckOrder` · `setPicksOnce` 인자 · 타로 트레이스 · `lumi:action:*` 저장 값이 시 14 판 = 빈 판.
 *   H5 ★「몰라요」 1급 — 누를 수 있다 · 누르면 고른 시가 지워진다(고르기 값 빈 것 · 상태 unknown · aria-pressed) ·
 *      시 칸을 다시 누르면 풀린다 · 저장된 시가 지워진다.
 *   H6 ★분 칸 0 — 시 줄 안 고르기 1 · 입력 칸 0 · 선택지 25(자리 글자 1 + 0..23) · 값 = 「0」~「23」.
 *   H7 ★컴프 꼴 — `13e` ⓞⓐⓑ 를 **직접 렌더해 잰 값**과 코드 세 상태(빈 · 고름 · 몰라요)의 글자 크기·굵기·색 · 칸 바탕·테두리·모서리 ·
 *      한 줄 배치(몰라요 왼쪽 · 같은 위 · 같은 높이 · 사이 간격) · 글자(라벨 · 몰라요 · 「시」 · 「14시」).
 *   H8 ★글꼴 — `web/v2FontProbe.js` 로 적재를 기다린 뒤 잰다 · 시 칸 글자 넷의 커버리지 + 그려진 글꼴(CDP).
 *
 * ★대조군 = 컴프를 직접 렌더해 잰 값(⛔값을 이 파일에 베끼지 않는다) · 트레이스 대조 = 노드 엔진 재계산.
 * ⚠️★**이 자가 안 보는 것**: 기기 기본 고르기 목록(펼친 목록)의 모양 · 세모(의사 요소 — 색만 잰다 · 자리 0) · vi ·
 *   360 뷰포트 · 다크 · 「그 사람 보기」 면(이 칸이 없다) · 서버 쪽 저장(서버 코드 무접촉 — 요청 0 으로만 본다) ·
 *   화면 밖 다른 모듈이 저장된 시를 나중에 읽어 보내는 것(그건 그 모듈의 요청 · 이 흐름의 요청 목록 밖).
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject. 원자료 3 회 동일(요약 아님).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname, sep } from 'node:path';
import { judgePair } from '../engine/judge.js';
import { normalizeHour, savePartnerHour, partnerHourOf, partnerHourKey, HOURS, KEY_PREFIX, _resetMemory } from './partnerHour.js';
/* 0394 SS — 상대 칸 선택 칸(부르는 이름 · 태어난 시)이 접힌 두 행으로 선다(판 RC29-S 20a ⓐ) · 행을 눌러 편 뒤 채운다. */
const OPEN_FOLD = () => { for (const r of [...document.querySelectorAll('[data-act="optRow"]')]) r.click(); if (document.activeElement) document.activeElement.blur(); };   // 편 칸이 가져간 포커스를 놓는다(앞 판 = 처음 포커스 0)

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const COMP = '_comp-import/incoming/RC21-I-couple.dc.html';
const ME = { birth: '1990-05-12', hour: 10 };
const TARGET = '1993-08-21';
const HOUR = 14;
const NAME = '하늘';

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

/* ── H0 순수 ─────────────────────────────────────────────────────── */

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

test('H0 ★순수 — 값 ∈ {0..23, 없음} · 키 lumi: 접두 · 지우기 · 모듈이 엔진·네트워크를 수입하지 않는다', () => {
  assert.equal(HOURS, 24);
  const ok = [];
  for (let h = -2; h <= 26; h += 1) if (normalizeHour(h) !== null) ok.push(normalizeHour(h));
  assert.deepEqual(ok, [...Array(24).keys()], '0..23 스물넷만 시다');
  for (const bad of ['', null, undefined, '14.5', '1430', '14:30', '-1', '24', 'x', 14.5]) {
    assert.equal(normalizeHour(bad), null, `「${bad}」 는 시가 아니다`);
  }
  assert.equal(normalizeHour('7'), 7);
  assert.equal(partnerHourKey(TARGET), `lumi:v2hour:${TARGET}`);
  assert.ok(partnerHourKey(TARGET).startsWith('lumi:') && KEY_PREFIX.startsWith('lumi:'), '★삭제가 훑는 접두를 벗어났다');
  const store = fakeStorage();
  const had = Object.prototype.hasOwnProperty.call(globalThis, 'localStorage');
  const prev = globalThis.localStorage;
  globalThis.localStorage = store;
  _resetMemory();
  try {
    assert.equal(savePartnerHour(TARGET, '14'), 14);
    assert.equal(store.getItem(partnerHourKey(TARGET)), '14');
    assert.equal(partnerHourOf(TARGET), 14);
    assert.equal(savePartnerHour(TARGET, null), null, '몰라요 = null');
    assert.equal(store.map.size, 0, '★「몰라요」가 값으로 남았다');
  } finally {
    if (had) globalThis.localStorage = prev; else delete globalThis.localStorage;
    _resetMemory();
  }
  const src = readFileSync(join(ROOT, 'web/partnerHour.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.equal(/\bimport\b/.test(src), false, '★이 모듈은 아무것도 수입하지 않는다(엔진 · 네트워크 0)');
  for (const w of ['fetch', 'XMLHttpRequest', 'sendBeacon', 'WebSocket']) assert.equal(src.includes(w), false, `★네트워크 ${w}`);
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
      resolve({ server, base: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

/**
 * ★기록 감싸기 — 모듈의 내보낸 함수 하나를 감싸 인자·결과를 페이지 전역 목록에 남긴다(시험 전용 · 제품 무접촉).
 * 문자열을 구조로 다루는 자리라 「모르면 터진다」: 머리 글자가 정확히 1 번이 아니면 던진다.
 */
export function wrapExport(src, name, file) {
  const head = `export function ${name}(`;
  const n = src.split(head).length - 1;
  if (n !== 1) throw new Error(`${file}: 「${head}」 가 ${n} 번 — 감쌀 자리를 모른다`);
  return `${src.replace(head, `function __d5_${name}(`)}
export function ${name}(...a) {
  const r = __d5_${name}(...a);
  (globalThis.__d5 ||= []).push({ fn: ${JSON.stringify(name)}, args: JSON.stringify(a), out: JSON.stringify(r === undefined ? null : r) });
  return r;
}
`;
}

/** 감쌀 자리 — 시드가 지나는 함수 전부(쌍 덱 id · 덱 배치 · 첫 선택 고정) + 판정(트레이스). */
export const WRAPS = Object.freeze([
  { url: '/engine/judge.js', names: ['judgePair'] },
  { url: '/engine/tarot2/spread.js', names: ['deckOrder', 'pairDeckId'] },
  { url: '/web/actionStore.js', names: ['setPicksOnce'] },
]);

/** 화면 원자료 — 걸음(폼 뺀 면 전체) · 시 칸 상태 · 저장소. */
function screenInPage() {
  const root = document.querySelector('.v2-steps--couple');
  const clone = root.cloneNode(true);
  for (const f of clone.querySelectorAll('.v2-skeleton__target')) f.remove();
  const store = {};
  for (let i = 0; i < localStorage.length; i += 1) {
    const k = localStorage.key(i);
    store[k] = localStorage.getItem(k);
  }
  const row = root.querySelector('[data-role="hourRow"]');
  const sel = row && row.querySelector('select');
  return {
    face: clone.outerHTML,
    text: clone.innerText,
    store,
    row: row ? {
      state: row.getAttribute('data-hour-state'),
      pressed: row.querySelector('.v2-couple__hour-unknown').getAttribute('aria-pressed'),
      value: sel ? sel.value : null,
      selects: row.querySelectorAll('select').length,
      inputs: row.querySelectorAll('input, textarea').length,
      options: sel ? [...sel.options].map((o) => [o.value, o.textContent]) : [],
    } : null,
    /* ★생일 칸 피커(0362 §9-4 D-h · 0364 §3 DD 덧 ②)의 연·월 고르기 = 같은 생일 칸의 컨트롤러 — PICKER: 접두로 갈라 센다(H6). */
    formInputs: [...root.querySelectorAll('.v2-skeleton__target input, .v2-skeleton__target select')].map((e) => `${e.closest('.birth-picker') ? 'PICKER:' : ''}${e.tagName}:${e.type}:${e.id}`),
    trace: globalThis.__d5 || [],
  };
}

/** 컴프 13e 판 하나(ⓞ 0 · ⓐ 1 · ⓑ 2)의 시 줄을 잰다(페이지 안 · 바깥 변수 0). */
function compHourInPage(i) {
  const art = document.getElementById('13e');
  if (!art) return { error: 'no 13e' };
  const frames = [...art.querySelectorAll('div')].filter((d) => d.style.width === '430px');
  const frame = frames[i];
  if (!frame) return { error: `no frame ${i} (frames ${frames.length})` };
  const row = frame.querySelector('[data-role="hourRow"]');
  const unknown = row && row.querySelector('[data-role="hourUnknown"]');
  const pick = row && row.querySelector('[data-role="hourPick"]');
  if (!row || !unknown || !pick) return { error: `frame ${i}: hour row parts missing` };
  const label = row.firstElementChild;
  const pickText = pick.querySelector('span');
  const caret = pick.querySelectorAll('span')[1];
  const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
  const st = (e) => {
    const c = getComputedStyle(e);
    return {
      fontSize: c.fontSize, fontWeight: c.fontWeight, color: c.color, bg: c.backgroundColor,
      bw: c.borderTopWidth, bs: c.borderTopStyle, bc: c.borderTopColor, radius: c.borderTopLeftRadius,
    };
  };
  const nameBox = frame.querySelector('[data-role="nameInput"]');
  return {
    frames: frames.length,
    name: nameBox ? box(nameBox.parentElement) : null,
    label: { text: label.textContent, ...st(label), box: box(label) },
    unknown: { text: unknown.textContent, ...st(unknown), box: box(unknown) },
    pick: { ...st(pick), box: box(pick) },
    pickText: { text: pickText.textContent, ...st(pickText) },
    caret: getComputedStyle(caret).borderTopColor,
    selects: row.querySelectorAll('select').length,
    hasMinute: /분/.test(row.textContent),
  };
}

/** 코드 시 줄을 잰다(같은 꼴의 원자료). */
function codeHourInPage() {
  const row = document.querySelector('.v2-steps--couple [data-role="hourRow"]');
  if (!row) return { error: 'no hour row' };
  const label = row.querySelector('.v2-couple__hour-label');
  const unknown = row.querySelector('.v2-couple__hour-unknown');
  const sel = row.querySelector('select');
  const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
  const st = (e) => {
    const c = getComputedStyle(e);
    return {
      fontSize: c.fontSize, fontWeight: c.fontWeight, color: c.color, bg: c.backgroundColor,
      bw: c.borderTopWidth, bs: c.borderTopStyle, bc: c.borderTopColor, radius: c.borderTopLeftRadius,
    };
  };
  const s = st(sel);
  const nameBox = document.querySelector('.v2-steps--couple .v2-skeleton__name-input');
  return {
    state: row.getAttribute('data-hour-state'),
    name: nameBox ? box(nameBox) : null,
    selLine: getComputedStyle(sel).lineHeight,
    label: { text: label.textContent, ...st(label), box: box(label) },
    unknown: { text: unknown.textContent, ...st(unknown), box: box(unknown) },
    pick: { ...s, box: box(sel) },
    pickText: { text: sel.options[sel.selectedIndex].textContent, fontSize: s.fontSize, fontWeight: s.fontWeight, color: s.color },
    caret: getComputedStyle(sel.parentElement, '::after').borderTopColor,
  };
}

/** 한 판 — 새 컨텍스트 · 고정 시계 · 감싸기 · 요청 기록. `how` = 시 칸에 하는 일. */
async function scenario(browser, base, how) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await fixClock(ctx);
  await ctx.addInitScript((seed) => {
    if (sessionStorage.getItem('__0332d5')) return;
    sessionStorage.setItem('__0332d5', '1');
    localStorage.clear();
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
  }, { 'lumi:anonId': 'anon_fixed_0332d5', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': ME.birth, 'lumi:selfBirthHour': String(ME.hour) });
  for (const w of WRAPS) {
    const body = w.names.reduce((s, n) => wrapExport(s, n, w.url), readFileSync(join(ROOT, w.url.slice(1)), 'utf8'));
    await ctx.route(`**${w.url}`, (r) => r.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body }));
  }
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  const reqs = [];
  let sockets = 0;
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  page.on('websocket', () => { sockets += 1; });
  page.on('request', (r) => reqs.push({ method: r.method(), url: r.url().replace(base, ''), body: r.postData() ?? null }));
  try {
    await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
    await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
    await page.evaluate(OPEN_FOLD);
    await page.locator('#v2c-target').click();
    await page.locator('#v2c-target').type(TARGET.replace(/-/g, ''), { delay: 5 });
    await page.locator('#v2c-target-name').fill(NAME);
    const hourSel = page.locator('#v2c-target-hour');
    const unknown = page.locator('.v2-couple__hour-unknown');
    const steps = [];
    if (how === 'unknown') await unknown.click();
    if (how === 'hour') await hourSel.selectOption(String(HOUR));
    if (how === 'hour-then-unknown') {
      await hourSel.selectOption(String(HOUR));
      steps.push(await page.evaluate(screenInPage));
      await unknown.click();
    }
    if (how === 'unknown-then-repick') {
      await unknown.click();
      steps.push(await page.evaluate(screenInPage));
      await hourSel.focus();
      steps.push(await page.evaluate(screenInPage));
    }
    const before = await page.evaluate(screenInPage);
    await page.locator('.v2-skeleton__go').click();
    await page.locator('.v2-steps__picker [data-face="none"]').click({ timeout: 20000 });
    await page.locator('[data-couple-step]').first().waitFor({ state: 'attached' });
    const after = await page.evaluate(screenInPage);
    /* ★요청이 멎은 뒤에 닫는다 — v2Art 의 CSS 는 `@import` 로 늦게 한 장 더 부른다. 걸음이 서자마자 닫으면 판마다
       요청 목록이 갈린다(CI b8709183: `v2-art-tokens.css` 한 줄 차이로 H0b·H1 빨강). 대기는 노드 쪽(페이지 시계는 고정). */
    for (let seen = -1; seen !== reqs.length;) {
      seen = reqs.length;
      await new Promise((r) => setTimeout(r, 500));
    }
    return { how, before, after, steps, reqs, sockets, errors };
  } finally {
    await ctx.close();
  }
}

/** 컴프 셋 + 코드 세 상태 — 글꼴 대기 · 그려진 글꼴. */
async function layout(browser, base) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const { fontsInPage, fontCoverageProblems, openPlatformFontProbe, platformFontsFor, platformFontProblems } = await import('./v2FontProbe.js');
  const cctx = await browser.newContext({ viewport: { width: 1600, height: 1200 } });
  const cpage = await cctx.newPage();
  await cpage.goto(`${base}/${COMP}`, { waitUntil: 'load' });
  await cpage.evaluate(() => document.fonts.ready);
  const comp = [];
  for (const i of [0, 1, 2]) comp.push(await cpage.evaluate(compHourInPage, i));
  await cctx.close();

  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await fixClock(ctx);
  await ctx.addInitScript((seed) => {
    localStorage.clear();
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
  }, { 'lumi:anonId': 'anon_fixed_0332d5', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': ME.birth, 'lumi:selfBirthHour': String(ME.hour) });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  try {
    await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
    await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
    await page.evaluate(OPEN_FOLD);
    await page.locator('#v2c-target-hour').waitFor({ state: 'visible', timeout: 20000 });
    const code = {};
    const fonts = {};
    const cdp = await openPlatformFontProbe(page);
    const SEL = '.v2-couple__hour-label, .v2-couple__hour-unknown, .v2-couple__hour-select';
    const measure = async (state) => {
      const f = await page.evaluate(fontsInPage);           // ★글꼴 적재 대기(공유 몸)
      const probes = await page.evaluate((sel) => [...document.querySelectorAll(sel)].map((e) => {
        const cs = getComputedStyle(e);
        const text = e.tagName === 'SELECT' ? e.options[e.selectedIndex].textContent : e.textContent;
        return { cls: e.className, text, first: cs.fontFamily.split(',')[0].trim().replace(/["']/g, ''),
          style: cs.fontStyle, weight: String(cs.fontWeight), size: cs.fontSize };
      }), SEL);
      const cover = fontCoverageProblems({ family: f.family, probes, faces: f.faces });
      const plat = platformFontProblems(probes.map((p) => p.text), await platformFontsFor(cdp, SEL), probes.map((p) => p.cls));
      fonts[state] = { probes: probes.length, glyphs: cover.glyphs, problems: [...cover.problems, ...plat.problems] };
      code[state] = await page.evaluate(codeHourInPage);
    };
    await measure('empty');
    await page.locator('#v2c-target-hour').selectOption(String(HOUR));
    await measure('set');
    await page.locator('.v2-couple__hour-unknown').click();
    await measure('unknown');
    return { comp, code, fonts, errors };
  } finally {
    await ctx.close();
  }
}

let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const runs = [];
      for (let n = 0; n < 3; n += 1) {                    // ★원자료 3 회 동일
        const r = {};
        for (const how of ['none', 'unknown', 'hour', 'hour-then-unknown', 'unknown-then-repick']) r[how] = await scenario(browser, base, how);
        runs.push(r);
      }
      const lay = await layout(browser, base);
      return { runs, lay };
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return walked;
}

const judgeCalls = (s) => s.after.trace.filter((x) => x.fn === 'judgePair');
const seedCalls = (s) => s.after.trace.filter((x) => x.fn !== 'judgePair');
const withoutHourKey = (store) => Object.fromEntries(Object.entries(store).filter(([k]) => !k.startsWith(`${KEY_PREFIX}:`)));
const reqKey = (q) => `${q.method} ${q.url} ${q.body == null ? '-' : q.body}`;
const reqSet = (s) => s.reqs.map(reqKey).sort();

test('H0b ★대조군 — 판 다섯 × 3 회가 섰다 · 감싸기가 실제로 돌았다(판정 1 · 시드 자리 셋 이상) · pageerror 0 · 3 회 원자료 동일', { skip: SKIP }, async (t) => {
  const { runs } = await walk();
  for (const r of runs) {
    for (const [how, s] of Object.entries(r)) {
      assert.deepEqual(s.errors, [], `${how} pageerror`);
      assert.equal(judgeCalls(s).length, 1, `${how} judgePair 기록 ${judgeCalls(s).length} — 감싸기가 안 돌았다`);
      const fns = new Set(seedCalls(s).map((x) => x.fn));
      for (const f of ['deckOrder', 'pairDeckId', 'setPicksOnce']) assert.ok(fns.has(f), `${how} ${f} 기록 0 — 시드 자리를 못 봤다`);
      assert.ok(s.reqs.length > 0, `${how} 요청 기록 0 — 그물이 안 쳐졌다`);
      assert.ok(s.after.face.includes('data-couple-step'), `${how} 걸음이 안 섰다`);
    }
  }
  const strip = (r) => JSON.stringify(Object.fromEntries(Object.entries(r).map(([k, s]) => [k, { a: s.after, b: s.before, st: s.steps, q: reqSet(s) }])));
  assert.equal(strip(runs[1]), strip(runs[0]), '1 회 ≠ 0 회 원자료');
  assert.equal(strip(runs[2]), strip(runs[0]), '2 회 ≠ 0 회 원자료');
  const r = runs[0];
  t.diagnostic(`판 ${Object.keys(r).length} × 3 · 요청 ${r.none.reqs.length} · 시드 기록 ${seedCalls(r.none).length} · 판정 기록 ${judgeCalls(r.none).length}`);
});

test('H1 ★★서버 0 — 시 14 판의 요청 목록 = 빈 판 · 본문 든 요청 0 · GET 만 · 웹소켓 0', { skip: SKIP }, async () => {
  const { runs } = await walk();
  for (const r of runs) {
    assert.deepEqual(reqSet(r.hour), reqSet(r.none), '★시를 고르자 요청이 달라졌다 — 시가 어딘가로 나갔다');
    for (const how of Object.keys(r)) {
      const s = r[how];
      assert.equal(s.sockets, 0, `${how} 웹소켓`);
      for (const q of s.reqs) {
        assert.equal(q.method, 'GET', `${how} ${reqKey(q)}`);
        assert.equal(q.body, null, `${how} 본문 든 요청 ${reqKey(q)}`);
        /* 파일 이름(partnerHour.js)은 정적 모듈이다 — 값이 실릴 수 있는 자리 = 물음표 뒤 · api 경로만 본다. */
        assert.equal(/hour/i.test(q.url.split('?').slice(1).join('?')), false, `${how} 주소 물음 칸에 hour ${q.url}`);
        assert.equal(/\/api\//.test(q.url), false, `${how} api 요청 ${q.url}`);
      }
    }
  }
});

test('H2 ★★빈 칸 = 이 칸 이전 — 손 안 댐 · 몰라요 · 골랐다가 몰라요 의 걸음 DOM · 트레이스 · 저장소 바이트 동일 · 상대 인자 {birth}', { skip: SKIP }, async () => {
  const { runs } = await walk();
  for (const r of runs) {
    const base = r.none;
    const [a] = JSON.parse(judgeCalls(base)[0].args).slice(1, 2);
    assert.deepEqual(Object.keys(a), ['birth'], '★빈 판 상대 인자에 열쇠가 더 있다(hour: undefined 도 안 된다)');
    for (const how of ['unknown', 'hour-then-unknown']) {
      const s = r[how];
      assert.equal(s.after.face, base.after.face, `${how} 걸음 DOM ≠ 빈 판`);
      assert.equal(s.after.text, base.after.text, `${how} 걸음 글자 ≠ 빈 판`);
      assert.deepEqual(s.after.trace, base.after.trace, `${how} 트레이스 ≠ 빈 판`);
      assert.deepEqual(s.after.store, base.after.store, `${how} 저장소 ≠ 빈 판`);
    }
    /* ★이 칸 이전 입력 = judgePair(나, {birth}, …) — 노드에서 같은 인자로 다시 계산한 값과 바이트 동일. */
    const call = judgeCalls(base)[0];
    const args = JSON.parse(call.args);
    assert.deepEqual(args[1], { birth: TARGET });
    assert.equal(JSON.stringify(judgePair(args[0], { birth: TARGET }, args[2], args[3], args[4])), call.out, '★화면 트레이스 ≠ 노드 재계산({birth})');
    assert.equal(Object.keys(base.after.store).some((k) => k.startsWith(`${KEY_PREFIX}:`)), false, '빈 판이 시를 저장했다');
  }
});

test('H3 ★★시가 관계를 바꾼다 — 시 14 판 relation ≠ 빈 판 · 상대 인자 {birth, hour: 14} · 저장 = 이 기기 lumi:v2hour', { skip: SKIP }, async () => {
  const { runs } = await walk();
  for (const r of runs) {
    const args = JSON.parse(judgeCalls(r.hour)[0].args);
    assert.deepEqual(args[1], { birth: TARGET, hour: HOUR }, '★엔진에 넘어간 시');
    const rel = (s) => JSON.stringify(JSON.parse(judgeCalls(s)[0].out).relation);
    assert.notEqual(rel(r.hour), rel(r.none), '★시를 줬는데 관계가 그대로다 — 시가 엔진에 안 닿았다');
    assert.equal(JSON.stringify(judgePair(args[0], args[1], args[2], args[3], args[4])), judgeCalls(r.hour)[0].out, '화면 트레이스 ≠ 노드 재계산');
    assert.equal(r.hour.after.store[`${KEY_PREFIX}:${TARGET}`], String(HOUR), '이 기기 저장');
  }
});

test('H4 ★★시드 무접촉 — pairDeckId · deckOrder · setPicksOnce 인자 · 타로 트레이스 · 액션 저장 값이 시 14 판 = 빈 판', { skip: SKIP }, async () => {
  const { runs } = await walk();
  for (const r of runs) {
    assert.deepEqual(seedCalls(r.hour), seedCalls(r.none), '★시가 시드 자리 인자에 들어갔다');
    for (const c of seedCalls(r.hour)) assert.equal(c.args.includes(String(HOUR)), false, `★시드 인자에 「${HOUR}」 ${c.fn} ${c.args}`);
    const tarot = (s) => JSON.stringify(JSON.parse(judgeCalls(s)[0].out).tarot);
    assert.equal(tarot(r.hour), tarot(r.none), '★타로 트레이스가 시를 따라 움직였다');
    const opts = (s) => JSON.stringify(JSON.parse(judgeCalls(s)[0].args)[4]);
    assert.equal(opts(r.hour), opts(r.none), '판정에 넘긴 타로 인자');
    assert.deepEqual(withoutHourKey(r.hour.after.store), r.none.after.store, '★시 말고 다른 저장 값이 움직였다(액션 키 · 도장 · 이름)');
  }
});

test('H5 ★★「몰라요」 1급 — 누르면 고른 시가 지워진다 · 상태 unknown · aria-pressed · 시 칸을 다시 누르면 풀린다', { skip: SKIP }, async () => {
  const { runs } = await walk();
  for (const r of runs) {
    const set = r['hour-then-unknown'].steps[0].row;
    assert.deepEqual([set.state, set.value, set.pressed], ['set', String(HOUR), 'false'], '골랐을 때');
    const un = r['hour-then-unknown'].before.row;
    assert.deepEqual([un.state, un.value, un.pressed], ['unknown', '', 'true'], '★몰라요가 고른 시를 안 지웠다');
    const fresh = r.unknown.before.row;
    assert.deepEqual([fresh.state, fresh.value, fresh.pressed], ['unknown', '', 'true'], '몰라요를 누를 수 있다');
    const [pressed, released] = r['unknown-then-repick'].steps.map((x) => x.row);
    assert.equal(pressed.state, 'unknown');
    assert.deepEqual([released.state, released.pressed], ['empty', 'false'], '시 칸을 다시 누르면 몰라요가 풀린다');
    assert.equal(r.none.before.row.state, 'empty', '처음 = 빈 칸');
  }
});

test('H6 ★★분 칸 0 — 시 줄 고르기 1 · 입력 0 · 선택지 = 자리 글자 + 0..23 · 폼 입력 = 생일 · 이름 · 시', { skip: SKIP }, async () => {
  const { runs } = await walk();
  const row = runs[0].none.before.row;
  assert.equal(row.selects, 1, '★시 줄 고르기 수');
  assert.equal(row.inputs, 0, '★시 줄에 입력 칸(분)');
  const fmt = KO.v2steps.hourValue;
  assert.deepEqual(row.options, [['', KO.v2steps.hourPlaceholder], ...[...Array(24).keys()].map((h) => [String(h), fmt.replace('{h}', String(h))])], '선택지 25');
  const fields = runs[0].none.before.formInputs;
  assert.deepEqual(fields.filter((f) => !f.startsWith('PICKER:')), ['INPUT:text:v2c-target', 'INPUT:text:v2c-target-name', 'SELECT:select-one:v2c-target-hour'],
    '★폼 입력 칸 = 생일 · 이름 · 시 셋(분 0 · 성별 0 — K-011)');
  /* 피커 몫 = 연·월 select 정확히 2(같은 생일 칸의 컨트롤러 · 새 데이터 칸 0 · 0362 §9-4 D-h · 0364 §3 DD 덧 ②). */
  assert.deepEqual(fields.filter((f) => f.startsWith('PICKER:')), ['PICKER:SELECT:select-one:', 'PICKER:SELECT:select-one:'],
    '★생일 칸 피커가 연·월 고르기 둘이 아니다');
});

test('H7 ★★컴프 13e ⓞⓐⓑ 꼴 = 코드 빈 · 고름 · 몰라요 — 글자 · 크기 · 색 · 칸 옷 · 한 줄 배치', { skip: SKIP }, async (t) => {
  const { lay } = await walk();
  assert.deepEqual(lay.errors, [], 'pageerror');
  const states = ['empty', 'set', 'unknown'];
  lay.comp.forEach((c, i) => {
    assert.equal(c.error, undefined, `컴프 판 ${i} ${c.error}`);
    assert.equal(c.frames, 3, '컴프 13e 판 셋');
    assert.equal(c.selects, 0);
    assert.equal(c.hasMinute, false, '컴프 시 줄에 「분」 — 대조군이 썩었다');
  });
  /* 글자 — 컴프 글자 = i18n 값(새 글자 둘 = 자리 글자 · 보기 꼴). */
  assert.equal(lay.comp[0].label.text.trim(), KO.birth.hourLabel, '라벨');
  assert.equal(lay.comp[0].unknown.text.trim(), KO.onboarding.hourUnknownValue, '몰라요');
  assert.equal(lay.comp[0].pickText.text, KO.v2steps.hourPlaceholder, 'ⓞ 자리 글자');
  assert.equal(lay.comp[1].pickText.text, KO.v2steps.hourValue.replace('{h}', String(HOUR)), 'ⓐ 보기 꼴');
  assert.equal(lay.comp[2].pickText.text, KO.v2steps.hourPlaceholder, 'ⓑ 자리 글자');
  const near = (a, b, what, tol = 0.5) => assert.ok(Math.abs(a - b) <= tol, `${what}: 코드 ${a} ≠ 컴프 ${b}`);
  states.forEach((s, i) => {
    const c = lay.comp[i];
    const k = lay.code[s];
    assert.equal(k.error, undefined, `${s} ${k.error}`);
    assert.equal(k.state, s);
    assert.equal(k.label.text, c.label.text.trim(), `${s} 라벨 글자`);
    assert.equal(k.unknown.text, c.unknown.text.trim(), `${s} 몰라요 글자`);
    assert.equal(k.pickText.text, c.pickText.text, `${s} 시 칸 글자`);
    for (const f of ['fontSize', 'color']) assert.equal(k.label[f], c.label[f], `${s} 라벨 ${f}`);
    for (const f of ['fontSize', 'fontWeight', 'color', 'bg', 'bw', 'bs', 'bc', 'radius']) assert.equal(k.unknown[f], c.unknown[f], `${s} 몰라요 ${f}`);
    for (const f of ['bg', 'bw', 'bs', 'bc', 'radius']) assert.equal(k.pick[f], c.pick[f], `${s} 시 칸 ${f}`);
    for (const f of ['fontSize', 'fontWeight', 'color']) assert.equal(k.pickText[f], c.pickText[f], `${s} 시 칸 글자 ${f}`);
    assert.equal(k.caret, c.caret, `${s} 세모 색`);
    /* 한 줄 — 몰라요가 왼쪽 · 같은 위 · 같은 높이 · 사이 간격 · 라벨 → 줄 간격 · 칸 높이 · 몰라요 폭. */
    assert.ok(k.unknown.box.x + k.unknown.box.w <= k.pick.box.x, `${s} 몰라요가 시 칸 왼쪽이 아니다`);
    near(k.unknown.box.y, k.pick.box.y, `${s} 같은 줄 위`);
    near(k.unknown.box.h, k.pick.box.h, `${s} 같은 높이`);
    near(k.pick.box.x - (k.unknown.box.x + k.unknown.box.w), c.pick.box.x - (c.unknown.box.x + c.unknown.box.w), `${s} 사이 간격`);
    near(k.pick.box.y - (k.label.box.y + k.label.box.h), c.pick.box.y - (c.label.box.y + c.label.box.h), `${s} 라벨 → 줄`, 1);
    /* ★칸 높이는 **이름 칸과의 차이**로 문다 — 절대 높이는 글꼴 줄높이(컴프 = 구글 글꼴 · 코드 = 저장소 글꼴)에 매여
       두 판이 같은 글꼴 파일이 아니다. 컴프 구조 = 시 칸과 이름 칸이 같은 안쪽(16 · 18)과 같은 글자(16) — 차이는 테두리뿐. */
    assert.ok(c.name && k.name, `${s} 이름 칸을 못 찾았다 — 높이 대조군이 썩었다`);
    near(k.pick.box.h - k.name.h, c.pick.box.h - c.name.h, `${s} 칸 높이 − 이름 칸 높이`);
    near(k.unknown.box.w, c.unknown.box.w, `${s} 몰라요 폭`, 1);
    assert.ok(k.unknown.box.h >= 44, `${s} 누르는 자리 44 미만`);
    t.diagnostic(`${s}: 칸 높이 ${k.pick.box.h}(이름 ${k.name.h} · 줄 ${k.selLine}) / 컴프 ${c.pick.box.h}(이름 ${c.name.h}) · 몰라요 폭 ${k.unknown.box.w}(컴프 ${c.unknown.box.w}) · 글자 ${k.pickText.fontSize}`);
  });
  assert.equal(lay.code.empty.pickText.fontSize, '16px', '★13f text-input 16 — iPhone 확대 막이');
});

test('H8 ★글꼴 — 시 칸 글자 셋 × 세 상태 커버리지 + 그려진 글꼴(CDP)', { skip: SKIP }, async (t) => {
  const { lay } = await walk();
  for (const [s, f] of Object.entries(lay.fonts)) {
    assert.equal(f.probes, 3, `${s} 잰 노드 셋`);
    assert.ok(f.glyphs > 0, `${s} 글자 0`);
    assert.deepEqual(f.problems, [], `${s} 글꼴`);
    t.diagnostic(`${s}: 노드 ${f.probes} · 글자 ${f.glyphs}`);
  }
});

/* ── H9 「계산에만」의 「만」 — 상대 시를 읽는 소비처 허용 목록 (0340 §3 L2 · T7) ───────────────────
   ★H4 는 **궁합 걸음**의 시드 자리만 본다. 시를 읽는 **다른 화면**(보드 · 홈 …)이 생기면 H1~H8 은 전부 초록이다
   (qa 변이 M1b: 보드가 `partnerHourOf` 로 시를 읽어 `allPairs` 에 넘겨도 33 + 40 시험이 하나도 안 울렸다).
   ⇒ 「partnerHour 를 수입하는 web/ 비시험 파일」을 **지금 값으로 못 박는다**. 새 소비처가 생기면 빨개지고,
   등재하려면 이 목록을 고치는 사람이 「그 소비처도 계산에만 쓰나」를 같이 확인해야 한다.
   ⚠️이 자는 **파일 단위**다(0342 §3 L2′). 안 보는 것: 허용된 두 파일 **안에서** 시가 어디로 가는지 —
   `web/screens/v2-couple-steps.js` 안은 H1~H4 가 궁합 걸음 자리만 본다. 그러나 `web/app.js` 는 큰 파일이라 그 안에
   새로 생기는 시 읽기(새 화면·보드 등)는 H9 도 H1~H4 도 못 본다(허용 파일이라 H9 초록 · H1~H4 는 궁합 걸음 밖).
   · web/ 밖(engine/ · tools/)의 소비처 · 문자열을 조립해 만든 수입 경로. */
const WEB_DIR = join(ROOT, 'web');
export const PARTNER_HOUR_CONSUMERS = Object.freeze(['web/app.js', 'web/screens/v2-couple-steps.js']);
const PARTNER_HOUR_OWNER = 'web/partnerHour.js';

/** 주석을 지운 뒤 「하는 줄」만 본다 — 머리 주석의 `partnerHour.js` 언급이 수입으로 세이지 않게. */
export function stripComments(src) {
  return String(src).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '');
}

/** 이 소스가 partnerHour 모듈을 수입하는가(정적 · export-from · 동적) 또는 저장 키를 글자로 쥐고 있는가. */
export function readsPartnerHour(src) {
  const code = stripComments(src);
  const viaModule = /(?:^|\n)\s*(?:import|export)\b[^;]*?\bfrom\s*['"][^'"]*\bpartnerHour(?:\.js)?['"]/.test(code)
    || /(?:^|\n)\s*import\s*['"][^'"]*\bpartnerHour(?:\.js)?['"]/.test(code)
    || /\bimport\s*\(\s*['"][^'"]*\bpartnerHour(?:\.js)?['"]\s*\)/.test(code);
  const viaKey = /lumi:v2hour/.test(code);
  return viaModule || viaKey;
}

function walkWeb(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules') walkWeb(p, out); } else if (/\.(?:js|mjs)$/.test(e.name) && !/\.test\.(?:js|mjs)$/.test(e.name)) out.push(p);
  }
  return out;
}

test('H9a ★스캐너 대조군 — 수입·동적 수입·export-from·키 글자는 잡고, 주석·문자열 속 언급은 안 잡는다', () => {
  const hit = [
    "import { partnerHourOf } from '../partnerHour.js';",
    "import { partnerHourOf } from './partnerHour';",
    "import * as ph from './partnerHour.js'\nph.x()",
    "export { partnerHourOf } from './partnerHour.js';",
    "import './partnerHour.js';",
    "const m = await import('./partnerHour.js');",
    "const k = localStorage.getItem('lumi:v2hour:1990-01-01');",
    "/* 주석 */\nimport {\n  partnerHourOf,\n  HOURS,\n} from '../partnerHour.js';",
  ];
  const miss = [
    "// import { partnerHourOf } from '../partnerHour.js';",
    "/* import { partnerHourOf } from '../partnerHour.js';\n   lumi:v2hour */ const a = 1;",
    " * `web/partnerHour.js` 가 읽는다",
    "import { x } from './callName.js';",
    "const s = 'partnerHourOf';",
  ];
  hit.forEach((s, i) => assert.equal(readsPartnerHour(s), true, `잡아야 한다 #${i}: ${s}`));
  miss.forEach((s, i) => assert.equal(readsPartnerHour(s), false, `잡으면 안 된다 #${i}: ${s}`));
});

test('H9 ★★「계산에만」의 「만」 — partnerHour 를 수입하는 web/ 비시험 파일 = 허용 목록 둘 (파일 단위 · 새 파일이 생기면 빨강 · 허용 파일 안의 새 읽기는 못 본다)', (t) => {
  const files = walkWeb(WEB_DIR).map((p) => p.slice(ROOT.length + 1).split(sep).join('/'));
  assert.ok(files.length > 50, `★web/ 비시험 파일을 ${files.length}개만 훑었다 — 훑는 자가 썩었다`);
  assert.ok(files.includes(PARTNER_HOUR_OWNER), '소유 모듈을 못 찾았다 — 경로가 바뀌었다');
  const readers = files
    .filter((f) => f !== PARTNER_HOUR_OWNER)
    .filter((f) => readsPartnerHour(readFileSync(join(ROOT, f), 'utf8')))
    .sort();
  t.diagnostic(`훑은 web/ 비시험 파일 ${files.length} · 소비처 ${readers.length}: ${readers.join(' · ')}`);
  assert.deepEqual(readers, [...PARTNER_HOUR_CONSUMERS].sort(),
    '★상대 시를 읽는 새 화면이 생겼다(또는 사라졌다) — 「태어난 시는 궁합과 그 상대의 오늘 보기 계산에만」(legal) 의 「만」을 먼저 확인하고 이 목록을 고쳐라');
  assert.equal(PARTNER_HOUR_CONSUMERS.length, 2, '허용 목록 개수');
});
