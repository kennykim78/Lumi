import { coupleRows } from '../tools/measure/0451-couple-copy-expectations.mjs';
/* 컴프 라벨 글자 → 확정 문구(0451 W2 전후표). 걸음 라벨 키 4개만 본다. */
const afterLabel = (k) => { const t = k.startsWith('label:') ? k.slice(6) : null; const r = t && coupleRows.find((x) => /^v2steps.coupleStepLabel./.test(x.key) && x.before === t); return r ? `label:${r.after}` : k; };
/**
 * 궁합 걸음 **흰 카드 틀** 잠금 — ★판정 `0334 §2-4`(RULES 19) · §3 B5 · 컴프 RC21-I `13b` ①(라벨 + {attract}) · `13a` ② · `13c` ③ · `13d` ⓒ ④
 *   · 안쪽 18/20 = 표 `space-card-s`(RC22-J 14a · 7i 이어 판).
 *
 *   W0 대조군 — 컴프 네 판에서 흰 카드(첫 `data-role="pairLabel"` 의 할아버지)를 판마다 **정확히 하나** 찾았다 · 그 안쪽 = 18/20 ·
 *      코드 카드 안쪽의 계산값 = `--v2-space-card-s` 해석값(토큰 값을 이 파일에 베끼지 않는다) · pageerror 0.
 *   W1 ★카드 옷 = 컴프 — 바탕 · 테두리(두께·꼴·색) · 반경 · 안쪽 넷 · 안 사이 · 세로 흐름 · 칸 폭을 꽉 채움 ·
 *      안 글자 자리(카드 왼 → 라벨 · 카드 위 → 첫 줄 · 끝 줄 → 카드 아래).
 *   W2 ★자리 = 컴프 — 걸음 안 보이는 차례(①: 두 카드 → 가름선 → 질문 → 주사위 → **카드** → 버튼 · ②③: 질문 → 두 틀 → **카드** → 버튼 ·
 *      ④ⓒ: 질문 → 구 → **카드** → 배지 줄) · 앞 물건(주사위 · 두 틀 · 구) → 카드 사이 · ④ 카드 → 배지 줄 사이.
 *   W3 ★카드 안 차례 = 컴프(라벨 → 슬롯 … · 풀이 위 가름선 제외 — 정규화 1) · ① 은 굴리기 전 카드 0(7e ④) · ④ 는 ⓐ 에 카드 0(13d ⓐ).
 *   W4 원자료 3 회 동일(시계 · anonId · 생일 고정).
 *
 * ★정규화·제외(세고 적는다 — 실행 규칙 5):
 *   정규화 1 — 컴프 카드 안 가름선(1px 빈 div)은 코드에서 풀이 라벨의 border-top 이다 → 안 차례에서 뺀다(선 자리·두께·색은 v2CoupleStepLabel L3 가 든다).
 *   제외 1 — 컴프 틀의 레일 · 머리 줄(코드 레일·머리는 걸음 밖 공용 층).
 *   제외 2 — 컴프 틀의 빈 늘림(`flex:1`)과 그 뒤 버튼까지 사이(틀 min-height 600 에 매달린 값 · v2CoupleFacePicker 제외 2 와 같다).
 *   제외 3 — 폭은 절대값이 아니라 「칸을 꽉 채운다」로 본다(컴프 틀 테두리 1 × 2 때문에 칸 380 ↔ 코드 382).
 * ⚠️★**이 자가 안 보는 것**: 카드 안 글자 옷(라벨 = v2CoupleStepLabel · v2CoupleRoll · 본문 = 컴프 자리 칩이라 비교 불가) ·
 *   카드 높이(글자 길이가 정한다) · 360 뷰포트 · vi · 다크 · 면 고른 길(표본은 「고르지 않음」) · ③ 역방향 판.
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const COMP_FILE = 'incoming/RC21-I-couple.dc.html';
const RUNS = 3;
/** 걸음 → 컴프 판(흰 카드가 선 판). */
const BOARD_OF = Object.freeze({ attract: '13b', tension: '13a', flow: '13c', understand: '13d' });
/** 표본 = D2·D4 와 같은 판(네 걸음이 다 선다 · 배지 줄이 선다). */
const SAMPLE = Object.freeze({ me: { birth: '1990-05-17', hour: 10 }, target: '1985-02-12', face: 'none' });

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2',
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

