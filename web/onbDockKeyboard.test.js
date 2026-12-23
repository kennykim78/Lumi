/**
 * 온보딩 「시작하기」 묶음 · 키보드 창 축소 판 — ★판정 `0395 §2-3`(등재 (195)) · 판 RC29-S `20b` 키보드 틀 각주
 * 「키보드가 열리면 고정 묶음은 키보드 뒤로 간다 · 끌어올리지 않는다」.
 *
 *   K1 ★창 축소(360×640 → 380 · 인앱 웹뷰처럼 키보드가 창을 줄이는 판) + 내용 칸 포커스(#onb-birth · #onb-name · #onb-hour) ⇒
 *      각 칸 아래 끝 ≤ 380 ∧ 묶음 안 보임(자리 0 · getClientRects 0) ∧ 묶음에 가린 칸 0.
 *      (qa-SS 0394 실측: 숨김 전 #onb-name 291~349 · #onb-hour 322~380 이 묶음에 가렸다.)
 *   K2 ★키보드 없는 판 = 묶음 바이트 그대로 — 360×640 · 1280×800 창 그대로 포커스(생일 칸 · 이름 칸) ⇒
 *      묶음 렌더 JSON(outerHTML + 계산 값 + 상자) = 처음 렌더와 같다.
 *   K3 ★돌아옴 — 줄어든 창에서 포커스를 빼면(blur) 묶음이 다시 보이고 · 포커스 그대로 창이 돌아와도 다시 보인다 ·
 *      둘 다 렌더 JSON = 처음 렌더(attribute 흔적 0).
 *   N=3 원자료 동일(요약 줄 아니라 전체).
 *
 * 죽이는 뮤턴트: MU-SS5 묶음 숨김 지움 → K1 빨강 · MU-SS6 숨김을 포커스만으로(창 조건 뺌) → K2 빨강.
 *
 * ⚠️★이 자가 안 보는 것:
 *   · 실기기 키보드(헤드리스 0) — 창 축소는 `setViewportSize` 대리 · 포커스 칸 끌어오기는 `scrollIntoView({block:'nearest'})` 대리.
 *   · 안드로이드 크롬 기본(resizes-visual · 창 안 줄어듦)은 묶음이 원래 키보드 뒤라 이 숨김이 안 걸린다 — 그 판은 안 본다.
 *   · 360×640 한 판만(다른 크기 · 가로 회전 · VN · 다크 0).
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const J = (x) => JSON.stringify(x);

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf',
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

const FRESH = { 'lumi:anonId': 'anon_fixed_0395ssr1' };
/** 판 20b 키보드 틀(O-360-K) 키보드 위 선 = 380 · qa-SS 축소 판 = 360×640 → 360×380. */
const VP = Object.freeze({ w: 360, h: 640, kbH: 380 });

async function open(browser, base, { w, h }) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: w, height: h } }));
  await fixClock(ctx);
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem('__seeded')) return;
    localStorage.clear();
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    sessionStorage.setItem('__seeded', '1');
  }, FRESH);
  await ctx.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); localStorage.setItem('lumi:flagOverrides', '{"ageOneTap":false}'); } catch { /* 저장 불가 시험 */ } }); // 첫 소개 3장은 introCards.test.js 가 본다
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  await page.goto(`${base}/public/index.html#/`, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-act="start"]').waitFor({ state: 'attached', timeout: 20000 });
  await page.waitForTimeout(300);
  return { ctx, page, errors };
}

/** 페이지 안 — 묶음 렌더 JSON(바이트 비교용). 바깥 변수 0. */
function dockJson() {
  const d = document.querySelector('[data-role="dock"]');
  if (!d) return null;
  const c = getComputedStyle(d);
  const r = d.getBoundingClientRect();
  const R = (x) => Math.round(x * 100) / 100;
  return J0({ html: d.outerHTML, display: c.display, visibility: c.visibility, position: c.position, rects: d.getClientRects().length, box: [R(r.top), R(r.left), R(r.width), R(r.height)] });
  function J0(x) { return JSON.stringify(x); }
}

