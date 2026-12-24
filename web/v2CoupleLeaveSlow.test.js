// Leaving the couple screen while its cards are still on the way: the late answer must not add a history entry
// (the phone's Back would then do nothing once on the screen the user went to).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright missing'; }
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };

function serve() {
  const server = createServer(async (req, res) => {
    const file = normalize(join(ROOT, decodeURIComponent(new URL(req.url || '/', 'http://x').pathname)));
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` })));
}

const seed = () => {
  localStorage.setItem('lumi:anonId', 'anon-leave');
  localStorage.setItem('lumi:ageConfirmed', '1');
  localStorage.setItem('lumi:introSeen', '1');
  localStorage.setItem('lumi:selfBirth', '1990-01-01');
};

// Todo until the one-line guard can land: holdBrowserBack in web/screens/v2-couple-steps.js needs
// `if (root.isConnected === false) return;`, and any edit of that file needs a new lock-layer row (tools/measure).
const TODO = 'fix waits for a lock-layer row';

test('leaving the couple screen before its cards arrive adds no history entry', { skip: SKIP, todo: TODO, timeout: 120000 }, async () => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 844 }, locale: 'ko-KR', serviceWorkers: 'block' });
    await ctx.addInitScript(seed);
    const page = await ctx.newPage();
    page.setDefaultTimeout(20000);
    let release, asked;
    const held = new Promise((resolve) => { release = resolve; });
    const request = new Promise((resolve) => { asked = resolve; });
    await page.route(/\/content\/ko\/_v2\/tarot\.json/, async (route) => { asked(); await held; await route.continue(); });
    await page.goto(`${base}/public/index.html#/`);
    await page.locator('[data-act="createRoom"]').waitFor();
    await page.evaluate(() => { location.hash = '#/v2/couple'; });
    await page.locator('.entry-couple__choice[data-face="friend"]').click();
    await page.locator('#v2c-target').click();
    await page.locator('#v2c-target').type('19930707');
    await page.locator('.v2-skeleton__go').click();
    await request;
    await page.evaluate(() => { location.hash = '#/settings'; });
    await page.waitForTimeout(500);
    const before = await page.evaluate(() => history.length);
    const answered = page.waitForResponse(/_v2\/tarot\.json/);
    release();
    await answered;
    await page.waitForTimeout(1000);
    assert.equal(await page.evaluate(() => history.length), before);
    assert.equal(await page.evaluate(() => history.state?.coupleSteps === true), false);
  } finally {
    await browser.close();
    server.close();
  }
});
