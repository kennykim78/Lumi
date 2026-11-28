/**
 * DS-2b1 ④ B-5 궁합 순서(0432 §3-2 · 0431 §3-2 ④ · 정본 = 반입본 RC36-Z 7e) — 관계 고르기(7e ③)의 순서:
 *   **질문 → 설명 두 줄(기존 글자 그대로) → 선택지 → 걸음 시작 → 건너뛰기.**
 *   맥락 없는 진입 = 미선택 유지 · 기존 선택 의미 · 기본 선택(`?face=`) · 건너뛰기 동작 불변 — 순서와 위치만 바뀐다.
 *
 *   O0 대조군 — 반입본 RC36-Z 7e 에서 순서를 **다시 뽑는다**(질문 · 설명 · 선택지 · 시작 · 건너뛰기 · 판 8 프레임 중 7e 가 있다 · 0 매치 금지) · 글자 = ko 키.
 *   O1 ★실렌더 360 · 390 — 코드 보이는 자식 차례 = 반입본 차례 · 세로 위치(top)가 그 차례로 늘어난다 · 초점 순서(DOM) = 줄 셋 → 걸음 시작 → 건너뛰기 · 가로 넘침 0.
 *   O2 글자 불변 — 질문 · 설명 두 줄(`<br>` 1 · 키 둘) · 줄 셋 · 걸음 시작 · 건너뛰기 글자 = ko 키 그대로.
 *   O3 ★의미 불변 — 맥락 없는 진입 = 아무것도 안 골라져 있다 · `?face=friend` 로 오면 친구가 미리 골라져 있다 · 줄을 누르면 고르기만(걸음 0) · 건너뛰기 = 바로 걸음.
 *   O4 3 회 원자료 동일.
 *
 * ⚠️이 시험은 **반입본**(RC36-Z 7e)을 기준으로 순서를 본다 — 갈음은 **칸 단위**(0434 §3-1)이고 차례는 반입본이 정본인 칸이다(파일은 `canonCellSource` 가 고른다).
 *   라이브 컴프 7e ③(`live-Lumi-v2.dc.html`)의 옛 순서(질문 → 줄 → 링크 → 캡션 → 시작)는 정본이 아니다 — `web/v2CoupleFacePicker.test.js` F1 은 이제 예외 없이
 *   「차례 칸의 정본 소스 판 = 코드」 로 같은 뜻을 잰다(차례 칸이 목록에서 빠지면 라이브 차례와 재어 빨개진다).
 * 관측 범위(적는다): Chromium 1종 · 라이트 · ko · 시계 고정 · 360 · 390. 안 보는 것: 값(크기 · 색 — v2CoupleFacePicker F2) · 다크 · vi · 방 안 진입(19d) · 스크린리더.
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8')).v2steps;
/* ★0434 §3-3 — 반입본 경로 하드코딩 0: 차례 칸(`order`)의 정본 소스는 **도구가 고른다**(`canonCellSource` · 갈음은 칸 단위). 차례 칸이 반입본이 아니면 던진다(감독). */
const { INCOMING_REL, canonCellSource } = await import('../tools/_comp-incoming.mjs');
const ORDER_SRC = canonCellSource('7e', 'live-Lumi-v2.dc.html', 'order');
if (ORDER_SRC.source !== 'incoming') throw new Error(`7e 차례 칸의 정본이 반입본이 아니다(${ORDER_SRC.file}) — 갈음 선언의 칸 목록이 바뀌었다(감독)`);
const COMP_PATH = `${INCOMING_REL}/${ORDER_SRC.file}`;
const COMP = existsSync(join(ROOT, COMP_PATH)) ? readFileSync(join(ROOT, COMP_PATH), 'utf8') : '';
const RUNS = 3;
const ANON = 'anon_fixed_b5order';
const TARGET = '19850212';
const WANT = ['q', 'note', 'rows', 'start', 'skip'];

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

