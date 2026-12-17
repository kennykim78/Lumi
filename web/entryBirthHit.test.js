/**
 * FX-F ④ — 생년월일 입력 칸(v1 궁합 입구: 친구 1 · 친구 둘 2 · 소개팅 1)의 히트 높이 < 44 → 보이지 않는 히트만 ≥ 44(외형 diff 0).
 *   측정 근거(0433 · `_workspace/0433/fxf/hit.mjs`): 실브라우저 360 · 390 에서 input 의 elementFromPoint 연속 구간 높이 = 37(가로 270 · 300).
 *   뒤로 ‹ 는 같은 방법으로 49 × 48(≥ 44) → **측정으로 닫음**(옛 survey 의 36 은 fixture 마운트 산물). 한국 라이브 경로(v2CoupleDoor 켬)는 82 · 이 칸은 안 나온다 —
 *   v1 입구는 플래그 꺼짐(VN config) 에서만 나오므로 시험은 `lumi:flagOverrides {"v2CoupleDoor":false}` 로 그 길을 연다.
 *
 *   B1 ★히트 높이 ≥ 44 — 네 칸(friendBirth · birthA · birthB · partnerBirth) × 360 · 390.
 *   B2 ★보이는 박스 불변 — 칸을 감싼 둥근 상자(= 보이는 면)의 rect 와 그 영역 스크린샷 바이트 sha 가 변경 전 값과 같다(외형 diff 0).
 *       ※ sha 는 기록 플랫폼(win32)에서만 단언 · 그 밖은 건너뛰고 diagnostic 으로 말한다(rect 는 전 플랫폼).
 *   B3 3 회 원자료 동일.
 *
 *   B1b 패딩 면을 실제로 눌러 칸에 포커스가 가는지(칸 자체 높이는 v1 판 37 — I6 / 상자는 label · 외형 0).
 *
 * 관측 범위(적는다): Chromium 1종 · 라이트 · ko · 칸 비어 있음(placeholder 상태 · 포커스 0 → 캐럿 0). 안 보는 것: 입력된 글자 · 포커스 링(outline:none 이 원래) · 다크 · vi · iOS 키보드 · 실기기 손가락.
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

/** 변경 전(HEAD 9e8ae70) 값 — 보이는 상자 rect(w,h)와 영역 스크린샷 sha. 키 = `폭/역할`. */
const BASELINE = {
  // 12/17: friendBirth moved by the new 44px back button (box unchanged).
  '360/friendBirth': { box: [312, 69], sha: 'ac7934030705015a' },'360/birthA': { box: [312, 69], sha: 'e786bc35f3f69c10' },
  '360/birthB': { box: [312, 69], sha: '37446df7b3587ac6' }, '360/partnerBirth': { box: [312, 69], sha: 'e786bc35f3f69c10' },
  '390/friendBirth': { box: [342, 69], sha: 'd95bf8f2142094e0' },'390/birthA': { box: [342, 69], sha: '7da1f2fb956f938c' },
  '390/birthB': { box: [342, 69], sha: '1d5ae8b946382178' }, '390/partnerBirth': { box: [342, 69], sha: '7da1f2fb956f938c' },
};

/** ★sha 기준값은 Windows(win32) Chromium 에서 기록됐다(defffab). 다른 플랫폼(CI = Linux)은 글자 래스터라이즈가 달라 같은 면도 바이트가 다르다
 *  (CI run 43824449637 — rect 는 일치 · sha 만 다름). 그래서 sha 단언은 기록 플랫폼에서만 건다 · 본체인 rect(box) 불변은 모든 플랫폼에서 건다.
 *  LUMI_SHA_PLATFORM 은 시험 안 주입(다른 플랫폼 경로를 이 PC 에서 시험하기 위함 · 제품 코드 아님). */
const SHA_BASELINE_PLATFORM = 'win32';
const PLATFORM_KEY = process.env.LUMI_SHA_PLATFORM || process.platform;
const SHA_ENFORCED = PLATFORM_KEY === SHA_BASELINE_PLATFORM;

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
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
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => { server.off('error', reject); resolve({ server, base: `http://127.0.0.1:${server.address().port}` }); });
  });
}

const SEED = { 'lumi:anonId': 'anon_fixed_hit', 'lumi:selfBirth': '1990-01-01', 'lumi:selfName': '예시', 'lumi:selfGender': 'male', 'lumi:ageConfirmed': '1', 'lumi:onboarded': '1',
  'lumi:flagOverrides': JSON.stringify({ v2CoupleDoor: false }) };

/** 한 칸의 히트 높이 · 보이는 상자 rect · 상자 스크린샷 sha. */
async function measure(page, role) {
  const sel = `input[data-role="${role}"]`;
  await page.locator(sel).scrollIntoViewIfNeeded();
  await page.evaluate(async () => { await document.fonts.ready; });
  const m = await page.evaluate((s) => {
    const el = document.querySelector(s);
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect();
    /* 칸을 감싼 label 의 면 = 칸의 히트(탭하면 label 이 칸에 포커스를 준다 · 아래 padFocus 가 실제로 눌러 본다). */
    const lab = el.closest('label');
    const owns = (h) => !!h && (h === el || el.contains(h) || (!!lab && lab.contains(el) && (h === lab || lab.contains(h))));
    const cx = Math.round(r.left + r.width / 2); const cy = Math.round(r.top + r.height / 2);
    let top = cy; while (top > 0 && owns(document.elementFromPoint(cx, top - 1))) top--;
    let bot = cy; while (bot < innerHeight - 1 && owns(document.elementFromPoint(cx, bot + 1))) bot++;
    const box = el.parentElement.getBoundingClientRect();
    return { hitH: bot - top + 1, box: [Math.round(box.width * 100) / 100, Math.round(box.height * 100) / 100] };
  }, sel);
  const png = await page.locator(sel).locator('xpath=..').screenshot();
  return { role, hitH: m.hitH, box: m.box, sha: createHash('sha256').update(png).digest('hex').slice(0, 16) };
}

