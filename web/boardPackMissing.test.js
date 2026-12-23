/**
 * A failed card pack must not open (or remember) an empty board; a retry must draw the cards.
 * Observes: real web/join.js and web/app.js in Chromium against the mock room API.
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

let server, base, browser, packDown = true, held = null; // held: card requests left unanswered
before(async () => {
  server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    if (held && url.pathname.includes('chemistry')) await new Promise((release) => held.push(release));
    if (packDown && url.pathname.includes('chemistry')) { res.writeHead(500).end(); return; }
    if (await handleMockApi(req, res, url)) return;
    const file = normalize(join(ROOT, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname)));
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
const newPage = async () => {
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: 'block' });
  const page = await context.newPage();
  await page.addInitScript(() => { for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1'); localStorage.setItem('lumi:lang', 'ko'); });
  return page;
};
const retry = (page) => page.getByRole('button', { name: '다시 시도' });
const savedRecords = (page) => page.evaluate(() => Object.entries(localStorage).filter(([k, v]) => /history/i.test(k) && v.length > 2).length);
const cards = (page) => page.locator('.board-card');

test('guest: failed pack shows a retry, saves no record, and the retry draws the board', async () => {
  packDown = true;
  const room = await api('create', { country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '하나', kind: 'party' });
  await api('join', { roomId: room.roomId, birth: '1992-03-04', nickname: '두리' });
  const page = await newPage();
  await page.goto(`${base}/public/join.html?room=${room.roomId}`);
  await page.locator('[data-role="birth"]').fill('19930405');
  await page.locator('[data-act="join"]').click();
  await page.locator('[data-act="openBoard"]').click();
  await retry(page).waitFor({ state: 'visible', timeout: 15000 });
  assert.equal(await cards(page).count(), 0);
  assert.equal(await savedRecords(page), 0);
  packDown = false;
  await retry(page).click();
  await cards(page).first().waitFor({ state: 'attached', timeout: 15000 });
  assert.equal(await retry(page).count(), 0);
});

test('guest: a card file that never answers ends in a retry, and the retry draws one board', async () => {
  packDown = false;
  held = [];
  const room = await api('create', { country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '하나', kind: 'party' });
  await api('join', { roomId: room.roomId, birth: '1992-03-04', nickname: '두리' });
  const page = await newPage();
  await page.goto(`${base}/public/join.html?room=${room.roomId}`);
  await page.locator('[data-role="birth"]').fill('19930405');
  await page.locator('[data-act="join"]').click();
  await page.locator('[data-act="openBoard"]').click();
  await retry(page).waitFor({ state: 'visible', timeout: 15000 });
  assert.equal(await cards(page).count(), 0);
  const waiting = held;
  held = null;
  waiting.forEach((release) => release());
  await retry(page).click();
  await cards(page).first().waitFor({ state: 'attached', timeout: 15000 });
  assert.equal(await retry(page).count(), 0);
});

test('host: failed pack shows a retry and the retry draws the board', async () => {
  packDown = true;
  const page = await newPage();
  await page.addInitScript(() => { localStorage.setItem('lumi:selfBirth', '1990-05-17'); localStorage.setItem('lumi:selfName', '하나'); localStorage.setItem('lumi:selfGender', 'female'); });
  await page.goto(`${base}/public/index.html#/party`);
  const created = page.waitForResponse((r) => r.url().includes('action=create'));
  await page.locator('[data-act="create"]').click();
  const room = await (await created).json();
  await api('join', { roomId: room.roomId, birth: '1992-03-04', nickname: '두리' });
  await page.locator('[data-act="openBoard"][aria-disabled="false"]').click({ timeout: 15000 });
  await retry(page).waitFor({ state: 'visible', timeout: 15000 });
  assert.equal(await cards(page).count(), 0);
  assert.equal(await savedRecords(page), 0);
  packDown = false;
  await retry(page).click();
  await cards(page).first().waitFor({ state: 'attached', timeout: 15000 });
  assert.notEqual(await page.evaluate(() => document.activeElement.tagName), 'BODY', 'focus stays on the board screen');
});

test('guest: retry still works after Back left the board address', async () => {
  packDown = true;
  const room = await api('create', { country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '하나', kind: 'party' });
  await api('join', { roomId: room.roomId, birth: '1992-03-04', nickname: '두리' });
  const page = await newPage();
  await page.goto(`${base}/public/join.html?room=${room.roomId}`);
  await page.locator('[data-role="birth"]').fill('19930405');
  await page.locator('[data-act="join"]').click();
  await page.locator('[data-act="openBoard"]').click();
  await retry(page).waitFor({ state: 'visible', timeout: 15000 });
  await page.goBack();
  packDown = false;
  if (await retry(page).isVisible()) await retry(page).click();
  else await page.locator('[data-act="openBoard"]').click();
  await cards(page).first().waitFor({ state: 'attached', timeout: 15000 });
  await page.context().close();
});
