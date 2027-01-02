/**
 * FX-F ② — D1: 「이 멤버 저장」 뒤 홈이 저장 상태와 모순이던 결함(0433 §4-1 · `_workspace/0433/rbr/C-replay-save-after-360.png`).
 *   원인: `onSave` 가 저장 · 닫음 표시만 하고 홈의 `people`/`warm` 은 렌더 시작에 한 번만 계산했다.
 *   고침: 저장 뒤 홈을 **다시 그린다**(새 글자 0 · 새 토스트 0) — 결과 = 새로고침한 홈.
 *
 *   R1 ★저장 클릭 뒤 홈 글자 == 같은 저장소로 새로고침한 홈 글자(원자료 문자열 동일 · 360 · 390).
 *   R2 저장 뒤 Replay 카드 · 「이 멤버 저장」 버튼 DOM 0(비활성 상태가 화면에 안 남는다).
 *   R3 `lumi:people` 쓰기 필드 불변 — 새로 쓰인 사람은 `{id,nickname,birth:''}` 키 셋뿐.
 *   R4 대조군 「지금은 괜찮아요」 — 카드가 숨고 `lumi:people` 는 그대로(3) · 그 방 표지 `replayDismissed`.
 *   R5 대조군 플래그 `boardReplay` 꺼짐 — 카드 0 (꺼짐 경로 불변).
 *   R6 `.board-replay__save:disabled` 규칙 삭제 · 그 셀렉터 소비 0(CSS · 비-시험 JS).
 *   R7 3 회 원자료 동일(시계 · anonId · 생일 고정).
 *
 * 관측 범위(적는다): Chromium 1종 · 라이트 · ko · 홈 하나 · 정적 서버(백엔드 0). 안 보는 것: 다크 · vi · 실 PHP · 스크린리더 ·
 *   저장 직후 사람 탭 · 보드 화면의 같은 카드(홈에서만 쓰인다).
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const RUNS = 3;
const DAY1 = '2026-08-05T21:00:00+09:00';
const DAY2 = '2026-08-06T09:00:00+09:00';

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

const PEOPLE = [
  { id: 'p1', nickname: '가온', birth: '1994-03-02', relation: 'friend' },
  { id: 'p2', nickname: '나래', birth: '1991-11-20', relation: 'partner' },
  { id: 'p3', nickname: '다솜', birth: '1988-07-09', relation: 'work' },
];
const HIST = [{ roomId: 'seed-replay-1', date: '2026-08-05', memberNicknames: ['가온', '나래', '다솜', '예시', '마루'], topPairs: [], closeFriends: false, openedAt: Date.parse(DAY1), agg: { traitKey: 'wood', n: 4 } }];

/** 글자가 500ms 동안 안 바뀔 때까지(비동기 사람 순위 재그림 대기) — 마지막 값을 돌려준다. */
async function settledText(page) {
  let prev = null; let same = 0;
  for (let i = 0; i < 60; i++) {
    const cur = await page.evaluate(() => document.getElementById('app').innerText);
    if (cur === prev) { same += 1; if (same >= 5) return cur; } else { same = 0; prev = cur; }
    await page.waitForTimeout(100);
  }
  return prev;
}

