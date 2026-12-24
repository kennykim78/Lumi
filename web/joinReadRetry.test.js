/**
 * One failed room read (429, 500, cut connection) before the guest form is tried once more, so a two-person
 * room still gets its own form. Observes: web/join.js codeJoinRoute with a fake api, and public/join.html in
 * Chromium against the mock room API. Does not observe: the real room server, real phones.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { handleMockApi } from '../tools/mock-api.mjs';
import { codeJoinRoute } from './join.js';

const V2 = { id: 'r1', kind: 'pair', day: '2026-10-23', hostId: 'h1', members: [] };
const INPUT = { code: 'ABC234', birth: '1995-03-15', nickname: '' };
const FAILURES = {
  '429': () => ({ error: 'rate_limited' }),
  '500': () => ({ error: 'db_error' }),
  'cut connection': () => { throw new Error('network_error'); },
};

/** api whose named read answers `failures` times with `fail`, then works. */
function fakeApi(name, fail, failures) {
  const calls = { resolveCode: 0, getRoom: 0, joinRoom: 0 };
  const good = { resolveCode: { roomId: 'r1' }, getRoom: V2, joinRoom: { roomId: 'r1', memberId: 'm1' } };
  const api = {};
  for (const key of Object.keys(calls)) {
    api[key] = async () => (++calls[key] <= failures && key === name ? fail() : good[key]);
  }
  return { api, calls };
}

for (const name of ['resolveCode', 'getRoom']) {
  for (const [kind, fail] of Object.entries(FAILURES)) {
    test(`${name}, one ${kind}: tried again, the two-person route is kept`, async () => {
      const { api, calls } = fakeApi(name, fail, 1);
      const out = await codeJoinRoute(INPUT, api);
      assert.equal(out.route, 'v2');
      assert.equal(calls[name], 2);
      assert.equal(calls.joinRoom, 0);
    });
  }
  test(`${name}, failing twice: today's fallback, no third try`, async () => {
    const { api, calls } = fakeApi(name, FAILURES['500'], 9);
    const out = await codeJoinRoute(INPUT, api);
    assert.equal(out.route, 'head');
    assert.equal(calls[name], 2);
    assert.equal(calls.joinRoom, 1);
  });
}

test('a gone room is not asked about twice', async () => {
  const { api, calls } = fakeApi('getRoom', () => ({ error: 'room_not_found' }), 9);
  await codeJoinRoute(INPUT, api);
  assert.equal(calls.getRoom, 1);
});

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

test('invite link, one 500 on the first room read: the read is sent again before the form', async () => {
  const made = await (await fetch(`${base}/api/room.php?action=create`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ country: 'KR', locale: 'ko', birth: '1990-05-17', kind: 'party' }),
  })).json();
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.addInitScript(() => localStorage.setItem('lumi:lang', 'ko'));
  let gets = 0;
  await page.route((url) => url.searchParams.get('action') === 'get', (route) =>
    (++gets === 1 ? route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"db_error"}' }) : route.continue()));
  await page.goto(`${base}/public/join.html?room=${made.roomId}`);
  await page.waitForSelector('input');
  assert.equal(gets, 2);
  await ctx.close();
});
