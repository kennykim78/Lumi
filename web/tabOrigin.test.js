/**
 * DS-2b2 B-5 ③ 하단 탭 활성 — 진입 맥락 유지 `originTab`(0432 §3-2 · Codex 점검 8번 · 정본 = 반입본 2a 의 `tabs-couple-direct-390`: 「사람」 하나만 활성 · 경로 줄 0).
 *
 *   T0 ★값 잠금(순수) — 라우트 × 진입 맥락 → 기대 활성 탭 표 전수(오늘 · 궁합 · 보드 · 사람 상세 → 궁합 · 직접 · v2 면 · 소유 경로 · 활성 없음 경로).
 *   T1 ★맥락 전이 잠금 — 홈 → 오늘 · 홈 → 궁합 · 사람 → 궁합 · 사람 상세 → 궁합 · 면 → 면(이어 감) · 탭 소유 경로(지움) · 설정 뒤(없음) · 첫 진입(없음).
 *   T2 배선 — app.js 가 이 모듈로 활성을 정한다(옛 `tab.match(path)` 단독 판정 0) · 저장은 **모듈 변수뿐**(이 모듈에 storage/fetch/location 0) · 새 요소 0(탭 개수 3 · breadcrumb 0).
 *   T3 ★실렌더 — 같은 표를 실제 이동에서: `aria-current="page"` 정확히 1(활성 경로) · `.is-active` 와 일치 · 활성 색이 비활성과 다름(색만이 아닌 aria 병행) · 탭 개수 3 · JS 오류 0.
 *       ★새로고침(`reload`)하면 맥락이 사라져 「맥락 없음」 규칙으로 돌아간다 — **의도된 동작**(저장 0 · 세션 메모리). 그 사실을 이 시험이 든다.
 *   T4 3 회 원자료 동일(시계 · anonId · 생일 고정).
 *
 * 관측 범위(적는다): Chromium 1종 · 라이트 · ko · 360/390. 안 보는 것: 다크 · vi · 스크린리더 · 보드의 방 상태별 화면 · 실제 손 탭(해시 이동으로 대체 — 링크 클릭 = 해시 변경 = hashchange 로 같은 경로).
 * ⚠️T3 은 무겁다(브라우저). playwright 가 없으면 건너뛴다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { ownedTab, defaultTabForSurface, nextOrigin, activeTabKey } from './tabOrigin.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const APP = readFileSync(join(ROOT, 'web/app.js'), 'utf8');
const MOD = readFileSync(join(ROOT, 'web/tabOrigin.js'), 'utf8');
const RUNS = 3;
const ANON = 'anon_fixed_tabs';

/* T0 — [경로, 맥락, 기대 활성 탭] */
const TABLE = [
  ['/today', null, 'home'], ['/today', 'home', 'home'], ['/today', 'people', 'people'],
  ['/couple', null, 'people'], ['/couple', 'home', 'home'], ['/couple', 'people', 'people'],
  ['/board', null, 'people'], ['/board', 'home', 'home'], ['/board', 'people', 'people'],
  ['/v2/today', null, 'home'], ['/v2/couple', null, 'people'], ['/v2/couple', 'people', 'people'], ['/v2/board', 'home', 'home'],
  ['/', null, 'home'], ['/', 'people', 'home'], ['/people', 'home', 'people'], ['/people/x1', null, 'people'], ['/settings', 'home', 'settings'],
  ['/share', 'home', null], ['/report', null, null], ['/history', 'people', null], ['/legal/terms', null, null],
];

test('T0 ★값 잠금 — 라우트 × 진입 맥락 → 기대 활성 탭 표', () => {
  assert.equal(TABLE.length, 22);
  for (const [path, origin, want] of TABLE) assert.equal(activeTabKey(path, origin), want, `${path} · 맥락 ${origin}`);
  assert.equal(ownedTab('/people/abc'), 'people');
  assert.equal(defaultTabForSurface('/today'), 'home');
  assert.equal(defaultTabForSurface('/couple'), 'people');
  assert.equal(defaultTabForSurface('/board'), 'people');
});

