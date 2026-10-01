/**
 * 궁합 면 `{signal}` 15 칸 내림 잠금 — ★판정 `0329 §3` B8 · `0328 §5-B 3`(`0288` 꼴) · 09장 §2 46행.
 *
 *   레이어표(`_workspace/0329/layer-table/layer-table.md`)가 3/3 걸음에서
 *   `{interp}` 와 `{signal}` 이 **같은 밴드 필드**를 읽는다는 전제를 확인했다 — 같은 뜻을 두 번 말하던 줄.
 *   ⇒ **`{signal}` 줄만 화면에서 내린다**(②긴장·③흐름·④이해 — 끌림엔 애초에 없다 · 규약 5 꼬리).
 *   `{interp}` 는 그대로 선다(값·밴드·팩 키 전부 무접촉).
 *
 * P1 ★★실렌더 — ②③④ 에 `.v2-step__signal` 이 **없다** · `.v2-step__interp` 는 **있다**(디스크 팩 값과 바이트 동일).
 * P2 ①끌림은 **그대로**(signal·interp 둘 다 없음 — 규약 5 꼬리 · 회귀 아님).
 * P3 ★뮤테이션 — 내린 줄을 다시 꽂은 사본은 ②③④ 에서 `.v2-step__signal` 이 **다시 선다**(잠금이 실제로 운다).
 *
 * ★대조군은 화면이 계산한 값을 안 믿는다(상수 ⑩) — 밴드는 `judgePair` 로 **다시 계산**하고,
 *   `{interp}` 기대 글자는 `COUPLE_INTERP[step][band]` 로 **디스크 팩을 직접** 찾아 댄다.
 * ⚠️★이 자가 안 보는 것: 픽셀·레이아웃(거터·모양은 `0329 §2-3·§2-6` 다른 축) · `{story}`·`{score}`(무접촉 축) · vi.
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { judgePair } from '../engine/judge.js';
import { COUPLE_INTERP } from './v2CoupleKeys.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
const SCREEN_REL = '/web/screens/v2-couple-steps.js';
const SCREEN_SRC = readFileSync(join(ROOT, 'web/screens/v2-couple-steps.js'), 'utf8');

/** 표본 — 0328 §15-1 3 BASE 표본과 같은 입력. 네 걸음이 전부 선다(직접 재계산으로 확인됨). */
const SAMPLE = Object.freeze({ me: { birth: '1990-05-17', hour: 10 }, target: '1985-02-12' });
const WHEN = '2026-08-05'; // 하네스 시계(tools/harness-clock FIXED_DATE)와 같다.

/** ②③④ 걸음 → 밴드 산식(09장 §1 · `v2-couple-steps.js` 와 같은 식 — ⛔화면 값을 베끼지 않고 다시 잰다). */
function expectedBands(relation) {
  const d = relation.directional;
  const understand = d.aToB && d.bToA
    ? (d.aToB.value <= d.bToA.value ? d.aToB.band : d.bToA.band)
    : (d.aToB ? d.aToB.band : d.bToA.band);
  return { tension: d.aToB.band, flow: d.bToA.band, understand };
}

test('P0 ★대조군 표본이 네 걸음 전부 선다(엔진 필드 직접 확인) — 표본이 썩으면 P1~P3 가 공허해진다', () => {
  const { relation } = judgePair(SAMPLE.me, { birth: SAMPLE.target }, WHEN, null);
  assert.ok(relation.natal.aToB, '끌림이 안 선다 — 표본을 바꿔라');
  assert.ok(relation.directional.aToB, '긴장이 안 선다');
  assert.ok(relation.directional.bToA, '흐름이 안 선다');
});

/* ── {interp} 기대 글자 — 디스크 팩을 직접 찾는다(화면 함수를 안 거친다) ───────── */
test('P0-b ★기대 {interp} 글자가 비어 있지 않다 — sha 대조군이 공허하지 않다', () => {
  const { relation } = judgePair(SAMPLE.me, { birth: SAMPLE.target }, WHEN, null);
  const bands = expectedBands(relation);
  for (const step of ['tension', 'flow', 'understand']) {
    const key = COUPLE_INTERP[step][bands[step]];
    assert.equal(typeof PACK[key], 'string', `팩에 ${key} 가 없다`);
    assert.ok(PACK[key].length > 0, `${step} interp 글자가 비어 있다`);
  }
});