async function scenario(browser, base, { width, which, flagOn = true }) {
  const { fixedContextOptions } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width, height: 1200 }, colorScheme: 'light' }));
  await ctx.clock.setFixedTime(new Date(DAY2));
  await ctx.addInitScript(({ people, hist, flags }) => {
    if (localStorage.getItem('__seeded')) return;
    localStorage.setItem('__seeded', '1');
    localStorage.setItem('lumi:anonId', 'anon_fixed_d1');
    localStorage.setItem('lumi:selfBirth', '1990-01-01'); localStorage.setItem('lumi:selfName', '예시'); localStorage.setItem('lumi:selfGender', 'male');
    localStorage.setItem('lumi:ageConfirmed', '1'); localStorage.setItem('lumi:onboarded', '1');
    localStorage.setItem('lumi:people', JSON.stringify(people));
    localStorage.setItem('lumi:history', JSON.stringify(hist));
    localStorage.setItem('lumi:flagOverrides', JSON.stringify(flags));
  }, { people: PEOPLE, hist: HIST, flags: { boardReplay: flagOn } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${base}/public/index.html#/`);
  if (!flagOn) { await settledText(page); const n = await page.locator('.board-replay').count(); await ctx.close(); return { width, which: 'flagOff', cards: n, errors }; }
  await page.waitForSelector('.board-replay', { timeout: 15000 });
  await settledText(page);
  /* 같은 틱에서 읽는다 — 비동기 재그림(사람 순위)이 뒤늦게 카드를 지워 주기 전, **클릭 직후 그려진 홈** 이 이미 맞는지(순서 뮤턴트 N3). */
  const syncAfterClick = await page.evaluate((sel) => {
    document.querySelector(sel).click();
    return { card: document.querySelectorAll('.board-replay').length, saveBtn: document.querySelectorAll('.board-replay__save').length };
  }, which === 'save' ? '.board-replay__save' : '.board-replay__later');
  const afterText = await settledText(page);
  const dom = await page.evaluate(() => ({
    card: document.querySelectorAll('.board-replay').length,
    cardVisible: [...document.querySelectorAll('.board-replay')].filter((e) => e.offsetParent !== null).length,
    saveBtn: document.querySelectorAll('.board-replay__save').length,
    people: JSON.parse(localStorage.getItem('lumi:people') || '[]').map((p) => ({ keys: Object.keys(p).sort().join(','), nickname: p.nickname, birth: p.birth })),
    dismissed: JSON.parse(localStorage.getItem('lumi:history') || '[]').map((h) => h.replayDismissed === true),
  }));
  await page.reload();
  await page.waitForSelector('nav.tabbar', { state: 'attached', timeout: 15000 });
  const reloadText = await settledText(page);
  await ctx.close();
  return { width, which, syncAfterClick, afterText, reloadText, dom, errors };
}

test('R6 `.board-replay__save:disabled` 규칙 삭제 · 소비 0', () => {
  const css = readFileSync(join(ROOT, 'public/assets/base.css'), 'utf8');
  assert.equal(css.includes('.board-replay__save:disabled'), false, 'base.css 에 비활성 규칙이 남아 있다');
  const hits = [];
  for (const dir of ['public/assets', 'web']) {
    for (const f of readdirSync(join(ROOT, dir), { recursive: true })) {
      const rel = String(f).replace(/\\/g, '/');
      if (!/\.(css|js|mjs)$/.test(rel) || /\.test\.(js|mjs)$/.test(rel)) continue;
      if (readFileSync(join(ROOT, dir, rel), 'utf8').includes('.board-replay__save:disabled')) hits.push(`${dir}/${rel}`);
    }
  }
  assert.deepEqual(hits, [], '그 셀렉터를 쓰는 파일');
});

test('the past gathering on home shows month and day, not the stored date', { skip: SKIP, timeout: 120000 }, async () => {
  const { chromium } = await import('playwright');
  const { fixedContextOptions } = await import('../tools/harness-clock.mjs');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 390, height: 1200 } }));
    await ctx.clock.setFixedTime(new Date(DAY2));
    await ctx.addInitScript((hist) => {
      localStorage.setItem('lumi:selfBirth', '1990-01-01'); localStorage.setItem('lumi:selfName', '예시');
      localStorage.setItem('lumi:ageConfirmed', '1'); localStorage.setItem('lumi:onboarded', '1');
      localStorage.setItem('lumi:history', JSON.stringify(hist));
      localStorage.setItem('lumi:flagOverrides', JSON.stringify({ boardReplay: false }));
    }, HIST);
    const page = await ctx.newPage();
    await page.goto(`${base}/public/index.html#/`);
    await page.waitForSelector('nav.tabbar', { state: 'attached', timeout: 15000 });
    const text = await settledText(page);
    assert.ok(text.includes('8월 5일'), text);
    assert.equal(text.includes('2026-08-05'), false);
  } finally { await browser.close(); server.close(); }
});

test('R1~R5·R7 저장 뒤 홈 = 새로고침한 홈 · 카드 · 버튼 0 · 필드 불변 · 대조군 · 3회 원자료 동일', { skip: SKIP, timeout: 600000 }, async (t) => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const raws = [];
  try {
    for (let i = 0; i < RUNS; i++) {
      const run = [];
      for (const width of [360, 390]) {
        run.push(await scenario(browser, base, { width, which: 'save' }));
        run.push(await scenario(browser, base, { width, which: 'later' }));
      }
      run.push(await scenario(browser, base, { width: 390, which: 'save', flagOn: false }));
      raws.push(JSON.stringify(run));
    }
  } finally { await browser.close(); server.close(); }
  t.diagnostic(`원자료 ${raws.length}회 · 길이 ${raws.map((r) => r.length).join('/')}`);
  assert.equal(new Set(raws).size, 1, 'R7 3회 원자료 동일');
  const run = JSON.parse(raws[0]);
  for (const s of run) assert.deepEqual(s.errors, [], '페이지 오류 0');
  for (const s of run.filter((x) => x.which === 'save')) {
    assert.equal(s.afterText, s.reloadText, `R1 ${s.width} 저장 뒤 홈 글자 == 새로고침한 홈`);
    assert.equal(s.syncAfterClick.card, 0, `R2 ${s.width} 클릭 직후 카드 DOM 0(재그림 순서)`);
    assert.equal(s.syncAfterClick.saveBtn, 0, `R2 ${s.width} 클릭 직후 저장 버튼 DOM 0`);
    assert.equal(s.dom.card, 0, `R2 ${s.width} 카드 DOM 0`);
    assert.equal(s.dom.saveBtn, 0, `R2 ${s.width} 저장 버튼 DOM 0`);
    assert.equal(s.dom.people.length, 4, `R3 ${s.width} 저장 1명 추가`);
    for (const p of s.dom.people.slice(3)) { assert.equal(p.keys, 'birth,id,nickname'); assert.equal(p.birth, ''); }
    assert.deepEqual(s.dom.dismissed, [true]);
  }
  for (const s of run.filter((x) => x.which === 'later')) {
    assert.equal(s.dom.cardVisible, 0, `R4 ${s.width} 카드 안 보임`);
    assert.equal(s.dom.people.length, 3, `R4 ${s.width} 사람 불변`);
    assert.deepEqual(s.dom.dismissed, [true]);
  }
  const off = run.find((x) => x.which === 'flagOff');
  assert.equal(off.cards, 0, 'R5 꺼짐 = 카드 0');
});
