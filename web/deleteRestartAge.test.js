// After 「내 데이터 삭제」 the app starts over the same way a first visit does: the one-tap age check, no birth form.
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

test('after deleting my data, the first screen is the age check again, then home', { skip: SKIP, timeout: 120000 }, async () => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'ko-KR' });
    const page = await ctx.newPage();
    page.setDefaultTimeout(20000);
    await page.goto(`${base}/public/index.html#/`);
    await page.locator('[data-act="ageYes"]').click();
    await page.locator('[data-act="intro-skip"]').click();
    await page.locator('[data-act="createRoom"]').waitFor();
    await page.goto(`${base}/public/index.html#/settings`);
    await page.locator('[data-act="row"]').filter({ hasText: '내 데이터 삭제' }).click();
    await page.getByRole('button', { name: '모두 삭제' }).click();
    await page.locator('[data-act="ageYes"], [data-act="start"]').first().waitFor();
    assert.equal(await page.locator('[data-act="start"]').count(), 0, 'no birth form');
    assert.equal(await page.locator('.tabbar__item').count(), 0, 'no tabs before the age answer');
    await page.locator('[data-act="ageYes"]').click();
    await page.locator('[data-act="intro-skip"]').click();
    await page.locator('[data-act="createRoom"]').waitFor();
    assert.equal(await page.evaluate(() => localStorage.getItem('lumi:selfBirth')), null);
  } finally {
    await browser.close();
    server.close();
  }
});
