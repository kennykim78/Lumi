/**
 * 궁합 12b **캡션 모양** 잠금 — ★판정 `0329 §2-6`·§3 B4 · `0328 §15-1` 5 · 컴프 `RC20-H` 12b.
 *
 *   P1 「빠진 까닭」 안내(`data-role=coupleNull`)와 `{precisionNote}`(태어난 시각 줄)는 **같은 캡션 부품**이다
 *      — 알약(배경·테두리·반경·안쪽여백) **0**이고, 둘의 글자 크기·굵기·줄 높이·색이 **같다**.
 *   P2 ★그 전엔 `.v2-step__precision` 이 오늘 면(4d)과 **같은 클래스**를 공유해 궁합 면에서도 알약으로
 *      샜다(`public/assets/v2-today.css:560` 「컴프 4d ③ 알약」 — 궁합 12b 는 다른 컴프다). 이 시험은
 *      **궁합 면 한정** 모양만 벗긴다 — 오늘 면 4d 자신의 알약은 건드리지 않는다(아래 P3).
 *   P3 오늘 면 4d 의 `.v2-step__precision` 알약은 **그대로**(회귀 아님 — 다른 화면 · 다른 컴프).
 *   P4 글자(sha256) 전후 동일 — 모양만 바꾼다(판정 §2-6 「글자 불변」).
 *
 * ★대조군 = **컴프**(qa 0329 B4 후속): 앞 판 P2 는 안내 줄(`.v2-step__note`)과만 비교해, 둘 다 컴프와 다른 색
 *   (`--v2-ink-tertiary`)·사이 0 인 채로 초록이었다 — 코드끼리 같았을 뿐이다. 이제 P2 는 같은 시험 안에서
 *   `_comp-import/incoming/RC20-H-couple.dc.html` 12b 를 **직접 렌더해 잰 값**(색 · 안내→시각 줄 · 시각 줄→다음)과
 *   비교하고, 색은 코드 쪽에서 **해석된 `--v2-ink-secondary`** 와도 같아야 한다(토큰 경유 확인).
 * ★P3 는 궁합 면을 먼저 들러 `v2-couple.css` 를 실은 뒤(면 옷은 면에 들어갈 때 실린다 — 안 실리면 새는 것을 못 본다)
 *   오늘 면 4d 의 시각 줄이 **실제로 선 상태**(걸음 ② 만세력 「펼치기」 뒤)까지 걸어가서 잰다 —
 *   못 찾으면 던진다(앞 판은 `if (found)` 라 노드가 없어도 초록이었다 · 공허).
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import { earlierTodayConfig } from '../tests/helpers/earlier-today.mjs';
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
    res.end(earlierTodayConfig(file, body));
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
        localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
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
        const note = root.querySelector('[data-role="coupleNull"]');
        const precision = root.querySelector('.v2-steps__steps .v2-step__precision');
        /* 시각 줄 다음에 **보이는** 형제(숨은 걸음은 높이 0 — 건너뛴다). */
        let next = precision && precision.nextElementSibling;
        while (next && next.getBoundingClientRect().height === 0) next = next.nextElementSibling;
        /* ★토큰 해석값 — 같은 면 안에 잠깐 세운 노드의 계산 색(코드 상수를 베끼지 않는다). */
        const probe = document.createElement('div');
        probe.style.color = 'var(--v2-ink-secondary)';
        root.appendChild(probe);
        const inkSecondary = getComputedStyle(probe).color;
        probe.remove();
        const top = (el) => el.getBoundingClientRect().top;
        const bottom = (el) => el.getBoundingClientRect().bottom;
        return {
          inkSecondary,
          gapNotePrec: note && precision ? top(precision) - bottom(note) : null,
          gapPrecNext: precision && next ? top(next) - bottom(precision) : null,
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

/* ── 컴프 12b 실측(대조군) — 같은 정적 서버로 컴프 파일을 렌더해 잰다(값을 시험에 베끼지 않는다) ── */
let compWalked = null;
function walkComp() {
  compWalked ||= (async () => {
    const { chromium } = await import('playwright');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const ctx = await browser.newContext({ viewport: { width: 1600, height: 1200 } });
      const page = await ctx.newPage();
      await page.goto(`${base}/_comp-import/incoming/RC20-H-couple.dc.html`, { waitUntil: 'load' });
      return await page.evaluate(() => {
        const p = document.querySelector('[data-role="precisionNote"]');
        if (!p) return null;
        const n = p.previousElementSibling;
        const nx = p.nextElementSibling;
        return {
          noteRole: n && n.getAttribute('data-role'),
          frameWidth: p.parentElement.getBoundingClientRect().width,
          noteColor: n && getComputedStyle(n).color,
          precisionColor: getComputedStyle(p).color,
          gapNotePrec: n ? p.getBoundingClientRect().top - n.getBoundingClientRect().bottom : null,
          gapPrecNext: nx ? nx.getBoundingClientRect().top - p.getBoundingClientRect().bottom : null,
        };
      });
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return compWalked;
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

test('P2 ★★12b 안내 줄 · `{precisionNote}` = **컴프 실측값** — 색(해석된 `--v2-ink-secondary`) · 안내→시각 줄 · 시각 줄→다음 사이', { skip: SKIP }, async () => {
  const [r, c] = await Promise.all([walkCouple(), walkComp()]);
  assert.ok(c, '컴프 12b 에 [data-role=precisionNote] 가 없다 — 대조군이 썩었다');
  assert.equal(c.noteRole, 'coupleNull', '컴프 12b 시각 줄 바로 위가 안내 줄이 아니다 — 대조군이 썩었다');
  assert.equal(c.frameWidth, 430, '컴프 12b 틀 폭이 430 이 아니다');
  /* ★대조군이 공허하지 않다 — 사이가 0 이면 「같다」가 아무것도 뜻하지 않는다. */
  assert.ok(c.gapNotePrec > 0 && c.gapPrecNext > 0, `컴프 사이가 0 이다(${c.gapNotePrec}·${c.gapPrecNext}) — 대조군이 썩었다`);
  assert.equal(c.noteColor, c.precisionColor, '컴프 12b 안내 줄 · 시각 줄 색이 다르다 — 대조군 전제가 깨졌다');
  assert.ok(r.noteSig && r.precisionSig, '안내 또는 precisionNote 가 안 섰다');
  /* 색: 코드 = 컴프 · 그리고 그 값이 `--v2-ink-secondary` 해석값이다(토큰 경유). */
  assert.equal(r.inkSecondary, c.precisionColor, '--v2-ink-secondary 해석값이 컴프 12b 색과 다르다 — 토큰이 아니다');
  assert.equal(r.noteSig.color, c.noteColor, '12b 안내 줄 색이 컴프와 다르다');
  assert.equal(r.precisionSig.color, c.precisionColor, '12b precisionNote 색이 컴프와 다르다');
  /* 사이: 코드 = 컴프. */
  assert.equal(r.gapNotePrec, c.gapNotePrec, '안내 → 시각 줄 사이가 컴프와 다르다');
  assert.equal(r.gapPrecNext, c.gapPrecNext, '시각 줄 → 다음 사이가 컴프와 다르다');
  /* 같은 캡션 부품(배경 · 테두리 · 반경 · 여백 · 글자 크기 · 굵기 · 줄 높이 · 색) — 형제끼리도 같다(앞 판 단언 유지). */
  assert.deepEqual(r.precisionSig, r.noteSig, '12b 안내 줄과 precisionNote 의 모양이 다르다 — 같은 캡션 부품이어야 한다');
});

test('P3 ★오늘 면(4d) `.v2-step__precision` 알약은 그대로 — 걸음 ② 만세력 「펼치기」 뒤 실제로 선 노드를 잰다(못 찾으면 던진다)', { skip: SKIP }, async () => {
  const { chromium } = await import('playwright');
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const { fontsInPage } = await import('./v2FontProbe.js');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
    await fixClock(ctx);
    /* ★닿는 상태: 고정 시계(harness-clock 2026-08-05) · 생일 1960-01-06 · **시 없음** → 걸음 ① 도구 = 만세력 ·
       걸음 ② 「펼치기」(`.v2-step__act`) 뒤 반응의 기둥 줄 바로 아래 `{precisionNote}` 가 선다(v2-today-steps.js 時柱 빈 자리). */
    await ctx.addInitScript((seed) => {
      localStorage.clear();
      for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
      localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
    }, { 'lumi:anonId': 'anon_fixed_0329b4_today', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1960-01-06' });
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
    /* ★궁합 면을 **먼저** 들러 `v2-couple.css` 를 싣는다 — 면 옷은 면에 들어갈 때 실리므로(`link[data-v2-style]`),
       오늘 면만 처음 열면 궁합 규칙이 문서에 없어 「한정 선택자가 샜다」를 원리적으로 못 본다(같은 세션에서 면을 오가는 길이 실제 길). */
    await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!document.querySelector('link[data-v2-style="v2-couple.css"]'), null, { timeout: 20000 });
    await page.evaluate(() => { location.hash = '#/v2/today'; });
    await page.locator('.v2-step__next:visible').first().click({ timeout: 20000 });   // 걸음 ① → ②
    await page.locator('.v2-step__act:visible').first().click({ timeout: 20000 });    // 도구 펼치기 → 반응
    await page.locator('.v2-step__precision').first().waitFor({ state: 'visible', timeout: 15000 });
    await page.evaluate(fontsInPage);
    const found = await page.evaluate(() => {
      const el = document.querySelector('.v2-step__precision');
      if (!el) return null;
      const cs = getComputedStyle(el);
      const prev = el.previousElementSibling;
      return {
        coupleCssLoaded: !!document.querySelector('link[data-v2-style="v2-couple.css"]'),
        inCouple: !!el.closest('.v2-steps--couple'),
        afterPillars: !!(el.closest('.v2-step__reaction') && prev && prev.classList.contains('v2-step__pillars')),
        background: cs.backgroundColor, borderStyle: cs.borderTopStyle, borderRadius: cs.borderRadius,
      };
    });
    assert.deepEqual(errors, [], 'pageerror(오늘 면)');
    if (!found) throw new Error('오늘 면 4d .v2-step__precision 이 안 섰다 — P3 표본이 썩었다(공허 금지)');
    assert.equal(found.coupleCssLoaded, true, '오늘 면을 잴 때 v2-couple.css 가 문서에 없다 — 새는지 볼 수 없다(공허)');
    assert.equal(found.inCouple, false, '오늘 면 노드가 아니다');
    assert.equal(found.afterPillars, true, '만세력 기둥 줄 바로 아래 시각 줄이 아니다 — 표본이 썩었다');
    assert.notEqual(found.background, 'rgba(0, 0, 0, 0)', '오늘 면 알약 배경이 사라졌다 — 궁합 한정 수정이 샜다');
    assert.equal(found.borderStyle, 'solid', '오늘 면 알약 테두리가 사라졌다');
    assert.equal(found.borderRadius, '18px', '오늘 면 알약 반경이 바뀌었다(토큰 --v2-radius-bar)');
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
