/**
 * Old join form at 360x700: the join button starts below the fold, and scrolling the page brings it fully
 * into view and clickable. Real Chrome, local files and fixed API answers only.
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

test('join button is reachable by scrolling at 360x700 (ko, vi; link and typed code)', async (t) => {
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());
  for (const lang of ['ko', 'vi']) for (const query of ['?room=r1', '']) {
    const context = await browser.newContext(fixedContextOptions({ viewport: { width: 360, height: 700 }, serviceWorkers: 'block' }));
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
    await context.addInitScript((l) => { localStorage.setItem('lumi:lang', l); }, lang);
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    await page.goto('http://yeona.test/public/join.html' + query);
    await page.locator('.join-form').waitFor();
    // Wheel, not scrollIntoView: a person cannot scroll a clipped (overflow: hidden) page.
    await page.mouse.move(180, 350);
    await page.mouse.wheel(0, 2000);
    await page.waitForFunction(() => {
      const button = document.querySelector('[data-act="join"]');
      const box = button.getBoundingClientRect();
      return box.top >= 0 && box.bottom <= innerHeight
        && document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2) === button;
    });
    assert.ok((await page.locator('[data-act="join"]').boundingBox()).height >= 48, `${lang} ${query}: touch height`);
    await context.close();
  }
});
