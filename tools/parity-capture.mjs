/**
 * V6-6 parity audit capture harness (dev tool — read/capture only, no engine/seed/GA4 touch).
 * (1) Renders each comp artboard (35 screens) from the live snapshot → _workspace/v66-captures/comp-<id>.png
 * (2) Captures reachable impl routes at 430px with a seeded deterministic profile → impl-<id>.png
 *
 *   node tools/parity-capture.mjs comp     # comp artboards only
 *   node tools/parity-capture.mjs impl     # impl routes only
 *   node tools/parity-capture.mjs all      # both
 */
/**
 * ★원자료(재현성 비교 대상): 캡처 PNG 위주(아래 PNG 규칙)
 *
 * 규칙(CLAUDE.md 상위 조항) — 실렌더 하네스는 **원자료가 N회(≥3) 동일**해야 한다.
 *   · stdout 이 원자료가 아닌 하네스는 **산출 파일**을 비교한다(flow-qa 가 그랬다 — stdout 73B).
 *   · **PNG 규칙**: 픽셀 바이트는 비교하지 않는다(폰트 래스터라이즈가 빌드·환경에 따라 미세하게 다르다).
 *     캡처 하네스는 **산출 개수·치수**와 **동반 stdout 수치**를 비교 대상으로 삼는다.
 *     조용히 빼지 않고 여기 적는 이유: 안 적으면 다음에 "캡처는 어차피 다르니까"로 빠진다.
 *   · **정규화·제외는 목록으로 적고 개수를 찍는다.** 목록에 없는 걸 눈감으면 그건 비교가 아니다.
 *     (현재 정규화 2종: 소요시간 `NNms`/`N.Ns` · ISO 타임스탬프)
 */
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

import { fixedContextOptions, fixClock, clockBanner, FIXED_DATE } from './harness-clock.mjs';
/* ★`0323` §3 1 (나) — 8b·1d 는 v1 컴프 패리티다. `#/today` 가 v2 오늘 면이면 **던진다**(v2 를 8b/1d 로 이름 붙이지 않는다). */
import { expectShell } from './_today-shell-guard.mjs';
const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PORT = 4189;
const VIEWPORT = { width: 430, height: 932 };
const OUT = join(ROOT, '_workspace', 'v66-captures');
const COMP_URL = `http://127.0.0.1:${PORT}/_comp-import/live-Yeona-Redesign.dc.html`;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };

const SCREEN_IDS = ['1d','1e','2a','2b','3a','3b','3c','3d','4a','4b','4c','4d','4e','4f','5a','5b','5c','6a','6b','6c','6d','6e','6f','6g','6h','7a','7b','7c','7d','7e','8a','8b','8c','8d','8e'];

// Deterministic seed profile + saved people (bypasses onboarding; not real user data).
const SEED = {
  // ★ anonId 고정 필수 — getSelfPerson() 이 이걸 person id 로 쓰고 궁합 시드는 정렬 페어 id 라,
  //   안 고정하면 실행마다 점수·밴드색이 달라진다(재현 실패의 실제 원인 · 2026-08-04).
  'lumi:anonId': 'anon_fixed_harness',
  'lumi:selfBirth': '1990-01-01',
  'lumi:selfName': '예시',
  'lumi:selfGender': 'male',
  'lumi:selfBirthHour': '9',
  'lumi:ageConfirmed': '1',
  'lumi:people': JSON.stringify([
    { id: 'p1', nickname: '지훈', birth: '1995-08-15', relation: 'friend' },
    { id: 'p2', nickname: '서연', birth: '1994-03-02', relation: 'date' },
    { id: 'p3', nickname: '팀장님', birth: '1980-11-20', relation: 'work' },
    { id: 'p4', nickname: '민지', birth: '1996-06-06', relation: 'friend' },
  ]),
};

// Impl routes to capture: [id, hash, {clickText? to reveal result}]
const IMPL_ROUTES = [
  ['2a', '#/'],
  ['8b', '#/today'],                                   // today entry form
  ['1d', '#/today', { reveal: true }],                 // today result
  ['8e', '#/today?s=work'],                            // work entry form
  ['3b', '#/today?s=work', { reveal: true }],          // work result
  ['8c', '#/couple?s=bond'],                           // friend entry form
  ['8d', '#/couple?s=date'],                           // dating entry form
  ['3a', '#/couple?s=bond&p=p1', { reveal: true }],    // friend result
  ['3c', '#/couple?s=date&p=p2', { reveal: true }],    // dating result
  ['6f', '#/curious?p=p1', { reveal: true }],          // curious result
  ['4c', '#/people'],
  ['4d', '#/people/p1'],
  ['4e', '#/settings'],
  ['8a', '#/party'],
];
// Cold-start / empty variants (no seed people or no profile)
const IMPL_EMPTY = [
  ['7a', '#/', { noPeople: true }],
  ['7b', '#/people', { noPeople: true }],
];

