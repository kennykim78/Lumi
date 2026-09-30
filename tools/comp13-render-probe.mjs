/**
 * 컴프 13 계열 실렌더 프로브 (2026-08-18 · 지시 0030 조건 5).
 *
 * ★**이 프로브가 보는 것과 안 보는 것**:
 *   본다   `pageerror`(미포착 예외) · `console.error` 를 **화면별로 수와 원문**으로.
 *   안 본다 ① 픽셀·레이아웃(캡처는 `tools/parity-capture.mjs` 소관) ② 컴프 정합
 *          ③ `console.warn`/`console.log` ④ 네트워크 4xx(단, `requestfailed` 만 수로 찍는다)
 *
 * ★**고치지 않는다.** 발견은 등재만 한다(지시 0030 조건 5ⓒ).
 *
 * ★대상 5화면은 **라우트 5개가 아니다** — `13a·13b·13c` 는 `#/ritual` 한 라우트의 **세 상태**이고
 *   `13e·13d` 는 `#/today` 의 **스테이지 → 결과**다. 그래서 「1회 로드」를 **상태 도달 단위**로 센다.
 *   각 상태의 **도달 여부를 마커로 확인**하고, 못 열면 분모에 남긴다(조용히 0 으로 세지 않는다).
 *
 * ★상태 고정 — 날짜·anonId 를 박지 않으면 회차마다 다른 것을 잰다(다섯 번째 미고정 상태 변수).
 *
 *   node tools/comp13-render-probe.mjs
 */
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { fixedContextOptions, fixClock, clockBanner } from './harness-clock.mjs';
/* ★`0323` §3 1 (나) — 13e·13d 는 v1 1d 스테이지다. `#/today` 가 v2 오늘 면이면 **던진다**. */
import { expectShell, ShellMismatch } from './_today-shell-guard.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
/* ★포트는 OS 가 고른다(`0313 §5 1` · 커밋 232450c 꼴) — 고정 4191 은 `0282-faces-walk` 와 같은 번호라
   둘이 겹치면 둘째가 EADDRINUSE 로 죽었다. `listen(0)` + error→reject · 받은 포트로 `BASE` 를 채운다. */
let BASE = '';
const VIEWPORT = { width: 430, height: 932 };
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };

const SEED = {
  'lumi:anonId': 'anon_fixed_harness',
  'lumi:selfBirth': '1993-05-21',
  'lumi:selfName': '민수',
  'lumi:selfGender': 'male',
  'lumi:selfBirthHour': '9',
  'lumi:ageConfirmed': '1',
};

function startServer() {
  const server = createServer(async (req, res) => {
    try {
      const url = decodeURIComponent((req.url || '/').split('?')[0]);
      const abs = normalize(join(ROOT, url === '/' ? '/public/index.html' : url));
      if (!abs.startsWith(ROOT)) return void res.writeHead(403).end('forbidden');
      const buf = await readFile(abs);
      res.writeHead(200, { 'Content-Type': MIME[abs.slice(abs.lastIndexOf('.')).toLowerCase()] || 'application/octet-stream' });
      res.end(buf);
    } catch { res.writeHead(404).end('not found'); }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      BASE = `http://127.0.0.1:${server.address().port}`;
      resolve(server);
    });
  });
}

const URL_OF = (hash) => `${BASE}/public/index.html${hash}`;

/** 화면별 수집기 — 켜고, 도달시키고, 끈다. */
function collector(page) {
  const pe = [], ce = [], rf = [];
  const onPe = (e) => pe.push(String(e && e.stack ? e.stack : e));
  const onCe = (m) => { if (m.type() === 'error') ce.push(m.text()); };
  const onRf = (r) => rf.push(`${r.url()} ${(r.failure() || {}).errorText || ''}`);
  page.on('pageerror', onPe); page.on('console', onCe); page.on('requestfailed', onRf);
  return { pe, ce, rf, off() { page.off('pageerror', onPe); page.off('console', onCe); page.off('requestfailed', onRf); } };
}

const results = [];
async function measure(page, id, what, reach, marker) {
  const c = collector(page);
  let reached = false, err = '';
  try { await reach(); reached = await marker(); } catch (e) {
    if (e instanceof ShellMismatch) throw e; // 껍질이 다르면 「도달 실패」 한 줄로 삼키지 않는다(`0323` §3 1)
    err = String(e && e.message ? e.message : e);
  }
  await page.waitForTimeout(400);
  c.off();
  results.push({ id, what, reached, err, pageerror: c.pe, consoleError: c.ce, requestfailed: c.rf });
  console.log(`  ${reached ? '✔' : '✖'} ${id} ${what.padEnd(26)} pageerror ${c.pe.length} · console.error ${c.ce.length} · requestfailed ${c.rf.length}${err ? ` · 도달 실패: ${err}` : ''}`);
}