/** B1b 실제 탭 — 칸 위쪽 가장자리(패딩 면)를 눌러 포커스가 칸으로 가는가(히트가 말뿐이 아니라는 증거).
 *  ★같은 화면의 모든 칸 측정(스크린샷)이 끝난 뒤에만 부른다 — 포커스가 월 · 일 고르개를 펼쳐 옆 칸 면을 흔든다(앞 시도에서 sha 가 흔들렸다). */
async function padTap(page, o) {
  const sel = `input[data-role="${o.role}"]`;
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  const pt = await page.evaluate((q) => { const el = document.querySelector(q); el.scrollIntoView({ block: 'center' }); const b = el.closest('label').getBoundingClientRect(); return [Math.round(b.left + b.width / 2), Math.round(b.top + 4)]; }, sel);
  await page.mouse.click(pt[0], pt[1]);
  o.padFocus = await page.evaluate((q) => document.activeElement === document.querySelector(q), sel);
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await page.mouse.move(0, 0);
}

async function run(browser, base, width) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, locale: 'ko-KR', colorScheme: 'light', timezoneId: 'Asia/Seoul' });
  await ctx.clock.setFixedTime(new Date('2026-08-05T09:00:00+09:00'));
  await ctx.addInitScript((s) => { if (localStorage.getItem('__seeded')) return; localStorage.setItem('__seeded', '1'); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, SEED);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const open = async (hash) => { await page.goto(`${base}/public/index.html${hash}`); await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForTimeout(700); };
  const out = [];
  await open('#/couple?s=bond');
  await page.waitForSelector('input[data-role="friendBirth"]', { timeout: 15000 });
  out.push(await measure(page, 'friendBirth'));
  await padTap(page, out[0]);
  await page.click('[data-mode="pair"]');
  await page.waitForSelector('input[data-role="birthA"]', { timeout: 15000 });
  out.push(await measure(page, 'birthA'));
  out.push(await measure(page, 'birthB'));
  await padTap(page, out[1]); await padTap(page, out[2]);
  await open('#/couple?s=date');
  await page.waitForSelector('input[data-role="partnerBirth"]', { timeout: 15000 });
  out.push(await measure(page, 'partnerBirth'));
  await padTap(page, out[3]);
  await ctx.close();
  return { width, out, errors };
}

test('B1~B3 생년월일 칸 히트 ≥ 44 · 보이는 상자 불변 · 3회 원자료 동일', { skip: SKIP, timeout: 600000 }, async (t) => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const raws = [];
  try {
    for (let i = 0; i < 3; i++) raws.push(JSON.stringify([await run(browser, base, 360), await run(browser, base, 390)]));
  } finally { await browser.close(); server.close(); }
  assert.equal(new Set(raws).size, 1, `B3 3회 원자료 동일 ${raws.join(' | ')}`);
  const runs = JSON.parse(raws[0]);
  t.diagnostic(`관측 ${runs.reduce((n, r) => n + r.out.length, 0)}칸 · RAW ${JSON.stringify(runs.map((r) => r.out.map((o) => [r.width, o.role, o.hitH, o.box.join('x'), o.sha])))}`);
  let shaSkipped = 0;
  for (const r of runs) {
    assert.deepEqual(r.errors, []);
    assert.equal(r.out.length, 4, '네 칸');
    for (const o of r.out) {
      assert.equal(o.padFocus, true, `B1b ${r.width} ${o.role} 패딩 면 탭 → 칸 포커스`);
      assert.ok(o.hitH >= 44, `B1 ${r.width} ${o.role} 히트 높이 ${o.hitH} ≥ 44`);
      const base0 = BASELINE[`${r.width}/${o.role}`];
      assert.ok(base0, `기준값 없음 ${r.width}/${o.role}`);
      assert.deepEqual(o.box, base0.box, `B2 ${r.width} ${o.role} 보이는 상자 rect`);
      if (SHA_ENFORCED) assert.equal(o.sha, base0.sha, `B2 ${r.width} ${o.role} 영역 스크린샷 바이트`);
      else shaSkipped++;
    }
  }
  /* 건너뛴 사실을 말한다(조용히 빼지 않는다) — 이 칸들은 rect(box)만 잠겼고 픽셀 바이트는 안 봤다. */
  t.diagnostic(SHA_ENFORCED
    ? `B2 sha 단언 ${runs.reduce((n, r) => n + r.out.length, 0)}칸 적용 · 플랫폼 ${PLATFORM_KEY}`
    : `B2 sha 단언 건너뜀 ${shaSkipped}칸 · 플랫폼 ${PLATFORM_KEY} ≠ 기준 기록 플랫폼 ${SHA_BASELINE_PLATFORM} — 못 보는 축: 이 플랫폼의 픽셀 바이트(폰트 래스터라이즈가 달라 기준값이 안 맞는다) · rect 불변(box deepEqual)은 그대로 단언`);
});
