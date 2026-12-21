/**
 * v2 면 다섯 **거터** 잠금 — ★판정 `0329 §2-3`·§3 B1(이중 거터 · 「UI 깨짐」).
 *
 *   G1 ★실렌더 × 3 — 다섯 면(오늘 · 궁합 · 그 사람 · 리포트 · 보드) × 뷰포트 430 · 360 에서
 *      「첫 글자 x = 24 · 내용 폭 = 뷰포트 − 48」(컴프 = 아트보드 430 · 화면 틀 안쪽 24 ⇒ 382).
 *      원자료(면마다 좌표)를 판정 **전에** 진단으로 찍고, 3 회 원자료 전체가 같아야 한다.
 *   G2 ★뮤테이션 — v1 셸 거터 탈출(`web/app.js` `bleedV2Face` 의 한 줄)을 뺀 사본을 같은 하네스로 돌리면
 *      **다섯 면 × 두 폭 전부** 운다(10/10 · 옛 이중 거터 = x 48 · 폭 뷰포트 − 96).
 *
 * 원인(판정 §0): v2 면은 `#app`(= v1 셸 `.app` · 좌우 거터 `--space-xl` 24 · `public/assets/base.css`)에 바로 그려지고
 *   제 거터 `--v2-space-screen` 24(`public/assets/v2-today.css` `.v2-steps` · `v2-report.css` `.v2-report`)를 또 둔다.
 *   고침 = v1 `.screen-bleed` 선례(음수 마진으로 셸 거터 탈출) · 새 토큰 값 0.
 *
 * ★판정 식(대조군은 화면 코드를 안 거친다 — 기대값은 뷰포트 폭과 상수 24 에서만 나온다):
 *   ① 면 뿌리 **내용 상자 왼쪽** = 24 · ② **내용 폭** = 뷰포트 − 48 · ③ 면 안 **가장 왼쪽 상자** = 24
 *   ④ **첫 글자 x** = 보이는 왼쪽 정렬 글자 중 가장 왼쪽 글자의 x = 24.
 *   ★예외(세고 적는다 · `GLYPH_IN_FRAME`): 리포트 면은 **모든 글자가 카드 안**이라 글자 x = 24 + 카드 테두리 + 안쪽 여백이다
 *     (컴프도 같다 — 카드가 24 에 서고 글자는 카드 안쪽에). 그 면은 ④ 대신 「글자를 담은 카드 왼쪽 = 24 ·
 *     글자 x = 카드 왼쪽 + 테두리 + 안쪽 여백(계산값)」을 단다. 예외 목록에 없는 면이 카드 안 글자만 가지면 **운다**.
 * ⚠️★**이 자가 안 보는 것**: 첫 걸음(처음 서는 상태)만 잰다 — 걸음 ②~④ · 결과 상태 · 입력 뒤 상태는 안 잰다
 *   (거터는 뿌리 한 곳이라 상태와 무관하다는 가정 · 그 가정은 이 자가 증명하지 않는다) · 위아래 여백 · 오른쪽 글자 끝
 *   (내용 폭으로만) · 색 · 430 · 360 밖의 폭 · 태블릿/PC 가드 · vi · `#/today` 껍질 경로(같은 `renderV2TodayStepsRoute` 를 탄다 —
 *   `web/app.js` 의 `todayShell` 갈래 · 여기서는 `#/v2/today` 로만 연다).
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import { earlierTodayConfig } from '../tests/helpers/earlier-today.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const APP_REL = '/web/app.js';
const APP_SRC = readFileSync(join(ROOT, APP_REL), 'utf8');

/** 컴프 화면 틀 안쪽(판정 0329 §2-3 · 아트보드 430 → 382). ⛔화면 코드·토큰 파일에서 안 읽는다(대조군). */
const GUTTER = 24;
const VIEWPORTS = Object.freeze([430, 360]);
/** 면 다섯 — 주소 · 첫 상태가 섰다는 표지(팩 적재 뒤에만 서는 것). */
const FACES = Object.freeze([
  { id: 'today', hash: '#/v2/today', ready: '.v2-step' },
  { id: 'couple', hash: '#/v2/couple', ready: '.v2-skeleton__target-title' },
  { id: 'curious', hash: '#/v2/curious', ready: '.v2-skeleton__target-title' },
  { id: 'report', hash: '#/v2/report', ready: '.v2-report__section' },
  { id: 'board', hash: '#/v2/board', ready: '.v2-board__me' },
]);
/** ★예외 — 모든 글자가 카드 안에 있는 면(사유는 머리 주석). 세고 적는다. */
const GLYPH_IN_FRAME = Object.freeze(['report']);
const SEED = Object.freeze({ birth: '1990-05-17', hour: 10 });

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2',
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
    res.end(earlierTodayConfig(file, body));
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      resolve({ server, base: 'http://127.0.0.1:' + server.address().port });
    });
  });
}

