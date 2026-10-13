// 0354 F — 430px 실렌더 캡처: 오늘 ④ 끝 · 궁합 ⓒ 끝 (KR 설정 그대로 · 오버라이드 0). 자체 정적 서버(listen(0)) · 끝나면 자기 핸들로 닫는다.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..'));
const OUT = dirname(fileURLToPath(import.meta.url));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  const file = normalize(join(ROOT, decodeURIComponent((req.url || '/').split('?')[0])));
  if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
  let body; try { body = await readFile(file); } catch { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }); res.end(body);
});
await new Promise((r, j) => { server.once('error', j); server.listen(0, '127.0.0.1', r); });
const base = `http://127.0.0.1:${server.address().port}`;
const PARTNER = { birth: '1985-02-12', hour: '14', name: '서연' };
const { fixedContextOptions } = await import('../../../tools/harness-clock.mjs');
const browser = await chromium.launch();
const log = [];
try {
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await ctx.clock.setFixedTime(new Date('2026-01-02T09:00:00+09:00'));
  await ctx.addInitScript(() => {
    if (localStorage.getItem('lumi:anonId') !== 'anon_fixed_0354f') {
      localStorage.clear();
      localStorage.setItem('lumi:anonId', 'anon_fixed_0354f'); localStorage.setItem('lumi:ageConfirmed', '1');
      localStorage.setItem('lumi:selfBirth', '1990-05-17'); localStorage.setItem('lumi:selfBirthHour', '10'); localStorage.setItem('lumi:selfName', '민수');
    }
    window.__gt = 0; const g = window.gtag; window.gtag = function (...a) { window.__gt += 1; return g && g.apply(this, a); };
  });
  const page = await ctx.newPage(); page.setDefaultTimeout(20000);
  const errs = []; page.on('pageerror', (e) => errs.push(String(e.message)));
  // 오늘 ④
  await page.goto(`${base}/public/index.html#/v2/today`, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-instrument]').first().waitFor({ state: 'attached' });
  await page.locator('.v2-step__next').first().click();
  await page.locator('.v2-step--2 .v2-step__act').first().click();
  await page.waitForTimeout(150);
  if (await page.locator('.v2-step__to3:visible').count()) await page.locator('.v2-step__to3').first().click();
  await page.locator('.v2-step__draw:visible').first().click();
  await page.locator('.v2-step__to4:visible').first().click();
  await page.locator('.v2-step--4').first().waitFor({ state: 'visible' });
  const n1 = await page.locator('.v2-share-btn').count();
  const b1 = page.locator('.v2-share-btn').first(); await b1.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  await page.screenshot({ path: join(OUT, 'today-end-430.png') });
  log.push(`today buttons=${n1}`);
  // 궁합 ⓒ
  await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
  await page.locator('#v2c-target').waitFor({ state: 'visible' });
  await page.locator('#v2c-target').click();
  await page.locator('#v2c-target').type(PARTNER.birth.replace(/-/g, ''), { delay: 5 });
  await page.locator('#v2c-target-name').fill(PARTNER.name);
  await page.locator('#v2c-target-hour').selectOption(PARTNER.hour);
  await page.locator('.v2-skeleton__go').click();
  await page.locator('.v2-steps__picker [data-face="lover"]').first().click();
  await page.locator('.v2-steps__face-start').click();
  await page.locator('.v2-steps__steps > *').first().waitFor({ state: 'attached' });
  for (let i = 0; i < 6; i += 1) {
    if (await page.locator('[data-couple-step="understand"]:not([hidden])').count()) break;
    const roll = page.locator('.v2-step:not([hidden]):not([data-couple-step="understand"]) .v2-step__act:visible');
    if (await roll.count()) await roll.first().click();
    const nx = page.locator('.v2-step:not([hidden]) .v2-step__next:visible');
    if (!(await nx.count())) break;
    await nx.first().click();
  }
  await page.locator('[data-couple-step="understand"] .v2-step__act').click();
  await page.locator('[data-couple-step="understand"][data-reveal="done"]').waitFor({ state: 'attached' });
  const n2 = await page.locator('.v2-share-btn').count();
  await page.locator('.v2-share-btn').first().scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  await page.screenshot({ path: join(OUT, 'couple-end-430.png') });
  log.push(`couple buttons=${n2}`, `gtag=${await page.evaluate(() => window.__gt)}`, `pageerrors=${errs.length}`);
  await ctx.close();
} finally { await browser.close(); server.close(); }
await writeFile(join(OUT, 'capture-log.txt'), log.join('\n') + '\n');
console.log(log.join(' | '));
