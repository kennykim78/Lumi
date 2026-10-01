/**
 * 궁합 12b **캡션 모양** 잠금 — ★판정 `0329 §2-6`·§3 B4 · `0328 §15-1` 5 · 컴프 `RC20-H` 12b.
 *
 *   P1 「빠진 까닭」 안내(`couple-null-note`)와 `{precisionNote}`(태어난 시각 줄)는 **같은 캡션 부품**이다
 *      — 알약(배경·테두리·반경·안쪽여백) **0**이고, 둘의 글자 크기·굵기·줄 높이·색이 **같다**.
 *   P2 ★그 전엔 `.v2-step__precision` 이 오늘 면(4d)과 **같은 클래스**를 공유해 궁합 면에서도 알약으로
 *      샜다(`public/assets/v2-today.css:560` 「컴프 4d ③ 알약」 — 궁합 12b 는 다른 컴프다). 이 시험은
 *      **궁합 면 한정** 모양만 벗긴다 — 오늘 면 4d 자신의 알약은 건드리지 않는다(아래 P3).
 *   P3 오늘 면 4d 의 `.v2-step__precision` 알약은 **그대로**(회귀 아님 — 다른 화면 · 다른 컴프).
 *   P4 글자(sha256) 전후 동일 — 모양만 바꾼다(판정 §2-6 「글자 불변」).
 *
 * ★대조군: 안내 줄과 정확히 같은 부모(`.v2-steps__steps`)에 선 **다른 캡션**(`.v2-step__note`)과
 *   계산 스타일을 직접 비교한다(코드 상수를 다시 베끼지 않는다 — 「같다」를 자기 자신에게 묻는다).
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { judgePair } from '../engine/judge.js';
import { PRECISION_BIRTHTIME } from './v2StepKeys.js';
import * as screen from './screens/v2-couple-steps.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));

const WHEN = '2026-08-05';
/* onlyB — 상대(them) 쪽 strength.band 가 uncertain + hourMissing → precision:true(v2CoupleNull.test.js N2 와 같은 표본). */
const SAMPLE_ONLY_B = { me: { birth: '1990-05-17', hour: 10 }, target: '1960-07-07' };

const sha256 = (s) => createHash('sha256').update(s || '', 'utf8').digest('hex');

test('P0 ★표본이 정말 precision:true 다(엔진 필드) — 표본이 썩으면 P1~P4 가 공허해진다', () => {
  const paired = judgePair(SAMPLE_ONLY_B.me, { birth: SAMPLE_ONLY_B.target }, WHEN, null);
  const note = screen.coupleNullNote(paired);
  assert.deepEqual(note, { key: screen.COUPLE_NULL_KEY.them, precision: true });
});

/* ── 소스 쪽 글자(sha256 전후 비교의 기준 — DOM 과 따로 다시 센다) ───────────── */
const EXPECT_SHA = Object.freeze({
  note: sha256(KO.v2steps.coupleNullThem),
  precision: sha256(PACK[PRECISION_BIRTHTIME]),
});

test('P0-b ★소스 글자가 비어 있지 않다 — sha 대조군이 공허하지 않다', () => {
  assert.equal(typeof KO.v2steps.coupleNullThem, 'string');
  assert.ok(KO.v2steps.coupleNullThem.length > 0);
  assert.equal(typeof PACK[PRECISION_BIRTHTIME], 'string');
  assert.ok(PACK[PRECISION_BIRTHTIME].length > 0);
});