/** 면 뿌리의 거터 원자료(판정은 밖에서). */
function gutterInPage() {
  const app = document.getElementById('app');
  const root = app && app.firstElementChild;
  if (!root) return null;
  const px = (v) => parseFloat(v) || 0;
  const cs = getComputedStyle(root);
  const rr = root.getBoundingClientRect();
  const out = {
    root: String(root.className), rootLeft: rr.left, rootWidth: rr.width,
    contentLeft: rr.left + px(cs.borderLeftWidth) + px(cs.paddingLeft),
    contentWidth: root.clientWidth - px(cs.paddingLeft) - px(cs.paddingRight),
    minBox: null, first: null, glyph: null, frame: null,
  };
  for (const e of root.querySelectorAll('*')) {
    const r = e.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) continue;
    /* 시각 숨김 live 노드(.sr-only · 피커 윤달 낭독 0360 §13 D2)는 보이는 내용이 아니다 — 0364 §3 DD(상대 칸 피커 · D-h)로 들어왔다. */
    if (e.classList && e.classList.contains('sr-only')) continue;
    if (!out.minBox || r.left < out.minBox.left) out.minBox = { left: r.left, cls: String(e.className || e.tagName) };
  }
  let glyphEl = null;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const n = w.currentNode;
    const i = n.data.search(/\S/);
    if (i < 0) continue;
    const pe = n.parentElement;
    const rg = document.createRange();
    rg.setStart(n, i);
    rg.setEnd(n, i + 1);
    const rc = [...rg.getClientRects()].find((x) => x.width > 0 && x.height > 0);
    if (!rc) continue;
    const align = getComputedStyle(pe).textAlign;
    const rec = { ch: n.data[i], x: rc.left, cls: String(pe.className), align };
    if (!out.first) out.first = rec;
    if (align !== 'start' && align !== 'left') continue;
    if (!out.glyph || rec.x < out.glyph.x) { out.glyph = rec; glyphEl = pe; }
  }
  /* 글자를 담은 가장 가까운 **틀**(왼쪽 테두리가 있는 조상 · 뿌리 제외). */
  for (let e = glyphEl; e && e !== root; e = e.parentElement) {
    const s = getComputedStyle(e);
    if (px(s.borderLeftWidth) > 0) {
      out.frame = { cls: String(e.className), left: e.getBoundingClientRect().left, borderL: px(s.borderLeftWidth), padL: px(s.paddingLeft) };
      break;
    }
  }
  return out;
}

const near = (a, b) => typeof a === 'number' && Math.abs(a - b) <= 0.01;

/**
 * ★판정 — 원자료만 받는다(화면 코드를 안 부른다). 문제 목록(빈 목록 = 맞다).
 * @param {{face:string, vw:number, g:object|null, errors:string[]}} m
 */
