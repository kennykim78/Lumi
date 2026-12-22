/**
 * Friend mode fails closed (decision 0454): the switch stays on the host's device until the board is opened,
 * travels only with the open-board request and is locked from the press on.
 * Observes: public/index.html + web/app.js (host), public/join.html + web/join.js (guest) in Chromium against the mock room API.
 * Does not observe: the real api/room.php, real phones, a server without the opened_at column, a browser without BroadcastChannel.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { handleMockApi } from '../tools/mock-api.mjs';

process.env.LUMI_MOCK_DETERMINISTIC = '1';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };
const SWITCH = '[data-act="toggleSpicy"]';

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

async function prepare(ctx) {
  await ctx.addInitScript(() => {
    for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1');
    localStorage.setItem('lumi:lang', 'ko');
    localStorage.setItem('lumi:selfBirth', '1990-01-01'); localStorage.setItem('lumi:selfName', '호스트'); localStorage.setItem('lumi:selfGender', 'male');
  });
}
async function newPage() {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await prepare(ctx);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return { ctx, page, errors };
}
const boardReady = (page) => page.waitForFunction(() => { const b = document.querySelector('[data-act="openBoard"]'); return b && !b.disabled && b.getAttribute('aria-disabled') !== 'true'; }, null, { timeout: 15000 });
const cardsShown = (page) => page.waitForSelector('[data-kind]', { state: 'attached', timeout: 15000 });
async function villains(page) {
  await cardsShown(page);
  return page.locator('[data-kind="villain"]').count();
}
const checked = (page) => page.getAttribute(SWITCH, 'aria-checked');

/** A host in the waiting room of a three-person party. `bodies` collects every update request the pages send. */
async function hostInWaitingRoom() {
  const host = await newPage();
  const bodies = [];
  host.ctx.on('request', (r) => { if (r.url().includes('action=update')) bodies.push(r.postDataJSON()); });
  await host.page.goto(`${base}/public/index.html#/party`);
  await host.page.locator('[data-act="create"]').click();
  await host.page.waitForSelector(SWITCH, { state: 'attached' });
  const { roomId } = await host.page.evaluate(() => JSON.parse(sessionStorage.getItem('lumi:activeParty')));
  await api('join', { roomId, birth: '1995-03-15', nickname: '둘째' });
  await api('join', { roomId, birth: '1990-08-21', nickname: '셋째' });
  await boardReady(host.page);
  return { ...host, roomId, bodies };
}
async function openBoard(page) {
  await boardReady(page);
  await page.locator('[data-act="openBoard"]').click();
  await cardsShown(page);
}
/** Reload, or a new tab: the party screen offers to go back into the room. */
async function resume(page) {
  await page.locator('section button.btn--primary').first().click();
  await page.waitForSelector(SWITCH, { state: 'attached' });
  await boardReady(page);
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

test('1: tapping on, off, on in the waiting room sends nothing', async () => {
  const { ctx, page, roomId, bodies, errors } = await hostInWaitingRoom();
  for (let i = 0; i < 3; i++) await page.locator(SWITCH).click();
  assert.equal(await checked(page), 'true');
  await sleep(4000); // longer than one poll
  assert.deepEqual(bodies, []);
  assert.equal((await roomState(roomId)).closeFriends, false);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('2: on, off, open, and a held switch-on arriving late: the guest gets no friend-mode card', async () => {
  const { ctx, page, roomId, errors } = await hostInWaitingRoom();
  const held = [];
  await page.route(isUpdate, (route) => {
    const body = route.request().postDataJSON();
    if (body.closeFriends === true && !body.opened) held.push(route);
    else route.continue();
  });
  await page.locator(SWITCH).click();
  await page.locator(SWITCH).click();
  await openBoard(page);
  assert.ok(await until(async () => (await roomState(roomId)).openedAt != null, 8000), 'precondition: opening delivered');
  for (const route of held) await route.continue();
  await sleep(500);
  const guest = await guestBoard(roomId, { follows: true });
  assert.equal(await villains(guest.page), 0, 'guest board');
  assert.deepEqual([...errors, ...guest.errors], []);
  await guest.ctx.close();
  await ctx.close();
});

test('3: opened with friend mode on, back in the waiting room the switch is locked and opening again sends the same value', async () => {
  const { ctx, page, roomId, bodies, errors } = await hostInWaitingRoom();
  await page.locator(SWITCH).click();
  await openBoard(page);
  assert.ok(await until(async () => (await roomState(roomId)).openedAt != null, 8000), 'precondition: opening delivered');
  await page.goBack();
  await page.locator(SWITCH).waitFor({ state: 'visible' });
  assert.equal(await page.locator(SWITCH).isDisabled(), true, 'the switch can still be tapped');
  assert.equal(await checked(page), 'true');
  assert.ok((await page.locator(SWITCH).innerText()).includes(KO.party.closeFriendsLocked), 'no locked sentence');
  await page.locator(SWITCH).click({ force: true });
  assert.equal(await checked(page), 'true');
  const sent = bodies.length;
  await openBoard(page);
  assert.ok(await until(() => bodies.length > sent, 8000), 'precondition: opening sent again');
  assert.deepEqual(bodies.map((b) => [b.closeFriends, b.opened]), bodies.map(() => [true, true]));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('4: on, then every request lost, off, open: nobody gets the friend-mode card', async () => {
  const { ctx, page, roomId, errors } = await hostInWaitingRoom();
  await page.locator(SWITCH).click();
  await sleep(1000);
  await page.route(isUpdate, (route) => route.abort());
  await page.locator(SWITCH).click();
  await openBoard(page);
  assert.equal(await villains(page), 0, 'host board');
  assert.equal((await roomState(roomId)).closeFriends, false, 'the server heard of the switch-on before the opening');
  const guest = await guestBoard(roomId, { follows: false });
  assert.equal(await villains(guest.page), 0, 'guest board');
  assert.deepEqual([...errors, ...guest.errors], []);
  await guest.ctx.close();
  await ctx.close();
});

test('5: a fresh load of a room the server has as on but not opened shows the switch off', async () => {
  const { ctx, page, roomId, errors } = await hostInWaitingRoom();
  await api('update', { roomId, closeFriends: true });
  await page.reload();
  await resume(page);
  await sleep(500);
  assert.equal(await checked(page), 'false');
  assert.equal(await page.locator(SWITCH).isDisabled(), false);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('6: in two duplicated tabs, opening in one locks the other even when the server never hears of it', async () => {
  const { ctx, page, roomId, bodies, errors } = await hostInWaitingRoom();
  const [other] = await Promise.all([ctx.waitForEvent('page'), page.evaluate(() => { window.open(location.href); })]);
  other.on('pageerror', (e) => errors.push(e.message));
  await resume(other);
  await page.bringToFront();
  await page.route(isUpdate, (route) => route.abort());
  await page.locator(SWITCH).click();
  await openBoard(page);
  assert.equal((await roomState(roomId)).openedAt ?? null, null, 'precondition: only the other tab can tell');
  await other.bringToFront();
  assert.ok(await until(() => other.locator(SWITCH).isDisabled(), 8000), 'the other tab is not locked');
  assert.equal(await checked(other), 'true');
  const sent = bodies.length;
  await openBoard(other);
  assert.ok(await until(() => bodies.length > sent, 8000), 'precondition: the other tab sent its opening');
  assert.equal(bodies.at(-1).closeFriends, true);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('7 (control): friend mode delivered with the opening shows the card to host and guest', async () => {
  const { ctx, page, roomId, errors } = await hostInWaitingRoom();
  await page.locator(SWITCH).click();
  await openBoard(page);
  assert.ok(await villains(page) > 0, 'host board');
  assert.ok(await until(async () => (await roomState(roomId)).openedAt != null, 8000), 'precondition: opening delivered');
  const guest = await guestBoard(roomId, { follows: true });
  assert.ok(await villains(guest.page) > 0, 'guest board');
  assert.deepEqual([...errors, ...guest.errors], []);
  await guest.ctx.close();
  await ctx.close();
});

test('join form: the friend-mode notice needs an opened room', async () => {
  const { probeVerdict } = await import('./join.js');
  assert.equal(probeVerdict({ closeFriends: true }).spicy, false);
  assert.equal(probeVerdict({ closeFriends: true, openedAt: null }).spicy, false);
  assert.equal(probeVerdict({ closeFriends: true, openedAt: 1 }).spicy, true);
});
