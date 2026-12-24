/**
 * First visit and join birth boxes: the 8-digit example (`birth.hint`) stands under the box up front,
 * and on the join page the calendar folds once a full valid date is typed.
 * Real Chrome, local files and fixed API answers only.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { fixedContextOptions, fixClock } from '../tools/harness-clock.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const dict = (lang) => JSON.parse(readFileSync(resolve(ROOT, `i18n/${lang}.json`), 'utf8'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };

async function openJoin(t, lang) {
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
  await context.addInitScript((l) => { localStorage.setItem('lumi:lang', l); localStorage.setItem('lumi:flagOverrides', '{"ageOneTap":false}'); }, lang); // birth-form first visit (age tap has its own test)
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  await page.goto('http://yeona.test/public/join.html?room=r1');
  await page.locator('.join-form').waitFor();
  return page;
}

/** The example line: visible, right under the box. */
async function assertExample(page, input, text) {
  const example = page.locator('[data-role="birthExample"]');
  assert.equal(await example.count(), 1);
  assert.equal(await example.textContent(), text);
  await page.locator(input).waitFor();
  await example.waitFor();
  // Both boxes in one call: two calls can straddle a layout change.
  const [box, line] = await page.evaluate((sel) => [sel, '[data-role="birthExample"]'].map((s) => {
    const { y, height } = document.querySelector(s).getBoundingClientRect();
    return { y, height };
  }), input);
  assert.ok(line.y >= box.y + box.height, 'under the box');
  assert.ok(line.y - (box.y + box.height) < 40, 'next to the box');
}

test('join page shows the example up front (ko, vi)', async (t) => {
  for (const lang of ['ko', 'vi']) {
    const page = await openJoin(t, lang);
    await assertExample(page, '[data-role="birth"]', dict(lang).birth.hint);
  }
});

/** A full valid date folds the calendar; the line that reopens it stays. */
async function assertFoldsOnDate(page, input) {
  const panel = page.locator('.birth-picker__panel');
  await page.locator(input).click();
  assert.equal(await panel.isVisible(), true, 'open while typing');
  await page.locator(input).pressSequentially('1995023');
  assert.equal(await panel.isVisible(), true, 'still open before the date is full');
  await page.locator(input).fill('19950230');
  assert.equal(await panel.isVisible(), true, 'open on a date that does not exist');
  await page.locator(input).fill('19950228');
  assert.equal(await panel.isVisible(), false, 'folded on a full valid date');
  assert.equal(await page.locator('.birth-picker__toggle').isVisible(), true);
}

test('join page folds the calendar once a full valid date is typed', async (t) => {
  const page = await openJoin(t, 'ko');
  await assertFoldsOnDate(page, '[data-role="birth"]');
  await page.evaluate(async () => {
    const { guestJoinView } = await import('/web/screens/v2-room-view.js');
    const pickerLabels = { invalid: 'x', future: 'x', underMin: 'x' }; // the real caller passes these; without them no date is checked
    document.getElementById('app').replaceChildren(guestJoinView({ hostName: 'A', today: '2026-12-01', pickerLabels, onJoin() {} }).el);
  });
  await assertFoldsOnDate(page, '#v2r-guest');
});

test('first visit and two-person join show the example up front', async (t) => {
  const page = await openJoin(t, 'ko');
  for (const [screen, input] of [['onboarding', '[data-role="birth"]'], ['guest', '#v2r-guest']]) {
    await page.evaluate(async (which) => {
      const host = document.getElementById('app');
      if (which === 'onboarding') {
        const { mountOnboarding } = await import('/web/screens/onboarding.js');
        mountOnboarding(host, {});
      } else {
        const { guestJoinView } = await import('/web/screens/v2-room-view.js');
        host.replaceChildren(guestJoinView({ hostName: 'A', today: '2026-12-01', onJoin() {} }).el);
      }
    }, screen);
    await assertExample(page, input, dict('ko').birth.hint);
  }
});
