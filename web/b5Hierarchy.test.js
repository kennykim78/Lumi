/**
 * DS-2b1 ① B-5 위계(0432 §3-2 · 0431 §3-2 ① · 행 6 「DS 반영」 2부) — 오늘 첫 걸음 첫 해석 = `type.h1`(26/34 · 600) ·
 * 홈 사람 카드 조언 = `type.body`(15/24). 공용 summary 토큰(`--v2-text-summary-size` 12.5px)은 **불변** — 소비처만 바뀐다.
 *
 *   H0 대조군 — 토큰이 있다(type-h1 26/34/600 · type-body 15/24) · 공용 summary 토큰 12.5px · 컴프 반입본(RC36-Z 2a · 4a)에서 같은 값을 다시 뽑는다(0 매치 금지).
 *   H1 홈 사람 카드 조언 줄 = `var(--type-body-size)` · `var(--type-body-line)` (옛 12.5px · 1.45 0).
 *   H2 ★실렌더 360 · 390 — 오늘 첫 걸음 첫 해석 계산값 26px/34px/600 · 글자 = 팩 풀이(기존 문장 그대로) · 넘침 0 · 라벨이 해석 위 · 첫 걸음 도구 액션 0 · 걸음 구조 4.
 *   H3 RC40 — 걸음 ③전 요약 15/24. 공용 summary 토큰 12.5px 잠금(H0)은 유지.
 *
 * 관측 범위(적는다): H1 은 `homeHtml` 문자열(인라인 스타일)만 본다 — 실렌더 15px 는 캡처 하네스가 잰다. H2·H3 은 Chromium 1종 · 한 표본(balanced · 1980-01-02 · 시계 고정 날) ·
 *   라이트 · ko. 안 보는 것: 다크 · vi · 실기기 글꼴 · 다른 strength 풀이의 줄 수(M-시험이 잰다).
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다.
 */
import test from 'node:test';
import { earlierTodayConfig } from '../tests/helpers/earlier-today.mjs';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

globalThis.document = {};
const { initI18n } = await import('./i18nClient.js');
await initI18n('ko');
const { homeHtml } = await import('./screens/home.js');
const { INTERP_STEP1_BY_STRENGTH } = await import('./v2StepKeys.js');

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const PACK = JSON.parse(read('content/ko/_v2/step.json'));
const TOK = read('public/assets/tokens.css');
const TOK2 = read('public/assets/tokens-v2.css');
const COMP_PATH = '_comp-import/incoming/RC36-Z-codex-r3.dc.html';
const COMP = existsSync(join(ROOT, COMP_PATH)) ? read(COMP_PATH) : '';

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
function serve() {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent((req.url || '/').split('?')[0]);
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(earlierTodayConfig(file, body));
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => { server.off('error', reject); resolve({ server, base: `http://127.0.0.1:${server.address().port}` }); });
  });
}

const WHEN = '2026-01-02';
const BIRTH = '1980-01-02'; // balanced
const INTERP = PACK[INTERP_STEP1_BY_STRENGTH.balanced];
const tokenVal = (css, name) => { const m = new RegExp(`${name}:\\s*([^;]+);`).exec(css); return m ? m[1].trim() : null; };

test('H0 대조군 — 토큰 · 공용 summary 토큰 불변 · 컴프 반입본에서 값을 다시 뽑는다', () => {
  assert.ok(COMP.length > 1000, `${COMP_PATH} 없음`);
  const compH1 = [/--type-h1-size:\s*(\d+)px/, /--type-h1-line:\s*(\d+)px/, /--type-h1-weight:\s*(\d+)/].map((re) => (re.exec(COMP) || [])[1]);
  const compBody = [/--type-body-size:\s*(\d+)px/, /--type-body-line:\s*(\d+)px/].map((re) => (re.exec(COMP) || [])[1]);
  assert.deepEqual(compH1, ['26', '34', '600'], '컴프 type.h1 을 못 뽑았다');
  assert.deepEqual(compBody, ['15', '24'], '컴프 type.body 를 못 뽑았다');
  assert.deepEqual([tokenVal(TOK, '--type-h1-size'), tokenVal(TOK, '--type-h1-line'), tokenVal(TOK, '--type-h1-weight')], ['26px', '34px', '600']);
  assert.deepEqual([tokenVal(TOK, '--type-body-size'), tokenVal(TOK, '--type-body-line')], ['15px', '24px']);
  assert.equal(tokenVal(TOK2, '--v2-text-summary-size'), '12.5px', '공용 summary 토큰이 바뀌었다 — 소비처만 바꿔야 한다');
});

test('H1 홈 사람 카드 조언 줄 = type.body 토큰(15/24) · 옛 12.5px 0 · 글자는 ctx.line 그대로', () => {
  const html = homeHtml({ warm: true, greeting: 'g', categoryTiles: ['bored'], dailyPeople: [{ nickname: '가온', score: 88, band: 'good', line: 'ADVICE_LINE_X' }], recentMeetup: null });
  const m = /<div style="([^"]*)">ADVICE_LINE_X<\/div>/.exec(html);
  assert.ok(m, '조언 줄 노드를 못 찾았다(0 매치)');
  assert.match(m[1], /font-size:var\(--type-body-size\)/);
  assert.match(m[1], /line-height:var\(--type-body-line\)/);
  assert.doesNotMatch(m[1], /12\.5px/);
  assert.doesNotMatch(m[1], /line-height:1\.45/);
});

