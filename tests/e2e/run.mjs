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

const URL = `http://127.0.0.1:${PORT}/public/index.html`;
// 정적 로컬 실행에서 의도적으로 부재하는 리소스(회귀 아님):
//  - config.js: Vercel buildCommand 가 생성(로컬 부재 = apiBase/gaId 빈값 폴백, 설계상 정상)
//  - favicon.ico: 미제공
const BENIGN_404 = [/\/config\.js(\?|$)/, /favicon\.ico(\?|$)/];

/** 새 페이지 + 에러 수집기(JS오류·비화이트리스트 4xx). */
async function newPageWithErrors(context, sink) {
  const page = await context.newPage();
  page.on('pageerror', (e) => sink.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource/i.test(m.text())) {
      sink.push('console: ' + m.text());
    }
  });
  page.on('response', (r) => {
    const s = r.status();
    if (s >= 400 && !BENIGN_404.some((re) => re.test(r.url()))) {
      sink.push(`resource ${s}: ${r.url()}`);
    }
  });
  return page;
}

const server = await startServer();
const browser = await chromium.launch();
const errors = [];
try {
  // ── A) 첫 실행 온보딩 회귀 가드(W6-1): 미확인 컨텍스트에서 스플래시→내 정보 온보딩이
  //    나오고, hashchange 로 우회되지 않는가.
  //    (과거 버그: hashchange 리스너가 게이트보다 먼저 등록돼 #/couple 이 게이트를 우회.
  //     이제 게이트는 온보딩(연령 통합)으로 대체 — 내 정보 폼은 생일 입력 1개.)
  {
    const ctx = await browser.newContext(); // 저장소 비어 있음 = 최초 진입(온보딩)
    const page = await newPageWithErrors(ctx, errors);
    await page.goto(URL, { waitUntil: 'networkidle', timeout: 30000 });
    // 스플래시(≤1.2s) → 내 정보 온보딩(생일 입력 정확히 1개 노출 = 내 정보 화면).
    await page.waitForSelector('input[type=date]', { timeout: 10000 });
    const dateOnOnboarding = await page.locator('input[type=date]').count();
    if (dateOnOnboarding !== 1) fail(`onboarding profile must have exactly 1 date input, got ${dateOnOnboarding}`);
    // 해시 우회 시도 → 온보딩 유지(hashchange 리스너 미등록 · 궁합=date input 2개 미노출).
    await page.evaluate(() => { location.hash = '#/couple'; });
    await page.waitForTimeout(1200);
    const afterBypass = await page.locator('input[type=date]').count();
    if (afterBypass !== 1) fail(`onboarding BYPASSED via hashchange — couple screen rendered (date inputs=${afterBypass})`);
    await ctx.close();
  }

  // ── C) 온보딩 완료 → 홈 → 궁합 "나" 칩(W6-1·W6-2): 내 정보 저장 후 재입력 요구 0.
  {
    const ctx = await browser.newContext(); // 저장소 비어 있음 = 온보딩
    const page = await newPageWithErrors(ctx, errors);
    await page.goto(URL, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForSelector('input[type=date]', { timeout: 10000 }); // 내 정보 폼
    await page.locator('input[type=date]').first().fill('1996-04-12');
    await page.locator('.btn--primary').first().click(); // 시작하기 → 저장·confirmAge
    await page.waitForSelector('h1', { timeout: 10000 }); // 홈 렌더(온보딩 종료)
    // 궁합 진입 → A=나 칩(self-chip), 상대만 폼 → date input 1개(내 생일 재입력 0).
    await page.evaluate(() => { location.hash = '#/couple'; });
    await page.waitForSelector('.self-chip', { timeout: 10000 });
    const coupleDates = await page.locator('input[type=date]').count();
    if (coupleDates !== 1) fail(`couple with self must show 1 date input (B only), got ${coupleDates}`);
    // 재방문(리로드) → 온보딩 미재노출(스플래시 0 · 바로 홈).
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('h1', { timeout: 10000 });
    const splashAgain = await page.locator('.onboarding-splash').count();
    if (splashAgain !== 0) fail('returning user must skip onboarding (no splash on reload)');
    await ctx.close();
  }

  // ── B) 핵심 루프: 연령 확인 상태에서 궁합 reveal(게이트와 격리 — 확인 플래그 선주입).
  const ctx = await browser.newContext();
  await ctx.addInitScript(() => {
    try { localStorage.setItem('lumi:ageConfirmed', '1'); } catch {}
  });
  const page = await newPageWithErrors(ctx, errors);

  // 1) 홈 렌더(h1 존재 = app.js 부팅·i18n·라우팅 정상).
  await page.goto(URL, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForSelector('h1', { timeout: 10000 });

  // 2) 2인 궁합 진입(해시 라우팅) → 생일 입력 2개 노출.
  await page.evaluate(() => { location.hash = '#/couple'; });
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
    console.log(`✓ E2E PASS · age gate blocks hash-bypass · home rendered · couple reveal · chemistry score=${score} · console errors=0`);
  }
} catch (e) {
  fail(e && e.message ? e.message : String(e));
} finally {
  await browser.close();
  server.close();
}
