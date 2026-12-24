// Leaving today's screen while the talk packs are still on the way: the late answer must not start the talk
// on the detached screen (it would write today's action, plan and talk extras the user never saw).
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
const talkWrites = () => Object.fromEntries(Object.keys(localStorage)
  .filter((key) => /^lumi:(action|plan|talk)/.test(key)).sort().map((key) => [key, localStorage.getItem(key)]));

test('leaving today before the talk packs arrive writes nothing afterwards', { skip: SKIP, timeout: 120000 }, async () => {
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
    await page.route(/\/content\/ko\/_talk\/today-talk\.json/, async (route) => { asked(); await held; await route.continue(); });
    await page.goto(`${base}/public/index.html#/`);
    await page.locator('[data-act="createRoom"]').waitFor();
    await page.evaluate(() => { location.hash = '#/v2/today'; });
    await request;
    await page.evaluate(() => { location.hash = '#/settings'; });
    await page.waitForTimeout(500);
    const before = await page.evaluate(talkWrites);
    const answered = page.waitForResponse(/_talk\/today-talk\.json/);
    release();
    await answered;
    await page.waitForTimeout(1500);
    assert.deepEqual(await page.evaluate(talkWrites), before);
  } finally {
    await browser.close();
    server.close();
  }
});
