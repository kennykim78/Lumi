/**
 * LUMI — 핵심 루프 회귀 E2E (Playwright · 백엔드 불필요 · Tier 2 T1)
 *
 * 스코프(review-feedback §1 "Playwright 1본"): PHP+MySQL 없이 돌아가는 **클라 결정론 경로**를
 * 고정한다 — 홈 렌더 → 2인 궁합(#/couple) 생일 2개 입력 → reveal → ChemistryCard 점수 렌더.
 * 이 경로가 엔진(generatePairwise)↔UI(ChemistryCard) 경계의 최대 회귀 표면.
 * (방/파티 루프 E2E 는 백엔드 필요 → 별도 후속. 워크오더 발견사항 참조.)
 *
 * 의존: playwright(브라우저 포함). 정적 서버는 내장(repo 루트 서빙) — 외부 도구 0.
 * 종료코드: 성공 0 / 실패 1(어설션·콘솔에러). CI(.github/workflows/ci.yml)에서 호출.
 */
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..', '..'));
const PORT = 4173;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
};

/** 최소 정적 서버(repo 루트). 경로 이탈(..) 차단. */
function startServer() {
  const server = createServer(async (req, res) => {
    try {
      const url = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = url === '/' ? '/public/index.html' : url;
      const abs = normalize(join(ROOT, rel));
      if (!abs.startsWith(ROOT)) {
        res.writeHead(403).end('forbidden');
        return;
      }
      const buf = await readFile(abs);
      const ext = abs.slice(abs.lastIndexOf('.')).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      res.end(buf);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  return new Promise((resolve) => server.listen(PORT, '127.0.0.1', () => resolve(server)));
}

function fail(msg) {
  console.error('✖ E2E FAIL:', msg);
  process.exitCode = 1;
}

const server = await startServer();
const browser = await chromium.launch();
const errors = [];
try {
  const page = await (await browser.newContext()).newPage();
  // 정적 로컬 실행에서 의도적으로 부재하는 리소스(회귀 아님):
  //  - config.js: Vercel buildCommand 가 생성(로컬 부재 = apiBase/gaId 빈값 폴백, 설계상 정상)
  //  - favicon.ico: 미제공
  const BENIGN_404 = [/\/config\.js(\?|$)/, /favicon\.ico(\?|$)/];
  // JS 실행 오류(uncaught) = 하드 실패.
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  // 콘솔 error 중 리소스 로드 실패 문구는 아래 response 리스너가 정밀 판정하므로 제외.
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource/i.test(m.text())) {
      errors.push('console: ' + m.text());
    }
  });
  // 깨진 리소스(4xx/5xx) — 화이트리스트 외 URL 만 실패(누락 엔진 모듈 등 실회귀 포착).
  page.on('response', (r) => {
    const s = r.status();
    const u = r.url();
    if (s >= 400 && !BENIGN_404.some((re) => re.test(u))) {
      errors.push(`resource ${s}: ${u}`);
    }
  });

  // 1) 홈 렌더(h1 존재 = app.js 부팅·i18n·라우팅 정상).
  await page.goto(`http://127.0.0.1:${PORT}/public/index.html`, {
    waitUntil: 'networkidle',
    timeout: 30000,
  });
  await page.waitForSelector('h1', { timeout: 10000 });

  // 2) 2인 궁합 진입(해시 라우팅) → 생일 입력 2개 노출.
  await page.evaluate(() => {
    location.hash = '#/couple';
  });
  await page.waitForSelector('input[type=date]', { timeout: 10000 });
  const dateCount = await page.locator('input[type=date]').count();
  if (dateCount < 2) fail(`expected 2 date inputs, got ${dateCount}`);

  // 3) 결정론 입력(고정 생일) → reveal.
  await page.locator('input[type=date]').nth(0).fill('1996-04-12');
  await page.locator('input[type=date]').nth(1).fill('1993-11-08');
  await page.locator('.btn--block').first().click();

  // 4) ChemistryCard 렌더 + 점수 정수[0..100] 어설션(엔진↔UI 경계).
  await page.waitForSelector('.chemistry-card__score', { timeout: 10000 });
  const scoreText = (await page.locator('.chemistry-card__score').first().textContent()) || '';
  const score = Number(scoreText.trim());
  if (!Number.isInteger(score) || score < 0 || score > 100) {
    fail(`chemistry score not a valid 0..100 integer: "${scoreText}"`);
  }
  const hasNames = await page.locator('.chemistry-card__names').count();
  if (hasNames < 1) fail('chemistry-card names not rendered');

  if (errors.length) fail('console errors: ' + JSON.stringify(errors));

  if (!process.exitCode) {
    console.log(`✓ E2E PASS · home rendered · couple reveal · chemistry score=${score} · console errors=0`);
  }
} catch (e) {
  fail(e && e.message ? e.message : String(e));
} finally {
  await browser.close();
  server.close();
}
