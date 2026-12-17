/**
 * 궁합 면 RC23-K 15b · 15c 배선 잠금 — ★판정 `0336 §9-4` R4 · 컴프 RC23-K `15b`(④ 멈춘 값 처분) · `15c`(7i 이어 · 카드 두 장 틀 · 화살표).
 *
 *   V0 ★대조군 — 시 칸 · 세모 · 두 틀 · 화살표 · 관계 고르기 줄을 실렌더에서 찾았다 · pageerror 0 · 판 글자(15b·15c)를 찾았다.
 *   V1 ★세모 자리(실렌더 픽셀) — 시 칸 안 세모 픽셀 상자의 **세로 가운데 = 칸 가운데 ±0.5** · 오른쪽 끝 = 칸 오른쪽 − 18 ±0.5.
 *   V2 ★화살표 자리(실렌더) — 화살표 상자 세로 가운데 = 줄 가운데 ±0.5 · 가로 가운데 = 두 틀 사이 가운데 ±0.5 ·
 *      글리프 픽셀 상자 세로 가운데 = 화살표 상자 세로 가운데 ±1(글꼴 지표 차 · 진단 줄에 잰 값).
 *   V3 ★지운 두 줄(15b 「판에 넣지 않음 · 코드가 지운다」) — 화살표 줄높이 선언 0 · 세모 margin-top 선언 0(CSS 원문 · 주석 밖).
 *   V4 ★계산값 = 판 값 — 15b 다섯(right 18 · padding-right 38 · 줄높이 normal 셋) · 15c 셋(반경 18 ×2 · 안쪽 10 · 화살표 20/600)이
 *      **판 글자에서 읽은 값**과 같다(⛔값을 이 파일에 베끼지 않는다) · 15c 셋은 토큰 `var(--v2-…two-card…)` 를 읽는다.
 *
 * ★V1·V2 는 「삭제 전후 위치가 같다」의 잠금이다 — 지운 줄을 되돌려도 화살표(V2)는 그대로여야 한다(무작동 증명 · 뮤테이션 원자료
 *   `_workspace/0336/r4/`). 세모는 가운데 맞춤 수단이 바뀌어(`translateY(-50%)`) −3 을 되돌리면 3 px 내려가 V1 이 운다(그것도 원자료).
 * ⚠️★**이 자가 안 보는 것**: 360 뷰포트 · 시를 고른 판(ⓐ)·몰라요 판(ⓑ)의 세모(색만 다르고 자리 규칙은 같다) · 셋째 걸음(흐름)의 →
 *   (같은 부품 · 둘째 걸음 ← 만 잰다) · 글꼴 이름 · 다크 · vi.
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
/* 0394 SS — 상대 칸 선택 칸(부르는 이름 · 태어난 시)이 접힌 두 행으로 선다(판 RC29-S 20a ⓐ) · 행을 눌러 편 뒤 채운다. */
const OPEN_FOLD = () => { for (const r of [...document.querySelectorAll('[data-act="optRow"]')]) r.click(); if (document.activeElement) document.activeElement.blur(); };   // 편 칸이 가져간 포커스를 놓는다(앞 판 = 처음 포커스 0)

const ROOT = normalize(process.env.LUMI_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..'));
const CSS = readFileSync(join(ROOT, 'public/assets/v2-couple.css'), 'utf8');
const RC = readFileSync(join(ROOT, '_comp-import/incoming/RC23-K-values.dc.html'), 'utf8');

/** 판 id 안 HTML(같은 파일에서 다음 판 id 앞까지 · v2CoupleCompLiterals 와 같은 문법). */
function boardSlice(html, id) {
  const ids = [...html.matchAll(/id="(\d+[a-z][\w-]*)"/g)];
  const k = ids.findIndex((m) => m[1] === id);
  if (k < 0) throw new Error(`판 ${id} 없음`);
  return html.slice(ids[k].index, k + 1 < ids.length ? ids[k + 1].index : html.length);
}
/** 판 글자에서 값 하나를 읽는다 — 정확히 한 번(또는 n 번) 나와야 한다(모르면 터진다). */
function boardValue(slice, re, n = 1) {
  const all = [...slice.matchAll(re)];
  if (all.length !== n) throw new Error(`판 글자 ${re} ${all.length} 곳 — ${n} 곳이어야 한다`);
  return all[0][1];
}
const B15B = boardSlice(RC, '15b');
const B15C = boardSlice(RC, '15c');
export const BOARD = Object.freeze({
  right: boardValue(B15B, /(?<![-\w])right: (\d+px)/g),   // padding-right 의 「right:」 는 안 문다
  paddingRight: boardValue(B15B, /padding-right: (\d+px)/g),
  lineHeight: boardValue(B15B, /line-height: (normal)/g, 3),
  radius: boardValue(B15C, /--radius-two-card: (\d+px);/g),
  space: boardValue(B15C, /--space-two-card: (\d+px);/g),
  arrowSize: boardValue(B15C, /font-size: (\d+px); font-weight: \d+;/g),
  arrowWeight: boardValue(B15C, /font-size: \d+px; font-weight: (\d+);/g),
});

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

const rectOf = (r) => ({ x: r.x, y: r.y, w: r.width, h: r.height });

/** 클립 PNG(base64) → 기준 픽셀(왼쪽 위)과 다른 픽셀의 상자(클립 좌표). 페이지 안 · 바깥 변수 0. */
async function inkBoxInPage({ b64, x0, x1, y0, y1, thr }) {
  const img = new Image();
  img.src = `data:image/png;base64,${b64}`;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  const at = (x, y) => { const i = (y * c.width + x) * 4; return [d[i], d[i + 1], d[i + 2]]; };
  const ref = at(x0, y0);
  let minX = Infinity; let maxX = -Infinity; let minY = Infinity; let maxY = -Infinity; let n = 0;
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const p = at(x, y);
      if (Math.abs(p[0] - ref[0]) + Math.abs(p[1] - ref[1]) + Math.abs(p[2] - ref[2]) > thr) {
        n += 1; minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      }
    }
  }
  return { w: c.width, h: c.height, n, minX, maxX, minY, maxY };
}

