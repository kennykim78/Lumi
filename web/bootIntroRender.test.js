/**
 * C-1b 첫 인트로 A안 — **실렌더** 시험(playwright · 목 백엔드 · 없으면 건너뜀).
 * 설계 근거 = `_workspace/design/C1b-intro/NOTES.md` A 권고 · 정적·단위 짝 = `web/bootIntro.test.js`.
 *
 * 매 프레임(rAF) 표본 = `#app .mascot--moon` 의 노드 id · 사각형 · 조상까지 곱한 계산 opacity · 그 달을 품은 애니메이션 수.
 *   첫 방문(KO 390 · VI 390 · KO 1280 다크 · app.js 1.6초 지연 · 동작 줄이기 설정 켬):
 *   P1 ★첫 프레임부터 달이 있다(앱보다 먼저 칠해졌는지는 기록만 — 찬 캐시는 브라우저가 앱 실행 뒤에 첫 칠을 고르기도 한다).
 *   P2 ★인계 동안 달 = **같은 노드 하나** · 사각형 변화 0(±0.01px) · opacity 항상 1 · 달을 품은 애니메이션 0(재페이드 0).
 *   P3 ★폼(.onboarding-profile)이 서는 시각 ≤ max(첫 칠 + 1200, 앱 첫 손) + 400 — 1.2초를 다시 기다리지 않는다 ·
 *      인계 글자가 섰다면 폼 ≥ 셈 시작 + 1100(셈 시작 = 이어받을 때 이미 칠했으면 첫 칠 · 아직이면 이어받은 때 = 옛 스플래시와 같은 셈).
 *   P4 인계 글자(.c1b-intro__copy)가 섰다면 로고 top = 달 top + 96 + 12 · 태그라인 = 그 언어 i18n `app.splashTagline`
 *      (옛 스플래시 흐름과 같은 자리 · HEAD 실측 390×844 달 284.03 · 로고 392.03 · 태그 448.03).
 *   P5 지연 = 인계 글자 0(남은 대기 0 → 곧바로 폼) · 동작 줄이기 설정은 읽지 않는다(Kenny 12/24).
 *   다크 = 같은 단계 body 배경이 밝음과 같다(2026-12-14 늘 밝게 ·배경 값 자체는 토큰·리스킨 소관 · 여기서 안 잰다).
 * 그 밖 경로:
 *   R1 재방문(생일 저장) 홈 · R2 딥링크 #/settings · R3 게스트 #/party/:id → 정적 인트로가 사라지고 인계 글자 0 · 온보딩 폼 0.
 *   J1 ★app.js 실패 → 달이 A 기하(내용 상자 가운데 · top = 패딩 + 41vh − 94)에 남고 글자는 boot.loadFailed + common.retry 만(RC39).
 *   F1 fonts.css 실패 → 폼이 서고 글자가 그려진다(높이 > 0 · Noto 면 적재 0 = 시스템 폴백).
 *   F2 ★fonts.css 응답을 쥔 채 첫 칠이 온다(렌더 차단 0 · 순서 판정 · 차단형 변조는 빨강).
 *   S1 옛 캐시 HTML(#app 빈 꼴) + 새 app.js → 옛 스플래시로 폼까지(오류 0) · S2 새 HTML + 인트로 규칙 없는 옛 base.css → 폼까지(오류 0).
 *
 * ⚠️이 자가 못 보는 것: 실기기·Safari·카카오 인앱 · 실서버 CSP 헤더 · 느린 회선 절대 시각(측정은 `_workspace/c1b-impl/` 일회성) ·
 *   SW 실물 등록(S1·S2 는 page.route 로 섞인 판을 흉내 낸다) · 낭독기 실물 · 폰트 교체 뒤 글자 이동(달은 앵커라 무관 · 글자는 안 잰다).
 *   날짜 = 실제(첫 방문 흐름은 날짜 무관) · anonId 고정 안 함(시드 화면 아님).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const VI = JSON.parse(readFileSync(join(ROOT, 'i18n/vi.json'), 'utf8'));
/** 점 경로 키 → 문자열(없으면 터진다 · 공허 비교 방지). */
const tr = (d, key) => { const v = key.split('.').reduce((o, x) => (o == null ? o : o[x]), d); if (typeof v !== 'string' || !v) throw new Error('i18n 키 없음: ' + key); return v; };
const TAG = { ko: tr(KO, 'app.splashTagline'), vi: tr(VI, 'app.splashTagline') };

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }
const OPTS = { skip: SKIP, timeout: 600000 };
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2',
};
async function serve() {
  const { handleMockApi } = await import('../tools/mock-api.mjs');
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    if (await handleMockApi(req, res, url)) return;
    const file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    // ?split=ms — 문서를 <main> 앞에서 끊어 보낸다(느린 회선·바쁜 러너에서 해석이 거기서 멈추는 판을 늘 만든다).
    const split = Number(url.searchParams.get('split'));
    if (split > 0 && file.endsWith('index.html')) {
      const cut = body.indexOf('<main id="app"');
      res.write(body.subarray(0, cut));
      setTimeout(() => res.end(body.subarray(cut)), split);
      return;
    }
    res.end(body);
  });
  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` }));
  });
}

const SEEDED = { 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-05-17', 'lumi:selfBirthHour': '10' };

/** 페이지 안 표본기 — 문서 해석 전에 심는다. 판정은 노드 쪽(여기는 자료만). */
function sampler({ captureCopy = false } = {}) {
  const S = (window.__c1b = { samples: [], firstFrame: null, firstMoon: null, touched: null, formAt: null, copySeen: false, splashSeen: false, fcp: null });
  let nextId = 0;
  try {
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (e.name === 'first-contentful-paint') S.fcp = e.startTime; }))
      .observe({ type: 'paint', buffered: true });
  } catch { /* 미지원 */ }
  const state = () => {
    const app = document.getElementById('app');
    if (!app) return;
    const now = performance.now();
    if (document.querySelector('.c1b-intro__copy') && !S.copySeen) { S.copySeen = true; S.copyAt = now; }
    if (document.querySelector('.onboarding-splash')) S.splashSeen = true;
    const first = app.firstElementChild;
    const pristine = !first || (first.classList.contains('c1b-intro') && app.childElementCount === 1 && !document.querySelector('.c1b-intro__copy'));
    if (!pristine && S.touched == null) S.touched = now;
    if (S.formAt == null && document.querySelector('.onboarding-profile')) S.formAt = now;
    if (captureCopy && !S.copySnapshot) {
      const copy = document.querySelector('.c1b-intro__copy');
      if (copy) {
        // index.html의 일반 CSS 뒤 app.js 모듈이 묶음을 삽입한다. rect 읽기가 레이아웃을 확정하므로 rAF 대기 불필요.
        const rect = (e) => { const b = e && e.getBoundingClientRect(); return b && { x: b.x, y: b.y, w: b.width, h: b.height }; };
        const tag = copy.querySelector('.onboarding-splash__tagline');
        S.copySnapshot = { moon: rect(app.querySelector('.mascot--moon')), logo: rect(copy.querySelector('.onboarding-splash__logo')), tag: rect(tag), text: tag && tag.textContent };
      }
    }
  };
  new MutationObserver(state).observe(document, { childList: true, subtree: true });
  const tick = () => {
    state();
    const m = document.querySelector('#app .mascot--moon');
    const t = performance.now();
    if (S.firstFrame == null) S.firstFrame = t;
    if (m) {
      if (!m.__c1bId) m.__c1bId = ++nextId;
      const r = m.getBoundingClientRect();
      let op = 1;
      for (let e = m; e && e.nodeType === 1; e = e.parentElement) op *= Number(getComputedStyle(e).opacity);
      const anims = document.getAnimations().filter((a) => a.playState !== 'idle' && a.effect && a.effect.target && (a.effect.target === m || a.effect.target.contains(m))).length;
      if (S.firstMoon == null) S.firstMoon = t;
      S.samples.push({ t, id: m.__c1bId, x: r.x, y: r.y, w: r.width, h: r.height, op, anims });
    }
    if (S.formAt == null) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

let ENV = null;
async function withEnv(fn) {
  const { server, base } = await serve();
  const browser = await (await import('playwright')).chromium.launch();
  ENV = { base, browser };
  try { return await fn(); } finally { ENV = null; await browser.close(); server.close(); }
}
async function open({ seed = null, width = 390, height = 844, locale = 'ko-KR', colorScheme = 'light', reducedMotion = 'no-preference', hash = '', route = null, waitUntil = 'load', captureCopy = false } = {}) {
  const ctx = await ENV.browser.newContext({ viewport: { width, height }, locale, colorScheme, reducedMotion });
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem('__seeded')) return;
    localStorage.clear();
    if (s) for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    sessionStorage.setItem('__seeded', '1');
  }, seed);
  await ctx.addInitScript(sampler, { captureCopy });
  await ctx.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); localStorage.setItem('lumi:flagOverrides', '{"ageOneTap":false}'); } catch { /* 저장 불가 시험 */ } }); // 첫 소개 3장은 introCards.test.js 가 본다
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  if (route) await route(page);
  await page.goto(`${ENV.base}/public/index.html${hash}`, { waitUntil });
  return { ctx, page, errors };
}
const data = (page) => page.evaluate(() => window.__c1b);

/** 첫 방문 인계 판정(P1~P5) — 어긋난 칸 이름 목록을 돌려준다(빈 목록 = 초록). */
async function handoff(label, opts, { expectCopy = null, tagline = null } = {}) {
  const d = await open(opts);
  try {
    await d.page.waitForSelector('.onboarding-profile', { state: 'attached' });
    await d.page.waitForTimeout(100);
    const S = await data(d.page);
    const bad = [];
    const ms = S.samples;
    if (!ms.length) bad.push(`${label}: 달 표본 0`);
    if (S.touched == null) bad.push(`${label}: 앱 첫 손 미관측`);
    // P1 — 첫 프레임부터 달이 있다(찬 캐시는 앱이 손댄 뒤에야 첫 칠이 오기도 한다: 그래도 첫 칠에 달이 있어야 한다).
    if (S.firstMoon == null || S.firstMoon !== S.firstFrame) bad.push(`${label} P1: 첫 프레임 ${S.firstFrame?.toFixed(0)} 에 달이 없다(달 첫 표본 ${S.firstMoon?.toFixed(0)})`);
    // 정적 달이 앱보다 먼저 칠해졌는지는 판정이 아니라 기록이다(브라우저가 첫 칠 시점을 고른다).
    S.paintedBeforeApp = S.fcp != null && S.touched != null && S.fcp < S.touched;
    const ids = [...new Set(ms.map((s) => s.id))];
    if (ids.length !== 1) bad.push(`${label} P2: 달 노드 ${ids.length} 개`);
    const s0 = ms[0] || {};
    const moved = ms.filter((s) => ['x', 'y', 'w', 'h'].some((k) => Math.abs(s[k] - s0[k]) > 0.01));
    if (moved.length) bad.push(`${label} P2: 달 이동 ${moved.length} 프레임 (첫 ${J(s0)} → ${J(moved[0])})`);
    const faded = ms.filter((s) => s.op !== 1);
    if (faded.length) bad.push(`${label} P2: opacity≠1 ${faded.length} 프레임 (최소 ${Math.min(...faded.map((s) => s.op)).toFixed(3)})`);
    const animated = ms.filter((s) => s.anims > 0);
    if (animated.length) bad.push(`${label} P2: 달을 품은 애니메이션 ${animated.length} 프레임`);
    const shown = Math.max(S.firstMoon ?? 0, S.fcp ?? 0); // 실제로 화면에 선 때 = 첫 칠
    const bound = Math.max(shown + 1200, S.touched ?? 0) + 400;
    if (!(S.formAt <= bound)) bad.push(`${label} P3: 폼 ${S.formAt?.toFixed(0)} > 상한 ${bound.toFixed(0)} (달 ${S.firstMoon?.toFixed(0)} · 손 ${S.touched?.toFixed(0)})`);
    // 하한: 1.2초를 세기 시작한 때 = 앱이 이어받을 때 이미 칠했으면 첫 칠, 아직이면 이어받은 때(옛 스플래시와 같은 셈).
    const start = S.fcp != null && S.copyAt != null && S.fcp < S.copyAt ? S.fcp : S.copyAt;
    if (S.copySeen && !(S.formAt >= start + 1200 - 100)) bad.push(`${label} P3: 인계 글자가 섰는데 ${start.toFixed(0)} + 1200 전에 폼(${S.formAt?.toFixed(0)})`);
    if (expectCopy === false && S.copySeen) bad.push(`${label} P5: 인계 글자가 섰다`);
    if (S.splashSeen) bad.push(`${label}: 옛 스플래시(.onboarding-splash)가 다시 섰다`);
    return { bad, S, d };
  } catch (e) {
    await d.ctx.close();
    throw e;
  }
}
const J = (x) => JSON.stringify(x && { x: x.x, y: x.y, w: x.w, h: x.h });

test('P1~P5 ★첫 방문 인계 — 달 한 노드 · 이동 0 · 재페이드 0 · 1.2초 겹침 0', OPTS, async (t) => {
  await withEnv(async () => {
    const bad = [];
    const cases = [
      ['KO 390', { locale: 'ko-KR' }, { tagline: TAG.ko }],
      ['VI 390', { locale: 'vi-VN' }, { tagline: TAG.vi }],
      ['KO 1280 다크', { width: 1280, height: 800, colorScheme: 'dark' }, { tagline: TAG.ko }],
      ['app.js 1.6초 지연', { route: (p) => p.route('**/web/app.js', async (r) => { await new Promise((ok) => setTimeout(ok, 1600)); await r.continue(); }) }, { expectCopy: false }],
      ['동작 줄이기 설정 켬', { locale: 'ko-KR', reducedMotion: 'reduce' }, { tagline: TAG.ko }],
    ];
    let copyCases = 0;
    let paintedFirst = 0;
    for (const [label, opts, exp] of cases) {
      const r = await handoff(label, opts, exp);
      bad.push(...r.bad);
      if (r.S.copySeen) copyCases += 1;
      if (r.S.paintedBeforeApp) paintedFirst += 1;
      if (label === 'KO 1280 다크') {
        // 2026-12-14 늘 밝게: 다크 설정 기기에서도 같은 단계(폼 선 뒤) body 배경이 밝음과 같다.
        const bgOf = (p) => p.evaluate(() => getComputedStyle(document.body).backgroundColor);
        const darkBg = await bgOf(r.d.page);
        const light = await open({ width: 1280, height: 800 });
        await light.page.waitForSelector('.onboarding-profile', { state: 'attached' });
        const lightBg = await bgOf(light.page);
        await light.ctx.close();
        if (darkBg !== lightBg) bad.push(`다크: 밝음과 다른 배경 ${darkBg} ≠ ${lightBg}`);
      }
      if (r.d.errors.length) bad.push(`${label}: 페이지 오류 ${r.d.errors.join(' | ')}`);
      await r.d.ctx.close();
    }
    t.diagnostic(`[bootIntroRender] 첫 방문 판 ${cases.length} · 인계 글자 선 판 ${copyCases} · 정적 달이 앱보다 먼저 칠해진 판 ${paintedFirst}(기록)`);
    assert.deepEqual(bad, []);
  });
});

test('P1-분할 문서가 <main> 앞에서 끊겨 와도 첫 프레임에 달이 있다(rel=expect)', OPTS, async () => {
  await withEnv(async () => {
    const r = await handoff('KO 1280 다크 분할', { width: 1280, height: 800, colorScheme: 'dark', hash: '?split=300' });
    await r.d.ctx.close();
    assert.deepEqual(r.bad, []);
  });
});

test('P4 인계 글자 자리 = 옛 스플래시 흐름(달 + 96 + 12) · 그 언어 태그라인', OPTS, async () => {
  await withEnv(async () => {
    const bad = [];
    for (const [label, locale, dict] of [['KO', 'ko-KR', TAG.ko], ['VI', 'vi-VN', TAG.vi]]) {
      // 남은 대기(> 0) 동안 인계 글자가 선다 — 로컬 첫 로드는 FCP 뒤 몇백 ms 안에 앱이 손을 대므로 창이 남는다(없으면 FAIL 로 알린다).
      const d = await open({ locale, captureCopy: true });
      try {
        await d.page.waitForFunction(() => window.__c1b.copySnapshot || window.__c1b.formAt != null, null, { timeout: 15000 })
          .catch((e) => { if (e.name !== 'TimeoutError') throw e; });
        const S = await data(d.page);
        const g = S.copySnapshot;
        if (!g) { bad.push(`${label}: 인계 snapshot 안 생김(copyAt ${S.copyAt ?? '없음'}, formAt ${S.formAt ?? '없음'}, fcp ${S.fcp ?? '없음'})`); continue; }
        if (!g.moon || !g.logo || !g.tag) { bad.push(`${label}: 인계 snapshot 기하 누락 ${JSON.stringify(g)}`); continue; }
        if (Math.abs(g.logo.y - (g.moon.y + 96 + 12)) > 0.5) bad.push(`${label}: 로고 top ${g.logo.y} ≠ 달 ${g.moon.y} + 108`);
        if (Math.abs(g.tag.y - (g.logo.y + g.logo.h + 12)) > 0.5) bad.push(`${label}: 태그 top ${g.tag.y} ≠ 로고 끝 + 12`);
        if (Math.abs((g.logo.x + g.logo.w / 2) - (g.moon.x + 48)) > 0.5) bad.push(`${label}: 로고 가운데 어긋남`);
        if (g.text !== dict) bad.push(`${label}: 태그라인 ${JSON.stringify(g.text)} ≠ i18n`);
      } catch (e) {
        bad.push(`${label}: 인계 글자를 못 봤다 — ${String(e.message).split('\n')[0]}`);
      } finally {
        await d.ctx.close();
      }
    }
    assert.deepEqual(bad, []);
  });
});

test('R1~R3 재방문 · 딥링크 · 게스트 — 정적 인트로가 사라지고 인계 글자·온보딩 0', OPTS, async () => {
  await withEnv(async () => {
    const bad = [];
    for (const [label, opts] of [
      ['R1 재방문 홈', { seed: SEEDED, hash: '#/' }],
      ['R2 딥링크 설정', { seed: SEEDED, hash: '#/settings' }],
      ['R3 게스트 파티', { seed: null, hash: '#/party/abc123' }],
    ]) {
      const d = await open(opts);
      try {
        await d.page.waitForFunction(() => !document.querySelector('.c1b-intro') || !/index\.html/.test(location.pathname), null, { timeout: 15000 });
        await d.page.waitForTimeout(300);
        const S = await data(d.page).catch(() => null);
        const st = await d.page.evaluate(() => ({ intro: !!document.querySelector('.c1b-intro'), form: !!document.querySelector('.onboarding-profile'), path: location.pathname })).catch(() => null);
        if (st && /index\.html/.test(st.path)) {
          if (st.intro) bad.push(`${label}: 인트로가 남았다`);
          if (st.form) bad.push(`${label}: 온보딩 폼이 섰다`);
        }
        if (S && S.copySeen) bad.push(`${label}: 인계 글자가 섰다`);
        if (d.errors.length) bad.push(`${label}: 페이지 오류 ${d.errors.join(' | ')}`);
      } finally {
        await d.ctx.close();
      }
    }
    assert.deepEqual(bad, []);
  });
});

test('J1 ★app.js 실패 — 달이 A 기하에 남고 글자는 실패 제목·재시도만(RC39)', OPTS, async () => {
  await withEnv(async () => {
    const bad = [];
    for (const [w, h, cs] of [[390, 844, 'light'], [1280, 800, 'dark']]) {
      const d = await open({ width: w, height: h, colorScheme: cs, route: (p) => p.route('**/web/app.js', (r) => r.abort()) });
      try {
        await d.page.waitForTimeout(2500);
        const g = await d.page.evaluate(() => {
          const app = document.getElementById('app');
          const cs = getComputedStyle(app);
          const a = app.getBoundingClientRect();
          const m = document.querySelector('#app .mascot--moon');
          const r = m && m.getBoundingClientRect();
          const pl = parseFloat(cs.paddingLeft), pr = parseFloat(cs.paddingRight), pt = parseFloat(cs.paddingTop);
          return { moon: r && { x: r.x, y: r.y, w: r.width, h: r.height }, ex: a.left + pl + (a.width - pl - pr - 96) / 2, ey: a.top + pt + 0.41 * innerHeight - 94, text: document.body.innerText.trim() };
        });
        if (!g.moon) { bad.push(`${w}: 달 없음`); continue; }
        if (Math.abs(g.moon.x - g.ex) > 0.5 || Math.abs(g.moon.y - g.ey) > 0.5) bad.push(`${w}: 달 (${g.moon.x},${g.moon.y}) ≠ A (${g.ex},${g.ey})`);
        if (g.moon.w !== 96 || g.moon.h !== 96) bad.push(`${w}: 달 크기 ${g.moon.w}×${g.moon.h}`);
        if (g.text !== `${KO.boot.loadFailed}\n${KO.common.retry}`) bad.push(`${w}: 문서 글자 ${JSON.stringify(g.text.slice(0, 80))}`);
      } finally {
        await d.ctx.close();
      }
    }
    assert.deepEqual(bad, []);
  });
});

/**
 * F2 판정 = **순서**(절대 ms 문턱 0). fonts.css 응답을 시험이 쥐고 있고, 첫 칠이 확인된 뒤에야 푼다 —
 * 쥔 동안 칠했으면 렌더 차단이 아니다. 차단형이면 풀기 전에는 첫 칠이 영영 없다.
 * 옛 판정(3초 지연 · FCP < 3000)은 FCP 가 app.js 적재를 따라가 전수 부하에서 5824 로 빨개졌다(2026-11-26).
 * 대기 상한은 「안 온다」를 끊는 용도라 넉넉히 둔다(성능 문턱 아님). 어긋난 칸 목록을 돌려준다.
 */
async function fontsHeldPaint(label, { mutate = null, waitMs = 60000 } = {}) {
  const bad = [];
  let release;
  const held = new Promise((ok) => { release = ok; });
  let asked = 0;
  let markAsked;
  const requested = new Promise((ok) => { markAsked = ok; });
  const d = await open({
    route: async (p) => {
      if (mutate) await mutate(p);
      await p.route('**/assets/fonts.css', async (r) => { asked += 1; markAsked(); await held; await r.continue().catch(() => {}); });
    },
    waitUntil: 'commit', // 차단형 변조는 쥔 동안 load 가 안 온다 — 이동을 load 에 걸지 않는다
  });
  try {
    await d.page.waitForFunction(() => window.__c1b && window.__c1b.fcp != null, null, { timeout: waitMs })
      .catch(() => bad.push(`${label}: fonts.css 를 쥔 동안 첫 칠 0 — 렌더가 글꼴을 기다린다`));
    // 첫 칠이 글꼴 요청 도착보다 먼저 관측될 수 있다 — 요청을 기다린 뒤에 「쥔 것 0」을 판정한다.
    let timer;
    await Promise.race([requested, new Promise((ok) => { timer = setTimeout(ok, 15000); })]);
    clearTimeout(timer);
    if (asked < 1) bad.push(`${label}: fonts.css 요청 0 — 쥔 것이 없다`);
    release();
    if (!bad.length) {
      await d.page.waitForFunction(() => { const l = document.querySelector('link[href*="fonts.css"]'); return l && l.media === 'all'; }, null, { timeout: 15000 })
        .catch(() => bad.push(`${label}: 적재 뒤에도 media 가 all 이 아니다`));
    }
  } finally {
    release();
    await d.ctx.close();
  }
  return bad;
}

test('F2 변조 ★fonts.css 를 차단형으로 되돌리면 순서 판정이 빨개진다', OPTS, async () => {
  const html = await readFile(join(ROOT, 'public/index.html'), 'utf8');
  const blocking = html.replace(' media="print" />', ' />');
  assert.notEqual(blocking, html, '변조가 아무것도 안 바꿨다');
  await withEnv(async () => {
    const bad = await fontsHeldPaint('MU', {
      mutate: (p) => p.route('**/public/index.html', (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: blocking })),
      waitMs: 8000,
    });
    assert.deepEqual(bad, ['MU: fonts.css 를 쥔 동안 첫 칠 0 — 렌더가 글꼴을 기다린다']);
  });
});

test('F1·F2 ★fonts.css — 실패해도 읽힌다 · 늦어도 첫 칠을 안 막는다', OPTS, async () => {
  await withEnv(async () => {
    const bad = [];
    const f1 = await open({ route: (p) => p.route('**/assets/fonts.css', (r) => r.abort()) });
    try {
      await f1.page.waitForSelector('.onboarding-profile', { state: 'attached' });
      await f1.page.waitForTimeout(300);
      const g = await f1.page.evaluate(() => {
        const leaves = [...document.querySelectorAll('.onboarding-profile *')].filter((e) => e.childElementCount === 0 && e.textContent.trim() && e.offsetParent);
        const noto = [...document.fonts].filter((f) => /Noto Sans KR/.test(f.family) && f.status === 'loaded').length;
        return { leaves: leaves.length, tall: leaves.filter((e) => e.getBoundingClientRect().height > 0).length, noto };
      });
      if (g.leaves < 1) bad.push('F1: 보이는 글자 잎 0');
      if (g.tall !== g.leaves) bad.push(`F1: 높이 0 글자 ${g.leaves - g.tall}`);
      if (g.noto !== 0) bad.push(`F1: fonts.css 를 막았는데 Noto 면 ${g.noto}`);
      if (f1.errors.length) bad.push('F1: 페이지 오류 ' + f1.errors.join(' | '));
    } finally {
      await f1.ctx.close();
    }
    bad.push(...(await fontsHeldPaint('F2')));
    assert.deepEqual(bad, []);
  });
});

test('S1·S2 옛 캐시와 섞인 판 — 옛 HTML + 새 app.js · 새 HTML + 옛 base.css 둘 다 폼까지', OPTS, async () => {
  const html = readFileSync(join(ROOT, 'public/index.html'), 'utf8');
  const oldHtml = html.replace(/(<main id="app"[^>]*>)[\s\S]*?(<\/main>)/, '$1$2');
  if (oldHtml === html) throw new Error('옛 HTML 을 못 만들었다(#app 꼴 모름)');
  const css = readFileSync(join(ROOT, 'public/assets/base.css'), 'utf8');
  const oldCss = css.replace(/\/\* ── C-1b[\s\S]*?\/\* ── C-1b 끝 ── \*\//, '');
  if (oldCss === css) throw new Error('옛 base.css 를 못 만들었다(C-1b 구간 표지 모름)');
  await withEnv(async () => {
    const bad = [];
    for (const [label, route, wantSplash] of [
      ['S1 옛 HTML', (p) => p.route('**/public/index.html', (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: oldHtml })), true],
      ['S2 옛 base.css', (p) => p.route('**/assets/base.css*', (r) => r.fulfill({ status: 200, contentType: 'text/css; charset=utf-8', body: oldCss })), false],
    ]) {
      const d = await open({ route });
      try {
        await d.page.waitForSelector('.onboarding-profile', { state: 'attached' });
        const S = await data(d.page);
        if (wantSplash && !S.splashSeen) bad.push(`${label}: 옛 스플래시가 안 섰다`);
        if (d.errors.length) bad.push(`${label}: 페이지 오류 ${d.errors.join(' | ')}`);
      } finally {
        await d.ctx.close();
      }
    }
    assert.deepEqual(bad, []);
  });
});
