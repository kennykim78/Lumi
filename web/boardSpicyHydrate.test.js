/**
 * FX-F ① — 친한친구 토글이 `#/board` 마운트에서 되돌아가던 라이브 결함(0433 §4-2 · SP 탐침 확정).
 *   원인: `mountHostRoom` 의 `spicyOn` 이 마운트마다 `SPICY_INITIAL`(false)로 시작해 보드를 열 때 `setRoomFlags({closeFriends: spicyOn})` 이
 *   서버 값을 false 로 덮었다. 고침: 첫 폴링에서 **서버 방 값 `closeFriends`** 로 `spicyOn` 을 채운다(거부면 여전히 false · 토글을 이미 눌렀으면 로컬이 진실).
 *
 *   H1 ★켬 → 보드 열기 → 서버 closeFriends 가 true 로 남는다 · 보드에 villain 카드가 선다(3인 판).
 *   H2 대조군: 안 켬 → 서버 false · villain 0.
 *   H3 대조군: 옵트아웃(lumi:spicyOptOut='1') 호스트 — 서버에 true 가 있어도 보드는 꺼짐 · villain 0 · 서버 값 false.
 *   H4 ★새로고침: 켬 → 보드 → 그 주소로 새로고침 → 서버 true 유지 · villain 유지.
 *   H5 SPICY_INITIAL 상수는 그대로 false(정책 상수 불변).
 *   H6 3 회 원자료 동일.
 *   H7 ★옛 응답 경합(0435 F3 · qa-F M5) — 첫 폴링 응답을 `page.route` 로 붙잡고 토글 두 번(켬→끔) 뒤 내보내도 토글은 꺼짐 · 서버 false · villain 0(`!spicyTouched &&` 가드를 잠근다 · 3 회 원자료 동일).
 *

 * 관측 범위(적는다): Chromium 1종 · 390 · 라이트 · ko · 목 백엔드(tools/dev-server.mjs · 결정론 모드) · 3인 방(호스트 UI + 멤버 둘 API 합류).
 *   안 보는 것: 2인 판에 villain 이 안 서는 이유(SP 관찰 · 원인 미확인 — 이번 범위 아님) · 게스트 화면(폴링 추종) · 실 PHP 서버 · 다크.
 * ⚠️무겁다(브라우저 + 서버). playwright 가 없으면 건너뛴다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const APP = readFileSync(join(ROOT, 'web/app.js'), 'utf8');
const RUNS = 3;

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const freePort = () => new Promise((resolve, reject) => {
  const s = createServer();
  s.once('error', reject);
  s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); });
});

async function startServer() {
  const port = await freePort();
  const child = spawn(process.execPath, [join(ROOT, 'tools', 'dev-server.mjs'), '--port', String(port)], {
    cwd: ROOT, env: { ...process.env, LUMI_MOCK_DETERMINISTIC: '1' }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.on('data', () => {}); child.stderr.on('data', () => {});
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`${base}/public/index.html`); if (r.ok) return { child, base }; } catch { /* 대기 */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  child.kill();
  throw new Error('dev-server 기동 실패');
}

const getRoom = async (base, roomId) => {
  const j = await (await fetch(`${base}/api/room.php?action=get&roomId=${roomId}`)).json();
  return { closeFriends: j.closeFriends, opened: j.openedAt != null, members: Array.isArray(j.members) ? j.members.length : null };
};
const join3 = async (base, roomId) => {
  for (const [birth, nickname] of [['1995-03-15', '둘째'], ['1990-08-21', '셋째']]) {
    await fetch(`${base}/api/room.php?action=join`, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify({ roomId, birth, nickname }) });
  }
};
const boardInfo = (page) => page.evaluate(() => {
  const kinds = [...document.querySelectorAll('[data-kind]')].map((e) => e.getAttribute('data-kind'));
  return { hash: location.hash, kinds, villainCount: kinds.filter((k) => k === 'villain').length };
});