const OPTS = { skip: SKIP, timeout: 240000 };
let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 1 }));
      await fixClock(ctx);
      await ctx.addInitScript((seed) => {
        if (sessionStorage.getItem('__0336r4')) return;
        sessionStorage.setItem('__0336r4', '1');
        localStorage.clear();
        for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
        localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
      }, { 'lumi:anonId': 'anon_fixed_0336r4', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-05-17', 'lumi:selfBirthHour': '10' });
      const page = await ctx.newPage();
      page.setDefaultTimeout(15000);
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
      await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
      await page.evaluate(OPEN_FOLD);
      await page.evaluate(() => document.fonts.ready);

      /* ── 시 칸 · 세모(ⓞ 고르기 전) ── */
      const pickEl = page.locator('.v2-steps--couple .v2-couple__hour-pick');
      await pickEl.scrollIntoViewIfNeeded();
      const hour = await page.evaluate(() => {
        const pick = document.querySelector('.v2-steps--couple .v2-couple__hour-pick');
        const sel = document.querySelector('.v2-steps--couple .v2-couple__hour-select');
        if (!pick || !sel) return { error: 'no hour pick' };
        const a = getComputedStyle(pick, '::after');
        const r = pick.getBoundingClientRect();
        return {
          pick: { x: r.x, y: r.y, w: r.width, h: r.height },
          after: { right: a.right, top: a.top, marginTop: a.marginTop, transform: a.transform, borderTop: a.borderTopWidth, content: a.content },
          selectPaddingRight: getComputedStyle(sel).paddingRight,
        };
      });
      let tri = null;
      if (!hour.error) {
        const p = hour.pick;
        const clip = { x: Math.round(p.x), y: Math.round(p.y), width: Math.round(p.w), height: Math.round(p.h) };
        const b64 = (await page.screenshot({ clip })).toString('base64');
        /* 세모가 사는 오른쪽 띠만 본다 — 칸 오른쪽 테두리(1~1.5) 안쪽 · 자리 글자(오른쪽 안쪽 38 앞에서 끝남) 밖. */
        tri = await page.evaluate(inkBoxInPage, { b64, x0: clip.width - 36, x1: clip.width - 4, y0: 3, y1: clip.height - 3, thr: 60 });
        tri.clip = clip;
      }

      /* ── 관계 고르기 줄(15b 줄높이 normal 셋) ── */
      await page.locator('#v2c-target').click();
      await page.locator('#v2c-target').type('19920308', { delay: 5 });
      await page.locator('.v2-skeleton__go').click();
      await page.locator('.v2-steps__picker [data-face="none"]').waitFor({ state: 'visible', timeout: 20000 });
      const picker = await page.evaluate(() => {
        const lh = (s) => { const e = document.querySelector(s); return e ? getComputedStyle(e).lineHeight : null; };
        return { name: lh('.v2-steps__face-name'), skip: lh('.v2-steps__face-skip'), start: lh('.v2-steps__face-start') };
      });
      await page.locator('.v2-steps__picker [data-face="none"]').click();
      await page.waitForTimeout(300);

      /* ── 걸음 ① 굴리고 → ② 두 틀 ── */
      const roll = page.locator('.v2-step:not([hidden]) .v2-step__act:visible');
      if (await roll.count()) await roll.first().click();
      await page.locator('.v2-step:not([hidden]) .v2-step__next').first().click();
      const pairEl = page.locator('.v2-step:not([hidden]) .v2-step__pair');
      await pairEl.waitFor({ state: 'visible', timeout: 20000 });
      await pairEl.scrollIntoViewIfNeeded();
      await page.waitForTimeout(200);
      const pair = await page.evaluate(() => {
        const row = document.querySelector('.v2-step:not([hidden]) .v2-step__pair');
        if (!row) return { error: 'no pair' };
        const arrow = row.querySelector('.v2-step__pair-arrow');
        const sides = [...row.querySelectorAll('.v2-step__pair-side')];
        const frame = row.querySelector('.v2-step__pair-frame');
        const empty = row.querySelector('.v2-step__pair-empty');
        if (!arrow || sides.length !== 2 || !frame || !empty) return { error: 'pair parts' };
        const R = (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
        const ac = getComputedStyle(arrow);
        return {
          row: R(row), arrow: R(arrow), sides: sides.map(R), dir: arrow.getAttribute('data-dir'),
          arrowCss: { fontSize: ac.fontSize, fontWeight: ac.fontWeight, lineHeight: ac.lineHeight },
          frameCss: { radius: getComputedStyle(frame).borderTopLeftRadius, padding: getComputedStyle(frame).paddingTop },
          emptyCss: { radius: getComputedStyle(empty).borderTopLeftRadius },
        };
      });
      let glyph = null;
      if (!pair.error) {
        const left = pair.sides[0].x + pair.sides[0].w;
        const right = pair.sides[1].x;
        const clip = { x: Math.round(left), y: Math.round(pair.row.y), width: Math.round(right - left), height: Math.round(pair.row.h) };
        const b64 = (await page.screenshot({ clip })).toString('base64');
        glyph = await page.evaluate(inkBoxInPage, { b64, x0: 0, x1: clip.width, y0: 0, y1: clip.height, thr: 60 });
        glyph.clip = clip;
      }
      await ctx.close();
      return { hour, tri, picker, pair, glyph, errors };
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return walked;
}

test('V0 ★대조군 — 판 글자 · 시 칸 · 세모 픽셀 · 두 틀 · 화살표 글리프를 찾았다 · pageerror 0', OPTS, async (t) => {
  t.diagnostic(`BOARD ${JSON.stringify(BOARD)}`);
  const r = await walk();
  assert.equal(r.hour.error, undefined, `시 칸 ${r.hour.error}`);
  assert.equal(r.pair.error, undefined, `두 틀 ${r.pair.error}`);
  assert.deepEqual(r.errors, [], 'pageerror');
  assert.ok(r.tri && r.tri.n > 0, '세모 픽셀 0 — 띠를 잘못 잡았다');
  assert.ok(r.glyph && r.glyph.n > 0, '화살표 픽셀 0');
  assert.equal(r.pair.dir, 'to-me', '둘째 걸음(긴장) 화살표 = ← 여야 한다');
});

test('V1 ★세모 자리(실렌더 픽셀) — 세로 가운데 = 칸 가운데 ±0.5 · 오른쪽 끝 = 칸 오른쪽 − 판 right ±0.5', OPTS, async (t) => {
  const r = await walk();
  const { tri } = r;
  const cy = (tri.minY + tri.maxY + 1) / 2;
  const rightInset = tri.clip.width - (tri.maxX + 1);
  t.diagnostic(`TRI clip ${JSON.stringify(tri.clip)} box x ${tri.minX}..${tri.maxX} y ${tri.minY}..${tri.maxY} n ${tri.n} · 가운데 ${cy} (칸 ${tri.clip.height / 2}) · 오른쪽 안쪽 ${rightInset} · after ${JSON.stringify(r.hour.after)}`);
  assert.ok(Math.abs(cy - tri.clip.height / 2) <= 0.5, `세모 세로 가운데 ${cy} ≠ 칸 가운데 ${tri.clip.height / 2}`);
  assert.ok(Math.abs(rightInset - parseFloat(BOARD.right)) <= 0.5, `세모 오른쪽 안쪽 ${rightInset} ≠ 판 ${BOARD.right}`);
});

test('V2 ★화살표 자리(실렌더) — 상자 세로 가운데 = 줄 가운데 · 가로 가운데 = 두 틀 사이 가운데(±0.5) · 글리프 가운데 ±1', OPTS, async (t) => {
  const r = await walk();
  const { arrow, row, sides } = r.pair;
  const acy = arrow.y + arrow.h / 2;
  const acx = arrow.x + arrow.w / 2;
  const gapMid = (sides[0].x + sides[0].w + sides[1].x) / 2;
  const gy = r.glyph.clip.y + (r.glyph.minY + r.glyph.maxY + 1) / 2;
  const gx = r.glyph.clip.x + (r.glyph.minX + r.glyph.maxX + 1) / 2;
  t.diagnostic(`ARROW box ${JSON.stringify(arrow)} 가운데 (${acx}, ${acy}) · 줄 가운데 y ${row.y + row.h / 2} · 틀 사이 가운데 x ${gapMid} · 글리프 (${gx}, ${gy}) 상자 ${r.glyph.minX}..${r.glyph.maxX} × ${r.glyph.minY}..${r.glyph.maxY} · css ${JSON.stringify(r.pair.arrowCss)}`);
  assert.ok(Math.abs(acy - (row.y + row.h / 2)) <= 0.5, `화살표 세로 가운데 ${acy} ≠ 줄 가운데 ${row.y + row.h / 2}`);
  assert.ok(Math.abs(acx - gapMid) <= 0.5, `화살표 가로 가운데 ${acx} ≠ 틀 사이 가운데 ${gapMid}`);
  assert.ok(Math.abs(gy - acy) <= 1, `글리프 세로 가운데 ${gy} ≠ 상자 가운데 ${acy}`);
  assert.ok(Math.abs(gx - acx) <= 1, `글리프 가로 가운데 ${gx} ≠ 상자 가운데 ${acx}`);
});

/** 주석을 지운 CSS 에서 선택자 규칙 몸 하나(정확히 한 개 · 모르면 터진다). */
function ruleBody(css, selector) {
  const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const all = [...code.matchAll(new RegExp(`(^|\\})\\s*${esc}\\s*\\{([^}]*)\\}`, 'g'))];
  if (all.length !== 1) throw new Error(`규칙 ${selector} ${all.length} 개`);
  return all[0][2];
}

test('V3 ★15b 「판에 넣지 않음」 둘이 지워졌다 — 화살표 줄높이 · 세모 margin-top 선언 0', () => {
  const arrow = ruleBody(CSS, '.v2-step__pair-arrow');
  const tri = ruleBody(CSS, '.v2-steps--couple .v2-couple__hour-pick::after');
  assert.doesNotMatch(arrow, /line-height\s*:/, '화살표 규칙에 줄높이가 남았다(15b 가 지움)');
  assert.doesNotMatch(tri, /margin-top\s*:/, '세모 규칙에 margin-top 이 남았다(15b 가 지움)');
});

test('V4 ★계산값 = 판 값 — 15b 다섯 · 15c 셋(토큰 읽기)', OPTS, async (t) => {
  const r = await walk();
  t.diagnostic(`computed after.right ${r.hour.after.right} · select padding-right ${r.hour.selectPaddingRight} · 줄높이 ${JSON.stringify(r.picker)} · frame ${JSON.stringify(r.pair.frameCss)} · empty ${JSON.stringify(r.pair.emptyCss)} · arrow ${JSON.stringify(r.pair.arrowCss)}`);
  assert.equal(r.hour.after.right, BOARD.right, '세모 right');
  assert.equal(r.hour.selectPaddingRight, BOARD.paddingRight, '시 칸 오른쪽 안쪽');
  assert.deepEqual(r.picker, { name: BOARD.lineHeight, skip: BOARD.lineHeight, start: BOARD.lineHeight }, '관계 고르기 줄높이 셋');
  assert.equal(r.pair.frameCss.radius, BOARD.radius, '든 틀 반경');
  assert.equal(r.pair.emptyCss.radius, BOARD.radius, '빈 틀 반경');
  assert.equal(r.pair.frameCss.padding, BOARD.space, '든 틀 안쪽');
  assert.equal(r.pair.arrowCss.fontSize, BOARD.arrowSize, '화살표 크기');
  assert.equal(r.pair.arrowCss.fontWeight, BOARD.arrowWeight, '화살표 굵기');
  const frame = ruleBody(CSS, '.v2-step__pair-frame');
  const empty = ruleBody(CSS, '.v2-step__pair-empty');
  const arrow = ruleBody(CSS, '.v2-step__pair-arrow');
  assert.match(frame, /border-radius:\s*var\(--v2-radius-two-card\)/, '든 틀 반경이 토큰을 안 읽는다');
  assert.match(empty, /border-radius:\s*var\(--v2-radius-two-card\)/, '빈 틀 반경이 토큰을 안 읽는다');
  assert.match(frame, /padding:\s*var\(--v2-space-two-card\)/, '든 틀 안쪽이 토큰을 안 읽는다');
  assert.match(arrow, /font-size:\s*var\(--v2-text-two-card-arrow-size\)/, '화살표 크기가 토큰을 안 읽는다');
  assert.match(arrow, /font-weight:\s*var\(--v2-text-two-card-arrow-weight\)/, '화살표 굵기가 토큰을 안 읽는다');
});
