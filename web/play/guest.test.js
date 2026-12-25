/* The guest path from the party room (frame 167) into the balloon on several phones.
 * Observes: app (host) and join.html (guest) in one Chromium on the mock backend, ko, 390 wide, flags set per
 * browser with lumi:flagOverrides. Does not observe: a real play.php, real phones, or vi. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
let chromium = null;
try { chromium = (await import('playwright')).chromium; } catch { /* skipped below */ }
const skip = chromium ? false : 'playwright is not installed';
const ON = { v2Play: true, v2PlayInvite: true };

const freePort = () => new Promise((resolve, reject) => {
  const server = createServer();
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => { const { port } = server.address(); server.close(() => resolve(port)); });
});

async function serve(t, env = {}) {
  const port = await freePort();
  const child = spawn(process.execPath, ['tools/dev-server.mjs', '--port', String(port)],
    { cwd: ROOT, env: { ...process.env, LUMI_MOCK_DETERMINISTIC: '1', ...env }, stdio: 'ignore' });
  t.after(() => child.kill());
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 100; i++) {
    try { await fetch(base); return base; } catch { await new Promise(r => setTimeout(r, 100)); }
  }
  throw new Error('dev server did not start');
}

async function phone(browser, flags, storage = {}, session = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ko-KR', serviceWorkers: 'block' });
  await context.addInitScript(([local, tab]) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    for (const [k, v] of Object.entries(local)) localStorage.setItem(k, v);
    for (const [k, v] of Object.entries(tab)) sessionStorage.setItem(k, v);
  }, [{ 'lumi:lang': 'ko', 'lumi:flagOverrides': JSON.stringify(flags), ...storage }, session]);
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const plays = [], urls = [], logs = [], errors = [];
  page.on('request', request => {
    urls.push(request.url());
    if (new URL(request.url()).pathname === '/api/play.php') plays.push(request.postDataJSON());
  });
  page.on('console', message => logs.push(message.text()));
  page.on('pageerror', error => errors.push(String(error)));
  return { page, plays, urls, logs, errors };
}

const api = async (base, action, body) => (await fetch(`${base}/api/room.php?action=${action}`, {
  method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(body),
})).json();

// The play shell drops a tap that follows another on the same spot within 350 ms.
const tap = async (page, selector, text) => {
  await page.waitForTimeout(360);
  await page.locator(selector, text ? { hasText: text } : {}).first().click();
};

async function hostRoom(t, { flags = ON, env } = {}) {
  const base = await serve(t, env);
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const host = await phone(browser, flags, {
    'lumi:anonId': 'anon_play_host', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-01-01',
    'lumi:selfName': '지우', 'lumi:selfGender': 'male',
  });
  await host.page.goto(`${base}/public/index.html#/party`);
  await host.page.click('[data-act="create"]');
  await host.page.waitForSelector('[data-act="openBoard"]');
  const { roomId } = await host.page.evaluate(() => JSON.parse(sessionStorage.getItem('lumi:activeParty')));
  const join = async (nickname, birth) => (await api(base, 'join', { roomId, nickname, birth })).memberId;
  const guest = async memberId => {
    const p = await phone(browser, flags, { 'lumi:ageConfirmed': '1' }, { [`lumi:room:${roomId}:member`]: memberId });
    await p.page.goto(`${base}/public/join.html?room=${roomId}`);
    await p.page.waitForSelector('[data-role="member"]');
    return p;
  };
  return { base, browser, host, roomId, join, guest };
}

const balloonCard = page => page.locator('.play-root button', { hasText: '풍선 어디까지' });
async function openList(host) {
  await host.page.locator('[data-act="play"]').waitFor({ state: 'visible' });
  await host.page.click('[data-act="play"]');
  await host.page.waitForSelector('.play-root .games');
}
/** List -> balloon -> start page (frame 132) -> start. */
async function startBalloon(host) {
  await openList(host);
  await balloonCard(host.page).waitFor();
  await tap(host.page, '.play-root button', '풍선 어디까지');
  await tap(host.page, '.play-root button', '풍선에 탈게요!');
}
const running = page => page.locator('.play-root .balloon-game .tile').first();
const room = page => page.locator('[data-role="member"]').first();
const inGame = page => page.locator('.play-root').count();
const keys = page => page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('lumi:playKey:')));
const polls = page => page.waitForTimeout(7000);

