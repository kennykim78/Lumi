// Offline browser check: every response is fulfilled from allowlisted local files.
// No HTTP server, external requests, backend or database. Synthetic profiles only.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = resolve(root, '_workspace/meet-calendar-browser');
mkdirSync(out, { recursive: true });
// Keep Chromium temporary files inside the authorized workspace too.
process.env.TEMP = process.env.TMP = out;
const origin = 'https://meet-calendar.test';
const entryHash = '#/v2/couple?face=friend&p=calendar-fixture';
const calendarHash = '#/v2/meet-calendar';
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const browser = await chromium.launch({ headless: true }).catch(error => {
  writeFileSync(resolve(out, 'launch-failure.txt'), `${new Date().toISOString()}\n${error.message}\n`);
  throw error;
});
const evidence = [];
try {
  for (const locale of ['ko', 'vi']) for (const {width, height} of [{width: 320, height: 700}, {width: 390, height: 844}]) {
    const runs = [];
    for (let run = 0; run < 3; run++) {
      const context = await browser.newContext({ viewport: { width, height }, locale: locale === 'ko' ? 'ko-KR' : 'vi-VN', timezoneId: 'Asia/Seoul', serviceWorkers: 'block' });
      await context.clock.setFixedTime(new Date('2026-12-17T12:00:00+09:00'));
      await context.addInitScript(language => {
        if (sessionStorage.getItem('meet-fixture')) return;
        const values = {
          'lumi:anonId': 'meet-calendar-fixed', 'lumi:ageConfirmed': '1', 'lumi:lang': language,
          'lumi:selfBirth': '1990-05-17', 'lumi:selfBirthHour': '10',
          'lumi:people': JSON.stringify([{ id: 'calendar-fixture', nickname: 'Partner', birth: '1985-12-24', relation: 'friend' }]),
        };
        for (const [k, v] of Object.entries(values)) localStorage.setItem(k, v);
        sessionStorage.setItem('meet-fixture', '1');
      }, locale);
      let enabled = true;
      await context.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.origin !== origin || !/^\/(public|web|engine|content|locale|i18n)\//.test(url.pathname)) return route.abort();
        const file = resolve(root, '.' + decodeURIComponent(url.pathname));
        if (!file.startsWith(resolve(root) + sep)) return route.abort();
        try {
          let body = readFileSync(file);
          if (/\/locale\/(kr|vn)\/config\.json$/.test(url.pathname)) {
            const config = JSON.parse(body);
            Object.assign(config.features, { v2Category4: true, v2MeetCalendar: enabled, v2Art: false });
            body = Buffer.from(JSON.stringify(config));
          }
          return route.fulfill({ body, contentType: mime[extname(file)] || 'application/octet-stream' });
        } catch { return route.fulfill({ status: 404, body: '' }); }
      });
      const page = await context.newPage();
      page.setDefaultTimeout(10000);
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      try {
        await page.goto(origin + '/public/index.html' + entryHash);
        await page.locator('.v2-steps__face-start').click();
        await page.locator('.v2-step__act--dice').click();
        for (let i = 0; i < 3; i++) await page.locator('.v2-step:not([hidden]) > .v2-step__next').click();
        await page.locator('[data-couple-step="understand"] > .v2-step__act').click();
        await page.locator('[data-couple-step="understand"][data-reveal="done"]').waitFor();
        const resultHTML = await page.locator('#app').innerHTML();
        const flow = await page.locator('[data-couple-step="flow"] .v2-step__body').textContent();
        const storage = () => page.evaluate(() => ({local: {...localStorage}, session: {...sessionStorage}}));
        const stored = await storage();
        await page.locator('.meet-calendar-entry').click();
        await page.locator('.meet-calendar').waitFor();
        assert.equal(new URL(page.url()).hash, calendarHash);
        await page.locator('.meet-calendar__day[data-date="2026-12-17"]').click();
        assert.equal(await page.locator('.meet-calendar__detail .t-body').textContent(), flow);
        const checkLayout = async (month, state = 'selected') => {
          await page.evaluate(async () => {
            await document.fonts.ready;
            window.scrollTo(0, document.documentElement.scrollHeight);
            await new Promise(requestAnimationFrame);
          });
          const layout = await page.locator('.meet-calendar').evaluate(el => {
            const box = n => { const r = n.getBoundingClientRect(); return {top: r.top, bottom: r.bottom, left: r.left, right: r.right, height: r.height}; };
            const textBox = n => { const r = document.createRange(); r.selectNodeContents(n); return box(r); };
            const title = el.querySelector('.meet-calendar__month');
            const legend = el.querySelector('.meet-calendar__legend');
            const last = [...el.querySelectorAll('.meet-calendar__recommendation, .meet-calendar > .t-body')].filter(n => !n.hidden).at(-1);
            const buttons = [...el.querySelectorAll('.meet-calendar__nav button')];
            return {
              viewport: {width: innerWidth, height: innerHeight}, scrollY,
              scrollEnd: Math.abs(scrollY + innerHeight - document.documentElement.scrollHeight) <= 1,
              last: box(last), tabbar: box(document.querySelector('.tabbar')),
              paddingBottom: getComputedStyle(el).paddingBottom,
              title: {box: box(title), text: textBox(title), lineHeight: parseFloat(getComputedStyle(title).lineHeight)},
              weekdays: [...el.querySelectorAll('.meet-calendar__weekday')].map(n => ({text: n.textContent, label: n.getAttribute('aria-label'), box: box(n), textBox: textBox(n), lineHeight: parseFloat(getComputedStyle(n).lineHeight)})),
              buttons: buttons.map(n => ({disabled: n.disabled, opacity: getComputedStyle(n).opacity, color: getComputedStyle(n).color, background: getComputedStyle(n).backgroundColor})),
              legend: [...legend.children].map(n => ({box: box(n), mark: box(n.firstElementChild), label: box(n.lastElementChild)})),
              legendGap: legend.nextElementSibling.getBoundingClientRect().top - legend.getBoundingClientRect().bottom,
              marks: [...legend.querySelectorAll('.meet-calendar__mark')].map(n => ({shape: n.textContent, color: getComputedStyle(n).color})),
              documentWidth: document.documentElement.scrollWidth,
            };
          });
          assert.deepEqual(layout.viewport, {width, height});
          assert.equal(layout.scrollEnd, true, 'scrolled to actual document end');
          assert.ok(layout.last.top >= 0 && layout.last.bottom <= layout.tabbar.top, 'last content fully above bottom navigation');
          assert.equal(layout.documentWidth, width);
          assert.ok(layout.title.text.height < layout.title.lineHeight * 1.5, 'month title has one line');
          assert.ok(layout.title.text.left >= layout.title.box.left && layout.title.text.right <= layout.title.box.right, 'month title fits between buttons');
          assert.deepEqual(layout.weekdays.map(n => n.text), locale === 'ko' ? ['일', '월', '화', '수', '목', '금', '토'] : ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']);
          for (const day of layout.weekdays) {
            assert.ok(day.label && day.label !== day.text, 'weekday full accessible label');
            assert.ok(day.textBox.height < day.lineHeight * 1.5 && day.textBox.right <= day.box.right, 'weekday never wraps or overflows');
          }
          assert.deepEqual(layout.buttons.map(n => n.disabled), month === 'current' ? [true, false] : [false, true]);
          const disabled = layout.buttons.find(n => n.disabled);
          const enabledButton = layout.buttons.find(n => !n.disabled);
          assert.ok(Number(disabled.opacity) < Number(enabledButton.opacity), 'disabled button visibly faded');
          assert.notEqual(disabled.color, enabledButton.color);
          assert.equal(new Set(layout.marks.map(n => n.shape)).size, 3);
          assert.equal(new Set(layout.marks.map(n => n.color)).size, 3);
          assert.ok(layout.legendGap >= 16, 'legend spacing before following content');
          layout.legend.forEach((item, i) => {
            assert.ok(item.label.left - item.mark.right >= 8, 'mark and label gap');
            if (i) assert.ok(item.box.top - layout.legend[i - 1].box.bottom >= 8, 'legend item gap');
          });
          if (run === 0) {
            await page.screenshot({path: resolve(out, `${locale}-${width}x${height}-${month}-${state}-bottom.png`), fullPage: false});
            await page.evaluate(() => window.scrollTo(0, 0));
            await page.screenshot({path: resolve(out, `${locale}-${width}x${height}-${month}-${state}-top.png`), fullPage: false});
          }
          return layout;
        };
        const layouts = [await checkLayout('current')];
        const raw = await page.locator('.meet-calendar').evaluate(el => ({
          html: el.outerHTML, width: el.getBoundingClientRect().width,
          documentWidth: document.documentElement.scrollWidth,
          overflow: [...el.querySelectorAll('*')].filter(n => n.getBoundingClientRect().right > innerWidth + 1).map(n => n.className),
        }));
        assert.equal(raw.documentWidth, width, 'document overflow');
        assert.deepEqual(raw.overflow, [], 'calendar child overflow');
        assert.deepEqual(await storage(), stored, 'calendar must not persist anything');
        runs.push({ ...raw, layouts });
        if (run === 0) await page.screenshot({ path: resolve(out, `${locale}-${width}.png`), fullPage: true });
        await page.locator('.meet-calendar__nav button').last().click();
        await page.locator('.meet-calendar__day').last().click();
        layouts.push(await checkLayout('next'));
        await page.locator('.meet-calendar__nav button').first().click();
        layouts.push(await checkLayout('current', 'unselected'));
        // Synthetic empty month exercises the plain no-recommendation sentence at the bottom.
        await page.evaluate(async () => {
          const { renderMeetCalendar } = await import('/web/meetCalendar.js');
          const fixture = renderMeetCalendar({today: '2026-12-17',
            calculate: () => ({flowStep: {to: 'neutral', step: 1, s: 0}, line: ''}), onBack() {}});
          fixture.classList.add('screen-bleed');
          document.querySelector('.meet-calendar').replaceWith(fixture);
        });
        assert.equal(await page.locator('.meet-calendar__recommendation').count(), 0);
        assert.equal(await page.locator('.meet-calendar__top').isVisible(), false);
        layouts.push(await checkLayout('current', 'no-top'));
        await page.goBack();
        await page.locator('.meet-calendar-entry').waitFor();
        assert.equal(new URL(page.url()).hash, entryHash);
        assert.equal(await page.locator('#app').innerHTML(), resultHTML, 'browser Back restores exact result');
        await page.locator('.meet-calendar-entry').click();
        await page.locator('.meet-calendar .v2-steps__back').first().click();
        await page.locator('.meet-calendar-entry').waitFor();
        assert.equal(await page.locator('#app').innerHTML(), resultHTML, 'screen Back restores exact result');
        await page.locator('.meet-calendar-entry').click();
        await page.locator('.meet-calendar').waitFor();
        await page.reload();
        await page.locator('#v2c-target').waitFor({state: 'visible'});
        assert.equal(new URL(page.url()).hash, '#/v2/couple');
        assert.equal(await page.locator('#v2c-target').inputValue(), '');
        enabled = false;
        await page.goto(origin + '/public/index.html' + entryHash);
        await page.reload();
        await page.locator('.v2-steps__face-start').click();
        await page.locator('[data-couple-step="understand"]').waitFor({state: 'attached'});
        assert.equal(await page.locator('.meet-calendar-entry').count(), 0);
        assert.deepEqual(errors, []);
      } catch (error) {
        await page.screenshot({ path: resolve(out, 'failure.png'), fullPage: true });
        writeFileSync(resolve(out, 'failure.txt'), JSON.stringify({ message: error.message, errors, hash: new URL(page.url()).hash, text: await page.locator('body').innerText() }, null, 2));
        throw error;
      } finally { await context.close(); }
    }
    assert.deepEqual(runs[1], runs[0], 'all DOM and geometry evidence is repeatable');
    assert.deepEqual(runs[2], runs[0]);
    evidence.push({ locale, width, height, runs });
    console.log(`${locale} ${width}x${height}: 3/3 identical; bottom viewport/title/weekdays/legend/disabled/marks/entry/back/reload/flag-off/storage/overflow passed`);
  }
  writeFileSync(resolve(out, 'evidence.json'), JSON.stringify(evidence, null, 2) + '\n');
} finally { await browser.close(); }