/* ── 실렌더 ─────────────────────────────────────────────────────────── */
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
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
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      resolve({ server, base: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

let walked = null;
function walkCouple() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
    const { fontsInPage } = await import('./v2FontProbe.js');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
      await fixClock(ctx);
      await ctx.addInitScript((seed) => {
        localStorage.clear();
        for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
      }, {
        'lumi:anonId': 'anon_fixed_0329b4', 'lumi:ageConfirmed': '1',
        'lumi:selfBirth': SAMPLE_ONLY_B.me.birth, 'lumi:selfBirthHour': String(SAMPLE_ONLY_B.me.hour),
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(15000);
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
      await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
      await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
      await page.locator('#v2c-target').click();
      await page.locator('#v2c-target').type(SAMPLE_ONLY_B.target.replace(/-/g, ''), { delay: 5 });
      await page.locator('.v2-skeleton__go').click();
      await page.locator('[data-face="none"]').first().click({ timeout: 20000 });
      await page.waitForTimeout(300);
      await page.evaluate(fontsInPage);                   // ★글꼴 적재 대기(레이아웃을 재는 시험의 전제 — v2FontProbe.js 공유 몸)

      const result = await page.evaluate(() => {
        const sig = (cs) => ({
          background: cs.backgroundColor,
          borderStyle: cs.borderTopStyle,
          borderRadius: cs.borderRadius,
          padding: [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].join(' '),
          fontSize: cs.fontSize,
          fontWeight: cs.fontWeight,
          lineHeight: cs.lineHeight,
          color: cs.color,
        });
        const root = document.querySelector('.v2-steps--couple');
        const note = root.querySelector('[data-comp-pending="couple-null-note"]');
        const precision = root.querySelector('.v2-steps__steps .v2-step__precision');
        return {
          noteText: note ? note.textContent : null,
          precisionText: precision ? precision.textContent : null,
          noteSig: note ? sig(getComputedStyle(note)) : null,
          precisionSig: precision ? sig(getComputedStyle(precision)) : null,
        };
      });
      return { ...result, errors };
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return walked;
}

test('P1 ★★12b `{precisionNote}` = 알약 0 — 배경 투명 · 테두리 없음 · 반경 0 · 안쪽여백 0', { skip: SKIP }, async () => {
  const r = await walkCouple();
  assert.deepEqual(r.errors, [], 'pageerror');
  assert.ok(r.precisionSig, '궁합 면에 precisionNote 가 안 섰다 — 표본이 썩었다');
  assert.equal(r.precisionSig.background, 'rgba(0, 0, 0, 0)', '배경(알약 바탕)이 남았다');
  assert.equal(r.precisionSig.borderStyle, 'none', '테두리(알약 선)가 남았다');
  assert.equal(r.precisionSig.borderRadius, '0px', '반경(알약 모서리)이 남았다');
  assert.equal(r.precisionSig.padding, '0px 0px 0px 0px', '안쪽여백(알약 속)이 남았다');
});

test('P2 ★★12b 안내 줄과 `{precisionNote}` 는 같은 캡션 부품 — 계산 스타일 동일(대조군 = 같은 부모의 다른 캡션)', { skip: SKIP }, async () => {
  const r = await walkCouple();
  assert.ok(r.noteSig && r.precisionSig, '안내 또는 precisionNote 가 안 섰다');
  assert.deepEqual(r.precisionSig, r.noteSig, '12b 안내 줄과 precisionNote 의 모양이 다르다 — 같은 캡션 부품이어야 한다');
});

test('P3 ★오늘 면(4d) `.v2-step__precision` 알약은 그대로 — 이 수정은 궁합 면 한정이다(회귀 아님)', { skip: SKIP }, async () => {
  walked = null; // 새 컨텍스트(오늘 면)
  const { chromium } = await import('playwright');
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const { fontsInPage } = await import('./v2FontProbe.js');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
    await fixClock(ctx);
    await ctx.addInitScript((seed) => {
      localStorage.clear();
      for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    }, { 'lumi:anonId': 'anon_fixed_0329b4_today', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1960-01-06' }); // 시 없음 → precisionNote
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
    await page.goto(`${base}/public/index.html#/v2/today`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(500);
    await page.evaluate(fontsInPage);
    const found = await page.evaluate(() => {
      const el = document.querySelector('.v2-steps--today .v2-step__precision, .v2-steps:not(.v2-steps--couple) .v2-step__precision');
      if (!el) return null;
      const cs = getComputedStyle(el);
      return { background: cs.backgroundColor, borderStyle: cs.borderTopStyle, borderRadius: cs.borderRadius };
    });
    assert.deepEqual(errors, [], 'pageerror(오늘 면)');
    if (found) {
      assert.notEqual(found.background, 'rgba(0, 0, 0, 0)', '오늘 면 알약 배경이 사라졌다 — 궁합 한정 수정이 새야 하는데 샜다');
      assert.equal(found.borderRadius, '18px', '오늘 면 알약 반경이 바뀌었다(토큰 --v2-radius-bar)');
    }
  } finally {
    await browser.close();
    server.close();
  }
});

test('P4 ★★캡션 글자 sha256 — DOM 렌더 == 소스(KO 팩) · 전후 동일(모양만 바뀐다)', { skip: SKIP }, async () => {
  const r = await walkCouple();
  assert.equal(sha256(r.noteText), EXPECT_SHA.note, '안내 글자 sha256 이 소스와 다르다');
  assert.equal(sha256(r.precisionText), EXPECT_SHA.precision, 'precisionNote 글자 sha256 이 소스와 다르다');
});
