/**
 * Friend mode fails closed: if switching it off is lost on the network, nobody sees the friend-mode card.
 * Observes: public/index.html + web/app.js (host), public/join.html + web/join.js (guest) in Chromium against the mock room API.
 * Does not observe: the real api/room.php, real phones, a server without the opened_at column.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { handleMockApi } from '../tools/mock-api.mjs';

process.env.LUMI_MOCK_DETERMINISTIC = '1';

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
const roomState = async (roomId) => (await fetch(`${base}/api/room.php?action=get&roomId=${roomId}`)).json();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (check, ms) => {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) if (await check()) return true;
  return false;
};
const isUpdate = (url) => url.searchParams.get('action') === 'update';

async function newPage() {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => {
    for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1');
    localStorage.setItem('lumi:lang', 'ko');
    localStorage.setItem('lumi:selfBirth', '1990-01-01'); localStorage.setItem('lumi:selfName', '호스트'); localStorage.setItem('lumi:selfGender', 'male');
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return { ctx, page, errors };
}
const addTwo = async (roomId) => {
  await api('join', { roomId, birth: '1995-03-15', nickname: '둘째' });
  await api('join', { roomId, birth: '1990-08-21', nickname: '셋째' });
};
const boardReady = (page) => page.waitForFunction(() => { const b = document.querySelector('[data-act="openBoard"]'); return b && !b.disabled; }, null, { timeout: 15000 });
async function villains(page) {
  await page.waitForSelector('[data-kind]', { state: 'attached', timeout: 15000 });
  return page.locator('[data-kind="villain"]').count();
}

/** A host in the waiting room of a three-person party, friend mode switched on and delivered. */
async function hostWithFriendModeOn() {
  const host = await newPage();
  await host.page.goto(`${base}/public/index.html#/party`);
  await host.page.locator('[data-act="create"]').click();
  await host.page.waitForSelector('[data-act="toggleSpicy"]', { state: 'attached' });
  const { roomId } = await host.page.evaluate(() => JSON.parse(sessionStorage.getItem('lumi:activeParty')));
  await addTwo(roomId);
  await boardReady(host.page);
  await host.page.locator('[data-act="toggleSpicy"]').click();
  assert.ok(await until(async () => (await roomState(roomId)).closeFriends === true, 5000), 'precondition: on is delivered');
  return { ...host, roomId };
}

/** Before the opening arrives the guest taps the button; after it the guest page follows by itself. */
async function guestBoard(roomId, { follows }) {
  const guest = await newPage();
  await guest.page.goto(`${base}/public/join.html?room=${roomId}`);
  await guest.page.locator('[data-role="birth"]').fill('19930405');
  await guest.page.locator('[data-act="join"]').click();
  if (follows) await guest.page.waitForFunction(() => location.hash === '#board', null, { timeout: 15000 });
  else {
    await boardReady(guest.page);
    await guest.page.locator('[data-act="openBoard"]').click();
  }
  return guest;
}

test('switch-off lost, then the host opens the board: no friend-mode card, and the room is switched off', async () => {
  const { ctx, page, roomId, errors } = await hostWithFriendModeOn();
  let lost = 0;
  await page.route(isUpdate, (route) => (++lost === 1 ? route.abort() : route.continue()));
  await page.locator('[data-act="toggleSpicy"]').click();
  assert.ok(await until(() => lost >= 1, 5000), 'precondition: the switch-off was sent and lost');
  await page.locator('[data-act="openBoard"]').click();
  assert.equal(await villains(page), 0, 'host board');
  assert.ok(await until(async () => (await roomState(roomId)).closeFriends === false, 8000), 'the room still says friend mode is on');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('switch-off lost in the waiting room is sent again without another tap', async () => {
  const { ctx, page, roomId, errors } = await hostWithFriendModeOn();
  let calls = 0;
  await page.route(isUpdate, (route) => (++calls === 1 ? route.abort() : route.continue()));
  await page.locator('[data-act="toggleSpicy"]').click();
  assert.ok(await until(async () => (await roomState(roomId)).closeFriends === false, 9000), 'the switch-off was never sent again');
  assert.equal(await page.getAttribute('[data-act="toggleSpicy"]', 'aria-checked'), 'false');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('every send lost: a guest who opens the board by hand gets no friend-mode card', async () => {
  const { ctx, page, roomId, errors } = await hostWithFriendModeOn();
  await page.route(isUpdate, (route) => route.abort());
  await page.locator('[data-act="toggleSpicy"]').click();
  await page.locator('[data-act="openBoard"]').click();
  assert.equal(await villains(page), 0, 'host board');
  assert.equal((await roomState(roomId)).closeFriends, true, 'precondition: the server never heard of the switch-off');
  const guest = await guestBoard(roomId, { follows: false });
  assert.equal(await villains(guest.page), 0, 'guest board');
  assert.deepEqual([...errors, ...guest.errors], []);
  await guest.ctx.close();
  await ctx.close();
});

test('control: friend mode delivered with the opening still shows the card to host and guest', async () => {
  const { ctx, page, roomId, errors } = await hostWithFriendModeOn();
  await page.locator('[data-act="openBoard"]').click();
  assert.ok(await villains(page) > 0, 'host board');
  assert.ok(await until(async () => (await roomState(roomId)).openedAt != null, 5000), 'precondition: opening delivered');
  const guest = await guestBoard(roomId, { follows: true });
  assert.ok(await villains(guest.page) > 0, 'guest board');
  assert.deepEqual([...errors, ...guest.errors], []);
  await guest.ctx.close();
  await ctx.close();
});
