/**
 * 6f 「다가가기 좋은 타이밍」 본문 = 콘텐츠 팩 `content/ko/scenario.json` `curious.approach` 의 문장(2026-11-25).
 * 컴프의 그 본문 첫 낱말 「오늘은」은 i18n 라벨이 아니라 팩 문장의 일부다 — 정적 자(`comp-block-coverage`)는 팩을 못 보므로 여기서 DOM 으로 본다.
 * 안 보는 것: vi 화면 · 아침/밤 슬롯별 갈래(그날 뽑힌 한 줄만) · 팩 부재 폴백.
 * ⚠️브라우저 시험 — playwright 가 없으면 건너뛴다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const json = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const KO = json('i18n/ko.json');
const APPROACH = Object.values(json('content/ko/scenario.json').curious.approach).flat();
const SEED = {
  'lumi:anonId': 'anon_fixed_curious_timing',
  'lumi:ageConfirmed': '1',
  'lumi:selfBirth': '1990-05-17',
};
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

test('6f 타이밍 카드 본문이 curious.approach 의 문장으로 화면에 선다', { skip: SKIP, timeout: 120000 }, async () => {
  assert.ok(APPROACH.length >= 3, `팩 문장 ${APPROACH.length}`);
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Seoul', locale: 'ko-KR' });
    await ctx.addInitScript((seed) => {
      for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    }, SEED);
    const page = await ctx.newPage();
    await page.clock.setFixedTime(new Date('2026-09-30T09:00:00+09:00'));
    await page.goto(`${base}/public/index.html#/curious`, { waitUntil: 'domcontentloaded' });
    const birth = page.locator('input[inputmode="numeric"]:visible').last();
    await birth.waitFor({ state: 'visible', timeout: 20000 });
    await birth.pressSequentially('19940302', { delay: 5 });
    await page.locator('button', { hasText: KO.curious.reveal }).first().click();
    const hero = page.locator('[data-anchor="hero"]');
    await hero.waitFor({ state: 'visible', timeout: 20000 });
    const title = KO.curious.timingTitle;
    const body = await page.evaluate((label) => {
      const el = [...document.querySelectorAll('#app div')].find((d) => d.textContent === label);
      return el && el.nextElementSibling ? el.nextElementSibling.textContent : null;
    }, title);
    assert.ok(title, '타이밍 제목 키가 없다');
    assert.ok(APPROACH.includes(body), `타이밍 본문이 팩 문장이 아니다: ${body}`);
  } finally {
    await browser.close();
    server.close();
  }
});
