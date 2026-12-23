/**
 * v2 guest join form: digits typed into the birth box are shown dotted (YYYY.MM.DD), like the other birth boxes,
 * and the value sent on join stays 'YYYY-MM-DD'. Real Chrome, local files and fixed API answers only.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { fixedContextOptions, fixClock } from '../tools/harness-clock.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };

test('v2 guest birth box shows typed digits dotted, solar and lunar', async (t) => {
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());
  const context = await browser.newContext(fixedContextOptions({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }));
  await fixClock(context);
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://yeona.test') return route.abort();
    if (url.pathname === '/public/config.js') return route.fulfill({ contentType: MIME['.js'], body: 'window.LUMI_CONFIG = {};' });
    if (url.pathname.startsWith('/api/')) return route.fulfill({ json: { id: 'r1', code: '482619', kind: 'party', hostId: 'host', members: [] } });
    const file = resolve(ROOT, '.' + decodeURIComponent(url.pathname));
    if (!file.startsWith(ROOT) || !['public', 'web', 'engine', 'i18n', 'content', 'locale'].includes(file.slice(ROOT.length).split(sep)[0])) return route.abort();
    try { return route.fulfill({ body: readFileSync(file), contentType: MIME[extname(file)] || 'application/octet-stream' }); }
    catch { return route.fulfill({ status: 404, body: '' }); }
  });
  await context.addInitScript(() => { localStorage.setItem('lumi:lang', 'ko'); });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  await page.goto('http://yeona.test/public/join.html?room=r1');
  await page.locator('.join-form').waitFor();

  for (const withLunar of [false, true]) {
    await page.evaluate(async (lunar) => {
      const { guestJoinView, guestCalendar } = await import('/web/screens/v2-room-view.js');
      const pickerLabels = { invalid: 'x', future: 'x', underMin: 'x' };
      window.__sent = [];
      document.getElementById('app').replaceChildren(guestJoinView({
        hostName: 'A', today: '2026-12-01', pickerLabels, calendar: lunar ? guestCalendar('kr') : null, onJoin: (v) => window.__sent.push(v.birth),
      }).el);
    }, withLunar);
    const input = page.locator('#v2r-guest');
    await input.pressSequentially('199502');
    assert.equal(await input.inputValue(), '1995.02', 'partial digits');
    await input.pressSequentially('28');
    assert.equal(await input.inputValue(), '1995.02.28', 'all eight digits');
    await page.locator('[data-role="enter"]').click();
    assert.deepEqual(await page.evaluate(() => window.__sent), ['1995-02-28']);
  }
});
