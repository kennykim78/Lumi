/** Person detail shows a grade word and a bar instead of the big score. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

globalThis.fetch = async (url) => {
  const p = fileURLToPath(url);
  if (!existsSync(p)) return { ok: false, status: 404, json: async () => null };
  const text = readFileSync(p, 'utf8');
  return { ok: true, status: 200, json: async () => JSON.parse(text) };
};
delete globalThis.localStorage;

const { initI18n, t } = await import('./i18nClient.js');
await initI18n('ko');
const { peopleDetailHtml } = await import('./screens/people-detail.js');

for (const [band, score] of [['good', 82], ['mid', 61], ['caution', 34]]) {
  test(`${band}: grade word and bar, no score text`, () => {
    const html = peopleDetailHtml({ header: { name: 'n' }, signal: { tier: 'full', score, band, ment: 'm' }, copyLabel: 'c' });
    assert.ok(html.includes(`<span class="band band--${band}" data-role="grade">${t(`band.${band}`)}</span>`), 'grade word');
    assert.ok(html.includes(`<div class="score-gauge__fill score-gauge__fill--${band}" style="width:${score}%"></div>`), 'bar');
    assert.ok(!html.includes(t('personDetail.todayScore', { score })), 'score text is still there');
    assert.ok(!html.includes('font-size:36px'));
  });
}

let SKIP = false, chromium;
try { ({ chromium } = await import('playwright')); } catch { SKIP = 'playwright missing'; }

test('a broken person address shows the not-found screen with a way back, not a blank page', { skip: SKIP }, async () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ serviceWorkers: 'block' });
    await page.addInitScript(() => { for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1'); localStorage.setItem('lumi:lang', 'ko'); });
    const types = { js: 'text/javascript', json: 'application/json', css: 'text/css', html: 'text/html', svg: 'image/svg+xml' };
    await page.route('**/*', async (route) => {
      const path = new URL(route.request().url()).pathname;
      try { return route.fulfill({ body: readFileSync(root + path.slice(1)), contentType: types[path.split('.').pop()] }); }
      catch { return route.fulfill({ status: 404, body: '' }); }
    });
    await page.goto('http://yeona.test/public/index.html#/people/%E0%A4%A');
    const back = page.locator('#app a[href="#/people"]');
    await back.waitFor({ timeout: 8000 });
    assert.ok((await page.locator('#app').textContent()).includes(t('personDetail.notFound')));
  } finally { await browser.close(); }
});