test('T1 ★맥락 전이 — 홈 · 사람 · 사람 상세 → 면 · 면 → 면 · 소유 경로 지움 · 설정 뒤 · 첫 진입', () => {
  assert.equal(nextOrigin('/', '/today', null), 'home', '홈 → 오늘');
  assert.equal(nextOrigin('/', '/couple', null), 'home', '홈 → 궁합');
  assert.equal(nextOrigin('/people', '/couple', null), 'people', '사람 → 궁합');
  assert.equal(nextOrigin('/people/x1', '/couple', null), 'people', '사람 상세 → 궁합(홈 소속으로 처리 금지)');
  assert.equal(nextOrigin('/people', '/board', null), 'people', '사람 → 보드');
  assert.equal(nextOrigin('/couple', '/board', 'home'), 'home', '면 → 면 은 이어 간다');
  assert.equal(nextOrigin('/couple', '/share', 'people'), 'people', '면 → 공유 도 이어 간다');
  assert.equal(nextOrigin('/couple', '/', 'home'), null, '탭 소유 경로가 맥락을 지운다');
  assert.equal(nextOrigin('/couple', '/people', 'home'), null);
  assert.equal(nextOrigin('/settings', '/couple', 'home'), null, '설정 뒤 = 맥락 없음');
  assert.equal(nextOrigin(null, '/couple', null), null, '첫 진입(직접 링크 · 새로고침) = 맥락 없음');
  assert.equal(nextOrigin(null, '/today', null), null);
});

test('T2 배선 · 새 요소 0 · 저장 0', () => {
  assert.match(APP, /from '\.\/tabOrigin\.js'/, 'app.js 가 tabOrigin 을 import 하지 않는다');
  assert.match(APP, /activeTabKey\(/, 'updateTabBar 가 activeTabKey 로 활성을 정하지 않는다');
  assert.match(APP, /nextOrigin\(/, 'mount 가 맥락을 갱신하지 않는다');
  assert.ok(!/tab\.match\(path\)/.test(APP), '옛 단독 경로 판정이 남았다');
  assert.equal((APP.match(/^const TABS = \[/gm) || []).length, 1);
  const tabsBlock = APP.slice(APP.indexOf('const TABS = ['), APP.indexOf('];', APP.indexOf('const TABS = [')));
  assert.equal((tabsBlock.match(/key: '/g) || []).length, 3, '탭 개수가 3 이 아니다');
  const code = MOD.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/localStorage|sessionStorage|fetch\(|document|location/.test(code), '이 모듈에 저장/DOM/위치 접근이 있다');
  assert.ok(!/breadcrumb/i.test(APP.slice(APP.indexOf('function mountTabBar'), APP.indexOf('/* ── 라우터'))), '경로 줄 금지');
});

/* ───── T3 · T4 실렌더 ───── */
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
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

/** 이동 시나리오: start = 첫 주소(goto) · steps = 이어서 해시 이동 · reload = 마지막에 새로고침. 기대 = 마지막 화면의 활성 탭(null = 없음). */
const SCENARIOS = [
  { id: 'direct-today', start: '#/today', steps: [], want: 'home' },
  { id: 'home-today', start: '#/', steps: ['#/today'], want: 'home' },
  { id: 'home-couple', start: '#/', steps: ['#/couple'], want: 'home' },
  { id: 'home-board', start: '#/', steps: ['#/board'], want: 'home' },
  { id: 'people-couple', start: '#/people', steps: ['#/couple'], want: 'people' },
  { id: 'people-detail-couple', start: '#/people', steps: ['#/people/p_none', '#/couple'], want: 'people' },
  { id: 'people-board', start: '#/people', steps: ['#/board'], want: 'people' },
  { id: 'people-today', start: '#/people', steps: ['#/today'], want: 'people' },
  { id: 'direct-couple', start: '#/couple', steps: [], want: 'people' },
  { id: 'direct-board', start: '#/board', steps: [], want: 'people' },
  { id: 'home-couple-board-chain', start: '#/', steps: ['#/couple', '#/board'], want: 'home' },
  { id: 'home-couple-then-people-then-couple', start: '#/', steps: ['#/couple', '#/people', '#/couple'], want: 'people' },
  { id: 'home-couple-reload', start: '#/', steps: ['#/couple'], reload: true, want: 'people' },
  { id: 'settings-couple', start: '#/settings', steps: ['#/couple'], want: 'people' },
  /* LK(qa-E O6): 쿼리 붙은 경로 — 홈 상황 카드 · 공유 북마크가 실제로 여는 꼴. hashPath 가 쿼리를 안 자르면 면으로 안 잡혀 활성 탭이 0 이 된다. */
  { id: 'direct-today-query', start: '#/today?s=bored', steps: [], want: 'home' },
  { id: 'home-today-work-query', start: '#/', steps: ['#/today?s=work'], want: 'home' },
  { id: 'home-couple-query', start: '#/', steps: ['#/couple?s=bond'], want: 'home' },
  { id: 'people-couple-query', start: '#/people', steps: ['#/couple?s=date'], want: 'people' },
  { id: 'direct-couple-query', start: '#/couple?s=bond', steps: [], want: 'people' },
];

async function runScenario(browser, base, sc, width) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width, height: 800 } }));
  await fixClock(ctx);
  await ctx.addInitScript(({ anon }) => {
    if (sessionStorage.getItem('__tabsSeeded')) return; // reload 때 저장소를 다시 심지 않는다
    sessionStorage.setItem('__tabsSeeded', '1');
    localStorage.clear();
    const base = { 'lumi:anonId': anon, 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-05-17', 'lumi:selfBirthHour': '10' };
    for (const [k, v] of Object.entries(base)) localStorage.setItem(k, v);
  }, { anon: ANON });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  const out = { id: sc.id, width, errors };
  try {
    await page.goto(`${base}/public/index.html${sc.start}`, { waitUntil: 'domcontentloaded' });
    await page.locator('nav.tabbar').waitFor({ state: 'attached' });
    await page.waitForTimeout(250);
    for (const h of sc.steps) {
      await page.evaluate((hash) => { location.hash = hash; }, h);
      await page.waitForTimeout(250);
    }
    if (sc.reload) {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.locator('nav.tabbar').waitFor({ state: 'attached' });
      await page.waitForTimeout(250);
    }
    out.state = await page.evaluate(() => {
      const items = [...document.querySelectorAll('nav.tabbar > a')];
      const cs = (e) => getComputedStyle(e).color;
      return {
        hash: location.hash.split('?')[0],
        tabs: items.map((a) => a.dataset.tab),
        current: items.filter((a) => a.getAttribute('aria-current') === 'page').map((a) => a.dataset.tab),
        currentAny: document.querySelectorAll('nav.tabbar [aria-current]').length,
        isActive: items.filter((a) => a.classList.contains('is-active')).map((a) => a.dataset.tab),
        colors: items.map((a) => cs(a)),
        activeColors: items.filter((a) => a.getAttribute('aria-current') === 'page').map((a) => cs(a)),
        labels: items.map((a) => a.textContent.trim()),
        overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        crumbs: document.querySelectorAll('[class*="breadcrumb"], nav[aria-label*="경로"]').length,
      };
    });
  } finally { await ctx.close(); }
  return out;
}

let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const runs = [];
      for (let i = 0; i < RUNS; i += 1) {
        const run = [];
        for (const width of [360, 390]) for (const sc of SCENARIOS) run.push(await runScenario(browser, base, sc, width));
        runs.push(run);
      }
      return runs;
    } finally { await browser.close(); server.close(); }
  })();
  return walked;
}
const OPTS = { skip: SKIP, timeout: 600000 };