/** 페이지 안 — 포커스 칸 · 묶음 상자. */
function fieldVsDock(sel) {
  const f = document.querySelector(sel).getBoundingClientRect();
  const d = document.querySelector('[data-role="dock"]');
  const shown = !!d && d.getClientRects().length > 0;
  const dt = shown ? d.getBoundingClientRect().top : null;
  return { sel, active: document.activeElement && document.activeElement.id, fieldTop: Math.round(f.top), fieldBottom: Math.round(f.bottom), innerH: innerHeight, dockShown: shown, dockTop: dt == null ? null : Math.round(dt), covered: shown && f.bottom > dt };
}

async function round(browser, base) {
  const one = { k1: {}, k2: {}, k3: {} };
  /* K1 · K3 — 360×640 → 380 */
  {
    const { ctx, page, errors } = await open(browser, base, { w: VP.w, h: VP.h });
    const base0 = await page.evaluate(dockJson);
    await page.click('[data-act="optRow"][data-row="name"]');
    await page.click('[data-act="optRow"][data-row="hour"]');
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.waitForTimeout(100);
    one.k3.afterRowsOpen = (await page.evaluate(dockJson)) === base0;
    for (const sel of ['#onb-birth', '#onb-name', '#onb-hour']) {
      await page.setViewportSize({ width: VP.w, height: VP.h });
      await page.evaluate(() => { document.activeElement && document.activeElement.blur(); scrollTo(0, 0); });
      await page.focus(sel);
      await page.setViewportSize({ width: VP.w, height: VP.kbH });
      await page.waitForTimeout(200);
      await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'nearest' }), sel); // 브라우저의 포커스 칸 끌어오기 대리
      await page.waitForTimeout(100);
      one.k1[sel] = await page.evaluate(fieldVsDock, sel);
    }
    /* K3 ① 줄어든 창에서 포커스 빼기 */
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.waitForTimeout(100);
    one.k3.blurAt380 = { shown: (await page.evaluate(fieldVsDock, '#onb-name')).dockShown, html: JSON.parse(await page.evaluate(dockJson)).html === JSON.parse(base0).html };
    /* K3 ② 포커스 그대로 창이 돌아옴 */
    await page.focus('#onb-name');
    await page.waitForTimeout(100);
    one.k3.refocusAt380Hidden = !(await page.evaluate(fieldVsDock, '#onb-name')).dockShown;
    await page.setViewportSize({ width: VP.w, height: VP.h });
    await page.waitForTimeout(200);
    one.k3.restoredSame = (await page.evaluate(dockJson)) === base0;
    one.k3.errors = errors;
    await ctx.close();
  }
  /* K2 — 키보드 없는 판 */
  for (const [w, h] of [[VP.w, VP.h], [1280, 800]]) {
    const vp = `${w}x${h}`;
    const { ctx, page, errors } = await open(browser, base, { w, h });
    const base0 = await page.evaluate(dockJson);
    await page.focus('#onb-birth');
    await page.waitForTimeout(150);
    const birth = await page.evaluate(dockJson);
    await page.click('[data-act="optRow"][data-row="name"]');
    await page.waitForTimeout(150);
    const name = await page.evaluate(dockJson);
    one.k2[vp] = { base: base0, birthSame: birth === base0, nameSame: name === base0, active: await page.evaluate(() => document.activeElement && document.activeElement.id), errors };
    await ctx.close();
  }
  return one;
}