/** kind: 'on' 켬 · 'off' 안 켬 · 'optout' 옵트아웃(서버엔 true 를 심어 둔다) · 'reload' 켬 + 보드에서 새로고침. */
async function scenario(browser, base, kind) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 390, height: 844 }, colorScheme: 'light' }));
  await fixClock(ctx);
  await ctx.addInitScript(({ optout }) => {
    if (localStorage.getItem('__seeded')) return;
    localStorage.setItem('__seeded', '1');
    localStorage.setItem('lumi:anonId', 'anon_fixed_hydrate');
    localStorage.setItem('lumi:ageConfirmed', '1');
    localStorage.setItem('lumi:selfBirth', '1990-01-01'); localStorage.setItem('lumi:selfName', '호스트'); localStorage.setItem('lumi:selfGender', 'male');
    if (optout) localStorage.setItem('lumi:spicyOptOut', '1');
  }, { optout: kind === 'optout' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  // Not part of the result: a reload aborts in-flight polls at random, which would break the 3-run equality.
  const failed = [];
  page.on('requestfailed', (r) => failed.push('request failed: ' + r.url() + ' ' + r.failure()?.errorText));
  await page.goto(`${base}/public/index.html#/party`);
  // A first-render timeout alone does not say why: attach failed requests and page errors.
  await page.waitForSelector('[data-act="create"]', { timeout: 15000 })
    .catch((e) => { throw new Error(e.message + ' | first render: ' + ([...errors, ...failed].slice(0, 5).join(' | ') || 'no failed request or page error')); });
  await page.click('[data-act="create"]');
  await page.waitForSelector('[data-act="toggleSpicy"]', { timeout: 15000, state: 'attached' });
  const { roomId } = await page.evaluate(() => JSON.parse(sessionStorage.getItem('lumi:activeParty')));
  if (kind === 'on' || kind === 'reload') {
    await page.click('[data-act="toggleSpicy"]');
    for (let i = 0; i < 50; i++) { if ((await getRoom(base, roomId)).closeFriends === true) break; await new Promise((r) => setTimeout(r, 100)); }
  }
  if (kind === 'optout') {
    // 옵트아웃 호스트라도 서버에 true 가 이미 있는 방(다른 기기에서 켠 값) — 보드는 거부가 이긴다.
    await fetch(`${base}/api/room.php?action=update`, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify({ roomId, closeFriends: true }) });
  }
  const before = await getRoom(base, roomId);
  await join3(base, roomId);
  await page.waitForFunction(() => { const b = document.querySelector('[data-act="openBoard"]'); return b && !b.disabled; }, null, { timeout: 15000 });
  await page.click('[data-act="openBoard"]');
  await page.waitForSelector('[data-kind]', { timeout: 20000, state: 'attached' });
  await page.waitForTimeout(800);
  const afterOpen = await getRoom(base, roomId);
  const board = await boardInfo(page);
  let reloaded = null;
  if (kind === 'reload') {
    await page.reload();
    await page.waitForSelector('[data-kind]', { timeout: 20000, state: 'attached' });
    await page.waitForTimeout(800);
    reloaded = { server: await getRoom(base, roomId), board: await boardInfo(page) };
  }
  await ctx.close();
  return { kind, before, afterOpen, board, reloaded, errors };
}

/**
 * H7 ★옛 응답 경합(qa-F M5 · 0435 F3) — 새로고침 뒤 첫 폴링 응답(서버 true 스냅숏)이 **붙잡힌 채** 호스트가 토글을 켬→끔으로 두 번 누르고,
 *   그 뒤에 옛 응답이 도착해도 `spicyTouched` 가 로컬을 이기게 한다. 경합은 `page.route` 로 고정한다(타이밍 의존 0).
 *   `!spicyTouched &&` 가 지워지면 옛 응답이 사람이 끈 토글을 켜짐으로 되돌린다(서버 false · villain 0 은 그대로 — 해는 「표시 ↔ 서버 어긋남」).
 *   흐름: 대기실에서 켬(서버 true) → 새로고침 → [이어하기](GET #1 = TTL 확인) → GET #2(첫 폴링)를 서버에서 받아 두고 붙잡음 → 토글 두 번 → 서버 false 확인 → 붙잡은 응답을 내보냄 → 보드 열기.
 */
