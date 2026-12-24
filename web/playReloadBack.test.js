// A reload during a group play keeps the entry the play held for the phone's Back button. It is dropped at
// start, so the first Back on the resume prompt is not an empty one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { handleMockApi } from '../tools/mock-api.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright missing'; }
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };

function serve() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    if (await handleMockApi(req, res, url)) return;
    const file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` })));
}

const seed = () => {
  localStorage.setItem('lumi:flagOverrides', JSON.stringify({ v2Play: true }));
  localStorage.setItem('lumi:anonId', 'anon-play-back');
  localStorage.setItem('lumi:ageConfirmed', '1');
  localStorage.setItem('lumi:introSeen', '1');
  localStorage.setItem('lumi:selfBirth', '1998-03-14');
};

test('reload during a play: one Back press leaves the resume prompt', { skip: SKIP, timeout: 120000 }, async () => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 844 }, locale: 'ko-KR', serviceWorkers: 'block' });
    await ctx.addInitScript(seed);
    const page = await ctx.newPage();
    page.setDefaultTimeout(20000);
    await page.goto(`${base}/public/index.html#/`);
    await page.locator('[data-act="createRoom"]').waitFor();
    await page.evaluate(() => { location.hash = '#/party'; });
    await page.click('[data-act="create"]');
    await page.waitForSelector('[data-act="openBoard"]');
    const { roomId } = await page.evaluate(() => JSON.parse(sessionStorage.getItem('lumi:activeParty')));
    await fetch(`${base}/api/room.php?action=join`, { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ roomId, birth: '1995-03-15', nickname: 'G' }) });
    await page.locator('[data-act="play"]').click();
    await page.locator('.play-root .games').first().waitFor();

    await page.reload();
    await page.waitForFunction(() => document.getElementById('app').innerText.trim() && !history.state?.lumiPlay);
    await page.goBack();
    await page.waitForFunction(() => (location.hash || '#/') === '#/', null, { timeout: 5000 });
  } finally {
    await browser.close();
    server.close();
  }
});
