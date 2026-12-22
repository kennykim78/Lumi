/**
 * A guest who opened the board, went back, and reopens it must see people who joined later.
 * Observes: the real join.html + web/join.js in Chromium against the mock room API.
 * Does not observe: the real api/room.php, real phones.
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
    const file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await (await import('playwright')).chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

const api = async (action, body) => {
  const r = await fetch(`${base}/api/room.php?action=${action}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return r.json();
};

test('back to waiting, late joiner appears, reopening recomputes the board without bouncing', async () => {
  const room = await api('create', { country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '하나', kind: 'party' });
  await api('join', { roomId: room.roomId, birth: '1992-03-04', nickname: '두리' });
  const page = await (await browser.newContext({ viewport: { width: 360, height: 740 } })).newPage();
  await page.addInitScript(() => { for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1'); localStorage.setItem('lumi:lang', 'ko'); });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/public/join.html?room=${room.roomId}`);
  await page.locator('[data-role="birth"]').fill('19930405');
  await page.locator('[data-act="join"]').click();
  await api('update', { roomId: room.roomId, opened: true }); // host opened: guest follows by itself
  await page.waitForSelector('.board-card, [class*="board"]', { state: 'visible', timeout: 15000 });
  await page.waitForFunction(() => location.hash === '#board');

  await page.goBack();
  const open = page.locator('[data-act="openBoard"]');
  await open.waitFor({ state: 'visible' });
  await api('join', { roomId: room.roomId, birth: '1988-11-23', nickname: '세찌' });
  await page.waitForFunction(() => document.querySelectorAll('[data-role="roster"]')[0]?.textContent.includes('세찌'), null, { timeout: 15000 });
  assert.equal(await page.evaluate(() => location.hash), '', 'the opened flag must not throw the guest back to the board');

  await open.click();
  // The recomputed board (seat map, ranking) must contain the late joiner; the hidden roster does not count.
  await page.waitForFunction(() => {
    const copy = document.body.cloneNode(true);
    copy.querySelectorAll('[data-role="roster"], script').forEach((n) => n.remove());
    return location.hash === '#board' && copy.textContent.includes('세찌');
  }, null, { timeout: 15000 });
  assert.deepEqual(errors, []);
});
