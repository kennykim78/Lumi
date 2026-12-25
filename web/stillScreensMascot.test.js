/**
 * The eight still screens each show the approved mascot (mock 2026-12-25-still-screens-mascot, Kenny 12/25).
 * Observes: kind, size, place and running motion with "reduce motion" on, at 390 and 360 px; no words, control or
 *   screen edge under the face, also at 240 and 180 px (large text on a small phone). Neighbour states that were
 *   not drawn stay without a face.
 * Does not observe: real phones, the real server, whether the picture looks right (compared by eye with the mock).
 * LUMI_STILL_OUT=<dir> also saves one picture per screen and width.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { handleMockApi } from '../tools/mock-api.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const OUT = process.env.LUMI_STILL_OUT;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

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
  if (OUT) await mkdir(OUT, { recursive: true });
});
after(async () => { await browser?.close(); server?.close(); });

const action = (name) => (url) => url.searchParams.get('action') === name;
const answer = (status, error) => (route) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ error }) });
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());

async function open(seed = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  await page.addInitScript((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem('lumi:' + k, v); },
    { lang: 'ko', introSeen: '1', ageConfirmed: '1', ...seed });
  return { ctx, page };
}
async function pairRoom() {
  const res = await fetch(`${base}/api/room.php?action=create`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '', kind: 'pair', day: today(), hour: null, cal: null }),
  });
  return (await res.json()).roomId;
}
async function toJoin(page) {
  await page.goto(`${base}/public/join.html?room=${await pairRoom()}`);
  await page.waitForSelector('[data-room-state="join"]');
}
const enter = async (page) => { await page.fill('#v2r-guest', '19940302'); await page.click('[data-role="enter"]'); };

const landing = (status, error) => async (page) => {
  await page.route(action('get'), status ? answer(status, error) : (r) => r.abort('internetdisconnected'));
  await page.goto(`${base}/public/c.html?code=a7k2f9xq`);
  await page.waitForSelector('h1');
};
const PEOPLE = JSON.stringify([
  { id: 'p1', nickname: '서연', birth: '1994-03-02', relation: 'friend' },
  { id: 'p2', nickname: '지민', birth: '1992-08-15', relation: 'friend' },
]);

/* place: above = own row before `next`, at the start or the centre; end = at the right end of `next`; after = right behind it. */
const SCREENS = [
  { name: '1-card', kind: 'moon', size: 96, place: 'start', next: '#app h1', go: landing(0) },
  { name: '2-gone', kind: 'moon', size: 96, place: 'start', next: '#app h1', go: async (page) => {
    await page.route(action('get'), answer(404, 'room_not_found'));
    await page.goto(`${base}/public/join.html?room=fake123`);
    await page.waitForSelector('#app h1.t-h1');
  } },
  { name: '3-full', kind: 'moon', size: 96, place: 'center', next: '.v2-room__gone-line', go: async (page) => {
    await page.route(action('join'), answer(409, 'room_full'));
    await toJoin(page);
    await enter(page);
    await page.waitForSelector('[data-room-state="full"]');
  } },
  { name: '4-create', kind: 'moon', size: 96, place: 'center', next: '.v2-room__gone-line',
    seed: { selfBirth: '1990-05-17', flagOverrides: JSON.stringify({ v2CoupleDoor: true, v2EntryScreens: false }) },
    go: async (page) => {
      await page.route(action('create'), answer(500, 'internal_error'));
      await page.goto(`${base}/public/index.html#/v2/room`);
      await page.waitForSelector('[data-room-state="createFailed"]');
    } },
  { name: '5-resend', kind: 'moon', size: 40, place: 'end', inset: 24, next: '.conn-banner:not([hidden])', go: async (page) => {
    await page.route(action('pick'), (r) => r.abort());
    await toJoin(page);
    await enter(page);
    await page.click('.v2-steps__face-start');
    await page.click('.v2-step--1 .v2-step__act');
    await page.click('.v2-step--1 .v2-step__next');
    await page.waitForSelector('.conn-banner:not([hidden])', { timeout: 25000 }); // after three resends, 2.5 s apart
  } },
  { name: '6-guest-birth', kind: 'cloud', size: 40, place: 'end', inset: 0, next: '.v2-room__join-title', go: toJoin },
  { name: '7-my-birth', kind: 'moon', size: 40, place: 'end', inset: 0, next: '.onb-content h1', go: async (page) => {
    await page.goto(`${base}/public/index.html#/birth`);
    await page.waitForSelector('#onb-birth');
  } },
  { name: '8-people', kind: 'cloud', size: 40, place: 'after', next: '.people-header h1', seed: { selfBirth: '1990-05-17', people: PEOPLE }, go: async (page) => {
    await page.goto(`${base}/public/index.html#/people`);
    await page.waitForSelector('.people-header .board-replay-entry');
  } },
];
const MOTION = { moon: 'art-nod', cloud: 'art-sway' };

