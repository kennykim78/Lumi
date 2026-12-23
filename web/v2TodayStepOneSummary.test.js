import { FILE_BASE, launchFileBrowser } from '../tools/measure/0451-browser-files.mjs';
/**
 * 걸음 ① 요약 줄 잠금 — 판정 `0315 §2-2` N1 · `§5 4` · `§11-3 3`(컴프 `11a` · RC19-G 수락).
 *
 * ★한 줄: 걸음 ① 풀이(`{interp}` · strength 로 갈린다)는 걸음 ① 의 **유일한 결과**인데 머리 요약 줄
 *   「{q1} · {interp}」 한 줄 말줄임에 잘려 **어디서도 끝까지 안 읽혔다**. ⇒ 요약 줄 값 = 풀이 하나 · 말줄임 0 ·
 *   두 줄 허용(`keep-all` · 라벨 윗줄 정렬). RC40은 ③전 걸음 2 요약도 줄 수 상한 없이 전부 표시한다.
 *
 *   M1 430px × strength 넷(balanced·strong·uncertain·weak) — 값 == 팩 풀이 · `scrollWidth ≤ clientWidth`.
 *   M2 ★**두 줄 경로를 실제로 태운다** — 360px · 가장 긴 풀이(26자) → 줄 수 2 · 넘침 0 · 낱말 안 끊김 0 ·
 *      같은 판 ③전 요약은 자연 줄바꿈 + 모든 줄 높이 + 넘침 0(RC40).
 *
 * ★대조군: 풀이 글자는 **디스크 팩**(`content/ko/_v2/step.json`)에서 따로 읽는다. 줄 수는 글자 노드의 Range 조각(줄 상자) 수로 센다.
 * ⚠️안 보는 것: 실제 기기 글꼴(시험은 앱 CSS·웹 글꼴 준비 뒤 측정) · 360·430 밖의 폭 · 다크 · vi · 다른 걸음 요약 줄(③전 걸음 2 하나만).
 * ⚠️무겁다(브라우저). playwright 가 없으면 **건너뛴다**. 서버는 `listen(0)`.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { sentences, complete, LIMIT } from '../tools/copy-plain.mjs';
import { INTERP_STEP1_BY_STRENGTH } from './v2StepKeys.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

/**
 * strength 넷 표본 — `_workspace/0315/strength-samples.mjs` 가 찾은 첫 판(결정론 · 생시 모름 = 온보딩 생시 칸을 안 고름 · 날 2026-01-02).
 * ⚠️uncertain 은 절입일(월지 후보 둘)이라 생시를 알면 안 선다 — 넷 다 생시 모름으로 맞췄다.
 * ★uncertain 은 `today.favor` 가 null 인 날이다 — 전에는 `planFromTrace` 가 던져 화면이 안 섰고(M3 가 그 결함을 물었다) ·
 *   엔진 `f86a0c5`(`0315 §12-3` · 판단 없음 = 후보 아님 → 만세력) 뒤 화면이 서서 M1 에 넣고 M3 를 지웠다(`0315 §12-5 3`).
 */
const WHEN = '2026-01-02';
const SAMPLES = Object.freeze([
  { strength: 'balanced', birth: '1980-01-02', screen: true },
  { strength: 'strong', birth: '1980-01-01', screen: true },
  { strength: 'uncertain', birth: '1980-01-06', screen: true },
  { strength: 'weak', birth: '1980-01-04', screen: true },
]);
const ON_SCREEN = SAMPLES.filter((s) => s.screen);
const interpOf = (s) => PACK[INTERP_STEP1_BY_STRENGTH[s]];
/** 가장 긴 풀이(글자 수) — 두 줄 경로 표본. */
const LONGEST = [...ON_SCREEN].sort((a, b) => [...interpOf(b.strength)].length - [...interpOf(a.strength)].length)[0];

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json' };



/** 요약 줄 한 노드의 잰 값 — 글자 · 넘침 · 줄 수(Range 줄 상자) · 낱말마다 줄 상자 수. */
const MEASURE = (sel) => {
  const el = document.querySelector(sel);
  if (!el) return null;
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  const tops = (range) => new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top))).size;
  let lines = 0;
  const split = [];
  if (nodes.length) {
    const all = document.createRange();
    all.selectNodeContents(el);
    // 블록 요소의 상자는 줄이 아니다. 제목·본문의 텍스트 줄 상자만 센다.
    lines = new Set(nodes.flatMap(node => {
      const r = document.createRange(); r.selectNodeContents(node);
      return [...r.getClientRects()].filter(x=>x.width>0).map(x=>Math.round(x.top));
    })).size;
    for (const node of nodes) {
    let at = 0;
    for (const w of node.textContent.split(' ')) {
      if (w) {
        const r = document.createRange();
        r.setStart(node, at);
        r.setEnd(node, at + w.length);
        if (tops(r) > 1) split.push(w);
      }
      at += w.length + 1;
    }
    }
  }
  const style = getComputedStyle(el);
  const lineHeight = parseFloat(style.lineHeight);
  const boxLines = nodes.reduce((sum, node) => sum + Math.round(node.parentElement.clientHeight / parseFloat(getComputedStyle(node.parentElement).lineHeight)), 0);
  return { text: el.textContent, sw: el.scrollWidth, cw: el.clientWidth, lines, split, boxLines, fullHeight: el.scrollHeight <= el.clientHeight + 1 };
};