/** 오늘 면 — 온보딩 생일 → v2 오늘 · 계산값은 페이지 안에서 잰다. */
const MEASURE = () => {
  const q = (s) => document.querySelector(s);
  const cs = (el) => { const c = getComputedStyle(el); return { size: c.fontSize, line: c.lineHeight, weight: c.fontWeight }; };
  const sum = q('.v2-step--1 > .v2-step__head > .v2-step__summary');
  const label = q('.v2-step--1 > .v2-step__head > .v2-step__label');
  if (!sum || !label) return null;
  const sr = sum.getBoundingClientRect(); const lr = label.getBoundingClientRect();
  return {
    text: sum.textContent, ...cs(sum), sw: sum.scrollWidth, cw: sum.clientWidth,
    labelAbove: lr.bottom <= sr.top + 0.5, docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    act1: document.querySelectorAll('.v2-step--1 .v2-step__act').length,
    steps: document.querySelectorAll('[data-step]').length,
  };
};
async function open(browser, base, width) {
  const ctx = await browser.newContext({ viewport: { width, height: 932 }, locale: 'ko-KR' });
  await ctx.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false, ageOneTap: false })); } catch { /* 저장 불가 시험 */ } }); // 첫 소개 3장은 introCards.test.js 가 본다
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  await page.clock.setFixedTime(new Date(`${WHEN}T09:00:00`));
  await page.goto(`${base}/public/index.html#/`, { waitUntil: 'domcontentloaded' });
  await page.locator('#onb-birth').waitFor({ state: 'visible' });
  await page.locator('#onb-birth').click();
  await page.locator('#onb-birth').type(BIRTH.replace(/-/g, ''), { delay: 10 });
  await page.locator('[data-act="start"]').click();
  await page.getByRole('button', { name: '다음', exact: true }).click(); // 0451③ 환영 안내는 눌러야 넘어간다
  await page.waitForTimeout(400);
  await page.goto(`${base}/public/index.html#/v2/today`, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-instrument]').first().waitFor({ state: 'attached' });
  await page.waitForTimeout(250);
  return { ctx, page };
}

let walked = null;
function walkAll() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const out = {};
      for (const w of [360, 390]) {
        const { ctx, page } = await open(browser, base, w);
        try {
          out[w] = { one: await page.evaluate(MEASURE) };
          if (w === 360) {
            await page.locator('.v2-step__next').click();
            await page.waitForTimeout(200);
            await page.locator('.v2-step__act').click();
            await page.waitForTimeout(250);
            const to3 = page.locator('.v2-step__to3');
            await to3.click();
            out.pre3 = await page.evaluate(() => {
              const el = document.querySelector('.v2-step--3 > .v2-step__head > .v2-step__summary');
              if (!el || !el.offsetParent) return null;
              const c = getComputedStyle(el);
              return { size: c.fontSize, line: c.lineHeight, weight: c.fontWeight };
            });
          }
        } finally { await ctx.close(); }
      }
      return out;
    } finally { await browser.close(); server.close(); }
  })();
  return walked;
}
const OPTS = { skip: SKIP, timeout: 240000 };

test('H2 ★실렌더 360 · 390 — 오늘 첫 걸음 첫 해석 26/34/600 · 글자 = 팩 풀이 · 넘침 0 · 라벨이 위 · 도구 액션 0 · 걸음 4', OPTS, async () => {
  const r = await walkAll();
  for (const w of [360, 390]) {
    const m = r[w].one;
    assert.ok(m, `${w}: 첫 해석 노드가 없다`);
    assert.equal(m.text, INTERP, `${w}: 글자가 기존 문장(팩 풀이)이 아니다`);
    assert.deepEqual({ size: m.size, line: m.line, weight: m.weight }, { size: '26px', line: '34px', weight: '600' }, `${w}: 계산값`);
    assert.ok(m.sw <= m.cw, `${w}: 넘침 ${m.sw} > ${m.cw}`);
    assert.equal(m.docOverflow, 0, `${w}: 문서 가로 넘침`);
    assert.ok(m.labelAbove, `${w}: 「걸음 1」 라벨이 해석 위가 아니다`);
    assert.equal(m.act1, 0, `${w}: 첫 걸음에 도구 액션이 생겼다`);
    assert.equal(m.steps, 4, `${w}: 걸음 구조가 4 가 아니다(${m.steps})`);
  }
});

test('H3 RC40 — 오늘 걸음 ③전 요약 15/24 · 공용 토큰은 H0에서 불변', OPTS, async () => {
  const r = await walkAll();
  assert.ok(r.pre3, '③전 걸음 2 요약 줄이 안 보인다');
  assert.equal(r.pre3.size, '15px');
  assert.equal(r.pre3.line, '24px');
  assert.notEqual(r.pre3.weight, '600');
});