async function scenarioStale(browser, base) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 390, height: 844 }, colorScheme: 'light' }));
  await fixClock(ctx);
  await ctx.addInitScript(() => {
    if (localStorage.getItem('__seeded')) return;
    localStorage.setItem('__seeded', '1');
    localStorage.setItem('lumi:anonId', 'anon_fixed_h7');
    localStorage.setItem('lumi:ageConfirmed', '1');
    localStorage.setItem('lumi:selfBirth', '1990-01-01'); localStorage.setItem('lumi:selfName', '호스트'); localStorage.setItem('lumi:selfGender', 'male');
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  // Not part of the result: a reload aborts in-flight polls at random, which would break the 3-run equality.
  const failed = [];
  page.on('requestfailed', (r) => failed.push('request failed: ' + r.url() + ' ' + r.failure()?.errorText));
  await page.goto(`${base}/public/index.html#/party`);
  // A first-render timeout alone does not say why: attach failed requests and page errors.
  await page.waitForSelector('[data-act="create"]', { timeout: 15000 })
    .catch((e) => { throw new Error(e.message + ' | first render: ' + ([...errors, ...failed].slice(0, 5).join(' | ') || 'no failed request or page error')); });
  await page.click('[data-act="create"]');
  await page.waitForSelector('[data-act="toggleSpicy"]', { timeout: 15000, state: 'attached' });
  const { roomId } = await page.evaluate(() => JSON.parse(sessionStorage.getItem('lumi:activeParty')));
  await join3(base, roomId);
  await page.click('[data-act="toggleSpicy"]');
  for (let i = 0; i < 50; i++) { if ((await getRoom(base, roomId)).closeFriends === true) break; await new Promise((r) => setTimeout(r, 100)); }
  const serverBeforeReload = (await getRoom(base, roomId)).closeFriends;

  let release; const released = new Promise((r) => { release = r; });
  let held = false; let heldSnapshot = null; let getN = 0;
  await page.route('**/api/room.php?action=get*', async (route) => {
    getN += 1;
    if (!held && getN === 2) {
      held = true;
      const resp = await route.fetch();
      const body = await resp.text();
      heldSnapshot = JSON.parse(body).closeFriends;
      await released;
      await route.fulfill({ response: resp, body });
    } else { await route.continue(); }
  });
  await page.reload();
  await page.waitForSelector('section button.btn--primary', { timeout: 15000 });
  await page.click('section button.btn--primary');
  await page.waitForSelector('[data-act="toggleSpicy"]', { timeout: 15000, state: 'attached' });
  for (let i = 0; i < 100 && (!held || heldSnapshot === null); i++) await new Promise((r) => setTimeout(r, 50));
  const ariaAfterReload = await page.getAttribute('[data-act="toggleSpicy"]', 'aria-checked');
  await page.click('[data-act="toggleSpicy"]');
  await page.click('[data-act="toggleSpicy"]');
  const ariaAfterTwoTaps = await page.getAttribute('[data-act="toggleSpicy"]', 'aria-checked');
  for (let i = 0; i < 50; i++) { if ((await getRoom(base, roomId)).closeFriends === false) break; await new Promise((r) => setTimeout(r, 100)); }
  const serverAfterTwoTaps = (await getRoom(base, roomId)).closeFriends;
  release();
  await page.waitForTimeout(1500);
  const ariaAfterStaleDelivered = await page.getAttribute('[data-act="toggleSpicy"]', 'aria-checked');
  await page.waitForFunction(() => { const b = document.querySelector('[data-act="openBoard"]'); return b && !b.disabled; }, null, { timeout: 15000 });
  await page.click('[data-act="openBoard"]');
  await page.waitForSelector('[data-kind]', { timeout: 20000, state: 'attached' });
  await page.waitForTimeout(800);
  const serverAfterOpen = (await getRoom(base, roomId)).closeFriends;
  const board = await boardInfo(page);
  await ctx.close();
  return { serverBeforeReload, held, heldSnapshot, ariaAfterReload, ariaAfterTwoTaps, serverAfterTwoTaps, ariaAfterStaleDelivered, serverAfterOpen, villainCount: board.villainCount, errors };
}

test('H7 옛 응답 경합 — 끈 토글을 붙잡힌 옛 true 응답이 못 켠다(서버 false · villain 0) · 3회 원자료 동일', { skip: SKIP, timeout: 600000 }, async (t) => {
  const { chromium } = await import('playwright');
  const { child, base } = await startServer();
  const browser = await chromium.launch();
  const raws = [];
  try {
    for (let i = 0; i < RUNS; i++) raws.push(JSON.stringify(await scenarioStale(browser, base)));
  } finally { await browser.close(); child.kill(); }
  t.diagnostic(`H7 원자료 ${raws.length}회 · ${raws[0]}`);
  assert.equal(new Set(raws).size, 1, 'H7 3회 원자료 동일');
  const r = JSON.parse(raws[0]);
  assert.deepEqual(r.errors, [], 'H7 페이지 오류 0');
  // 전제 — 경합이 실제로 만들어졌다(안 만들어졌으면 아래 단언은 아무것도 못 본다)
  assert.equal(r.serverBeforeReload, true, 'H7 전제 — 새로고침 전 서버 true');
  assert.equal(r.held, true, 'H7 전제 — 첫 폴링 GET 을 붙잡았다');
  assert.equal(r.heldSnapshot, true, 'H7 전제 — 붙잡은 옛 응답의 closeFriends 는 true');
  assert.equal(r.serverAfterTwoTaps, false, 'H7 전제 — 토글 두 번 뒤 서버 false');
  // 본 단언
  assert.equal(r.ariaAfterTwoTaps, 'false', 'H7 두 번 누른 뒤 토글 꺼짐');
  assert.equal(r.ariaAfterStaleDelivered, 'false', 'H7 옛 응답 도착 뒤에도 토글 꺼짐(spicyTouched 가 로컬을 이긴다)');
  assert.equal(r.serverAfterOpen, false, 'H7 보드 연 뒤 서버 false');
  assert.equal(r.villainCount, 0, 'H7 villain 0');
});

test('H5 SPICY_INITIAL 정책 상수는 그대로 false', () => {
  assert.match(APP, /const SPICY_INITIAL = false;/);
});

test('H1~H4·H6 켬 → 보드 → 서버 true 유지 · villain · 대조군 · 새로고침 · 3회 원자료 동일', { skip: SKIP, timeout: 600000 }, async (t) => {
  const { chromium } = await import('playwright');
  const { child, base } = await startServer();
  const browser = await chromium.launch();
  const raws = [];
  try {
    for (let i = 0; i < RUNS; i++) {
      const run = [];
      for (const k of ['on', 'off', 'optout', 'reload']) run.push(await scenario(browser, base, k));
      raws.push(JSON.stringify(run));
    }
  } finally { await browser.close(); child.kill(); }
  t.diagnostic(`원자료 ${raws.length}회 · 길이 ${raws.map((r) => r.length).join('/')}`);
  assert.equal(new Set(raws).size, 1, 'H6 3회 원자료 동일');
  const [on, off, optout, reload] = JSON.parse(raws[0]);
  for (const s of [on, off, optout, reload]) assert.deepEqual(s.errors, [], `${s.kind} 페이지 오류 0`);
  // H1
  assert.equal(on.board.hash, '#/board');
  assert.equal(on.before.closeFriends, true, 'H1 토글 직후 서버 true');
  assert.equal(on.afterOpen.closeFriends, true, 'H1 보드 열린 뒤에도 서버 true (덮어쓰기 0)');
  assert.ok(on.board.villainCount > 0, `H1 villain 후보 판 생성: ${on.board.kinds}`);
  // H2
  assert.equal(off.afterOpen.closeFriends, false, 'H2 안 켬 = 서버 false');
  assert.equal(off.board.villainCount, 0, 'H2 villain 0');
  // H3
  assert.equal(optout.before.closeFriends, true, 'H3 전제 — 서버엔 true');
  assert.equal(optout.afterOpen.closeFriends, false, 'H3 옵트아웃 호스트는 꺼짐 유지(서버 false 로)');
  assert.equal(optout.board.villainCount, 0, 'H3 villain 0');
  // H4
  assert.equal(reload.reloaded.server.closeFriends, true, 'H4 새로고침 뒤에도 서버 true');
  assert.ok(reload.reloaded.board.villainCount > 0, 'H4 새로고침 뒤에도 villain');
});