function startServer() {
  const server = createServer(async (req, res) => {
    try {
      const url = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = url === '/' ? '/public/index.html' : url;
      const abs = normalize(join(ROOT, rel));
      if (!abs.startsWith(ROOT)) return void res.writeHead(403).end('forbidden');
      const buf = await readFile(abs);
      const ext = abs.slice(abs.lastIndexOf('.')).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      res.end(buf);
    } catch { res.writeHead(404).end('not found'); }
  });
  return new Promise((r) => server.listen(PORT, '127.0.0.1', () => r(server)));
}

async function captureComp(browser) {
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 480, height: 1000 }, deviceScaleFactor: 2 }));
  await fixClock(ctx);
  const page = await ctx.newPage();
  await page.goto(COMP_URL, { waitUntil: 'networkidle', timeout: 30000 });
  for (const id of SCREEN_IDS) {
    // artboard = the .card-like div (border-radius:34px) that follows the id badge's wrapper
    const handle = await page.evaluateHandle((sid) => {
      const badge = document.getElementById(sid);
      if (!badge) return null;
      const row = badge.closest('div');           // badge-row (flex align-items:center)
      const sib = row && row.nextElementSibling;   // sibling = the 4x0px artboard card
      return sib || null;
    }, id);
    const el = handle.asElement();
    if (!el) { console.log(`comp-${id}: artboard NOT found`); continue; }
    await el.screenshot({ path: join(OUT, `comp-${id}.png`) });
    console.log(`comp-${id}.png`);
  }
  await ctx.close();
}

async function captureImpl(browser, routes, seedPeople) {
  const ctx = await browser.newContext(fixedContextOptions({ viewport: VIEWPORT, deviceScaleFactor: 2 }));
  await fixClock(ctx);
  await ctx.addInitScript((seed) => {
    try { for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); } catch {}
  }, seedPeople);
  const page = await ctx.newPage();
  for (const [id, hash, opt = {}] of routes) {
    await page.goto(`http://127.0.0.1:${PORT}/public/index.html${hash}`, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForSelector('h1, h2, .result-view, .mood-header, .screen', { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(600);
    if (hash.startsWith('#/today')) await expectShell(page, 'v1', `parity-capture ${id} ${hash}`);
    if (opt.reveal) {
      // Ensure any date/text input carries a valid value (fire real input events), then click
      // the exact submit CTA by accessible name (avoids segmented tabs). Swaps form → result view.
      await page.evaluate((b) => {
        const inp = document.querySelector('#app input[type="date"], #app input[type="text"], #app input:not([type]), #app input[inputmode]');
        if (inp && !inp.value) {
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          setter.call(inp, b);
          inp.dispatchEvent(new Event('input', { bubbles: true }));
          inp.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }, opt.birth || '1995-08-15').catch(() => {});
      const names = ['오늘의 흐름 보기', '업무 흐름 보기', '함께 케미 보기', '우정 케미 보기', '설렘 시그널 보기', '결과 보기', '오늘의 흐름'];
      let clicked = false;
      for (const nm of names) {
        const b = page.getByRole('button', { name: nm, exact: false });
        if (await b.count().catch(() => 0)) { await b.first().click({ timeout: 2500 }).catch(() => {}); clicked = true; break; }
      }
      if (!clicked) await page.locator('button.btn--primary').last().click({ timeout: 2500 }).catch(() => {});
      await page.waitForTimeout(1000);
    }
    await page.screenshot({ path: join(OUT, `impl-${id}.png`), fullPage: true });
    console.log(`impl-${id}.png (${hash})`);
  }
  await ctx.close();
}

const mode = (process.argv[2] || 'all').trim();
const server = await startServer();
const browser = await chromium.launch();
try {
  await mkdir(OUT, { recursive: true });
  if (mode === 'comp' || mode === 'all') await captureComp(browser);
  if (mode === 'impl' || mode === 'all') {
    await captureImpl(browser, IMPL_ROUTES, SEED);
    const noPeopleSeed = { ...SEED }; delete noPeopleSeed['lumi:people'];
    await captureImpl(browser, IMPL_EMPTY, noPeopleSeed);
  }
  console.log('done →', OUT);
} catch (e) {
  console.error('capture failed:', e && e.message ? e.message : String(e));
  process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
