// The birth form opened later: "fix the date" after an under-age entry keeps the lunar choice and the name.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright missing'; }
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };

function serve() {
  const server = createServer(async (req, res) => {
    const file = normalize(join(ROOT, decodeURIComponent(new URL(req.url || '/', 'http://x').pathname)));
    let body = null;
    if (file.startsWith(ROOT)) { try { body = await readFile(file); } catch { body = null; } }
    if (body === null) { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` })));
}

test('fixing an under-age date keeps the lunar calendar and the name', { skip: SKIP, timeout: 120000 }, async () => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ko-KR' });
    await ctx.addInitScript(() => {
      localStorage.setItem('lumi:anonId', 'anon-fix');
      localStorage.setItem('lumi:ageConfirmed', '1');
      localStorage.setItem('lumi:introSeen', '1');
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(20000);
    await page.goto(`${base}/public/index.html#/birth`);
    const birth = page.locator('[data-role="birth"]');
    const name = page.locator('[data-role="name"]');
    const lunar = page.locator('[data-birth-picker="birth"] [role="radio"]').nth(1);
    await birth.waitFor();
    // Calendar folded, so the name and hour rows sit above the fixed buttons without scrolling.
    const dockTop = (await page.locator('.onb-dock').boundingBox()).y;
    const hourRow = await page.locator('[data-act="optRow"][data-row="hour"]').boundingBox();
    assert.ok(hourRow.y + hourRow.height <= dockTop, `hour row ${hourRow.y + hourRow.height} under dock ${dockTop}`);
    await lunar.click();
    // The name row is folded; open it, then type.
    await page.locator('[data-act="optRow"][data-row="name"]').click();
    await name.fill('Dana');
    await birth.fill('2015.03.15');
    await page.locator('[data-act="start"]').click();
    await page.locator('[data-screen="birth-young"]').waitFor();
    await page.locator('[data-act="birthFix"]').click();
    assert.equal(await lunar.getAttribute('aria-checked'), 'true');
    assert.equal(await name.inputValue(), 'Dana');
    await birth.fill('1984.03.15');
    await page.locator('[data-act="start"]').click();
    await page.waitForFunction(() => location.hash === '#/today');
    const saved = await page.evaluate(() => ({ cal: localStorage.getItem('lumi:selfBirthCal'), name: localStorage.getItem('lumi:selfName') }));
    assert.match(saved.cal, /"cal":"lunar"/);
    assert.match(saved.cal, /1984-03-15/);
    assert.match(saved.name, /Dana/);
  } finally {
    await browser.close();
    server.close();
  }
});