test('K1~K3 ★키보드 창 축소 = 묶음 숨김 · 키보드 없는 판 = 묶음 바이트 그대로 · N=3', { skip: SKIP }, async (t) => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const raw = [];
  try {
    for (let i = 0; i < 3; i += 1) raw.push(await round(browser, base));
  } finally {
    await browser.close();
    server.close();
  }
  assert.equal(J(raw[1]), J(raw[0]), '★N=3 원자료 동일(1↔0)');
  assert.equal(J(raw[2]), J(raw[0]), '★N=3 원자료 동일(2↔0)');
  const d = raw[0];
  t.diagnostic(`원자료 ${J(d)}`);
  const bad = [];
  for (const [sel, v] of Object.entries(d.k1)) {
    if (v.active !== sel.slice(1)) bad.push(`K1 ${sel} 포커스가 아니다(${v.active})`);
    if (v.innerH !== VP.kbH) bad.push(`K1 ${sel} 창 ${v.innerH} ≠ ${VP.kbH}`);
    if (!(v.fieldBottom <= VP.kbH)) bad.push(`K1 ${sel} 칸 아래 끝 ${v.fieldBottom} > ${VP.kbH}`);
    if (v.dockShown) bad.push(`K1 ${sel} 묶음이 보인다(위 ${v.dockTop})`);
    if (v.covered) bad.push(`K1 ${sel} 칸 ${v.fieldTop}~${v.fieldBottom} 이 묶음(${v.dockTop})에 가렸다`);
    t.diagnostic(`K1 ${sel} 칸 ${v.fieldTop}~${v.fieldBottom} / 창 ${v.innerH} · 묶음 ${v.dockShown ? `보임 ${v.dockTop}` : '숨김'}`);
  }
  for (const [vp, v] of Object.entries(d.k2)) {
    if (v.errors.length) bad.push(`K2 ${vp} pageerror ${J(v.errors)}`);
    if (!v.birthSame) bad.push(`K2 ${vp} 생일 칸 포커스 뒤 묶음 바이트가 바뀌었다`);
    if (!v.nameSame) bad.push(`K2 ${vp} 이름 칸 포커스 뒤 묶음 바이트가 바뀌었다`);
    if (v.active !== 'onb-name') bad.push(`K2 ${vp} 이름 칸 포커스가 아니다(${v.active})`);
    if (!/"rects":1/.test(v.base)) bad.push(`K2 ${vp} 처음 묶음이 안 보인다`);
  }
  if (d.k3.errors.length) bad.push(`K3 pageerror ${J(d.k3.errors)}`);
  if (!d.k3.afterRowsOpen) bad.push('K3 행을 편 뒤(창 그대로) 묶음 바이트가 바뀌었다');
  if (!d.k3.blurAt380.shown || !d.k3.blurAt380.html) bad.push(`K3 380 에서 포커스를 뺐는데 묶음이 안 돌아왔다 ${J(d.k3.blurAt380)}`);
  if (!d.k3.refocusAt380Hidden) bad.push('K3 380 에서 다시 포커스했는데 묶음이 보인다');
  if (!d.k3.restoredSame) bad.push('K3 창이 돌아왔는데 묶음 바이트가 처음과 다르다');
  t.diagnostic(`어긋난 자리 ${bad.length}`);
  assert.deepEqual(bad, []);
});

/* ───────────────────────────────────────────────────────────────────────────
 * T-B ②③ (판정 0397 §2-1 · MX-THRESH0 · N6) — 위 K1~K3 가 못 보던 두 축.
 *   TH ★주소창 접힘(약 56 · 640→584)은 키보드가 아니다: 묶음이 **보인다**. 키보드 모양(380) · 중간(440) = 숨김 · 얕은 축소(540) = 보임.
 *      문턱 상수는 **정의대로** 다시 적는다(주소창 접힘 56 < 문턱 < 키보드 약 260) — 구현 값을 베끼지 않는다. 상수 이름 · 값 · 사유 주석(260 · 56)도 같이 본다.
 *      죽이는 뮤턴트: MX-THRESH0(KEYBOARD_SHRINK_MIN_PX = 0) → 584 에서 묶음이 숨어 빨강.
 *   N6 ★resize 리스너 누수 — 온보딩 마운트 → 분리 → resize(느슨 청소가 도는 사건) ×3 에서 window 'resize' 등록 − 해제 = 상수(L0).
 *      죽이는 뮤턴트: N6(removeEventListener 지움) → 살아 있는 리스너가 L0+1,+2,+3 으로 늘어 빨강.
 *   N=3 원자료 동일 · 절대수를 diagnostic 으로 찍는다.
 * ⚠️이 자가 안 보는 것: 실기기 주소창(56 은 qa 가정 · 기기마다 다름) · visualViewport 경로(앱 코드가 안 씀 — 쓰게 되면 이 시험은 그걸 안 센다) · 360×640 한 판.
 * ─────────────────────────────────────────────────────────────────────────── */
import { readFileSync } from 'node:fs';

const ADDRBAR_PX = 56; // 주소창 접힘 — 정의(qa 실측 가정)
const KEYBOARD_PX = 260; // 판 20b 키보드 틀 .kb 높이 — 정의
const SHRINKS = [0, ADDRBAR_PX, 100, 200, 260, VP.h - VP.kbH];

