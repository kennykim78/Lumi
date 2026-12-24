// Home → birth form → today: back must return home, not to the finished form (it would show settings).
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

test('after the birth form (save or later), back returns home', { skip: SKIP, timeout: 120000 }, async () => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    for (const act of ['start', 'later']) {
      const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'ko-KR' });
      await ctx.addInitScript(() => {
        localStorage.setItem('lumi:anonId', 'anon-back');
        localStorage.setItem('lumi:ageConfirmed', '1');
        localStorage.setItem('lumi:introSeen', '1');
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(20000);
      await page.goto(`${base}/public/index.html#/`);
      await page.locator('[data-act="addBirth"]').click();
      if (act === 'start') await page.locator('[data-role="birth"]').fill('1998.03.14');
      await page.locator(`[data-act="${act}"]`).click();
      // Save lands on today (back → home); "later" lands on home, and back must not reopen the form.
      await page.waitForFunction((h) => location.hash === h, act === 'start' ? '#/today' : '#/');
      await page.goBack();
      await page.locator('[data-act="createRoom"]').waitFor({ timeout: 5000 });
      assert.match(await page.evaluate(() => location.hash), /^(#\/)?$/, act);
      assert.equal(await page.locator('[data-role="birth"]').count(), 0, act);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
});