/** 반입본 7e 판에서 첫 프레임(couple-direct-360)의 자식 차례를 다시 뽑는다. */
function compOrder() {
  const i = COMP.indexOf('<div id="7e"');
  assert.ok(i > 0, '반입본에 7e 판이 없다');
  const j = COMP.indexOf('<!-- ', i + 10);
  const sec = COMP.slice(i, j > 0 ? j : i + 80000);
  const f = sec.indexOf('data-capture="couple-direct-360"');
  assert.ok(f > 0, '7e 첫 프레임(couple-direct-360)이 없다');
  const body = sec.slice(f, sec.indexOf('</nav>', f));
  const tags = [
    ['q', /<h1>오늘은 어떤 관계로 볼까요\?<\/h1>/],
    ['note', /<p class="help face-note"/],
    ['rows', /<fieldset class="choices"/],
    ['start', /<button type="button" class="btn pastel rose" data-start/],
    ['skip', /<button class="skip" type="button" data-skip>/],
  ];
  const at = tags.map(([k, re]) => ({ k, at: body.search(re) }));
  return { found: at.filter((x) => x.at >= 0).length, order: at.filter((x) => x.at >= 0).sort((a, b) => a.at - b.at).map((x) => x.k), gap: (/style="gap:(\d+)px"/.exec(body) || [])[1] };
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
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

/** 고르는 자리(보이는 `.v2-steps__picker`) 한 판 — 차례 · 세로 위치 · 글자 · 선택 상태 · 초점 순서. */
function measure() {
  const vis = (el) => !!el && !!el.offsetParent && getComputedStyle(el).display !== 'none';
  const pk = [...document.querySelectorAll('.v2-steps__picker')].find(vis);
  if (!pk) return { error: 'no visible picker' };
  const q = pk.querySelector('.v2-steps__face-q');
  const group = pk.querySelector('.v2-steps__faces');
  const note = pk.querySelector('.v2-steps__face-note');
  const start = pk.querySelector('.v2-steps__face-start');
  const skip = pk.querySelector('.v2-steps__face-skip');
  const kind = (c) => (c === q ? 'q' : c === note ? 'note' : c === group ? 'rows' : c === start ? 'start' : c === skip ? 'skip' : `?${c.className}`);
  const order = [...pk.children].filter(vis).map(kind);
  const top = (el) => Math.round(el.getBoundingClientRect().top);
  const rows = [...pk.querySelectorAll('.v2-steps__face')];
  const focusables = [...pk.querySelectorAll('button')].map((b) => (b.classList.contains('v2-steps__face') ? 'row' : b === start ? 'start' : b === skip ? 'skip' : '?'));
  const cs = getComputedStyle(pk);
  const gaps = [];
  const kids = [...pk.children].filter(vis);
  for (let i = 1; i < kids.length; i += 1) gaps.push(Math.round(kids[i].getBoundingClientRect().top - kids[i - 1].getBoundingClientRect().bottom));
  return {
    error: null, order, tops: [q, note, group, start, skip].map(top), focusables, gaps, pickerGap: cs.rowGap,
    texts: { q: q.textContent.trim(), rows: rows.map((r) => r.textContent.trim()), skip: skip.textContent.trim(), start: start.textContent.trim() },
    note: { br: note.querySelectorAll('br').length, lines: [...note.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).filter(Boolean) },
    checked: rows.filter((r) => r.getAttribute('aria-checked') === 'true').map((r) => r.getAttribute('data-face')),
    docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
}

async function walkOne(browser, base, width, hash) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width, height: 900 } }));
  await fixClock(ctx);
  await ctx.addInitScript((seed) => { localStorage.clear(); for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); },
    { 'lumi:anonId': ANON, 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-05-17', 'lumi:selfBirthHour': '10' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  const out = { width, hash, errors };
  try {
    await page.goto(`${base}/public/index.html${hash}`, { waitUntil: 'domcontentloaded' });
    await page.locator('#v2c-target').waitFor({ state: 'visible' });
    await page.locator('#v2c-target').click();
    await page.locator('#v2c-target').type(TARGET, { delay: 5 });
    await page.locator('.v2-skeleton__go').click();
    await page.locator('.v2-steps__picker [data-face="none"]').first().waitFor({ state: 'visible' });
    await page.waitForTimeout(120);
    out.m = await page.evaluate(measure);
    if (hash === '#/v2/couple') {
      await page.locator('.v2-steps__picker [data-face="lover"]').click();
      await page.waitForTimeout(80);
      out.afterRow = await page.evaluate(() => ({ steps: document.querySelectorAll('.v2-steps__steps > *').length,
        checked: [...document.querySelectorAll('.v2-steps__picker [data-face]')].filter((e) => e.getAttribute('aria-checked') === 'true').map((e) => e.getAttribute('data-face')) }));
      await page.locator('.v2-steps__picker [data-face="none"]').first().click();
      try { await page.locator('[data-couple-step]').first().waitFor({ state: 'attached', timeout: 8000 }); } catch { /* 단언이 운다 */ }
      out.skipSteps = await page.evaluate(() => document.querySelectorAll('.v2-steps__steps > *').length);
      out.skipChip = await page.evaluate(() => { const c = document.querySelector('.v2-steps__head .v2-step__face-chip'); return c ? c.getAttribute('data-face') : null; });
    }
  } finally { await ctx.close(); }
  return out;
}