/* ── 실렌더 ─────────────────────────────────────────────────────────── */
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
};
/** @param {Record<string,string>} overrides 경로 → 대신 줄 본문(뮤테이션 사본 · 디스크 무접촉) */
function serve(overrides = {}) {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent((req.url || '/').split('?')[0]);
    if (Object.hasOwn(overrides, path)) {
      res.writeHead(200, { 'content-type': MIME['.js'] });
      res.end(overrides[path]);
      return;
    }
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(body);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      resolve({ server, base: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

/** 네 걸음을 「다음」으로 차례로 걸으며 `.v2-step__signal`·`.v2-step__interp` 유무·글자를 뜬다. */
async function walk(browser, base, s) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await fixClock(ctx);
  await ctx.addInitScript((seed) => {
    localStorage.clear();
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
  }, {
    'lumi:anonId': 'anon_fixed_0329b8', 'lumi:ageConfirmed': '1',
    'lumi:selfBirth': s.me.birth, 'lumi:selfBirthHour': String(s.me.hour),
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  try {
    await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
    await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('#v2c-target').click();
    await page.locator('#v2c-target').type(s.target.replace(/-/g, ''), { delay: 5 });
    await page.locator('.v2-skeleton__go').click();
    await page.locator('[data-face="none"]').first().click({ timeout: 20000 });
    await page.waitForTimeout(300);
    const snaps = [];
    for (let i = 0; i < 4; i += 1) {
      const snap = await page.evaluate(() => {
        const visible = document.querySelector('.v2-step:not([hidden])');
        if (!visible) return null;
        const step = visible.getAttribute('data-couple-step');
        const sig = visible.querySelector('.v2-step__signal');
        const interp = visible.querySelector('.v2-step__interp');
        return {
          step,
          hasSignal: !!sig,
          signalText: sig ? sig.textContent : null,
          hasInterp: !!interp,
          interpText: interp ? interp.textContent : null,
        };
      });
      snaps.push(snap);
      const next = page.locator('.v2-step:not([hidden]) .v2-step__next');
      if (!(await next.count())) break;
      await next.first().click();
      await page.waitForTimeout(100);
    }
    return { snaps, errors };
  } finally {
    await ctx.close();
  }
}

/**
 * ★판정 — 원자료만 받는다(화면 코드를 안 부른다). 문제 목록을 돌려준다(빈 목록 = 맞다).
 * @param {{snaps:object[], errors:string[]}} w
 * @param {{tension:string, flow:string, understand:string}} bands 독립 재계산한 밴드(engine)
 */
export function signalDropProblems(w, bands) {
  const p = [];
  if (w.errors.length) p.push(`pageerror ${w.errors.join(' | ')}`);
  const steps = w.snaps.filter(Boolean).map((x) => x.step);
  if (steps.join(',') !== 'attract,tension,flow,understand') {
    p.push(`걸음 차례 ${steps.join(',') || '0'} — attract,tension,flow,understand 여야 한다`);
    return p;
  }
  for (const x of w.snaps) {
    if (x.step === 'attract') {
      if (x.hasSignal) p.push('attract: {signal} 이 섰다 — 규약 5 꼬리 위반(회귀)');
      if (x.hasInterp) p.push('attract: {interp} 가 섰다 — 규약 5 꼬리 위반(회귀)');
      continue;
    }
    if (x.hasSignal) p.push(`${x.step}: {signal} 이 아직 선다 — 0329 B8 이 내려야 한다`);
    if (!x.hasInterp) p.push(`${x.step}: {interp} 가 사라졌다(회귀) — 이 걸음은 내리는 축이 아니다`);
    else {
      const want = PACK[COUPLE_INTERP[x.step][bands[x.step]]];
      if (x.interpText !== want) p.push(`${x.step}: {interp} 글자 「${x.interpText}」 ≠ 팩 「${want}」`);
    }
  }
  return p;
}

/** ★내린 줄을 다시 꽂은 사본 — 화면 모듈의 그 한 줄만 되살린다(없거나 둘 이상이면 던진다 · 고착 방지). */
export function reinsertSignalLine(src) {
  const anchor = "    if (r.interp) s.appendChild(line('t-body v2-step__interp', r.interp));";
  const dropped = "    if (r.signal) s.appendChild(line('t-body v2-step__signal', r.signal));\n";
  const n = src.split(anchor).length - 1;
  if (n !== 1) throw new Error(`뮤테이션 자리 ${n} 곳 — 한 곳이어야 한다`);
  if (src.includes(dropped.trim())) throw new Error('뮤테이션 대상 줄이 이미 있다 — 고착 방지 실패');
  const out = src.replace(anchor, dropped + anchor);
  assert.notEqual(out, src, '고착 — 뮤테이션이 사본을 안 바꿨다');
  return out;
}

async function walkOn(overrides, sample) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const s = await serve(overrides);
  try {
    return await walk(browser, s.base, sample);
  } finally {
    s.server.close();
    await browser.close();
  }
}

let runs = null;
const realRuns = () => (runs ||= (async () => {
  const out = [];
  for (let i = 0; i < 3; i += 1) out.push(await walkOn({}, SAMPLE));
  return out;
})());

test('P1 ★★실렌더 × 3 — ②③④ {signal} 없음 · {interp} 는 디스크 팩과 바이트 동일 · pageerror 0', { skip: SKIP }, async (tc) => {
  const { relation } = judgePair(SAMPLE.me, { birth: SAMPLE.target }, WHEN, null);
  const bands = expectedBands(relation);
  const real = await realRuns();
  for (const [i, w] of real.entries()) tc.diagnostic(`RAW 회차 ${i + 1} ${JSON.stringify(w.snaps)}`);
  for (const [i, w] of real.entries()) assert.deepEqual(signalDropProblems(w, bands), [], `회차 ${i + 1}`);
  /* 원자료 3 회 동일(요약이 아니라 원자료 전체). */
  assert.deepEqual(real[1].snaps, real[0].snaps, '회차 2 원자료 ≠ 회차 1');
  assert.deepEqual(real[2].snaps, real[0].snaps, '회차 3 원자료 ≠ 회차 1');
});

test('P2 ①끌림은 그대로 — {signal}·{interp} 둘 다 없음(규약 5 꼬리 · 회귀 아님)', { skip: SKIP }, async () => {
  const real = await realRuns();
  for (const w of real) {
    const attract = w.snaps.find((x) => x && x.step === 'attract');
    assert.ok(attract, '끌림 걸음이 안 섰다');
    assert.equal(attract.hasSignal, false);
    assert.equal(attract.hasInterp, false);
  }
});

test('P3 ★뮤테이션 — 내린 줄을 다시 꽂은 사본은 ②③④ 에서 {signal} 이 다시 선다(잠금이 실제로 운다)', { skip: SKIP }, async () => {
  const mutated = reinsertSignalLine(SCREEN_SRC);
  const mutant = await walkOn({ [SCREEN_REL]: mutated }, SAMPLE);
  const { relation } = judgePair(SAMPLE.me, { birth: SAMPLE.target }, WHEN, null);
  const bands = expectedBands(relation);
  const p = signalDropProblems(mutant, bands);
  assert.ok(p.some((x) => x.includes('{signal} 이 아직 선다')), `뮤턴트가 안 울었다 — ${JSON.stringify(p)}`);
  for (const step of ['tension', 'flow', 'understand']) {
    const x = mutant.snaps.find((y) => y && y.step === step);
    assert.equal(x.hasSignal, true, `${step}: 뮤턴트에서도 {signal} 이 없다 — 잠금이 헛돈다`);
  }
});
