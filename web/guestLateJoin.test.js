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
  await api('update', { roomId: room.roomId, closeFriends: false, opened: true }); // host opened: guest follows by itself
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

/** Two people in a party room, the second one on the guest page in the waiting room. */
async function twoPersonGuest() {
  const room = await api('create', { country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '하나', kind: 'party' });
  const context = await browser.newContext({ viewport: { width: 360, height: 740 } });
  const page = await context.newPage();
  await page.addInitScript(() => { for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1'); localStorage.setItem('lumi:lang', 'ko'); });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/public/join.html?room=${room.roomId}`);
  await page.locator('[data-role="birth"]').fill('19930405');
  await page.locator('[data-act="join"]').click();
  return { context, page, roomId: room.roomId, errors };
}
const nextRead = (page) => page.waitForResponse((r) => new URL(r.url()).searchParams.get('action') === 'get', { timeout: 15000 });

test('a guest who looked early and went back still follows when the host opens later', async () => {
  const { context, page, roomId, errors } = await twoPersonGuest();
  const open = page.locator('[data-act="openBoard"]');
  await open.click();
  await page.waitForFunction(() => location.hash === '#board');
  await page.waitForSelector('[data-kind]', { state: 'attached' });
  await page.goBack();
  await open.waitFor({ state: 'visible' });
  await nextRead(page);
  await api('join', { roomId, birth: '1988-11-23', nickname: '세찌' });
  await page.waitForFunction(() => document.querySelector('[data-role="roster"]')?.textContent.includes('세찌'), null, { timeout: 15000 });
  await api('update', { roomId, closeFriends: false, opened: true });
  await page.waitForFunction(() => {
    const copy = document.body.cloneNode(true);
    copy.querySelectorAll('[data-role="roster"], script').forEach((n) => n.remove());
    return location.hash === '#board' && copy.textContent.includes('세찌');
  }, null, { timeout: 10000 });
  assert.deepEqual(errors, []);
  await context.close();
});

test('an opening that happened while the guest looked at the early board does not pull them back', async () => {
  const { context, page, roomId, errors } = await twoPersonGuest();
  const open = page.locator('[data-act="openBoard"]');
  await open.click();
  await page.waitForFunction(() => location.hash === '#board');
  await page.waitForSelector('[data-kind]', { state: 'attached' });
  await api('update', { roomId, closeFriends: false, opened: true });
  await page.goBack();
  await open.waitFor({ state: 'visible' });
  for (let i = 0; i < 3; i++) await nextRead(page);
  assert.equal(await page.evaluate(() => location.hash), '');
  assert.deepEqual(errors, []);
  await context.close();
});

test('a board opened before the host opens is redrawn with late joiners, without Back', async () => {
  const { context, page, roomId, errors } = await twoPersonGuest();
  await page.locator('[data-act="openBoard"]').click();
  await page.waitForFunction(() => location.hash === '#board');
  await page.waitForSelector('[data-kind]', { state: 'attached' });
  await api('join', { roomId, birth: '1988-11-23', nickname: '세찌' });
  await api('update', { roomId, closeFriends: false, opened: true });
  await page.waitForFunction(() => {
    const copy = document.body.cloneNode(true);
    copy.querySelectorAll('[data-role="roster"], script').forEach((n) => n.remove());
    return location.hash === '#board' && copy.textContent.includes('세찌');
  }, null, { timeout: 10000 });
  assert.deepEqual(errors, []);
  await context.close();
});

test('the waiting-room arrow leaves even after Back from the board', async () => {
  const { context, page, errors } = await twoPersonGuest();
  const open = page.locator('[data-act="openBoard"]');
  await open.click();
  await page.waitForFunction(() => location.hash === '#board');
  await page.goBack();
  await open.waitFor({ state: 'visible' });
  await page.locator('.jw-back').click(); // the hidden board has its own back button
  await page.waitForURL((url) => url.protocol === 'http:' && !url.pathname.endsWith('join.html'), { timeout: 10000 });
  await context.close();
});

test('a full two-person link says so before anything is typed; a free seat does not', async () => {
  const room = await api('create', { country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '하나', kind: 'pair', pair: true, day: new Date().toLocaleDateString('sv') });
  const context = await browser.newContext({ viewport: { width: 360, height: 740 } });
  const page = await context.newPage();
  await page.addInitScript(() => { for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1'); localStorage.setItem('lumi:lang', 'ko'); });
  const full = page.locator('.v2-room__note');
  await page.goto(`${base}/public/join.html?room=${room.roomId}`);
  await page.locator('#v2r-guest').waitFor();
  assert.equal(await full.isVisible(), false);
  await api('join', { roomId: room.roomId, birth: '1992-03-04', nickname: '두리', pair: true });
  await page.reload();
  await full.waitFor({ state: 'visible', timeout: 10000 });
  assert.equal(await page.locator('#v2r-guest').isVisible(), true, 'a member can still get back in');
  await context.close();
});
