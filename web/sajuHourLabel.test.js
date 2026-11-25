/**
 * 41번 — 상세 사주 카드의 생시 칸: 값을 고르면 「(선택)」과 라벨이 사라지던 것.
 * 고르기 전엔 select 안내 글자 하나, 고른 뒤엔 라벨(onboarding.hourRow + common.optional) 하나(새 키 0 · 겹침 0).
 * 보는 것: 실렌더에서 고르기 전(라벨 없음) · 시진 고른 뒤 · 「몰라요」 뒤(라벨 보임) · KO/VI([VI-TODO] 그대로).
 * 안 보는 것: 라벨의 색·간격 값 · 온보딩/설정의 생시 칸 · 호출 길이 없는 sajuHourFooter.
 * ⚠️playwright 가 없으면 건너뛴다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const dict = (lang) => JSON.parse(readFileSync(join(ROOT, `i18n/${lang}.json`), 'utf8'));
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
};

function serve() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    const file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404).end('not found'); }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` }));
  });
}

const probe = (page) => page.evaluate(() => {
  const wrap = document.querySelector('.saju-hour-select--tone');
  const label = wrap.querySelector('[data-role="saju-hour-label"]');
  return {
    text: label ? label.textContent : null,
    shown: !!label && label.getClientRects().length > 0,
    mutedText: label && label.querySelector('.t-muted') ? label.querySelector('.t-muted').textContent : null,
    value: wrap.querySelector('select').value,
  };
});

for (const lang of ['ko', 'vi']) {
  test(`실렌더 ${lang}: 생시 칸 상시 라벨 — 고르기 전·후 · 몰라요`, { skip: SKIP, timeout: 90000 }, async () => {
    const d = dict(lang);
    const { chromium } = await import('playwright');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Seoul' });
      await ctx.addInitScript((seed) => {
        for (const k of Object.keys(seed)) localStorage.setItem(k, seed[k]);
      }, { 'lumi:anonId': 'anon_fixed_saju', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1993-05-21', 'lumi:lang': lang });
      await ctx.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
      const page = await ctx.newPage();
      await page.goto(`${base}/public/index.html#/today?s=party`);
      await page.locator('[data-act="submit"]').click({ timeout: 20000 });
      await page.locator('[data-act="skip"]').click({ timeout: 20000 });
      await page.locator('details.today-fold > summary').click({ timeout: 20000 });
      const select = page.locator('.saju-hour-select--tone select');
      const want = `${d.onboarding.hourRow} ${d.common.optional}`;
      const check = async (value) => {
        const r = await probe(page);
        assert.deepEqual(r, { text: want, shown: true, mutedText: d.common.optional, value });
      };
      // 고르기 전: 라벨 없음 · 「…(선택)」은 select 에 보이는 안내 글자 하나뿐.
      assert.deepEqual(await probe(page), { text: null, shown: false, mutedText: null, value: '' });
      assert.equal(await select.locator('option:checked').textContent(), d.birth.hourLabel);
      const hour = await select.locator('option').nth(2).getAttribute('value');
      await select.selectOption(hour); // 카드가 통째로 다시 그려진다
      await page.locator('details.today-fold').evaluate((el) => { el.open = true; });
      await check(hour);
      await select.selectOption('unknown');
      await check('unknown');
    } finally {
      await browser.close();
      server.close();
    }
  });
}