test('the guest goes in by itself, both play to the results, Back stays out, a new game takes the guest in', { skip, timeout: 240000 }, async t => {
  const s = await hostRoom(t), { host } = s;
  const guest = await s.guest(await s.join('서연', '1995-03-15'));
  await guest.page.waitForTimeout(3000);
  assert.equal(await inGame(guest.page), 0);
  await startBalloon(host);
  await running(guest.page).waitFor();
  const feet = page => page.locator('.play-root .foot button').allTextContents();
  const [key] = await keys(guest.page);
  assert.equal(key, `lumi:playKey:${s.roomId}`);
  const secret = await guest.page.evaluate(k => localStorage.getItem(k), key);
  assert.match(secret, /^[0-9a-f]{32}$/);

  // Three balloons: each phone takes whatever its page offers until both show the results.
  const done = page => page.locator('.play-root button', { hasText: '풍선을 다시 띄울게요!' }).count();
  for (let i = 0; i < 300 && !(await done(host.page) && await done(guest.page)); i++) {
    for (const p of [host.page, guest.page]) {
      if (await done(p)) continue;
      const next = p.locator('.play-root .balloon-game .tile[aria-pressed="false"]:not([disabled]), .play-root .foot .btn:not([disabled])');
      if (await next.count()) await next.first().click({ timeout: 2000 }).catch(() => {});
    }
    await host.page.waitForTimeout(500);
  }
  assert.ok(await done(host.page) && await done(guest.page), 'both phones reach the results');
  // Kenny 12/25: the guest's 144 has the one button; the host's stays as the mock.
  assert.deepEqual(await feet(guest.page), ['풍선을 다시 띄울게요!']);
  assert.equal((await feet(host.page)).length, 2);

  // Frame 144 leads back through 143, 142 and 132 to the room.
  for (let i = 0; i < 6 && await inGame(guest.page); i++) await tap(guest.page, '.play-root .back');
  await room(guest.page).waitFor({ state: 'visible' });
  await polls(guest.page);
  assert.equal(await inGame(guest.page), 0, 'the finished game does not take the guest back');

  await tap(host.page, '.play-root button', '풍선을 다시 띄울게요!');
  await running(guest.page).waitFor();
  await tap(guest.page, '.play-root .back');
  await tap(guest.page, '.play-root .back');
  await room(guest.page).waitFor({ state: 'visible' });
  await polls(guest.page);
  assert.equal(await inGame(guest.page), 0, 'Back from a running game is not undone');

  // The device code: only in the request body.
  assert.ok(guest.plays.every(body => body.key === secret));
  assert.ok(![...guest.urls, ...guest.logs, ...host.logs].some(line => line.includes(secret)));
  assert.deepEqual([...host.errors, ...guest.errors], []);

  // 'Delete my data' in settings removes it.
  await guest.page.goto(`${s.base}/public/index.html#/settings`);
  await guest.page.click('[data-row="delete"]');
  await guest.page.click('.feedback-dialog__confirm');
  await guest.page.waitForFunction(() => !Object.keys(localStorage).some(k => k.startsWith('lumi:playKey:')));
});

test('a guest who is not in the seats stays in the room', { skip, timeout: 90000 }, async t => {
  const s = await hostRoom(t);
  await s.join('서연', '1995-03-15');
  await startBalloon(s.host);
  await running(s.host.page).waitFor();
  const late = await s.guest(await s.join('민호', '1990-08-21'));
  await polls(late.page);
  assert.equal(await inGame(late.page), 0);
  assert.ok(late.plays.length > 1, 'it keeps asking for the next game');
  assert.deepEqual(late.errors, []);
});

test('a server without the play file: one question, no key, no balloon card', { skip, timeout: 90000 }, async t => {
  const s = await hostRoom(t, { env: { LUMI_MOCK_NO_PLAY: '1' } });
  const guest = await s.guest(await s.join('서연', '1995-03-15'));
  await polls(guest.page);
  assert.equal(guest.plays.length, 1);
  assert.deepEqual(await keys(guest.page), []);
  assert.equal(await inGame(guest.page), 0);
  await openList(s.host);
  await s.host.page.waitForTimeout(3000);
  assert.equal(await balloonCard(s.host.page).count(), 0);
  assert.equal(s.host.plays.length, 1);
  assert.deepEqual(await keys(s.host.page), []);
  assert.deepEqual([...s.host.errors, ...guest.errors], []);
});

test('a busy answer (429) does not take the balloon off the host list for good', { skip, timeout: 90000 }, async t => {
  const s = await hostRoom(t), { page } = s.host;
  await s.join('서연', '1995-03-15');
  let busy = true;
  await page.route('**/api/play.php', route => (busy
    ? route.fulfill({ status: 429, contentType: 'application/json', body: '{"error":"rate_limited"}' })
    : route.continue()));
  await openList(s.host);
  await page.waitForTimeout(2000);
  assert.equal(await balloonCard(page).count(), 0);
  busy = false;
  await tap(page, '.play-root .back');
  await openList(s.host);
  await balloonCard(page).waitFor();
});

test('a file that does not load leaves the guest in a working room, without an error', { skip, timeout: 120000 }, async t => {
  const s = await hostRoom(t);
  const memberId = await s.join('서연', '1995-03-15');
  const broken = [];
  for (const file of ['guest.js', 'open.js']) {
    const guest = await s.guest(memberId);
    await guest.page.route(`**/play/${file}`, route => route.abort());
    await guest.page.reload();
    await room(guest.page).waitFor();
    broken.push(guest);
  }
  await startBalloon(s.host);
  await running(s.host.page).waitFor();
  await polls(broken[1].page);
  await s.join('민호', '1990-08-21');
  for (const guest of broken) {
    await guest.page.locator('[data-role="member"]', { hasText: '민호' }).waitFor();
    assert.equal(await inGame(guest.page), 0);
    assert.deepEqual(guest.errors, []);
  }
});

test('flags off: play.php is never asked',{ skip, timeout: 90000 }, async t => {
  for (const flags of [{ v2Play: false }, { v2Play: true, v2PlayInvite: false }]) {
    const s = await hostRoom(t, { flags });
    const guest = await s.guest(await s.join('서연', '1995-03-15'));
    await polls(guest.page);
    assert.equal(guest.plays.length + s.host.plays.length, 0, JSON.stringify(flags));
  }
});