const server = await startServer();
let browser;
try { browser = await chromium.launch(); } catch (e) { server.close(); throw e; }
try {
  console.log(clockBanner());
  const ctx = await browser.newContext(fixedContextOptions({ viewport: VIEWPORT }));
  await fixClock(ctx);
  await ctx.addInitScript((seed) => { try { for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); } catch { /* noop */ } }, SEED);
  const page = await ctx.newPage();
  const has = (sel) => page.locator(sel).first().isVisible({ timeout: 6000 }).catch(() => false);
  const hasText = (s) => page.getByText(s, { exact: false }).first().isVisible({ timeout: 6000 }).catch(() => false);

  await measure(page, '13a', '리추얼 — 카드 고르기',
    async () => {
      await page.goto(URL_OF('#/ritual'), { waitUntil: 'networkidle', timeout: 30000 });
      await page.evaluate(() => { try { Object.keys(localStorage).filter((k) => k.startsWith('lumi:ritual')).forEach((k) => localStorage.removeItem(k)); } catch { /* noop */ } });
      await page.reload({ waitUntil: 'networkidle', timeout: 30000 });
      await page.waitForTimeout(900);
    },
    async () => hasText('마음이 가는 카드'));
  await measure(page, '13b', '리추얼 — 뒤집힌 결과',
    async () => {
      // 카드 3장은 클래스가 없는 익명 버튼이다 — **접근명으로 못 집는다**. 라벨 있는 컨트롤을 제외하고 첫 장을 고른다.
      const btns = page.locator('.screen button');
      const n = await btns.count();
      for (let i = 0; i < n; i += 1) {
        const txt = ((await btns.nth(i).innerText().catch(() => '')) || '').trim();
        if (txt) continue;                                   // 라벨 있는 것(‹ · 이걸로 · 이 카드 열기 · 카드 없이) 제외
        await btns.nth(i).click({ timeout: 4000 }); break;
      }
      await page.getByRole('button', { name: '이 카드 열기', exact: false }).first().click({ timeout: 6000 });
      await page.waitForTimeout(1200);
    },
    async () => hasText('이어서'));

  await measure(page, '13c', '리추얼 — 재방문(이미 뽑음)',
    async () => {
      // ★같은 해시로 goto 하면 SPA 가 그대로 남는다(해시 리로드 함정) — **명시 reload** 로 재진입을 강제한다.
      await page.goto(URL_OF('#/ritual'), { waitUntil: 'networkidle', timeout: 30000 });
      await page.reload({ waitUntil: 'networkidle', timeout: 30000 });
      await page.waitForTimeout(1200);
    },
    async () => hasText('이미 뽑았'));

  await measure(page, '13e', '오늘 — 결과 직전 질문 스테이지',
    async () => {
      await page.goto(URL_OF('#/today'), { waitUntil: 'networkidle', timeout: 30000 });
      await page.waitForTimeout(900);
      await expectShell(page, 'v1', 'comp13-render-probe 13e #/today');
      await page.getByRole('button', { name: '오늘의 나 보기', exact: false }).first().click({ timeout: 8000 });
      await page.waitForTimeout(1000);
    },
    async () => hasText('오늘 궁금한 건'));

  await measure(page, '13d', '오늘 결과 — 리드 엔진 배지',
    async () => {
      const skip = page.getByRole('button', { name: /바로 보기|고르지 않고|건너/, exact: false });
      if (await skip.count().catch(() => 0)) await skip.first().click({ timeout: 6000 });
      else await page.locator('.screen button').last().click({ timeout: 6000 });
      await page.waitForTimeout(1800);
    },
    async () => has('[class*="lead"]'));

  await ctx.close();

  const reached = results.filter((r) => r.reached).length;
  const pe = results.reduce((a, r) => a + r.pageerror.length, 0);
  const ce = results.reduce((a, r) => a + r.consoleError.length, 0);
  console.log(`\n도달 ${reached}/${results.length} · pageerror 합 ${pe} · console.error 합 ${ce}`);
  for (const r of results) {
    for (const x of r.pageerror) console.log(`  [${r.id}] pageerror 원문: ${x}`);
    for (const x of r.consoleError) console.log(`  [${r.id}] console.error 원문: ${x}`);
    for (const x of r.requestfailed) console.log(`  [${r.id}] requestfailed: ${x}`);
  }
  console.log('\n※ 이 프로브는 **오류만** 본다 — 컴프 정합·픽셀은 다른 축이다. **고치지 않는다**(등재만).');
} finally {
  await browser.close();
  server.close();
}
