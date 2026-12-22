/**
 * After submitting the v2 board or joining a v2 pair room, keyboard focus lands on the new screen's heading
 * instead of dropping to <body>, and the joined screen is not left empty.
 * Observes: real index.html / join.html in Chromium against the mock room API.
 * Does not observe: the real api/room.php, screen readers, real phones.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { handleMockApi } from '../tools/mock-api.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };

let server, base, browser;
before(async () => {
  server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    if (await handleMockApi(req, res, url)) return;
    let body;
    try { body = await readFile(normalize(join(ROOT, decodeURIComponent(url.pathname)))); } catch { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': MIME[extname(url.pathname)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await (await import('playwright')).chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

async function openPage() {
  const page = await (await browser.newContext({ viewport: { width: 360, height: 740 } })).newPage();
  await page.addInitScript(() => {
    for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1');
    localStorage.setItem('lumi:lang', 'ko');
    localStorage.setItem('lumi:selfBirth', '1990-05-17');
    localStorage.setItem('lumi:flagOverrides', '{"v2CoupleDoor":true}');
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return { page, errors };
}
const focusedIn = (page) => page.evaluate(() => (document.activeElement === document.body ? 'body' : document.activeElement.className));

test('v2 board: submitting by keyboard moves focus to the result heading', async () => {
  const { page, errors } = await openPage();
  await page.goto(`${base}/public/index.html#/v2/board`);
  await page.locator('#v2b-member1').waitFor();
  const inputs = page.locator('[id^="v2b-member"]');
  for (let i = 0; i < await inputs.count(); i++) await inputs.nth(i).fill(['19920304', '19881123', '19950701'][i] || '19900101');
  await page.locator('.v2-skeleton__go').press('Enter');
  await page.locator('.v2-board__ask').waitFor();
  await page.waitForFunction(() => document.activeElement?.classList.contains('v2-board__ask'), null, { timeout: 10000 });
  assert.deepEqual(errors, []);
});

test('v2 pair room: joining by keyboard shows the room and focuses its heading', async () => {
  const room = await (await fetch(`${base}/api/room.php?action=create`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '하나', kind: 'pair', day: new Date().toISOString().slice(0, 10), hour: null, cal: null }),
  })).json();
  const { page, errors } = await openPage();
  await page.goto(`${base}/public/join.html?room=${room.roomId}`);
  await page.locator('#v2r-guest').fill('19930405');
  await page.locator('[data-role="enter"]').press('Enter');
  await page.locator('.v2-steps--couple .v2-steps__title').waitFor({ timeout: 15000 });
  // Focus lands on the first question of the joined screen; the screen title is the fallback.
  await page.waitForFunction(() => document.activeElement?.matches('.v2-steps__title, .v2-step__q, .v2-steps__face-q'), null, { timeout: 10000 });
  assert.notEqual(await focusedIn(page), 'body');
  assert.deepEqual(errors, []);
});
