// Full phone storage in the real screens: a save that did not stick is not shown as saved.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));

let chromium = null;
let SKIP = false;
try { ({ chromium } = await import('playwright')); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2',
};
function serve() {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent((req.url || '/').split('?')[0]);
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(body);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(
    { server, base: `http://127.0.0.1:${server.address().port}` },
  )));
}

const SEED = {
  'lumi:anonId': 'anon_full', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-05-17',
  'lumi:selfName': '하늘', 'lumi:people': JSON.stringify([{ id: 'p_1', nickname: '저장친구', birth: '1991-03-04', relation: 'friend' }]),
};

async function withPage(run, seeded = SEED) {
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ko-KR', serviceWorkers: 'block' });
    await ctx.route((url) => !String(url).startsWith(base) || /\/api\//.test(String(url)), (r) => r.abort());
    await ctx.addInitScript((seed) => {
      localStorage.clear();
      for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
      Storage.prototype.setItem = function () { throw new DOMException('full', 'QuotaExceededError'); };
    }, seeded);
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
    await run(page, base);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    server.close();
  }
}

test('full storage: saved people stay listed and a name change is not called saved', { skip: SKIP, timeout: 90000 }, async () => {
  await withPage(async (page, base) => {
    await page.goto(`${base}/public/index.html#/people`);
    await page.getByText('저장친구').first().waitFor();
    await page.evaluate(() => { location.hash = '#/settings'; });
    await page.locator('[data-row="name"]').first().click();
    const input = page.getByRole('textbox', { name: KO.settings.rowName });
    await input.fill('바다');
    await page.getByRole('button', { name: KO.common.save, exact: true }).click();
    const note = page.locator('.form-note:visible').first();
    await note.waitFor();
    assert.equal(await note.textContent(), KO.error.saveFailed);
  });
});

test('full storage: a birth date from #/birth that was not stored is said so on the next screen', { skip: SKIP, timeout: 90000 }, async () => {
  const { 'lumi:selfBirth': _birth, ...noBirth } = SEED;
  await withPage(async (page, base) => {
    await page.goto(`${base}/public/index.html#/birth`);
    await page.locator('#onb-birth').fill('19900517');
    await page.getByRole('button', { name: KO.birthLater.cta }).click();
    await page.waitForURL(/#\/today/);
    await page.waitForTimeout(800);
    assert.deepEqual(await page.locator('.feedback-toast__msg').allTextContents(), [KO.error.saveFailed]);
  }, noBirth);
});

test('full storage is not blocked storage: the device notice stays', { skip: SKIP, timeout: 90000 }, async () => {
  await withPage(async (page, base) => {
    await page.goto(`${base}/public/index.html`);
    await page.getByText(KO.ageOne.saved).waitFor();
    assert.equal(await page.getByText(KO.error.storageBlocked).count(), 0);
  }, {});
});

test('full storage: a result does not say my info is saved when the birth date was not stored', { skip: SKIP, timeout: 90000 }, async () => {
  const { 'lumi:selfBirth': _birth, ...noBirth } = SEED;
  await withPage(async (page, base) => {
    // The line sits on the work result, which the chat drawers replace: turn them off.
    const config = JSON.parse(readFileSync(join(ROOT, 'locale/kr/config.json'), 'utf8'));
    config.features.v2Category4 = false;
    await page.route(/locale\/kr\/config\.json/, (r) => r.fulfill({ json: config }));
    await page.goto(`${base}/public/index.html#/birth`);
    await page.locator('#onb-birth').fill('19900517');
    await page.getByRole('button', { name: KO.birthLater.cta }).click();
    await page.waitForURL(/#\/today/);
    await page.evaluate(() => { location.hash = '#/today?s=work'; });
    await page.locator('[data-act="submit"]').click();
    await page.locator('[data-anchor]').first().waitFor();
    await page.waitForTimeout(800);
    assert.equal(await page.getByText(KO.home.selfSaved).count(), 0);
  }, noBirth);
});

test('blocked storage: a first visitor gets past the age question', { skip: SKIP, timeout: 90000 }, async () => {
  await withPage(async (page, base) => {
    await page.addInitScript(() => {
      for (const n of ['localStorage', 'sessionStorage']) Object.defineProperty(window, n, { configurable: true, get() { throw new DOMException('blocked', 'SecurityError'); } });
    });
    await page.goto(`${base}/public/index.html`);
    const yes = page.getByRole('button', { name: KO.ageOne.yes.replace('{age}', '15') });
    await yes.waitFor();
    assert.equal(await page.getByText(KO.error.storageBlocked).count(), 1);
    assert.equal(await page.getByText(KO.ageOne.saved).count(), 0);
    await yes.click();
    await yes.waitFor({ state: 'detached', timeout: 8000 });
  }, {});
});

test('blocked storage: the card collection and the week view do not say the record is kept', { skip: SKIP, timeout: 90000 }, async () => {
  const keep = JSON.parse(readFileSync(join(ROOT, 'content/ko/_talk/keep.json'), 'utf8'));
  await withPage(async (page, base) => {
    await page.addInitScript(() => {
      for (const n of ['localStorage', 'sessionStorage']) Object.defineProperty(window, n, { configurable: true, get() { throw new DOMException('blocked', 'SecurityError'); } });
    });
    await page.goto(`${base}/public/index.html`);
    await page.getByRole('button', { name: KO.ageOne.yes.replace('{age}', '15') }).click();
    await page.getByRole('button', { name: KO.intro?.skip ?? '건너뛰기' }).click();
    await page.waitForTimeout(800);
    for (const [hash, key, shown] of [['#/v2/cards', 'cards.fine', 'cards.week'], ['#/v2/week', 'week.device', 'one.back']]) {
      await page.evaluate((h) => { location.hash = h; }, hash);
      await page.getByRole('button', { name: keep[shown] }).waitFor();
      assert.equal(await page.getByText(KO.error.storageBlocked).count(), 1, hash);
      assert.equal(await page.getByText(keep[key]).count(), 0, hash);
    }
  }, {});
});

test('full storage: the notice for an added or retagged person stays on the screen it lands on', { skip: SKIP, timeout: 90000 }, async () => {
  await withPage(async (page, base) => {
    await page.goto(`${base}/public/index.html#/people`);
    await page.getByText('저장친구').first().waitFor();
    await page.getByText('사람 추가', { exact: true }).first().click();
    await page.locator('.people-add-sheet input[type="text"]:visible').first().fill('새친구');
    await page.locator('.people-add-sheet button:visible', { hasText: '추가하기' }).last().click();
    await page.waitForURL(/#\/people\/.+/);
    await page.waitForTimeout(800);
    assert.deepEqual(await page.locator('.feedback-toast__msg').allTextContents(), [KO.error.saveFailed]);
    await page.evaluate(() => { location.hash = '#/people/p_1'; });
    await page.locator('[data-tag]').first().click();
    await page.waitForTimeout(800);
    assert.deepEqual(await page.locator('.feedback-toast__msg').allTextContents(), [KO.error.saveFailed]);
  });
});