async function thRound(browser, base) {
  const { ctx, page, errors } = await open(browser, base, { w: VP.w, h: VP.h });
  await page.click('[data-act="optRow"][data-row="name"]');
  const out = {};
  for (const shrink of SHRINKS) {
    await page.setViewportSize({ width: VP.w, height: VP.h });
    await page.evaluate(() => { document.activeElement && document.activeElement.blur(); scrollTo(0, 0); });
    await page.waitForTimeout(80);
    await page.focus('#onb-name');
    await page.setViewportSize({ width: VP.w, height: VP.h - shrink });
    await page.waitForTimeout(200);
    const v = await page.evaluate(fieldVsDock, '#onb-name');
    out[shrink] = { innerH: v.innerH, active: v.active, dockShown: v.dockShown };
  }
  await ctx.close();
  return { out, errors };
}

test('TH ★주소창 접힘 56(640→584) = 묶음 보임 · 키보드 모양 축소 = 숨김 · 문턱 상수 이름·값·사유 · N=3 (MX-THRESH0)', { skip: SKIP }, async (t) => {
  const src = readFileSync(join(ROOT, 'web/screens/onboarding.js'), 'utf8');
  const decl = [...src.matchAll(/const KEYBOARD_SHRINK_MIN_PX = (\d+);/g)];
  assert.equal(decl.length, 1, `상수 선언은 정확히 하나(지금 ${decl.length})`);
  const px = Number(decl[0][1]);
  const at = src.indexOf(decl[0][0]);
  const cmt = src.slice(Math.max(0, at - 300), at);
  assert.ok(px > ADDRBAR_PX && px < KEYBOARD_PX, `문턱 ${px} 는 주소창 ${ADDRBAR_PX} 보다 크고 키보드 ${KEYBOARD_PX} 보다 작아야 한다`);
  assert.ok(/260/.test(cmt) && /56/.test(cmt), `사유 주석에 키보드 260 · 주소창 56 근거가 없다 ${J(cmt.slice(-160))}`);
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const raw = [];
  try {
    for (let i = 0; i < 3; i += 1) raw.push(await thRound(browser, base));
  } finally {
    await browser.close();
    server.close();
  }
  assert.equal(J(raw[1]), J(raw[0]), '★N=3 원자료 동일(1↔0)');
  assert.equal(J(raw[2]), J(raw[0]), '★N=3 원자료 동일(2↔0)');
  const { out, errors } = raw[0];
  t.diagnostic(`문턱 ${px} · 원자료 ${J(out)}`);
  const bad = [];
  if (errors.length) bad.push(`pageerror ${J(errors)}`);
  for (const [shrink, v] of Object.entries(out)) {
    const s = Number(shrink);
    if (v.active !== 'onb-name') bad.push(`축소 ${s} 포커스가 이름 칸이 아니다(${v.active})`);
    if (v.innerH !== VP.h - s) bad.push(`축소 ${s} 창 ${v.innerH} ≠ ${VP.h - s}`);
    const defShown = s <= 100; // 정의: 주소창(56) · 얕은 축소(100) = 보임 · 200 이상(키보드 쪽) = 숨김
    if (v.dockShown !== defShown) bad.push(`축소 ${s} 묶음 ${v.dockShown ? '보임' : '숨김'} — 기대 ${defShown ? '보임' : '숨김'}`);
  }
  assert.deepEqual(bad, []);
  assert.equal(out[ADDRBAR_PX].dockShown, true, '★640→584 주소창 접힘에서 묶음이 보인다');
});