/** Rects with the motion held at rest; `hits` = words and controls that share pixels with the face. */
const measure = (page, next) => page.evaluate((sel) => {
  const face = document.querySelector('#app .mascot');
  face.style.animation = 'none';
  const f = face.getBoundingClientRect();
  const app = document.querySelector('#app');
  const cross = (r) => r.width > 0 && r.height > 0 && r.left < f.right - .5 && r.right > f.left + .5 && r.top < f.bottom - .5 && r.bottom > f.top + .5;
  const hits = [];
  const walker = document.createTreeWalker(app, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.data.trim()) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    if ([...range.getClientRects()].some(cross)) hits.push(n.data.trim());
  }
  for (const c of app.querySelectorAll('button, a, input')) if (cross(c.getBoundingClientRect())) hits.push(c.className || c.tagName);
  const box = document.querySelector(sel).getBoundingClientRect();
  const parent = face.parentElement.getBoundingClientRect();
  const pad = parseFloat(getComputedStyle(face.parentElement).paddingLeft);
  face.style.animation = '';
  const r = (b) => ({ left: b.left, right: b.right, top: b.top, bottom: b.bottom, width: b.width, height: b.height });
  return { f: r(f), box: r(box), parent: r(parent), pad, hits, vw: document.documentElement.clientWidth };
}, next);
const near = (a, b, what) => assert.ok(Math.abs(a - b) <= 1, `${what}: ${a} vs ${b}`);

for (const s of SCREENS) {
  test(`${s.name}: the ${s.kind} is there, moves under reduced motion, and covers nothing`, async () => {
    const { ctx, page } = await open(s.seed);
    try {
      await s.go(page);
      await page.evaluate(() => document.fonts.ready);
      const face = page.locator('#app .mascot:visible');
      assert.equal(await face.count(), 1, 'one face');
      assert.match(await face.getAttribute('class'), new RegExp(`mascot--${s.kind}`));
      assert.equal(await face.getAttribute('aria-hidden'), 'true');
      assert.equal(await face.evaluate((n) => n === document.activeElement), false, 'focus stays on the words');
      assert.deepEqual(await face.evaluate((n) => n.getAnimations().map((a) => [a.animationName, a.playState])), [[MOTION[s.kind], 'running']]);
      for (const width of [390, 360, 240, 180]) {
        await page.setViewportSize({ width, height: 844 });
        await page.waitForTimeout(100);
        const m = await measure(page, s.next);
        if (OUT) { await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: join(OUT, `app-${s.name}-${width}.png`) }); }
        const at = `${s.name} ${width}`;
        assert.deepEqual([m.f.width, m.f.height], [s.size, s.size], `${at} size`);
        assert.ok(m.f.left >= 0 && m.f.right <= m.vw, `${at} inside the screen`);
        assert.deepEqual(m.hits, [], `${at} covers words or a control`);
        if (s.place === 'start' || s.place === 'center') {
          near(m.box.top - m.f.bottom, 24, `${at} gap to the words below`);
          if (s.place === 'start') near(m.f.left, m.box.left, `${at} start`);
          else near(m.f.left + m.f.width / 2, m.parent.left + m.parent.width / 2, `${at} centre`);
        } else if (s.place === 'end') {
          near((m.f.top + m.f.bottom) / 2, (m.box.top + m.box.bottom) / 2, `${at} middle`);
          near(m.box.right - m.f.right, s.inset + (s.inset ? 1 : 0), `${at} right end`); // the banner has a 1 px border
        } else {
          near(m.f.left - m.box.right, 22, `${at} next to the title`); // header gap 12 + own margin 10
        }
      }
    } finally { await ctx.close(); }
  });
}

for (const [name, go, seed] of [
  ['card not found', landing(404, 'not_found')],
  ['card busy', landing(429, 'rate_limited')],
  ['two-person room gone', async (page) => {
    await page.route(action('get'), answer(404, 'room_not_found'));
    await page.goto(`${base}/public/index.html#/v2/room?id=fake123`);
    await page.waitForSelector('[data-room-state="gone"]');
  }, { selfBirth: '1990-05-17', flagOverrides: JSON.stringify({ v2CoupleDoor: true, v2EntryScreens: false }),
    'room:pair:fake123': JSON.stringify({ code: '000000', day: '2026-10-23', at: Date.now() }) }],
]) {
  test(`${name}: not drawn in the mock, so no face`, async () => {
    const { ctx, page } = await open(seed);
    try {
      await go(page);
      assert.equal(await page.locator('#app .mascot').count(), 0);
    } finally { await ctx.close(); }
  });
}
