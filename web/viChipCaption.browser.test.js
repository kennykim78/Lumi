// Component layout only: all browser requests are fulfilled from local files; no server or DB.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

test('Jobs 28/31: ko/vi names and group mascot heading fit 320/390px', async t => {
  if (!existsSync(chromium.executablePath())) return t.skip('Chromium executable unavailable; pixel layout unverified');
  const root = fileURLToPath(new URL('..', import.meta.url)).replace(/[\\/]$/, '');
  const artifacts = resolve(root, '_workspace/vi-chip-caption/browser');
  mkdirSync(artifacts, { recursive: true });
  let context;
  try {
    context = await chromium.launchPersistentContext(resolve(artifacts, 'profile'), {
      headless: true, env: { ...process.env, TEMP: artifacts, TMP: artifacts },
      serviceWorkers: 'block',
    });
  } catch (error) {
    if (/EPERM|EACCES|Executable doesn't exist/.test(error.message)) return t.skip('Sandbox blocked Chromium: ' + error.message.split('\n')[0]);
    throw error;
  }
  t.after(() => context.close());
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.hostname !== 'display.test') return route.abort();
    if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><head>'
      + ['tokens.css', 'tokens-v2.css', 'base.css', 'v2-today.css', 'entry-screens.css'].map(file => `<link rel="stylesheet" href="/public/assets/${file}">`).join('')
      + '</head><body><main class="app"><section class="v2-relationship-result v2-group-result"></section></main></body></html>' });
    if (!/^\/(web|engine|locale|i18n|content|public\/assets)\//.test(url.pathname)) return route.abort();
    const file = resolve(root, '.' + decodeURIComponent(url.pathname));
    if (!file.startsWith(root + '\\') && !file.startsWith(root + '/')) return route.abort();
    if (!existsSync(file)) return route.fulfill({ status: 404, body: '' });
    const types = { '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
    return route.fulfill({ contentType: types[extname(file)] || 'application/octet-stream', body: readFileSync(file) });
  });
  const page = await context.newPage();
  const results = [];
  for (const locale of ['ko', 'vi']) for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('http://display.test/');
    for (let repeat = 0; repeat < 3; repeat++) {
      await page.evaluate(async locale => {
        const { initI18n } = await import('/web/i18nClient.js');
        const { groupHero, groupPeopleChips } = await import('/web/pairGroupResult.js');
        const { seatingRing } = await import('/web/ui/charts.js');
        await initI18n(locale);
        document.documentElement.lang = locale;
        const names = locale === 'vi' ? ['Linh', 'Minh', 'NguyễnThịMinhAnh', 'Nguyễn Thị Minh Anh']
          : ['민수', '지영', '남궁아주긴이름입니다', '김아주긴이름입니다'];
        const people = names.map((nickname, i) => ({ id: String(i), nickname, zodiac: i ? 6 : 11 }));
        const nameOf = id => names[Number(id)];
        const root = document.querySelector('.v2-group-result');
        root.replaceChildren(groupHero({ subjectIds: ['0', '1'] }, { aId: '0', bId: '1', score: 80 }, people, nameOf),
          groupPeopleChips({ subjectIds: ['0', '1'] }, people, nameOf));
        const panel = document.createElement('section');
        panel.className = 'v2-today-result__panel';
        panel.innerHTML = '<div class="seating-ring">' + seatingRing({ seats: names.map(label => ({ label })), ariaLabel: 'seats' }) + '</div>';
        root.appendChild(panel);
        await document.fonts.ready;
      }, locale);
      const result = await page.evaluate(() => {
        const heading = document.querySelector('.v2-today-result__heading');
        const summary = heading.parentElement;
        const top = summary.parentElement;
        const lines = heading.getBoundingClientRect().height / parseFloat(getComputedStyle(heading).lineHeight);
        const svg = document.querySelector('.seating-ring > svg').getBoundingClientRect();
        const names = [...document.querySelectorAll('.seating-ring__label')].map(label => {
          const range = document.createRange(); range.selectNodeContents(label.firstElementChild);
          const box = label.getBoundingClientRect();
          const rects = [...range.getClientRects()];
          return { text: label.textContent, fits: rects.length > 0 && rects.every(r => r.left >= Math.max(0, svg.left, box.left) - 1
            && r.right <= Math.min(innerWidth, svg.right, box.right) + 1 && r.bottom <= Math.min(svg.bottom, box.bottom) + 1) };
        });
        return { lines, captionWidth: summary.getBoundingClientRect().width, availableWidth: top.getBoundingClientRect().width,
          names, overflow: document.documentElement.scrollWidth > innerWidth };
      });
      assert.equal(result.overflow, false, JSON.stringify({ locale, width, result }));
      assert.ok(result.lines <= 2.1, JSON.stringify({ locale, width, result }));
      assert.ok(Math.abs(result.captionWidth - result.availableWidth) <= 1);
      assert.ok(result.names.length === 4 && result.names.every(n => n.fits), JSON.stringify(result));
      if (repeat) assert.deepEqual(result, results.at(-1).result, 'repeat measurements');
      else results.push({ locale, width, result });
    }
    await page.screenshot({ path: resolve(artifacts, `${locale}-${width}.png`), fullPage: true });
  }
  t.diagnostic(JSON.stringify(results));
});
