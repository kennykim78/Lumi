/**
 * Pass-the-phone: "done" waits while a person is still being sent.
 * Observes: public/join.html + web/join.js + web/screens/join-form.js in Chromium against the mock room API.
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
const DONE = '[data-act="pass-done"]';
const modesOff = (page) => page.$$eval('[data-act="mode"]', (all) => all.map((b) => b.disabled));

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

/** Opens a group room's link in pass mode, fills one person and submits; the `join` request stays held. */
async function submitHeld() {
  const r = await fetch(`${base}/api/room.php?action=create`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '가람', kind: 'party' }),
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
  let release;
  const held = new Promise((resolve) => { release = resolve; });
  const joins = [];
  await page.route((url) => url.searchParams.get('action') === 'join', async (route) => { joins.push(1); await (await held)(route); });
  await page.goto(`${base}/public/join.html?room=${room.roomId}`);
  await page.click('[data-mode="pass"]');
  await page.fill('[data-role="birth"]', '19920304');
  await page.fill('[data-role="nick"]', '두리');
  const sent = page.waitForRequest((q) => q.url().includes('action=join'));
  await page.click('[data-act="join"]');
  await sent;
  return { ctx, page, errors, joins, answer: release };
}

test('"done" is off while the last person is being sent, then keeps that person in the waiting room', async () => {
  const { ctx, page, errors, joins, answer } = await submitHeld();
  assert.equal(await page.locator(DONE).isDisabled(), true, '"done" must be off while the request is open');
  assert.deepEqual(await modesOff(page), [true, true], 'the mode switch must be off while the request is open');
  answer((route) => route.continue());
  await page.waitForFunction(() => document.querySelector('[data-role="nick"]')?.value === ''
    && document.querySelector('[data-act="pass-done"]')?.disabled === false);
  assert.deepEqual(await modesOff(page), [false, false]);
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-role')), 'birth', 'focus is on the next person\'s birth field');
  assert.equal(joins.length, 1, 'one request');
  await page.click(DONE);
  const roster = page.locator('[data-role="roster"]', { hasText: '두리' });
  await roster.waitFor();
  await page.waitForTimeout(8000); // several polls
  assert.equal(await roster.count(), 1, 'the waiting room stays');
  assert.equal(await page.locator('[data-role="birth"]').count(), 0, 'no form came back');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('"done" with a too-young last person goes to the waiting room without sending them', async () => {
  const { ctx, page, errors, joins, answer } = await submitHeld();
  answer((route) => route.continue());
  await page.waitForFunction(() => document.querySelector('[data-role="nick"]')?.value === ''
    && document.querySelector('[data-act="pass-done"]')?.disabled === false);
  await page.fill('[data-role="birth"]', `${new Date().getFullYear() - 11}0101`);
  await page.fill('[data-role="nick"]', '꼬마');
  assert.equal(await page.locator('[data-act="join"]').isDisabled(), true, 'the send button is off');
  await page.click(DONE);
  await page.locator('[data-role="roster"]').waitFor();
  assert.equal(joins.length, 1, 'the young person is not sent');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a full room: the second "done" goes to the waiting room without sending again', async () => {
  const { ctx, page, errors, joins, answer } = await submitHeld();
  answer((route) => route.fulfill({ status: 409, contentType: 'application/json', body: '{"error":"room_full"}' }));
  await page.locator('[data-role="note"]').waitFor();
  await page.click(DONE);
  await page.locator('[data-role="roster"]').waitFor();
  assert.equal(joins.length, 1, 'one request');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('after "done" a reload comes back to the room, also from the board, and sends nobody again', async () => {
  const { ctx, page, errors, joins, answer } = await submitHeld();
  answer((route) => route.continue());
  await page.waitForFunction(() => document.querySelector('[data-role="nick"]')?.value === ''
    && document.querySelector('[data-act="pass-done"]')?.disabled === false);
  await page.click(DONE);
  await page.locator('[data-role="roster"]').waitFor();
  await page.reload();
  await page.locator('[data-role="roster"]', { hasText: '두리' }).waitFor();
  assert.equal(await page.locator('[data-role="birth"]').count(), 0, 'waiting room, no form');
  const roomId = new URL(page.url()).searchParams.get('room');
  await fetch(`${base}/api/room.php?action=update`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ roomId, closeFriends: false, opened: true }) });
  await page.waitForURL(/#board$/, { timeout: 15000 }); // the guest follows the host onto the board
  await page.reload();
  await page.locator('[data-kind]').first().waitFor({ state: 'attached' });
  assert.equal(await page.locator('[data-role="birth"]').count(), 0, 'board, no form');
  assert.equal(joins.length, 1, 'one request');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a group room with no seat left says so before anyone types; one seat left says nothing', async () => {
  const post = (action, body) => fetch(`${base}/api/room.php?action=${action}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
  const room = await (await post('create', { country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '가람', kind: 'party' })).json();
  const seat = (n) => post('join', { roomId: room.roomId, birth: `1991-01-${String(n).padStart(2, '0')}`, nickname: `친구${n}` });
  for (let n = 1; n <= 10; n++) await seat(n);
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(10000);
  await page.addInitScript(() => {
    for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1');
    localStorage.setItem('lumi:lang', 'ko');
  });
  const note = page.locator('[data-role="note"]');
  await page.goto(`${base}/public/join.html?room=${room.roomId}`);
  await page.locator('[data-role="birth"]').waitFor();
  assert.equal(await note.isVisible(), false, 'one seat left');
  await seat(11);
  await page.reload();
  await note.waitFor();
  assert.match(await note.textContent(), /가득/);
  await page.fill('[data-role="birth"]', '19920304');
  assert.equal(await note.isVisible(), true, 'typing does not hide the way out');
  await ctx.close();
});

test('a room code pasted with spaces is sent as its digits', async () => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(10000);
  await page.addInitScript(() => {
    for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1');
    localStorage.setItem('lumi:lang', 'ko');
  });
  const asked = [];
  page.on('request', (q) => { if (/action=(resolve|join)/.test(q.url())) asked.push(q.url() + ' ' + (q.postData() || '')); });
  await page.goto(`${base}/public/join.html`);
  await page.fill('[data-role="code"]', '482 619');
  await page.fill('[data-role="birth"]', '19920304');
  const sent = page.waitForRequest((q) => /action=(resolve|join)/.test(q.url()));
  await page.click('[data-act="join"]');
  await sent;
  assert.match(asked[0], /482619/);
  await ctx.close();
});

test('a failed send keeps the typed values, shows the message and turns "done" back on', async () => {
  const { ctx, page, errors, joins, answer } = await submitHeld();
  assert.equal(await page.locator(DONE).isDisabled(), true, '"done" must be off while the request is open');
  assert.deepEqual(await modesOff(page), [true, true], 'the mode switch must be off while the request is open');
  answer((route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"db_error"}' }));
  await page.locator('[data-role="note"]').waitFor();
  assert.equal(await page.inputValue('[data-role="nick"]'), '두리');
  assert.equal(await page.inputValue('[data-role="birth"]'), '1992.03.04');
  assert.equal(await page.locator(DONE).isEnabled(), true);
  assert.deepEqual(await modesOff(page), [false, false]);
  assert.equal(joins.length, 1, 'one request');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('"done" with a typed last person sends that person first; a bad date keeps the form', async () => {
  const { ctx, page, errors, joins, answer } = await submitHeld();
  answer((route) => route.continue());
  await page.waitForFunction(() => document.querySelector('[data-role="nick"]')?.value === ''
    && document.querySelector('[data-act="pass-done"]')?.disabled === false);
  await page.fill('[data-role="birth"]', '1993');
  await page.fill('[data-role="nick"]', '세찌');
  await page.click(DONE);
  await page.waitForTimeout(500);
  assert.equal(await page.inputValue('[data-role="nick"]'), '세찌', 'the form stays for a half-typed date');
  assert.equal(joins.length, 1);
  await page.fill('[data-role="birth"]', '19930405');
  await page.click(DONE);
  await page.locator('[data-role="roster"]', { hasText: '세찌' }).waitFor();
  assert.equal(joins.length, 2);
  assert.equal(await page.locator('[data-role="birth"]').count(), 0, 'waiting room, no form');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the form stays locked until the next person\'s form is drawn', async () => {
  const { ctx, page, errors, answer } = await submitHeld();
  let release;
  const held = new Promise((resolve) => { release = resolve; });
  await page.route((url) => url.searchParams.get('action') === 'get', async (route) => { await held; await route.continue(); });
  const read = page.waitForRequest((q) => q.url().includes('action=get'));
  answer((route) => route.continue());
  await read;
  assert.equal(await page.locator(DONE).isDisabled(), true);
  assert.equal(await page.locator('[data-act="join"]').isDisabled(), true);
  assert.deepEqual(await modesOff(page), [true, true]);
  release();
  await page.getByText('(3번째 사람)').waitFor();
  assert.equal(await page.inputValue('[data-role="nick"]'), '');
  assert.equal(await page.locator(DONE).isEnabled(), true);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the next person number follows how many the room holds', async () => {
  const post = (action, body) => fetch(`${base}/api/room.php?action=${action}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
  const room = await (await post('create', { country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '가람', kind: 'party' })).json();
  await post('join', { roomId: room.roomId, birth: '1991-01-02', nickname: '나리' });
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(10000);
  await page.addInitScript(() => {
    for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1');
    localStorage.setItem('lumi:lang', 'ko');
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/public/join.html?room=${room.roomId}`);
  await page.click('[data-mode="pass"]');
  await page.getByText('(3번째 사람)').waitFor(); // two are already in the room
  const send = async () => {
    await page.fill('[data-role="birth"]', '19920304');
    await page.fill('[data-role="nick"]', '두리');
    await page.click('[data-act="join"]');
    await page.waitForFunction(() => document.querySelector('[data-role="nick"]')?.value === ''
      && document.querySelector('[data-act="pass-done"]')?.disabled === false);
  };
  await send();
  await page.getByText('(4번째 사람)').waitFor();
  await send(); // the same person again adds nobody
  await page.getByText('(4번째 사람)').waitFor();
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('switching the join mode keeps focus on the chosen button, both ways', async () => {
  const { ctx, page, errors, answer } = await submitHeld();
  answer((route) => route.continue());
  await page.waitForFunction(() => document.querySelector('[data-mode="code"]')?.disabled === false);
  const focused = () => page.evaluate(() => document.activeElement?.getAttribute('data-mode'));
  for (const mode of ['code', 'pass']) {
    await page.locator(`[data-mode="${mode}"]`).press('Enter');
    assert.equal(await focused(), mode);
  }
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('switching the join mode keeps the typed birthday and nickname', async () => {
  const { ctx, page, errors, answer } = await submitHeld();
  answer((route) => route.continue());
  await page.waitForFunction(() => document.querySelector('[data-mode="code"]')?.disabled === false);
  await page.locator('[data-role="birth"]').fill('19930405');
  await page.locator('[data-role="nick"]').fill('두리');
  for (const mode of ['code', 'pass']) {
    await page.locator(`[data-mode="${mode}"]`).click();
    assert.equal((await page.locator('[data-role="birth"]').inputValue()).replace(/\D/g, ''), '19930405');
    assert.equal(await page.locator('[data-role="nick"]').inputValue(), '두리');
    assert.equal(await page.locator('[data-act="join"]').isDisabled(), false);
  }
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a two-person room that is full or gone keeps focus on the message, not on <body>', async () => {
  for (const [status, error, state] of [[409, 'room_full', 'full'], [404, 'room_not_found', 'gone']]) {
    const made = await fetch(`${base}/api/room.php?action=create`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '가람', kind: 'pair', pair: true, day: new Date().toLocaleDateString('sv') }),
    });
    const room = await made.json();
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } });
    const page = await ctx.newPage();
    page.setDefaultTimeout(10000);
    await page.addInitScript(() => {
      for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1');
      localStorage.setItem('lumi:lang', 'ko');
    });
    await page.route((url) => url.searchParams.get('action') === 'join', (route) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ error }) }));
    await page.goto(`${base}/public/join.html?room=${room.roomId}`);
    await page.locator('input[inputmode="numeric"]').first().fill('19920304');
    await page.locator('.v2-room__cta, [data-act="join"], button.btn--primary').first().press('Enter');
    await page.locator(`[data-room-state="${state}"]`).waitFor();
    assert.equal(await page.evaluate(() => document.activeElement?.className), 'v2-room__gone-line', state);
    await ctx.close();
  }
});
