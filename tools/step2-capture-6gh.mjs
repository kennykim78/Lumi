/**
 * R3 2단계(육안 승인) 제출물 캡처 — 6g·6h 관계 리포트 묶음.
 *
 * 산출: _workspace/step2-6gh/
 *   comp-6g.png    라이브 컴프 아트보드 6g(결제 전 목차 티저)
 *   comp-6h.png    라이브 컴프 아트보드 6h(아카이브 재열람)
 *   static-6g.png  1단계 정적 이식 결과(web/screens/report-preview.static.js)
 *   static-6h.png  1단계 정적 이식 결과(web/screens/report-archive.static.js)
 *   impl-6g.png    현행 구현 · 결제 **전**(프리뷰 노출 · 본문 0)
 *   impl-6h.png    현행 구현 · 결제 **후**(#/report 아카이브)
 *   impl-6g-paid-inline.png  결제 직후 인라인 본문(경계 확인용)
 *
 * 개발 도구 — 배포 산출물 아님. 읽기/캡처만(엔진·시드·GA4 무접촉).
 *   node tools/step2-capture-6gh.mjs
 */
/**
 * ★원자료(재현성 비교 대상): 캡처 PNG 위주(아래 PNG 규칙)
 *
 * 규칙(CLAUDE.md 상위 조항) — 실렌더 하네스는 **원자료가 N회(≥3) 동일**해야 한다.
 *   · stdout 이 원자료가 아닌 하네스는 **산출 파일**을 비교한다(flow-qa 가 그랬다 — stdout 73B).
 *   · **PNG 규칙**: 픽셀 바이트는 비교하지 않는다(폰트 래스터라이즈가 빌드·환경에 따라 미세하게 다르다).
 *     캡처 하네스는 **산출 개수·치수**와 **동반 stdout 수치**를 비교 대상으로 삼는다.
 *     조용히 빼지 않고 여기 적는 이유: 안 적으면 다음에 "캡처는 어차피 다르니까"로 빠진다.
 *   · **정규화·제외는 목록으로 적고 개수를 찍는다.** 목록에 없는 걸 눈감으면 그건 비교가 아니다.
 *     (현재 정규화 2종: 소요시간 `NNms`/`N.Ns` · ISO 타임스탬프)
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

import { fixedContextOptions, fixClock, clockBanner, FIXED_DATE } from './harness-clock.mjs';
const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PORT = 5187;
const BASE = `http://127.0.0.1:${PORT}`;
const OUT = join(ROOT, '_workspace', 'step2-6gh');
const VIEWPORT = { width: 430, height: 932 };

// parity-capture.mjs 와 동일한 결정론 시드 프로필(실사용자 데이터 아님).
const SEED = {
  // ★ anonId 고정 필수 — getSelfPerson() 이 이걸 person id 로 쓰고 궁합 시드는 정렬 페어 id 라,
  //   안 고정하면 실행마다 점수·밴드색이 달라진다(재현 실패의 실제 원인 · 2026-08-04).
  'lumi:anonId': 'anon_fixed_harness',
  'lumi:selfBirth': '1993-05-21',
  'lumi:selfName': '민수',
  'lumi:selfGender': 'male',
  'lumi:selfBirthHour': '9',
  'lumi:ageConfirmed': '1',
  'lumi:people': JSON.stringify([
    { id: 'p1', nickname: '지훈', birth: '1995-08-15', relation: 'friend' },
    { id: 'p2', nickname: '서연', birth: '1994-03-02', relation: 'date' },
  ]),
};

function startDev() {
  const p = spawn(process.execPath, [join(ROOT, 'tools', 'dev-server.mjs'), '--port', String(PORT)], {
    // 목 API 결정론 — 멤버 id 가 궁합 시드에 들어가 무작위면 측정값이 실행마다 달라진다(하네스 전용).
    env: { ...process.env, LUMI_MOCK_DETERMINISTIC: '1' },
    cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'],
  });
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('dev server timeout')), 15000);
    p.stdout.on('data', (b) => { if (String(b).includes(String(PORT))) { clearTimeout(t); resolve(p); } });
    p.on('error', reject);
  });
}

async function shot(page, name, full = true) {
  await page.screenshot({ path: join(OUT, `${name}.png`), fullPage: full });
  console.log(`${name}.png`);
}

async function captureComp(browser) {
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 480, height: 1000 }, deviceScaleFactor: 2 }));
  await fixClock(ctx);
  const page = await ctx.newPage();
  await page.goto(`${BASE}/_comp-import/live-Yeona-Redesign.dc.html`, { waitUntil: 'networkidle', timeout: 30000 });
  for (const id of ['6g', '6h']) {
    // ★ nextElementSibling 로 잡지 마라 — 배지 행과 아트보드 사이에 주석 블록이 끼면 그걸 찍는다
    //   (2026-07-29 RC3-3 변형 주석 삽입으로 실제 발생). 폰 프레임(border-radius:34px)까지 전진한다.
    const h = await page.evaluateHandle((sid) => {
      const badge = document.getElementById(sid);
      const row = badge && badge.closest('div');
      let n = row && row.nextElementSibling;
      while (n && !/34px/.test(n.getAttribute('style') || '')) n = n.nextElementSibling;
      return n || null;
    }, id);
    const el = h.asElement();
    if (!el) { console.log(`comp-${id}: NOT FOUND`); continue; }
    await el.screenshot({ path: join(OUT, `comp-${id}.png`) });
    console.log(`comp-${id}.png`);
  }
  await ctx.close();
}

async function captureStatic(browser) {
  const ctx = await browser.newContext(fixedContextOptions({ viewport: VIEWPORT, deviceScaleFactor: 2 }));
  await fixClock(ctx);
  const page = await ctx.newPage();
  for (const [id, key] of [['6g', 'report-preview'], ['6h', 'report-archive']]) {
    await page.goto(`${BASE}/web/screens/_static/preview.html?s=${key}`, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(500);
    await shot(page, `static-${id}`);
  }
  await ctx.close();
}

async function captureImpl(browser) {
  const ctx = await browser.newContext(fixedContextOptions({ viewport: VIEWPORT, deviceScaleFactor: 2 }));
  await fixClock(ctx);
  await ctx.addInitScript((seed) => {
    try { for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); } catch {}
  }, SEED);
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));

  // 소개팅 결과 → 리포트 CTA → 6g 프리뷰(결제 전 · 본문 0)
  await page.goto(`${BASE}/public/index.html#/couple?s=date&p=p2`, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(700);
  await page.fill('#app input[type=text]', '1994.03.02').catch(() => {});
  await page.waitForTimeout(300);
  const reveal = page.getByRole('button', { name: /함께 케미 보기|설렘 시그널 보기|결과 보기/ });
  if (await reveal.count()) await reveal.first().click({ timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(1400);

  // 잠금 티저 탭(onUnlock) → 6g 프리뷰 노출(결제 호출 0). ★ 결제 전 상태의 정본 경로.
  const unlock = page.locator('[data-act="unlock"]');
  if (await unlock.count()) await unlock.first().click({ force: true, timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(900);
  await shot(page, 'impl-6g');

  // 결제 전 본문 누출 검사(가드): 15섹션 본문 마커가 DOM 에 있으면 페이월 누수
  const leak = await page.evaluate(() => {
    const txt = document.body.innerText;
    return {
      본문누출: /총평|대화 가이드|점수의 근거|이런 말을 건네보세요/.test(txt),
      가격노출: /4900|4,900/.test(txt),
      목차노출: /리포트에 담기는 내용/.test(txt),
      티저잠금: /남은|잠금|더 보기/.test(txt),
    };
  });
  console.log('결제 전 상태:', JSON.stringify(leak, null, 0));

  // 결제 → 인라인 본문
  const pay = page.locator('[data-act="pay"]');
  if (await pay.count()) await pay.first().click({ timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(2500);
  const afterPay = await page.evaluate(() => {
    const t = document.body.innerText;
    return { 본문: /총평|대화 가이드|점수의 근거/.test(t), 목차: /리포트에 담기는 내용/.test(t) };
  });
  console.log('결제 후 상태:', JSON.stringify(afterPay));
  await shot(page, 'impl-6g-paid-inline');

  // 6h 아카이브 재열람
  await page.goto(`${BASE}/public/index.html#/report`, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(1200);
  await shot(page, 'impl-6h');

  const after = await page.evaluate(() => ({
    sections: document.querySelectorAll('.report-section, [data-report-section]').length,
    text: document.body.innerText.slice(0, 200),
  }));
  console.log('아카이브:', JSON.stringify(after));
  if (errs.length) console.log('pageerror:', errs);
  else console.log('pageerror: 0');
  await ctx.close();
}

await mkdir(OUT, { recursive: true });
const dev = await startDev();
const browser = await chromium.launch();
try {
  await captureComp(browser);
  await captureStatic(browser);
  await captureImpl(browser);
} finally {
  await browser.close();
  dev.kill();
}
console.log('→', OUT);