/** 화면이 붙인 CSS 적용 뒤, 그 CSS가 요청한 글꼴과 레이아웃을 기다린다. */
async function waitForStyles(page) {
  await page.waitForFunction(() => {
    const names = ['tokens.css', 'base.css', 'fonts.css', 'tokens-v2.css', 'v2-today.css'];
    const links = [...document.querySelectorAll('link[rel="stylesheet"]')];
    return names.every((name) => links.some((l) => new URL(l.href).pathname.endsWith('/' + name)
      && l.sheet && !l.disabled && (!l.media || matchMedia(l.media).matches)))
      && links.every((l) => l.sheet && !l.disabled && (!l.media || matchMedia(l.media).matches));
  });
  await page.evaluate(async () => { await document.fonts.ready; });
}

async function open(browser, base, sample, width) {
  const ctx = await browser.newContext({ viewport: { width, height: 932 }, locale: 'ko-KR' });
  let opened = false;
  try {
    await ctx.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false, ageOneTap: false })); } catch { /* 저장 불가 시험 */ } }); // 첫 소개 3장은 introCards.test.js 가 본다
    const page = await ctx.newPage();
    page.setDefaultTimeout(20000);
    await page.clock.setFixedTime(new Date(`${WHEN}T09:00:00`));
    await page.goto(`${base}/public/index.html#/`, { waitUntil: 'domcontentloaded' });
    await page.locator('#onb-birth').waitFor({ state: 'visible' });
    await page.locator('#onb-birth').click();
    await page.locator('#onb-birth').type(sample.birth.replace(/-/g, ''), { delay: 10 });
    await page.locator('[data-act="start"]').click();
    await page.getByRole('button', { name: '다음', exact: true }).click(); // 0451③ 환영 안내는 눌러야 넘어간다
    // 이번 표본 저장 + 환영 화면 완료 + 라우팅 활성화(탭바 생성)를 기다린다.
    await page.waitForFunction((birth) => localStorage.getItem('lumi:selfBirth') === birth
      && localStorage.getItem('lumi:ageConfirmed') === '1'
      && !document.querySelector('#onb-birth, .onboarding-splash') && document.querySelector('nav.tabbar'), sample.birth);
    await page.goto(`${base}/public/index.html#/v2/today`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(({ sel, text }) => {
      const el = document.querySelector(sel);
      const steps = [...document.querySelectorAll('[data-instrument] > .v2-step')];
      return location.hash === '#/v2/today' && steps.length === 4
        && steps.every((s) => s.hidden === (s.dataset.step !== '1')) && el?.textContent === text;
    }, { sel: STEP1, text: interpOf(sample.strength) });
    await waitForStyles(page);
    opened = true;
    return { ctx, page };
  } finally {
    if (!opened) await ctx.close();
  }
}

/** 이전 걸음의 DOM도 남으므로 네 걸음의 hidden 상태를 함께 확인한다. */
async function waitForStep(page, step) {
  await page.waitForFunction((at) => {
    const steps = [...document.querySelectorAll('[data-instrument] > .v2-step')];
    return steps.length === 4 && steps.every((s) => s.hidden === (s.dataset.step !== String(at)));
  }, step);
}

const STEP1 = '.v2-step--1 > .v2-step__head > .v2-step__summary';
const STEP3 = '.v2-step--3 > .v2-step__head > .v2-step__summary';

