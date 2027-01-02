/**
 * The host opens the board on a slow or failing network: the board must not wait for the server,
 * the "opened" flag is sent again after a failure, and leaving the screen stops that.
 * Observes: public/index.html + web/app.js in Chromium against the mock room API.
 * Does not observe: the real api/room.php, real phones, the guest page (web/guestFollow.test.js).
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
const openedAt = async (roomId) => (await (await fetch(`${base}/api/room.php?action=get&roomId=${roomId}`)).json()).openedAt;
const isUpdate = (url) => url.searchParams.get('action') === 'update';
const isDiscovery = (url) => url.pathname.endsWith('/discovery.json');
const KO = JSON.parse(await readFile(join(ROOT, 'i18n', 'ko.json'), 'utf8'));
const COPY = { saveTitle: KO.board.savePeopleTitle, groupEntry: KO.v2grouptalk.entry };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (check, ms) => {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) if (await check()) return true;
  return false;
};

/** A host in the waiting room of a three-person party. */
async function hostRoom({ play } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  // `play: false` = the group talk's board: group play takes its place when v2Play is on.
  if (play === false) await ctx.addInitScript(() => localStorage.setItem('lumi:flagOverrides', JSON.stringify({ v2Play: false })));
  await ctx.addInitScript(() => {
    for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1');
    localStorage.setItem('lumi:lang', 'ko');
    localStorage.setItem('lumi:selfBirth', '1990-01-01'); localStorage.setItem('lumi:selfName', '호스트'); localStorage.setItem('lumi:selfGender', 'male');
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/public/index.html#/party`);
  await page.locator('[data-act="create"]').click();
  await page.waitForSelector('[data-act="toggleSpicy"]', { state: 'attached' });
  const { roomId } = await page.evaluate(() => JSON.parse(sessionStorage.getItem('lumi:activeParty')));
  await api('join', { roomId, birth: '1995-03-15', nickname: '둘째' });
  await api('join', { roomId, birth: '1990-08-21', nickname: '셋째' });
  await page.waitForFunction(() => { const b = document.querySelector('[data-act="openBoard"]'); return b && !b.disabled; }, null, { timeout: 15000 });
  return { ctx, page, roomId, errors };
}
const boardShown = (page) => page.waitForSelector('[data-kind]', { state: 'attached', timeout: 8000 });

test('the board is on screen while the flag request is still unanswered', async () => {
  const { ctx, page, errors } = await hostRoom();
  let release;
  const held = new Promise((r) => { release = r; });
  await page.route(isUpdate, async (route) => { await held; await route.continue(); });
  await page.locator('[data-act="openBoard"]').click();
  await boardShown(page);
  release();
  assert.deepEqual(errors, []);
  await ctx.close();
});

for (const [name, fail] of [
  ['a cut connection', (route) => route.abort()],
  ['a server error', (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"db_error"}' })],
]) {
  test(`after ${name} the opened flag is sent again`, async () => {
    const { ctx, page, roomId, errors } = await hostRoom();
    let calls = 0;
    await page.route(isUpdate, (route) => (++calls === 1 ? fail(route) : route.continue()));
    await page.locator('[data-act="openBoard"]').click();
    await boardShown(page);
    assert.ok(await until(async () => (await openedAt(roomId)) != null, 8000), 'the room was never marked as opened');
    await sleep(500);
    assert.equal(calls, 2, 'one repeat, and none after it succeeds');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

test('when every repeat fails the host is told, and a tap sends the flag again', async () => {
  const { ctx, page, roomId, errors } = await hostRoom();
  let calls = 0, cut = true;
  await page.route(isUpdate, (route) => { calls++; return cut ? route.abort() : route.continue(); });
  await page.locator('[data-act="openBoard"]').click();
  await boardShown(page);
  const note = page.getByRole('status').filter({ hasText: KO.error.generic });
  await note.waitFor({ timeout: 25000 }); // repeats after about 2, 5 and 10 s
  assert.equal(calls, 4);
  cut = false;
  await note.getByRole('button', { name: KO.offline.retry }).click();
  assert.ok(await until(async () => (await openedAt(roomId)) != null, 8000), 'the room was never marked as opened');
  await note.waitFor({ state: 'hidden' });
  assert.equal(calls, 5);
  assert.deepEqual(errors, []);
  await ctx.close();
});

for (const [error, after] of [['room_not_found', 'first send'], ['room_expired', 'repeat']]) {
  test(`${error} on the ${after}: the host is told the room is gone, the board stays`, async () => {
    const { ctx, page, errors } = await hostRoom();
    let calls = 0;
    await page.route(isUpdate, (route) => {
      if (++calls === 1 && after === 'repeat') return route.abort();
      return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error }) });
    });
    await page.locator('[data-act="openBoard"]').click();
    await boardShown(page);
    const note = page.getByRole('status').filter({ hasText: KO.v2room.gone });
    await note.waitFor({ timeout: 8000 });
    assert.ok(await page.evaluate((text) => {
      const line = [...document.querySelectorAll('[role="status"]')].find((n) => n.textContent === text);
      return !!(line.compareDocumentPosition(document.querySelector('[data-kind]')) & Node.DOCUMENT_POSITION_FOLLOWING);
    }, KO.v2room.gone), 'the line is above the board');
    assert.equal(await page.getByRole('button', { name: KO.offline.retry }).count(), 0);
    await sleep(2500);
    assert.equal(calls, after === 'repeat' ? 2 : 1, 'no further send');
    assert.equal(await page.locator('[data-kind]').count() > 0, true, 'the board is still there');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

test('leaving the board stops the repeats', async () => {
  const { ctx, page, errors } = await hostRoom();
  let calls = 0;
  await page.route(isUpdate, (route) => { calls++; return route.abort(); });
  await page.locator('[data-act="openBoard"]').click();
  await boardShown(page);
  assert.ok(await until(() => calls === 1, 5000), 'no flag request');
  await page.goBack();
  await page.waitForSelector('[data-act="openBoard"]', { state: 'visible' });
  await sleep(3500); // the first repeat is due after about 2 s
  assert.equal(calls, 1);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('phone Back closes the group talk and keeps the board; the next Back leaves it', async () => {
  const { ctx, page, errors } = await hostRoom({ play: false });
  await page.locator('[data-act="openBoard"]').click();
  await boardShown(page);
  const entry = page.locator('button', { hasText: COPY.groupEntry });
  await entry.waitFor({ state: 'attached', timeout: 5000 });
  const talk = page.locator('.v2-group-talk');
  const open = async () => { await entry.evaluate((b) => b.click()); await talk.waitFor({ state: 'attached' }); };
  await open();
  await page.goBack();
  await talk.waitFor({ state: 'detached' });
  assert.equal(await page.locator('[data-kind]').count() > 0, true, 'the board is still there');
  await open(); // closing with the talk's own button must not leave an extra Back behind
  await page.locator('[data-group-action="back"]').evaluate((b) => b.click());
  await talk.waitFor({ state: 'detached' });
  await sleep(300);
  await page.goBack();
  await page.waitForSelector('[data-act="openBoard"]', { state: 'visible' });
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a slow discovery file: the board is shown first and the block arrives in its place', async () => {
  const { ctx, page, errors } = await hostRoom({ play: false });
  let release;
  const held = new Promise((r) => { release = r; });
  await page.route(isDiscovery, async (route) => { await held; await route.continue(); });
  await page.locator('[data-act="openBoard"]').click();
  await boardShown(page);
  // Attached, not visible: the card queue keeps everything under the board hidden until it is worked through.
  const entry = page.locator('button', { hasText: COPY.groupEntry });
  await entry.waitFor({ state: 'attached', timeout: 5000 }); // group games do not wait for the file
  assert.equal(await page.locator('.tomorrow-note').count(), 0);
  release();
  await page.waitForSelector('.tomorrow-note', { state: 'attached' });
  assert.ok(await page.evaluate((copy) => {
    const note = document.querySelector('.tomorrow-note');
    const save = [...document.querySelectorAll('h2')].find((h) => h.textContent === copy.saveTitle);
    const group = [...document.querySelectorAll('button')].find((b) => b.textContent === copy.groupEntry);
    const after = Node.DOCUMENT_POSITION_FOLLOWING;
    return !!(save.compareDocumentPosition(note) & after) && !!(note.compareDocumentPosition(group) & after);
  }, COPY), 'order: save people, tomorrow, group games');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('leaving before the room is created or read: no polling off screen, Resume is offered', async () => {
  const { ctx, page, errors } = await hostRoom();
  await page.evaluate(() => sessionStorage.removeItem('lumi:activeParty'));
  await page.goto(`${base}/public/index.html#/`);
  await page.reload();
  let polls = 0;
  page.on('request', (r) => { if (r.url().includes('action=get')) polls++; });
  const byAction = (name) => (url) => url.searchParams.get('action') === name;
  const leaveWhileHeld = async (action, button) => {
    let release, seen;
    const held = new Promise((r) => { release = r; });
    const asked = new Promise((r) => { seen = r; });
    await page.route(byAction(action), async (route) => { seen(); await held; await route.continue(); });
    await button.click();
    await asked;
    await page.evaluate(() => { location.hash = '#/'; });
    await sleep(200);
    const done = page.waitForResponse((r) => r.url().includes(`action=${action}`));
    release();
    await done;
    const before = polls;
    await sleep(3500);
    assert.equal(polls, before, `${action}: the room is not polled after leaving`);
    await page.unroute(byAction(action));
    await page.evaluate(() => { location.hash = '#/party'; });
  };
  await page.evaluate(() => { location.hash = '#/party'; });
  await leaveWhileHeld('create', page.locator('[data-act="create"]'));
  const resume = page.getByRole('button', { name: KO.party.resume });
  await resume.waitFor({ timeout: 5000 });
  await leaveWhileHeld('get', resume);
  await resume.waitFor({ timeout: 5000 });
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a card file that never answers: a loading line, then retry, then the board', async () => {
  const { ctx, page, errors } = await hostRoom();
  let release;
  const held = new Promise((r) => { release = r; });
  await page.route('**/chemistry.json', async (route) => { await held; await route.continue().catch(() => {}); });
  await page.locator('[data-act="openBoard"]').click();
  await page.getByRole('status').filter({ hasText: KO.common.loading }).waitFor({ timeout: 3000 });
  const retry = page.getByRole('button', { name: KO.common.retry });
  await retry.waitFor({ timeout: 12000 });
  release();
  await retry.click();
  await boardShown(page);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('before the first room check the waiting room says it is loading, not "nobody is here"', async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => {
    for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1');
    localStorage.setItem('lumi:lang', 'ko');
    localStorage.setItem('lumi:selfBirth', '1990-01-01'); localStorage.setItem('lumi:selfName', '호스트'); localStorage.setItem('lumi:selfGender', 'male');
  });
  const page = await ctx.newPage();
  let release;
  const held = new Promise((r) => { release = r; });
  await page.route((url) => url.searchParams.get('action') === 'get', async (route) => { await held; await route.continue(); });
  await page.goto(`${base}/public/index.html#/party`);
  await page.locator('[data-act="create"]').click();
  const open = page.locator('[data-act="openBoard"]');
  await open.waitFor();
  const count = page.locator('[data-role="rosterCount"]');
  const need = page.locator('[data-role="needTwo"]');
  assert.equal(await count.textContent(), KO.common.loading);
  assert.equal(await need.isHidden(), true);
  assert.equal(await open.getAttribute('aria-disabled'), 'true');
  await open.evaluate((b) => b.click()); // inert, and no "need two" before anything was read
  assert.equal(await need.isHidden(), true);
  release();
  await need.waitFor({ state: 'visible' });
  assert.equal(await count.textContent(), KO.party.rosterCount.replace('{count}', '1'));
  await ctx.close();
});

test('the waiting room back arrow leaves the room, and a new meetup is offered without a reload', async () => {
  const { ctx, page, errors } = await hostRoom();
  await page.locator('[data-act="openBoard"]').click();
  await boardShown(page);
  await page.evaluate(() => { location.hash = '#/party'; }); // the board's own back arrow
  await page.locator('[data-act="back"]').click();
  await page.waitForFunction(() => location.hash === '#/' || location.hash === '');
  await page.evaluate(() => { location.hash = '#/party'; });
  await page.waitForSelector('[data-act="toggleSpicy"]', { state: 'detached' });
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a saved partner on the board stays a partner', async () => {
  const { ctx, page, errors } = await hostRoom();
  await page.evaluate(() => localStorage.setItem('lumi:people', JSON.stringify([{ id: 'p1', nickname: '둘째', birth: '1995-03-15', relation: 'partner' }])));
  await page.locator('[data-act="openBoard"]').click();
  await boardShown(page);
  const row = (name) => page.locator('.save-person-row', { hasText: name });
  await row('둘째').waitFor({ state: 'attached' }); // the save section is folded on first view
  assert.equal(await row('둘째').locator('select').inputValue(), 'partner');
  assert.equal(await row('셋째').locator('select').inputValue(), 'friend');
  await row('둘째').locator('button').dispatchEvent('click');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('lumi:people'))[0].relation), 'partner');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the host is told when the card image was saved', async () => {
  const { ctx, page, errors } = await hostRoom();
  await page.locator('[data-act="openBoard"]').click();
  await boardShown(page);
  await page.locator('button', { hasText: KO.board.shareAll }).dispatchEvent('click'); // below the folded entry choices
  const download = page.locator('.share-card button.btn--ghost');
  const saved = page.waitForEvent('download');
  await download.click();
  await saved;
  await page.getByText(KO.feedback.imageDownloaded).waitFor();
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a resumed meetup shows the room without the old title above it', async () => {
  const { ctx, page, errors } = await hostRoom();
  await page.reload();
  await page.evaluate(() => { location.hash = '#/party'; });
  await page.getByRole('button', { name: KO.party.resume }).click();
  await page.locator('[data-act="shareInvite"]').waitFor();
  assert.equal(await page.getByRole('heading', { name: KO.party.title, exact: true }).isVisible(), false);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a past meetup compares my own pair with a saved person, and skips a name that means two people', async () => {
  const { ctx, page, errors } = await hostRoom();
  await page.evaluate(async () => {
    const people = await import('/web/savedPeople.js');
    const history = await import('/web/history.js');
    people.savePerson({ nickname: '둘째', birth: '1995-03-15' });
    const snap = (roomId, members) => history.saveHistory({ roomId, date: '2026-01-01', memberNicknames: members, topPairs: [{ a: '호스트', b: '둘째', score: 70, band: 'good' }], closeFriends: false });
    snap('mine', ['호스트', '둘째']);
    snap('twice', ['호스트', '호스트', '둘째']);
  });
  await page.evaluate(() => { location.hash = '#/history/mine'; });
  await page.locator('[data-role="replay"]').filter({ hasText: '호스트 · 둘째' }).waitFor({ timeout: 8000 });
  await page.evaluate(() => { location.hash = '#/history/twice'; });
  await page.getByText(KO.history.replayEmpty).waitFor({ timeout: 8000 });
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the host reloads the board: card order and opened cards are still there in the same tab', async () => {
  const { ctx, page } = await hostRoom({ play: false });
  try {
    await page.locator('[data-act="openBoard"]').click();
    const options = page.locator('[data-group-order]');
    await options.first().waitFor();
    for (const option of (await options.all()).reverse()) await option.click();
    const order = () => page.locator('[data-group-order]').evaluateAll((all) => all.map((b) => b.textContent));
    const chosen = await order();
    await page.locator('.entry-group__start').click();
    const back = page.locator('.board-queue__back:not([data-opened])').first();
    if (await back.count()) await back.click(); else await page.locator('.board-queue__open').first().click();
    const shown = () => page.locator('.board-queue__item:not([hidden])').allTextContents();
    await page.waitForFunction(() => document.querySelector('.board-queue__item:not([hidden])'));
    const before = await shown();
    assert.equal(before.length, 1, 'one card opened');

    await page.reload();
    await page.waitForFunction(() => document.querySelector('.board-queue__item:not([hidden])'), null, { timeout: 15000 });
    assert.deepEqual(await shown(), before, 'the opened card is still open');
    assert.equal(await page.locator('.entry-group').isHidden(), true, 'no second "start"');
    assert.deepEqual(await order(), chosen, 'the chosen card order is kept');
    const keys = await page.evaluate(() => Object.keys(sessionStorage).filter((k) => k.startsWith('lumi:board:')));
    assert.equal(keys.length, 1, 'kept for this tab, under the prefix "delete my data" clears');

    await page.evaluate((key) => sessionStorage.setItem(key, '{broken'), keys[0]);
    await page.reload();
    await page.locator('.entry-group__start').waitFor();
    assert.equal(await page.locator('.board-queue__item:not([hidden])').count(), 0, 'unreadable state = start over, as before');
  } finally { await ctx.close(); }
});
