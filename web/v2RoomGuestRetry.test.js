/**
 * Two-person room, guest: one server error on the room read offers "try again", not "can't open this room".
 * Observes: public/join.html + web/screens/v2-room-view.js in Chromium against the mock room API.
 * Does not observe: the real api/room.php, real phones.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { handleMockApi } from '../tools/mock-api.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };
const STEPS = '[data-room-state="steps"]';
const RETRY = '.conn-banner:not([hidden]) .conn-banner__retry';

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

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());

/** Opens a v2 room's link. `fail(n)` answers the n-th room read from now with 500, like api/db.php does. */
async function openGuest() {
  const r = await fetch(`${base}/api/room.php?action=create`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '하나', kind: 'pair', day: today(), hour: null, cal: null }),
  });
  const room = await r.json();
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(10000);
  await page.addInitScript(() => {
    for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1');
    localStorage.setItem('lumi:lang', 'ko');
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let gets = 0;
  let failAt = 0;
  await page.route((url) => url.searchParams.get('action') === 'get', (route) => (++gets === failAt
    ? route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"internal_error"}' })
    : route.continue()));
  await page.goto(`${base}/public/join.html?room=${room.roomId}`);
  await page.waitForSelector('[data-room-state="join"]');
  const fail = (n) => { failAt = gets + n; };
  return { ctx, page, errors, fail, gets: () => gets };
}
async function join2(page) {
  await page.fill('#v2r-guest', '19920304');
  await page.click('[data-role="enter"]');
}
async function assertRetryNotCantOpen(page) {
  await page.waitForSelector(`${RETRY}, .v2-room--gone`);
  assert.equal(await page.getByText(KO.v2room.cantOpen).count(), 0, 'no "can\'t open this room"');
  assert.equal(await page.locator(RETRY).count(), 1, '"try again" is offered');
}

test('a server error right after joining offers "try again", which opens the first question once', async () => {
  const { ctx, page, errors, fail, gets } = await openGuest();
  fail(1);
  await join2(page);
  await assertRetryNotCantOpen(page);
  const before = gets();
  await page.$eval(RETRY, (b) => { b.click(); b.click(); });
  await page.waitForSelector(STEPS);
  await page.waitForTimeout(1000);
  assert.equal(gets() - before, 1, 'two quick taps read the room once');
  assert.equal(await page.locator(STEPS).count(), 1);
  assert.equal(await page.evaluate(() => document.activeElement !== document.body), true, 'focus lands on the question');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the same on reload, when the second room read fails', async () => {
  const { ctx, page, errors, fail } = await openGuest();
  await join2(page);
  await page.waitForSelector(STEPS);
  fail(2);
  await page.reload();
  await assertRetryNotCantOpen(page);
  await page.click(RETRY);
  await page.waitForSelector(STEPS);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('guest: a failed room read also offers a way home, which goes away on recovery', async () => {
  const { ctx, page, fail } = await openGuest();
  fail(1);
  await join2(page);
  await page.waitForSelector(RETRY);
  assert.equal(await page.locator('a.v2-room__cta').filter({ hasText: KO.common.goHome }).count(), 1, 'home link is offered');
  await page.click(RETRY);
  await page.waitForSelector(STEPS);
  assert.equal(await page.locator('a.v2-room__cta').filter({ hasText: KO.common.goHome }).count(), 0);
  await ctx.close();
});

test('guest: after a failed join the focus is back on the join button', async () => {
  const { ctx, page } = await openGuest();
  await page.route((url) => url.searchParams.get('action') === 'join', (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"internal_error"}' }));
  await join2(page);
  await page.waitForSelector('[data-room-state="join"] [role="status"]:not([hidden])');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-role')), 'enter');
  await ctx.close();
});

test('host: server errors on the first room read offer "try again" and a way home, then recover', async () => {
  const r = await fetch(`${base}/api/room.php?action=create`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '하나', kind: 'pair', day: today(), hour: null, cal: null }),
  });
  const room = await r.json();
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  let down = true;
  await page.route((url) => url.searchParams.get('action') === 'get', (route) => (down
    ? route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"internal_error"}' })
    : route.continue()));
  await page.goto(`${base}/public/join.html`);
  await page.evaluate(async (id) => {
    const { mountPairHostRoom } = await import('/web/screens/v2-room-view.js');
    const slot = document.createElement('div');
    slot.id = 'host-slot';
    document.body.replaceChildren(slot);
    mountPairHostRoom(slot, { roomId: id, onLeave: () => {}, homeHref: '#/' });
  }, room.roomId);
  await page.waitForSelector(RETRY);
  assert.equal(await page.locator('#host-slot a.v2-room__cta').count(), 1, 'home link is offered');
  down = false;
  await page.click(RETRY);
  await page.waitForSelector('#host-slot .v2-room__frame > :not(a)');
  assert.equal(await page.locator(RETRY).count(), 0, 'banner goes away');
  assert.equal(await page.locator('#host-slot .v2-room__frame > a').count(), 0);
  await page.close();
});

test('guest and host see a loading line while the first room read runs', async () => {
  const { ctx, page } = await openGuest();
  const guestUrl = page.url();
  const loading = (p) => p.locator('[role="status"]', { hasText: KO.common.loading });
  let release;
  let held = new Promise((resolve) => { release = resolve; });
  await page.route((url) => url.searchParams.get('action') === 'get', async (route) => { await held; await route.fallback(); });
  await join2(page);
  await loading(page).waitFor();
  release();
  await page.waitForSelector(STEPS);
  assert.equal(await loading(page).count(), 0);

  const host = await browser.newPage();
  host.setDefaultTimeout(10000);
  held = new Promise((resolve) => { release = resolve; });
  await host.route((url) => url.searchParams.get('action') === 'get', async (route) => { await held; await route.continue(); });
  const roomId = new URL(guestUrl).searchParams.get('room');
  await host.goto(`${base}/public/join.html`);
  await host.evaluate(async (id) => {
    const { mountPairHostRoom } = await import('/web/screens/v2-room-view.js');
    const slot = document.createElement('div');
    document.body.replaceChildren(slot);
    mountPairHostRoom(slot, { roomId: id, onLeave: () => {}, homeHref: '#/' });
  }, roomId);
  // This page mounts the module without loading the dictionary, so find the line by its place.
  const line = host.locator('.v2-room__frame > p[role="status"]');
  await line.waitFor();
  release();
  await line.waitFor({ state: 'detached' });
  await host.close();
  await ctx.close();
});