let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const runs = [];
      for (let i = 0; i < RUNS; i += 1) {
        const run = { w360: await walkOne(browser, base, 360, '#/v2/couple'), w390: await walkOne(browser, base, 390, '#/v2/couple') };
        run.face = await walkOne(browser, base, 390, '#/v2/couple?face=friend');
        runs.push(run);
      }
      return runs;
    } finally { await browser.close(); server.close(); }
  })();
  return walked;
}
const OPTS = { skip: SKIP, timeout: 400000 };

test('O0 대조군 — 반입본 7e 에서 순서를 다시 뽑는다(0 매치 금지) · 글자 = ko 키', () => {
  assert.ok(COMP.length > 1000, `${COMP_PATH} 없음`);
  const c = compOrder();
  assert.equal(c.found, 5, `반입본 7e 에서 다섯 자리 중 ${c.found} 개만 찾았다`);
  assert.deepEqual(c.order, WANT, '반입본 7e 의 순서가 바뀌었다 — 읽기를 다시');
  assert.equal(c.gap, '16', '반입본 7e 블록 사이 간격');
  const i = COMP.indexOf('<div id="7e"');
  const sec = COMP.slice(i, i + 60000);
  // RC39 7e-r2 이전 판은 순서의 역사 대조군. 둘째 줄 삭제를 이 판에 소급하지 않는다.
  assert.ok(sec.includes('>오늘은 어떤 관계로 볼까요?</h1>') && sec.includes(`${KO.faceNote1}<br>오늘 하루는 그대로예요.`) && sec.includes('data-skip>고르지 않고 볼게요</button>'), '반입본 글자 ≠ 기대');
  assert.equal(KO.faceQuestion, '오늘은 어떤 관계로 볼까요?');
  assert.equal(KO.faceSkip, '고르지 않고 볼게요');
});

test('O1 ★실렌더 360 · 390 — 차례 = 반입본 차례 · 세로 위치 증가 · 초점 순서 · 가로 넘침 0', OPTS, async () => {
  const [r] = await walk();
  for (const k of ['w360', 'w390']) {
    const m = r[k].m;
    assert.equal(m.error, null, `${k}: ${m.error}`);
    assert.deepEqual(r[k].errors, [], `${k}: pageerror`);
    assert.deepEqual(m.order, WANT, `${k}: 보이는 자식 차례`);
    for (let i = 1; i < m.tops.length; i += 1) assert.ok(m.tops[i] > m.tops[i - 1], `${k}: 세로 위치가 차례대로 늘지 않는다 ${m.tops}`);
    assert.deepEqual(m.focusables, ['row', 'row', 'row', 'start', 'skip'], `${k}: 초점 순서`);
    assert.equal(m.docOverflow, 0, `${k}: 가로 넘침`);
    assert.equal(m.pickerGap, '16px', `${k}: 블록 사이 간격(반입본 gap:16)`);
  }
});

test('O2 RC39 7e-r2 — 질문 · 설명 한 줄 · 줄 셋 · 궁합 시작 · 건너뛰기 = ko 키', OPTS, async () => {
  const [r] = await walk();
  const m = r.w390.m;
  assert.equal(m.texts.q, KO.faceQuestion);
  assert.deepEqual(m.texts.rows, [KO.faceFriend, KO.faceLover, KO.faceWork]);
  assert.equal(m.texts.start, KO.coupleStart);
  assert.equal(m.texts.skip, KO.faceSkip);
  assert.equal(m.note.br, 0);
  assert.deepEqual(m.note.lines, [KO.faceNote1]);
});

test('O3 ★의미 불변 — 맥락 없음 = 미선택 · ?face=friend = 친구 미리 선택 · 줄 = 고르기만 · 건너뛰기 = 바로 걸음', OPTS, async () => {
  const [r] = await walk();
  assert.deepEqual(r.w390.m.checked, [], '맥락 없는 진입이 미선택이 아니다');
  assert.deepEqual(r.face.m.checked, ['friend'], '?face=friend 기본 선택이 사라졌다');
  assert.deepEqual(r.w390.afterRow, { steps: 0, checked: ['lover'] }, '줄을 누르면 고르기만 해야 한다');
  assert.ok(r.w390.skipSteps > 0, '건너뛰기 — 걸음이 안 섰다');
  assert.equal(r.w390.skipChip, null, '건너뛰기 = 고르지 않는 길(면 칩 0) — 건너뛰기가 면을 골랐다');
});

test('O4 3 회 원자료 동일', OPTS, async () => {
  const runs = await walk();
  assert.equal(runs.length, RUNS);
  assert.equal(new Set(runs.map((x) => JSON.stringify(x))).size, 1, '원자료가 회차마다 다르다');
});
