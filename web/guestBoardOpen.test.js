/**
 * The guest opens the board while discovery.json is stalled: the share card and the way to the app
 * must not wait for it, keyboard focus moves into the board, and no block is added twice.
 * Observes: the real join.html + web/join.js in Chromium against the mock room API.
 * Does not observe: the real api/room.php, real phones, screen readers.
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
const KO = JSON.parse(await readFile(join(ROOT, 'i18n', 'ko.json'), 'utf8'));

/** What is on the board screen now: block counts and where keyboard focus is. */
const readScreen = (page) => page.evaluate((bridgeText) => {
  const shown = (n) => n.getClientRects().length > 0;
  const focused = document.activeElement;
  const boardPart = document.querySelector('[data-kind]')?.closest('#app > section > *');
  return {
    shareCards: [...document.querySelectorAll('.share-card')].filter(shown).length,
    // The hidden waiting room has its own button with the same text.
    appButtons: [...document.querySelectorAll('button')].filter((b) => b.textContent === bridgeText && shown(b)).length,
    tomorrowNotes: document.querySelectorAll('.tomorrow-note').length,
    focusOnBoardHeading: !!boardPart && boardPart.contains(focused) && focused.matches('h1, h2, .t-h1'),
  };
}, KO.join.appBridge);

test('a stalled discovery file does not hold back the share card, the app button or focus, and adds blocks once', async () => {
  const room = await api('create', { country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '하나', kind: 'party' });
  const context = await browser.newContext({ viewport: { width: 360, height: 740 } });
  const page = await context.newPage();
  await page.addInitScript(() => { for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1'); localStorage.setItem('lumi:lang', 'ko'); });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let release;
  const held = new Promise((r) => { release = r; });
  await page.route((url) => url.pathname.endsWith('/discovery.json'), async (route) => { await held; await route.continue(); });
  await page.goto(`${base}/public/join.html?room=${room.roomId}`);
  await page.locator('[data-role="birth"]').fill('19930405');
  await page.locator('[data-act="join"]').click();

  const open = page.locator('[data-act="openBoard"]:not([disabled])');
  await open.click();
  await page.waitForSelector('[data-kind]', { state: 'attached' });
  await page.locator('.share-card').waitFor({ state: 'attached', timeout: 5000 });
  const expected = { shareCards: 1, appButtons: 1, tomorrowNotes: 0, focusOnBoardHeading: true };
  assert.deepEqual(await readScreen(page), expected, 'first open, file still held');

  // Same people: the drawn board is shown again and takes focus again.
  await page.goBack();
  await open.waitFor({ state: 'visible' });
  await open.click();
  await page.locator('.share-card').waitFor({ state: 'visible' });
  assert.deepEqual(await readScreen(page), expected, 'reopened unchanged board');

  await page.goBack();
  await open.waitFor({ state: 'visible' });
  await api('join', { roomId: room.roomId, birth: '1988-11-23', nickname: '세찌' });
  await page.waitForFunction(() => document.querySelector('[data-role="roster"]')?.textContent.includes('세찌'), null, { timeout: 15000 });
  await open.click();
  await page.waitForFunction(() => location.hash === '#board');
  await page.locator('.share-card').waitFor({ state: 'visible' });
  release();
  await page.waitForSelector('.tomorrow-note', { state: 'attached' });
  await page.waitForTimeout(500); // the first board's pending run would add its blocks now
  const end = await readScreen(page);
  assert.deepEqual({ ...end, focusOnBoardHeading: true }, { ...expected, tomorrowNotes: 1 }, 'each block once');
  assert.deepEqual(errors, []);
  await context.close();
});

test('a board opened while room reads fail leaves no connection banner behind', async () => {
  const room = await api('create', { country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '하나', kind: 'party' });
  const context = await browser.newContext({ viewport: { width: 360, height: 740 } });
  const page = await context.newPage();
  await page.addInitScript(() => { for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1'); localStorage.setItem('lumi:lang', 'ko'); });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/public/join.html?room=${room.roomId}`);
  await page.locator('[data-role="birth"]').fill('19930405');
  await page.locator('[data-act="join"]').click();
  const open = page.locator('[data-act="openBoard"]:not([disabled])');
  await open.waitFor();
  await page.route((url) => url.searchParams.get('action') === 'get', (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"db_error"}' }));
  await page.locator('.conn-banner').waitFor({ state: 'visible', timeout: 30000 });
  await open.click();
  await page.waitForSelector('[data-kind]', { state: 'attached' });
  assert.equal(await page.locator('.conn-banner').isVisible(), false);
  assert.deepEqual(errors, []);
  await context.close();
});

test('a held card download says it is loading; Back and the answer take the line away', async () => {
  const room = await api('create', { country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '하나', kind: 'party' });
  const context = await browser.newContext({ viewport: { width: 360, height: 740 } });
  const page = await context.newPage();
  await page.addInitScript(() => { for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1'); localStorage.setItem('lumi:lang', 'ko'); });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let release;
  const held = new Promise((r) => { release = r; });
  await page.route((url) => url.pathname.endsWith('/chemistry.json'), async (route) => { await held; await route.continue(); });
  await page.goto(`${base}/public/join.html?room=${room.roomId}`);
  await page.locator('[data-role="birth"]').fill('19930405');
  await page.locator('[data-act="join"]').click();

  const open = page.locator('[data-act="openBoard"]:not([disabled])');
  const loading = page.locator('[role="status"]', { hasText: KO.common.loading });
  await open.click();
  await loading.waitFor({ state: 'visible', timeout: 3000 });
  await page.goBack();
  await open.waitFor({ state: 'visible' });
  assert.equal(await loading.isVisible(), false, 'Back hides the line at once');
  release();
  await loading.waitFor({ state: 'detached', timeout: 5000 });
  assert.equal(await page.locator('[data-kind]').count(), 0, 'Back during the wait: no board opens');
  await open.click();
  await page.waitForSelector('[data-kind]', { state: 'attached' });
  assert.equal(await loading.count(), 0);
  assert.deepEqual(errors, []);
  await context.close();
});
