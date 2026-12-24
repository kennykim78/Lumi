/**
 * The guest's board has the back button of the approved group mock (2026-12-22): it leads to the waiting room
 * and leaves no board entry behind it, also after a reload on the board.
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

const where = (page) => page.evaluate(() => ({ hash: location.hash, at: navigation.currentEntry.index }));

test('the back button on the guest board returns to the waiting room and steps the board entry back', async () => {
  const room = await api('create', { country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '하나', kind: 'party' });
  await api('join', { roomId: room.roomId, birth: '1995-03-15', nickname: '서연' });
  const context = await browser.newContext({ viewport: { width: 360, height: 740 } });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  await page.addInitScript(() => { for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1'); localStorage.setItem('lumi:lang', 'ko'); });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/public/join.html?room=${room.roomId}`);
  await page.locator('[data-role="birth"]').fill('19930405');
  await page.locator('[data-act="join"]').click();
  const open = page.locator('[data-act="openBoard"]:not([disabled])');
  await open.waitFor();
  const waiting = await where(page);
  const boardBack = page.locator('.board-view [data-act="back"]');

  for (const reload of [false, true]) {
    await open.click();
    await boardBack.waitFor({ timeout: 10000 });
    if (reload) { await page.reload(); await boardBack.waitFor({ timeout: 10000 }); }
    await boardBack.click();
    await open.waitFor();
    assert.deepEqual(await where(page), waiting, reload ? 'after a reload on the board' : 'from the board');
    assert.equal(await page.locator('.board-view').isVisible(), false);
  }
  assert.deepEqual(errors, []);
  await context.close();
});
