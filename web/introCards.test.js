/**
 * 첫 소개 3장 — 실렌더 시험(playwright · 목 백엔드 · 없으면 건너뜀).
 *   I1 플래그를 켰을 때 = 소개 1 → 2 → 3 → 생일 입력 · 다시 열면 소개 0 (출고 설정은 끔 · I3).
 *   I2 건너뛰기 = 바로 생일 입력 · 「봤다」 저장 · 390 과 320(낮은 화면)에서 가로 넘침 0 · 버튼이 한 화면 안.
 *   I3 플래그를 끄면 소개 0(생일 입력으로 곧장).
 *   I4 설정 = kr 만 켬(vn 은 vi 문장이 번역 전이라 끔).
 * 못 보는 것: 실기기 · Safari · 낭독기 실물.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const json = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const KO = json('i18n/ko.json');

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }
const OPTS = { skip: SKIP, timeout: 600000 };
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2',
};

async function serve() {
  const { handleMockApi } = await import('../tools/mock-api.mjs');
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    if (await handleMockApi(req, res, url)) return;
    const file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(body);
  });
  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` }));
  });
}

async function withPage({ width = 390, height = 844, store = null }, run) {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width, height }, locale: 'ko-KR', timezoneId: 'Asia/Seoul', reducedMotion: 'reduce', serviceWorkers: 'block' });
    // store null = the flag is forced on (the screens stay in the code); store {} = the disk config as shipped.
    const seed = store || { 'lumi:flagOverrides': JSON.stringify({ introCards: true }) };
    await context.addInitScript((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), ageOneTap: false })); }, seed); // birth-form first visit
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${base}/public/index.html#/`);
    await run(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    server.close();
  }
}

const seen = (page) => page.evaluate(() => localStorage.getItem('lumi:introSeen'));

test('I1 first visit walks three intro pages into the birth form, once', OPTS, async () => {
  await withPage({}, async (page) => {
    const titles = [KO.intro.what.title, KO.intro.guide.title, KO.intro.try.title];
    for (let n = 1; n <= 3; n += 1) {
      await page.locator(`[data-intro-page="${n}"]`).waitFor();
      assert.equal(await page.locator('.v2-intro__title').textContent(), titles[n - 1]);
      assert.equal(await page.locator('.v2-intro .v2-step__bar > span[data-filled="1"]').count(), n);
      assert.equal(await seen(page), null);
      await page.locator('[data-act="intro-next"]').click();
    }
    await page.locator('#onb-birth').waitFor();
    assert.equal(await seen(page), '1');
    await page.reload();
    await page.locator('#onb-birth').waitFor();
    assert.equal(await page.locator('[data-intro-page]').count(), 0);
  });
});

test('I2 skip goes straight to the birth form; pages fit 390 and 320', OPTS, async () => {
  for (const [width, height] of [[390, 844], [320, 568]]) {
    await withPage({ width, height }, async (page) => {
      for (let n = 1; n <= 3; n += 1) {
        await page.locator(`[data-intro-page="${n}"]`).waitFor();
        const m = await page.evaluate(() => ({
          over: document.documentElement.scrollWidth - innerWidth,
          bottom: document.querySelector('[data-act="intro-next"]').getBoundingClientRect().bottom,
          skip: document.querySelector('[data-act="intro-skip"]').getBoundingClientRect().height,
        }));
        assert.equal(m.over, 0, `page ${n} @${width}`);
        assert.ok(m.bottom <= height, `page ${n} @${width}: next button below the fold (${m.bottom})`);
        assert.ok(m.skip >= 48);
        if (n < 3) await page.locator('[data-act="intro-next"]').click();
      }
      await page.locator('[data-act="intro-skip"]').click();
      await page.locator('#onb-birth').waitFor();
      assert.equal(await seen(page), '1');
    });
  }
});

test('I3 as shipped the first visit opens the birth form with no intro', OPTS, async () => {
  await withPage({ store: {} }, async (page) => {
    await page.locator('#onb-birth').waitFor();
    assert.equal(await page.locator('[data-intro-page]').count(), 0);
  });
});

test('I4 the flag is off for kr and vn', () => {
  assert.equal(json('locale/kr/config.json').features.introCards, false);
  assert.notEqual(json('locale/vn/config.json').features.introCards, true);
});
