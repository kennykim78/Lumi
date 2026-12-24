/**
 * Guest waiting room: it must keep polling after the browser restores the page from memory,
 * and an old "#board" address must not open the next room's board at once.
 * Observes: public/join.html + web/join.js in Chromium against the mock room API.
 * Does not observe: a real page restore (pagehide/pageshow are sent by script), real phones.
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const newRoom = () => api('create', { country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '하나', kind: 'party' });

async function guestPage() {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } });
  const page = await ctx.newPage();
  await page.addInitScript(() => { for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1'); localStorage.setItem('lumi:lang', 'ko'); });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return { ctx, page, errors };
}
const joinByForm = async (page) => {
  await page.locator('[data-role="birth"]').fill('19930405');
  await page.locator('[data-act="join"]').click();
};
const rosterHas = (page, name) => page.waitForFunction((n) => document.querySelector('[data-role="roster"]')?.textContent.includes(n), name, { timeout: 10000 });
const transition = (page, type) => page.evaluate((t) => window.dispatchEvent(new PageTransitionEvent(t, { persisted: true })), type);

test('a restored page polls again, every time it was left', async () => {
  const room = await newRoom();
  const { ctx, page, errors } = await guestPage();
  await page.goto(`${base}/public/join.html?room=${room.roomId}`);
  await joinByForm(page);
  await rosterHas(page, '하나');
  for (const [birth, nickname] of [['1992-03-04', '두리'], ['1988-11-23', '세찌']]) {
    await transition(page, 'pagehide');
    await api('join', { roomId: room.roomId, birth, nickname });
    await transition(page, 'pageshow');
    await rosterHas(page, nickname);
  }
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a restored page showing the board stays quiet', async () => {
  const room = await newRoom();
  await api('join', { roomId: room.roomId, birth: '1992-03-04', nickname: '두리' });
  const { ctx, page, errors } = await guestPage();
  await page.goto(`${base}/public/join.html?room=${room.roomId}`);
  await joinByForm(page);
  await api('update', { roomId: room.roomId, closeFriends: false, opened: true });
  await page.waitForSelector('[data-kind]', { state: 'attached', timeout: 15000 });
  await transition(page, 'pagehide');
  let gets = 0;
  page.on('request', (r) => { if (r.url().includes('action=get')) gets++; });
  await transition(page, 'pageshow');
  await sleep(3500);
  assert.equal(gets, 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('dead room with #board: the next room waits for its host', async () => {
  const next = await newRoom();
  await api('join', { roomId: next.roomId, birth: '1992-03-04', nickname: '두리' });
  const { ctx, page, errors } = await guestPage();
  await page.goto(`${base}/public/join.html?room=gone0000#board`);
  await page.locator('#app button.btn--primary').click(); // "enter with code"
  assert.equal(await page.evaluate(() => location.hash), '');
  await page.locator('[data-role="code"]').fill(next.code);
  await joinByForm(page);
  await rosterHas(page, '두리');
  await sleep(3500);
  assert.equal(await page.locator('[data-kind]').count(), 0, 'the board opened by itself');
  await api('join', { roomId: next.roomId, birth: '1988-11-23', nickname: '세찌' });
  await rosterHas(page, '세찌');
  assert.deepEqual(errors, []);
  await ctx.close();
});