export function gutterProblems(m) {
  const p = [];
  const tag = m.face + '@' + m.vw;
  if (m.errors && m.errors.length) p.push(tag + ': pageerror ' + m.errors.join(' | '));
  const g = m.g;
  if (!g) { p.push(tag + ': 면 뿌리 0'); return p; }
  if (!near(g.contentLeft, GUTTER)) p.push(tag + ': 내용 상자 왼쪽 ' + g.contentLeft + ' ≠ ' + GUTTER);
  if (!near(g.contentWidth, m.vw - 2 * GUTTER)) p.push(tag + ': 내용 폭 ' + g.contentWidth + ' ≠ ' + (m.vw - 2 * GUTTER));
  if (!g.minBox || !near(g.minBox.left, GUTTER)) p.push(tag + ': 가장 왼쪽 상자 ' + (g.minBox && g.minBox.left) + ' ≠ ' + GUTTER);
  if (!g.glyph) { p.push(tag + ': 왼쪽 정렬 글자 0'); return p; }
  if (GLYPH_IN_FRAME.includes(m.face)) {
    if (!g.frame) p.push(tag + ': 예외 면인데 글자를 담은 틀 0');
    else {
      if (!near(g.frame.left, GUTTER)) p.push(tag + ': 글자 틀 왼쪽 ' + g.frame.left + ' ≠ ' + GUTTER);
      const want = g.frame.left + g.frame.borderL + g.frame.padL;
      if (!near(g.glyph.x, want)) p.push(tag + ': 틀 안 글자 x ' + g.glyph.x + ' ≠ 틀 왼쪽 + 테두리 + 여백 ' + want);
    }
  } else if (!near(g.glyph.x, GUTTER)) p.push(tag + ': 첫 글자 x ' + g.glyph.x + ' ≠ ' + GUTTER);
  return p;
}

async function measure(browser, base, face, vw) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: vw, height: 932 } }));
  await fixClock(ctx);
  await ctx.addInitScript((seed) => {
    if (sessionStorage.getItem('__0329g')) return;
    sessionStorage.setItem('__0329g', '1');
    localStorage.clear();
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
  }, { 'lumi:anonId': 'anon_fixed_0329g', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': SEED.birth, 'lumi:selfBirthHour': String(SEED.hour) });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  try {
    await page.goto(base + '/public/index.html' + face.hash, { waitUntil: 'domcontentloaded' });
    await page.locator('#app ' + face.ready).first().waitFor({ state: 'visible' });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const g = await page.evaluate(gutterInPage);
    return { face: face.id, vw, g, errors };
  } finally {
    await ctx.close();
  }
}

/** 서버 하나 · 브라우저 하나로 다섯 면 × 두 폭을 `n` 회. ★사본은 **다른 서버(다른 오리진)** 로 돈다. */
async function sweep(overrides, n) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const s = await serve(overrides);
  try {
    const runs = [];
    for (let i = 0; i < n; i += 1) {
      const one = [];
      for (const vw of VIEWPORTS) for (const f of FACES) one.push(await measure(browser, s.base, f, vw));
      runs.push(one);
    }
    return runs;
  } finally {
    s.server.close();
    await browser.close();
  }
}

/** ★셸 거터 탈출 한 줄을 뺀 사본(없거나 둘 이상이면 던진다 · 고착 방지). */
export function unbleed(src) {
  const from = "node.classList.add('screen-bleed'); // 0329-gutter";
  const n = src.split(from).length - 1;
  if (n !== 1) throw new Error('뮤테이션 자리 ' + n + ' 곳 — 한 곳이어야 한다');
  const out = src.replace(from, '/* unbleed */');
  assert.notEqual(out, src, '고착 — 뮤테이션이 사본을 안 바꿨다');
  return out;
}