/**
 * 흰 카드 한 판 — 컴프·코드 **같은 함수**(페이지 안 · 바깥 변수 0).
 * 컴프 = 판 id 의 430 틀 중 pairLabel 을 든 틀 하나 · 카드 = 첫 pairLabel 의 할아버지.
 * 코드 = 보이는 걸음(`data-couple-step` = step) · 카드 = `:scope > .v2-couple__card`(없으면 null — 단언이 운다).
 */
function cardInPage({ mode, board, step }) {
  const round = (v) => Math.round(v * 100) / 100;
  const vis = (el) => !!el && el.getBoundingClientRect().height > 0 && getComputedStyle(el).display !== 'none';
  const R = (el) => el.getBoundingClientRect();
  let frame; let kids; let card; let kind; let colW;
  if (mode === 'comp') {
    const b = document.getElementById(board);
    if (!b) return { error: `no board ${board}` };
    const frames = [...b.querySelectorAll('div')].filter((d) => d.style.width === '430px' && d.style.minHeight && d.querySelector('[data-role="pairLabel"]'));
    if (frames.length !== 1) return { error: `${board} frames with pairLabel ${frames.length}` };
    [frame] = frames;
    card = frame.querySelector('[data-role="pairLabel"]').parentElement.parentElement;
    if (card.parentElement !== frame) return { error: `${board} card is not a frame child` };
    const fcs = getComputedStyle(frame);
    colW = frame.clientWidth - parseFloat(fcs.paddingLeft) - parseFloat(fcs.paddingRight);
    kids = [...frame.children].slice(2);                                     // 제외 1 — 레일 · 머리
    kind = (el) => {
      if (el === card) return 'card';
      if (el.matches('button')) return 'button';
      if (el.getAttribute('data-role') === 'score') return 'score';
      if (el.style.flex === '1 1 0%' || el.style.flex === '1') return null;  // 제외 2 — 빈 늘림
      if (/\{q_/.test(el.textContent)) return 'q';
      if (el.textContent.includes('{position}')) return 'pair';
      if (el.children.length === 2 && el.textContent.includes('{signal0}')) return 'cards2';
      if (!el.textContent.trim() && el.children.length === 0 && R(el).height <= 2) return 'rule';
      if (el.querySelector('[data-role="diceStopped"]') || el.querySelector('span[style*="border-radius: 50%"]') || el.querySelector('span[style*="border-radius:50%"]')) return 'object';
      return `?${el.tagName}`;
    };
  } else {
    frame = [...document.querySelectorAll(`[data-couple-step="${step}"]`)].find(vis);
    if (!frame) return { error: `no visible step ${step}` };
    card = frame.querySelector(':scope > .v2-couple__card');
    const fcs = getComputedStyle(frame);
    colW = frame.clientWidth - parseFloat(fcs.paddingLeft) - parseFloat(fcs.paddingRight);
    kids = [...frame.children];
    const tail = frame.nextElementSibling;
    if (tail && tail.classList.contains('v2-step__score-row')) kids.push(tail);
    kind = (el) => {
      if (el === card) return 'card';
      if (el.classList.contains('v2-step__score-row')) return 'score';
      if (el.matches('button')) return 'button';
      if (el.classList.contains('v2-step__q')) return 'q';
      if (el.classList.contains('v2-step__pair')) return 'pair';
      if (el.classList.contains('v2-couple__today')) return 'cards2';
      if (el.classList.contains('v2-couple__today-rule')) return 'rule';
      if (el.classList.contains('v2-shape--dice') || el.classList.contains('v2-couple__reveal')) return 'object';
      return `?${[...el.classList].join('.') || el.tagName}`;
    };
  }
  const shown = kids.filter(vis);
  const order = shown.map(kind).filter(Boolean);
  const out = { order, error: null, card: null };
  if (!card || !vis(card)) return out;
  const ci = shown.indexOf(card);
  const prev = ci > 0 ? shown[ci - 1] : null;
  const next = ci >= 0 && ci + 1 < shown.length ? shown[ci + 1] : null;
  /* 앞 물건의 바닥 — 주사위는 컴프에서 감싼 칸(위아래 4) 안의 주사위 자체 · 코드는 주사위가 margin 을 든다 → 둘 다 주사위 몸으로 잰다. */
  const prevBody = prev ? (prev.querySelector('[data-role="diceStopped"]') || prev) : null;
  const cs = getComputedStyle(card);
  const inner = [...card.children].filter(vis);
  const innerKind = (el) => {
    if (el.querySelector('[data-role="pairLabel"]') || el.classList.contains('v2-step__step-label') || el.classList.contains('v2-step__interp-label')) {
      const t = (el.querySelector('[data-role="pairLabel"]') || el).textContent.trim();
      return `label:${t}`;
    }
    if (!el.textContent.trim() && R(el).height <= 2) return null;            // 정규화 1 — 가름선
    return 'slot';
  };
  const first = inner[0];
  const last = inner[inner.length - 1];
  const firstText = first ? (first.querySelector('[data-role="pairLabel"]') || first) : null;
  const range = document.createRange();
  if (firstText) range.selectNodeContents(firstText);
  out.card = {
    bg: cs.backgroundColor, borderW: cs.borderTopWidth, borderStyle: cs.borderTopStyle, borderColor: cs.borderTopColor,
    borders: [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth].join(' '),
    radius: cs.borderTopLeftRadius, pad: [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].join(' '),
    gap: cs.rowGap, display: cs.display, direction: cs.flexDirection,
    fills: Math.abs(R(card).width - colW) < 0.6,
    inset: {
      top: first ? round(R(first).top - R(card).top) : null,
      bottom: last ? round(R(card).bottom - R(last).bottom) : null,
      labelLeft: firstText ? round(range.getBoundingClientRect().left - R(card).left) : null,
    },
    inner: inner.map(innerKind).filter(Boolean),
    fromPrev: prevBody ? round(R(card).top - R(prevBody).bottom) : null,
    toScore: next && kind(next) === 'score' ? round(R(next).top - R(card).bottom) : null,
  };
  if (mode === 'code') {
    const probe = document.createElement('div');
    probe.style.cssText = 'padding: var(--v2-space-card-s); position: absolute; visibility: hidden';
    document.body.appendChild(probe);
    const p = getComputedStyle(probe);
    out.tokenPad = [p.paddingTop, p.paddingRight, p.paddingBottom, p.paddingLeft].join(' ');
    probe.remove();
  }
  return out;
}

async function oneRun(browser, base) {
  const run = { comp: {}, code: {}, before: {}, errors: [] };
  const cctx = await browser.newContext({ viewport: { width: 1600, height: 1200 } });
  const cpage = await cctx.newPage();
  await cpage.goto(`${base}/_comp-import/${COMP_FILE}`, { waitUntil: 'load' });
  await cpage.evaluate(() => document.fonts.ready);
  for (const [step, board] of Object.entries(BOARD_OF)) run.comp[step] = await cpage.evaluate(cardInPage, { mode: 'comp', board });
  await cctx.close();

  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await fixClock(ctx);
  /* 씨앗은 옆 시험(StepLabel · RevealLayout)과 같은 꼴 — 키를 색인 자리에 쓴다(tools/silent-read 의 선언처 판정 · 0334 B5 실측:
     객체 리터럴 키로 쓰면 이 파일 이름을 주석에 적은 시험들이 「선언 모듈 수입」으로 잡혔다). */
  const seed = { 'lumi:anonId': 'anon_fixed_0334b5', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': SAMPLE.me.birth };
  seed['lumi:selfBirthHour'] = String(SAMPLE.me.hour);
  seed['lumi:flagOverrides'] = JSON.stringify({ v2Art: false, v2Category4: false }); // 컴프 대조(옛 그림) — v2Art 끔 고정
  await ctx.addInitScript((sd) => {
    localStorage.clear();
    for (const [k, v] of Object.entries(sd)) localStorage.setItem(k, v);
  }, seed);
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', (e) => run.errors.push(String(e.message).split('\n')[0]));
  try {
    await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
    await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('#v2c-target').click();
    await page.locator('#v2c-target').type(SAMPLE.target.replace(/-/g, ''), { delay: 5 });
    await page.locator('.v2-skeleton__go').click();
    await page.locator(`.v2-steps__picker [data-face="${SAMPLE.face}"]`).first().waitFor({ state: 'visible' });
    await page.locator(`.v2-steps__picker [data-face="${SAMPLE.face}"]`).first().click();
    await page.locator('[data-couple-step="attract"]').first().waitFor({ state: 'attached' });
    await page.evaluate(() => document.fonts.ready);
    /* ① 굴리기 전(7e ④ — 카드 0) → 굴린 뒤(13b). */
    run.before.attract = await page.evaluate(cardInPage, { mode: 'code', step: 'attract' });
    await page.locator('[data-couple-step="attract"] .v2-step__act:visible').first().click();
    run.code.attract = await page.evaluate(cardInPage, { mode: 'code', step: 'attract' });
    for (const step of ['tension', 'flow']) {
      await page.locator('.v2-step:not([hidden]) .v2-step__next:visible').first().click();
      await page.locator(`[data-couple-step="${step}"]:not([hidden])`).waitFor({ state: 'attached' });
      run.code[step] = await page.evaluate(cardInPage, { mode: 'code', step });
    }
    await page.locator('.v2-step:not([hidden]) .v2-step__next:visible').first().click();
    await page.locator('[data-couple-step="understand"]:not([hidden])').waitFor({ state: 'attached' });
    run.before.understand = await page.evaluate(cardInPage, { mode: 'code', step: 'understand' });
    await page.locator('[data-couple-step="understand"]:not([hidden]) .v2-step__act:visible').first().click();
    await page.locator('[data-couple-step="understand"][data-reveal="done"]').waitFor({ state: 'attached', timeout: 15000 });
    run.code.understand = await page.evaluate(cardInPage, { mode: 'code', step: 'understand' });
  } finally {
    await ctx.close();
  }
  return run;
}

let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const runs = [];
      for (let i = 0; i < RUNS; i += 1) runs.push(await oneRun(browser, base));
      return runs;
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return walked;
}

const OPTS = { skip: SKIP, timeout: 600000 };

test('W0 대조군 — 컴프 네 판 흰 카드 하나씩 · 안쪽 18/20 · 코드 안쪽 = space-card-s 해석값 · pageerror 0', OPTS, async (t) => {
  const [r] = await walk();
  t.diagnostic(`RAW ${JSON.stringify(r)}`);
  for (const [step, c] of Object.entries(r.comp)) {
    assert.equal(c.error, null, `컴프 ${BOARD_OF[step]}: ${c.error}`);
    assert.ok(c.card, `컴프 ${BOARD_OF[step]} 카드 없음`);
    assert.equal(c.card.pad, '18px 20px 18px 20px', `컴프 ${BOARD_OF[step]} 카드 안쪽 — 대조군 전제`);
  }
  assert.deepEqual(r.errors, []);
  for (const step of Object.keys(BOARD_OF)) {
    const m = r.code[step];
    assert.ok(m && m.card, `코드 ${step} 흰 카드 없음 — ${JSON.stringify(m && m.order)}`);
    assert.equal(m.card.pad, m.tokenPad, `코드 ${step} 카드 안쪽 ≠ --v2-space-card-s 해석값`);
  }
});

test('W1 ★카드 옷 = 컴프(바탕 · 테두리 · 반경 · 안쪽 · 사이 · 흐름 · 꽉 채움 · 안 글자 자리)', OPTS, async (t) => {
  const [r] = await walk();
  let compared = 0;
  for (const step of Object.keys(BOARD_OF)) {
    const c = r.comp[step].card;
    const m = r.code[step] && r.code[step].card;
    assert.ok(m, `코드 ${step} 흰 카드 없음`);
    for (const f of ['bg', 'borderW', 'borderStyle', 'borderColor', 'borders', 'radius', 'pad', 'gap', 'display', 'direction', 'fills']) {
      assert.equal(m[f], c[f], `${step}(${BOARD_OF[step]}) 카드 ${f}`);
      compared += 1;
    }
    assert.equal(c.fills, true, `컴프 ${BOARD_OF[step]} 카드가 칸을 안 채운다 — 대조군 전제`);
    assert.deepEqual(m.inset, c.inset, `${step}(${BOARD_OF[step]}) 안 글자 자리`);
    compared += 3;
  }
  t.diagnostic(`VALUES compared ${compared} · 걸음 ${Object.keys(BOARD_OF).length}`);
});

test('W2 ★자리 = 컴프 — 걸음 안 차례 · 앞 물건 → 카드 · ④ 카드 → 배지 줄', OPTS, async () => {
  const [r] = await walk();
  for (const step of Object.keys(BOARD_OF)) {
    const c = r.comp[step];
    const m = r.code[step];
    assert.ok(!c.order.some((k) => k.startsWith('?')), `컴프 ${BOARD_OF[step]} 모르는 자식 ${c.order}`);
    assert.deepEqual(m.order, c.order, `${step}(${BOARD_OF[step]}) 걸음 안 차례`);
    assert.ok(m.card, `코드 ${step} 흰 카드 없음`);
    assert.equal(m.card.fromPrev, c.card.fromPrev, `${step}(${BOARD_OF[step]}) 앞 물건 → 카드`);
    assert.equal(m.card.toScore, c.card.toScore, `${step}(${BOARD_OF[step]}) 카드 → 배지 줄`);
  }
  assert.ok(r.comp.understand.card.toScore != null, '컴프 13d 카드 다음이 배지 줄이 아니다 — 대조군 전제');
});

test('W3 ★카드 안 차례 = 컴프(가름선 정규화) · ① 굴리기 전 카드 0 · ④ ⓐ 카드 0', OPTS, async () => {
  const [r] = await walk();
  for (const step of Object.keys(BOARD_OF)) {
    const c = r.comp[step].card;
    const m = r.code[step].card;
    /* 컴프 라벨 글자 = 코드 라벨 글자(판 글자 = ko 키 · v2CoupleStepLabel L1) · 슬롯 수 = 같은 수. */
    assert.deepEqual(m.inner, c.inner.map(afterLabel), `${step}(${BOARD_OF[step]}) 카드 안 차례`);
  }
  assert.equal(r.before.attract.card, null, '① 굴리기 전에 흰 카드가 보인다(7e ④ 는 카드 0)');
  assert.ok(!r.before.attract.order.includes('card'), '① 굴리기 전 차례에 카드');
  assert.equal(r.before.understand.card, null, '④ ⓐ 에 흰 카드가 보인다(13d ⓐ 는 카드 0)');
});

test('W4 원자료 3 회 동일', OPTS, async () => {
  const runs = await walk();
  assert.equal(runs.length, RUNS);
  for (let i = 1; i < runs.length; i += 1) assert.deepEqual(runs[i], runs[0], `회차 ${i + 1} 원자료가 1 회차와 다르다`);
});