async function n6Round(browser, base) {
  const ctx = await browser.newContext({ viewport: { width: VP.w, height: VP.h } });
  await ctx.addInitScript(() => {
    if (sessionStorage.getItem('__seeded')) return;
    localStorage.clear();
    localStorage.setItem('lumi:anonId', 'anon_fixed_0397n6');
    sessionStorage.setItem('__seeded', '1');
    window.__rs = { live: new Set(), add: 0, del: 0 };
    const a = window.addEventListener.bind(window);
    const r = window.removeEventListener.bind(window);
    window.addEventListener = (type, fn, o) => { if (type === 'resize') { window.__rs.live.add(fn); window.__rs.add += 1; } return a(type, fn, o); };
    window.removeEventListener = (type, fn, o) => { if (type === 'resize') { window.__rs.live.delete(fn); window.__rs.del += 1; } return r(type, fn, o); };
  });
  await ctx.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); localStorage.setItem('lumi:flagOverrides', '{"ageOneTap":false}'); } catch { /* 저장 불가 시험 */ } }); // 첫 소개 3장은 introCards.test.js 가 본다
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  await page.goto(`${base}/public/index.html#/`, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-act="start"]').waitFor({ state: 'attached', timeout: 20000 });
  await page.waitForTimeout(300);
  const snap = () => page.evaluate(() => ({ live: window.__rs.live.size, add: window.__rs.add, del: window.__rs.del }));
  const L0 = await snap();
  const cycles = [];
  for (let i = 0; i < 3; i += 1) {
    const c = await page.evaluate(async () => {
      const { mountOnboarding } = await import('/web/screens/onboarding.js');
      const host = document.createElement('div');
      document.body.appendChild(host);
      mountOnboarding(host, { birth: '', name: '', hour: '', hourOptions: [{ value: '0', label: 'h0' }], calendar: null });
      const mounted = window.__rs.live.size;
      const hasDock = !!host.querySelector('[data-role="dock"]');
      host.remove(); // 온보딩 → 다른 면(분리된 DOM)
      window.dispatchEvent(new Event('resize')); // 느슨 청소가 도는 사건
      return { hasDock, mounted, afterResize: window.__rs.live.size, add: window.__rs.add, del: window.__rs.del };
    });
    cycles.push(c);
  }
  // 앱 자신의 길: 앱이 띄운 온보딩 묶음이 분리되면 resize 한 번에 해제된다.
  const real = { before: await snap() };
  await page.evaluate(() => {
    const d = document.querySelector('[data-role="dock"]');
    if (d) d.remove();
    window.dispatchEvent(new Event('resize'));
  });
  real.after = await snap();
  await ctx.close();
  return { L0, cycles, real, errors };
}

test('N6 ★온보딩 마운트 → 분리 → resize ×3 에서 resize 리스너 등록 − 해제 = 상수(누수 0) · N=3 (N6)', { skip: SKIP }, async (t) => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const raw = [];
  try {
    for (let i = 0; i < 3; i += 1) raw.push(await n6Round(browser, base));
  } finally {
    await browser.close();
    server.close();
  }
  assert.equal(J(raw[1]), J(raw[0]), '★N=3 원자료 동일(1↔0)');
  assert.equal(J(raw[2]), J(raw[0]), '★N=3 원자료 동일(2↔0)');
  const d = raw[0];
  t.diagnostic(`원자료 ${J(d)}`);
  const bad = [];
  if (d.errors.length) bad.push(`pageerror ${J(d.errors)}`);
  if (!(d.L0.live >= 1)) bad.push(`처음 앱 온보딩이 리스너를 안 달았다(${J(d.L0)}) — 시험이 공허하다`);
  d.cycles.forEach((c, i) => {
    if (!c.hasDock) bad.push(`#${i} 묶음이 안 섰다`);
    if (c.mounted !== d.L0.live + 1) bad.push(`#${i} 마운트 뒤 리스너 ${c.mounted} ≠ L0+1(${d.L0.live + 1})`);
    if (c.afterResize !== d.L0.live) bad.push(`#${i} 분리 + resize 뒤 리스너 ${c.afterResize} ≠ L0(${d.L0.live}) — 누수`);
  });
  const last = d.cycles[d.cycles.length - 1];
  if (last.add - last.del !== d.L0.live) bad.push(`등록 ${last.add} − 해제 ${last.del} ≠ L0 ${d.L0.live}`);
  if (d.real.after.live !== d.real.before.live - 1) bad.push(`앱 온보딩 묶음 분리 + resize 뒤 ${d.real.before.live} → ${d.real.after.live} (한 개 줄어야)`);
  t.diagnostic(`N6 L0 ${d.L0.live} · 마운트 ${d.cycles.map((c) => c.mounted)} · resize 뒤 ${d.cycles.map((c) => c.afterResize)} · 등록 ${last.add} 해제 ${last.del}`);
  assert.deepEqual(bad, []);
});