test('G0 ★판정 식 자체(순수) — 맞는 원자료 0 · 이중 거터 원자료는 운다 · 예외 면은 틀로 잰다', () => {
  const ok = { face: 'today', vw: 430, errors: [], g: { contentLeft: 24, contentWidth: 382, minBox: { left: 24 }, glyph: { x: 24 }, frame: null } };
  assert.deepEqual(gutterProblems(ok), []);
  const dbl = { ...ok, g: { ...ok.g, contentLeft: 48, contentWidth: 334, minBox: { left: 48 }, glyph: { x: 48 } } };
  assert.equal(gutterProblems(dbl).length, 4, gutterProblems(dbl).join(' / '));
  const rep = { face: 'report', vw: 360, errors: [], g: { contentLeft: 24, contentWidth: 312, minBox: { left: 24 }, glyph: { x: 41 }, frame: { left: 24, borderL: 1, padL: 16 } } };
  assert.deepEqual(gutterProblems(rep), []);
  assert.ok(gutterProblems({ ...rep, face: 'board' }).some((x) => x.includes('첫 글자 x')), '예외 목록 밖 면이 카드 안 글자로 통과했다');
  assert.ok(gutterProblems({ ...rep, g: { ...rep.g, frame: null } }).some((x) => x.includes('틀 0')));
  assert.ok(gutterProblems({ ...ok, g: null }).some((x) => x.includes('면 뿌리 0')));
});

test('G1 ★★실렌더 × 3 — 다섯 면 × 430 · 360 · 첫 글자 x = 24 · 내용 폭 = 뷰포트 − 48 · pageerror 0', { skip: SKIP }, async (tc) => {
  const runs = await sweep({}, 3);
  /* ★원자료를 판정 전에 찍는다(요약 줄이 아니라 원자료 전체). */
  for (const [i, r] of runs.entries()) for (const m of r) tc.diagnostic('RAW 회차 ' + (i + 1) + ' ' + JSON.stringify(m));
  const cells = runs[0].length;
  assert.equal(cells, FACES.length * VIEWPORTS.length, '잰 칸 수 ≠ 면 × 폭');
  tc.diagnostic('칸 ' + cells + ' = 면 ' + FACES.length + ' × 폭 ' + VIEWPORTS.length + ' · 예외(틀 안 글자) ' + GLYPH_IN_FRAME.length + ' 면 = ' + GLYPH_IN_FRAME.join(','));
  for (const [i, r] of runs.entries()) {
    const p = r.flatMap(gutterProblems);
    assert.deepEqual(p, [], '회차 ' + (i + 1) + ' — ' + p.length + ' 문제');
  }
  assert.deepEqual(runs[1], runs[0], '회차 2 원자료 ≠ 회차 1');
  assert.deepEqual(runs[2], runs[0], '회차 3 원자료 ≠ 회차 1');
});

test('G2 ★뮤테이션 — 셸 거터 탈출을 뺀 사본은 다섯 면 × 두 폭 전부 운다', { skip: SKIP }, async (tc) => {
  const [mut] = await sweep({ [APP_REL]: unbleed(APP_SRC) }, 1);
  const red = mut.filter((m) => gutterProblems(m).length > 0);
  for (const m of mut) tc.diagnostic('MUT ' + JSON.stringify(m));
  tc.diagnostic('뮤테이션 운 칸 ' + red.length + '/' + mut.length);
  assert.equal(red.length, mut.length, '안 운 칸: ' + mut.filter((m) => !gutterProblems(m).length).map((m) => m.face + '@' + m.vw).join(','));
  /* 옛 이중 거터 값 그대로인가(다른 이유로 우는 것이 아닌가). */
  for (const m of mut) {
    assert.ok(near(m.g.contentLeft, 2 * GUTTER), m.face + '@' + m.vw + ': 사본 내용 왼쪽 ' + m.g.contentLeft);
    assert.ok(near(m.g.contentWidth, m.vw - 4 * GUTTER), m.face + '@' + m.vw + ': 사본 내용 폭 ' + m.g.contentWidth);
  }
});