test('T3 ★실렌더 — 이동 시나리오별 활성 탭 = 표 · aria-current 정확히 1 · is-active 일치 · 탭 3 · 가로 넘침 0 · 오류 0', OPTS, async () => {
  const [run] = await walk();
  assert.equal(run.length, SCENARIOS.length * 2, '시나리오 수 어긋남');
  for (const r of run) {
    const sc = SCENARIOS.find((x) => x.id === r.id);
    const tag = `${r.id}@${r.width}`;
    assert.deepEqual(r.errors, [], `${tag} JS 오류`);
    assert.deepEqual(r.state.tabs, ['home', 'people', 'settings'], `${tag} 탭 개수/순서`);
    assert.deepEqual(r.state.current, [sc.want], `${tag} aria-current 활성 = ${sc.want} (실제 ${r.state.current} · 화면 ${r.state.hash})`);
    assert.equal(r.state.currentAny, 1, `${tag} aria-current 가 둘 이상이다`);
    assert.deepEqual(r.state.isActive, [sc.want], `${tag} .is-active 와 aria-current 불일치`);
    assert.equal(r.state.overflowX, false, `${tag} 가로 넘침`);
    assert.equal(r.state.crumbs, 0, `${tag} 경로 줄이 생겼다`);
    const others = r.state.tabs.map((t, i) => (t === sc.want ? null : r.state.colors[i])).filter(Boolean);
    assert.ok(others.every((c) => c !== r.state.activeColors[0]), `${tag} 활성 색이 비활성과 같다(색 차이 없음)`);
  }
});

test('T3b 새로고침 = 맥락 없음 규칙(의도된 동작 · 저장 0 · 세션 메모리) · 설정 뒤 궁합 = 맥락 없음', OPTS, async () => {
  const [run] = await walk();
  for (const w of [360, 390]) {
    assert.deepEqual(run.find((r) => r.id === 'home-couple-reload' && r.width === w).state.current, ['people']);
    assert.deepEqual(run.find((r) => r.id === 'settings-couple' && r.width === w).state.current, ['people']);
  }
});

test('T4 3 회 원자료 동일', OPTS, async () => {
  const runs = await walk();
  assert.equal(runs.length, RUNS);
  assert.equal(new Set(runs.map((x) => JSON.stringify(x))).size, 1, '원자료가 회차마다 다르다');
});
