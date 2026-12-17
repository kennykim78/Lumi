import { beforeCoupleCopy, afterCoupleCopy } from '../tools/measure/0451-couple-copy-expectations.mjs';
/**
 * 궁합 상대 칸 제목 「상대를 알려 주세요」 자간 잠금 — ★판정 `0336 §2-6` 결정 4(c) · §3 A8 · RULES 19 ② · 컴프 `7e` ①.
 *
 *   T0 ★대조군 — 컴프 7e ① 의 h1(글자 = ko `v2steps.targetTitle`)을 찾았다 · 코드 제목도 찾았다.
 *   T1 ★값 — 제목 자간(computed letter-spacing)이 컴프를 **직접 렌더해 잰 값**과 같다(⛔값을 이 파일에 베끼지 않는다).
 *      토큰 `question-l-tracking`(−0.03em)은 안 바꾼다 — 궁합 면에서만 판 값(−0.02em)을 리터럴 + 꼬리로 덮는다.
 *      크기·굵기·줄높이도 같이 본다(자간만 맞고 다른 게 틀어지지 않게 · 이미 같으면 대조군).
 *   T2 같은 제목을 쓰는 다른 면(「그 사람 보기」)은 이 변경이 **안 닿는다** — 토큰 값 그대로(공용 층 무접촉).
 *
 * ⚠️★**이 자가 안 보는 것**: 글꼴 이름 · 360 뷰포트 · vi · 다크 · 보드(모임) 면 제목.
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(process.env.LUMI_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const TITLE = KO.v2steps.targetTitle;
const COMP_TITLE = beforeCoupleCopy('i18n/ko.json', KO).v2steps.targetTitle;
assert.equal(TITLE, afterCoupleCopy('v2steps.targetTitle', COMP_TITLE));

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2',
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

/** 컴프 7e ① h1 을 글자로 집어 잰다(페이지 안 · 바깥 변수 0). */
function compTitleInPage(text) {
  const board = document.getElementById('7e');
  if (!board) return { error: 'no 7e' };
  const frame = [...board.querySelectorAll('div')].find((d) => d.style.width === '430px');
  if (!frame) return { error: 'no 430 frame' };
  const h = [...frame.querySelectorAll('h1')].find((e) => e.textContent.trim() === text);
  if (!h) return { error: 'no title h1' };
  const cs = getComputedStyle(h);
  return { fontSize: cs.fontSize, fontWeight: cs.fontWeight, lineHeight: cs.lineHeight, letterSpacing: cs.letterSpacing };
}
function codeTitleInPage(rootSelector) {
  const el = document.querySelector(`${rootSelector} .v2-skeleton__target-title`);
  if (!el) return { error: 'no code title' };
  const cs = getComputedStyle(el);
  return { fontSize: cs.fontSize, fontWeight: cs.fontWeight, lineHeight: cs.lineHeight, letterSpacing: cs.letterSpacing, token: getComputedStyle(document.documentElement).getPropertyValue('--v2-text-question-l-tracking').trim() };
}

const OPTS = { skip: SKIP, timeout: 240000 };
let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const cctx = await browser.newContext({ viewport: { width: 1600, height: 1200 } });
      const cpage = await cctx.newPage();
      await cpage.goto(`${base}/_comp-import/live-Lumi-v2.dc.html`, { waitUntil: 'load', timeout: 45000 });
      await cpage.evaluate(() => document.fonts.ready);
      const comp = await cpage.evaluate(compTitleInPage, COMP_TITLE);
      await cctx.close();

      const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
      await fixClock(ctx);
      await ctx.addInitScript((seed) => {
        localStorage.clear();
        for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
        localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
      }, { 'lumi:anonId': 'anon_fixed_0336a8', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-05-17', 'lumi:selfBirthHour': '10' });
      const page = await ctx.newPage();
      page.setDefaultTimeout(15000);
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
      await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
      await page.evaluate(() => document.fonts.ready);
      const code = await page.evaluate(codeTitleInPage, '.v2-steps--couple');

      const page2 = await ctx.newPage();
      await page2.goto(`${base}/public/index.html#/v2/curious`, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await page2.locator('#v2cur-target').waitFor({ state: 'visible', timeout: 20000 });
      await page2.evaluate(() => document.fonts.ready);
      const curious = await page2.evaluate(codeTitleInPage, '.v2-steps--curious');
      await ctx.close();
      return { comp, code, curious, errors };
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return walked;
}

test('T0 ★대조군 — 컴프 7e ① 제목 h1 · 코드 제목(궁합 · 그 사람 보기)을 찾았다', OPTS, async () => {
  const r = await walk();
  assert.equal(r.comp.error, undefined, `컴프 ${r.comp.error}`);
  assert.equal(r.code.error, undefined, `코드(궁합) ${r.code.error}`);
  assert.equal(r.curious.error, undefined, `코드(그 사람 보기) ${r.curious.error}`);
  assert.deepEqual(r.errors, [], 'pageerror');
  assert.notEqual(r.comp.letterSpacing, 'normal', '컴프 자간이 normal — 대조군이 썩었다');
});

test('T1 ★★제목 자간 = 컴프 7e ① 직접 렌더 값(−0.02em) · 크기·굵기·줄높이도 같다', OPTS, async (t) => {
  const r = await walk();
  t.diagnostic(`자간 — 컴프 ${r.comp.letterSpacing} · 코드 ${r.code.letterSpacing} (토큰 question-l-tracking ${r.code.token})`);
  assert.equal(r.code.letterSpacing, r.comp.letterSpacing, '궁합 상대 칸 제목 자간이 판과 다르다');
  assert.equal(r.code.fontSize, r.comp.fontSize, '제목 크기');
  assert.equal(r.code.fontWeight, r.comp.fontWeight, '제목 굵기');
  assert.equal(r.code.lineHeight, r.comp.lineHeight, '제목 줄높이');
});

test('T2 다른 면(그 사람 보기) 제목 자간은 토큰 그대로 — 공용 층 무접촉', OPTS, async (t) => {
  const r = await walk();
  const px = parseFloat(r.curious.fontSize) * parseFloat(r.curious.token);   // −0.03em × 크기
  t.diagnostic(`그 사람 보기 자간 ${r.curious.letterSpacing} (토큰 ${r.curious.token} × ${r.curious.fontSize} = ${px}px)`);
  assert.equal(parseFloat(r.curious.letterSpacing).toFixed(2), px.toFixed(2), '그 사람 보기 제목 자간이 토큰 값이 아니다');
  assert.notEqual(r.curious.letterSpacing, r.code.letterSpacing, '두 면 자간이 같다 — 범위가 새 나갔거나 토큰이 바뀌었다');
});