let walked = null;
function walkAll() {
  walked ||= (async () => {
    let phase = '브라우저·정적 시험 준비';
    try {
      const { chromium } = await import('playwright');
      const base = FILE_BASE;
      let browser;
      try {
        browser = await launchFileBrowser();
        const at430 = [];
        for (const s of ON_SCREEN) {
          phase = `430px ${s.strength}`;
          const { ctx, page } = await open(browser, base, s, 430);
          try { at430.push({ ...s, m: await page.evaluate(MEASURE, STEP1) }); } finally { await ctx.close(); }
        }
        phase = `360px ${LONGEST.strength}`;
        const { ctx, page } = await open(browser, base, LONGEST, 360);
        let at360;
        try {
          const one = await page.evaluate(MEASURE, STEP1);
          /* ③전 — 사람의 입력만(다음 → 행동 → 네 도구 모두 「다음」). */
          await page.locator('.v2-step__next').click();
          await waitForStep(page, 2);
          await page.locator('.v2-step__act').click();
          await page.waitForFunction((sel) => {
            const reaction = document.querySelector('.v2-step--2 .v2-step__reaction');
            const act = document.querySelector('.v2-step--2 .v2-step__act');
            const next = document.querySelector('.v2-step__to3');
            return reaction && !reaction.hidden && act?.hidden && next && !next.hidden
              && document.querySelector(sel)?.textContent.trim();
          }, STEP3);
          const to3 = page.locator('.v2-step__to3');
          await to3.click();
          await waitForStep(page, 3);
          await page.locator(STEP3).waitFor({ state: 'visible' });
          await waitForStyles(page);
          const pre3 = await page.evaluate((sel) => {
            const el = document.querySelector(sel);
            if (!el || !el.offsetParent) return null;
            const r = document.createRange();
            r.selectNodeContents(el);
            const lines = new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))).size;
            const h = el.getBoundingClientRect().height;
            const lh = parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.2;
            return { text: el.textContent, lines, boxLines: Math.round(h / lh), white: getComputedStyle(el).whiteSpace, overflow: el.scrollWidth > el.clientWidth, fullHeight: h >= lines * lh - 1 };
          }, STEP3);
          at360 = { one, pre3 };
        } finally { await ctx.close(); }
        return { at430, at360 };
      } finally {
        await browser?.close();
      }
    } catch (cause) {
      throw new Error(`공통 준비 실패 [v2TodayStepOneSummary: ${phase}] — M1/M2가 공유한 한 번의 측정 실패(재실행 없음): ${cause.message}`, { cause });
    }
  })();
  return walked;
}

const OPTS = { skip: SKIP, timeout: 240000 };

test('M0 ★대조군 — strength 넷의 풀이가 팩에 있고 · 각 문장이 45자 이하 완결문', () => {
  for (const s of SAMPLES) assert.equal(typeof interpOf(s.strength), 'string', `팩에 ${s.strength} 풀이가 없다`);
  /* ★26 → **28**(2026-09-29 · `0317 §4-2`) — `step.signal-interp.43`(balanced) 글자가 바뀌었다
     (「힘이 알맞으니 무리하지 않고 하던 대로 하면 돼요.」). 가장 긴 것은 여전히 balanced · M2(360px 두 줄)가 새 글자로 잰다. */
  // W1: 셀 28자 잠금 대신 40자 안팎 문장과 2문장 안내를 검출한다.
  for (const s of SAMPLES) {
    const parts = sentences(interpOf(s.strength));
    assert.equal(parts.length, 2);
    for (const p of parts) { assert.ok(complete(p), p); assert.ok([...p].length <= LIMIT, p); }
  }
});

test('M1 ★★430px · strength 넷(balanced·strong·uncertain·weak) — 걸음 ① 요약 값 == 풀이 · 넘침 0', OPTS, async () => {
  const { at430 } = await walkAll();
  assert.equal(at430.length, 4, '★잰 표본이 넷이 아니다');
  const bad = [];
  for (const r of at430) {
    assert.ok(r.m, `${r.strength}: 걸음 ① 요약 줄이 없다`);
    const want = interpOf(r.strength);
    if (r.m.text !== want) bad.push(`${r.strength}: 값 「${r.m.text}」 ≠ 풀이 「${want}」`);
    else if (r.m.sw > r.m.cw) bad.push(`${r.strength}: 넘침 scrollWidth ${r.m.sw} > clientWidth ${r.m.cw}`);
  }
  assert.deepEqual(bad, [], `★걸음 ① 요약 줄 ${bad.length}/${at430.length}`);
});

test('M2 RC40 — 360px 첫 풀이 두 줄 유지 · ③전 요약 자연 줄바꿈/전체 높이/넘침 0', OPTS, async () => {
  const { at360: { one, pre3 } } = await walkAll();
  const bad = [];
  if (!one) bad.push('걸음 ① 요약 줄이 없다');
  else {
    if (one.text !== interpOf(LONGEST.strength)) bad.push(`값 「${one.text}」 ≠ 풀이`);
    if (one.lines < 2) bad.push(`긴 설명의 줄바꿈이 없다: ${one.lines}`);
    if (one.lines !== one.boxLines || !one.fullHeight) bad.push('설명 높이가 전체 문장을 수용하지 못한다');
    if (one.sw > one.cw) bad.push(`넘침 ${one.sw} > ${one.cw}`);
    if (one.split.length) bad.push(`낱말 안에서 끊김 ${one.split.join('·')}`);
  }
  if (!pre3) bad.push('③전 걸음 2 요약 줄이 안 보인다');
  else {
    assert.equal(pre3.white, 'pre-line');
    assert.equal(pre3.overflow, false);
    assert.equal(pre3.fullHeight, true);
    assert.equal(pre3.lines, pre3.boxLines);
  }
  assert.deepEqual(bad, [], `★두 줄 경로 ${bad.length}`);
});
