/**
 * 두 사람 방 「카드 같이 열기」 — 브라우저 실렌더 잠금(12-M · 판 RC34-X 24a~24g · 목 백엔드 실제 · playwright 없으면 건너뜀).
 *
 * 순수 상태 기계(phase · 폴러 · 3·2·1)는 web/v2RoomPick.test.js 가 든다. 이 파일은 그 위에 얹은 **걸음 ② 화면**만 본다.
 *   BR1 꺼짐 — 두 기기 걸음 ② 까지: pick 요청 0 · 뒷면 · 상태 줄 · 혼자 열기 0 · 카드 바로 앞면(지금 화면 그대로)
 *   BR2 켜짐 — 호스트 먼저(24b 대기 · 혼자 열기 1) → 게스트 고름(둘 다 24c 숫자 · 혼자 열기 0) → 두 기기 앞면(24d) ·
 *             걸음 ② 에 보이는 카드 한 장 · 걸음 ③ 카드 미리 0(진입 때 이미 앞면) · 저장소에 비트 흔적 0
 *   BR3 켜짐 — 호스트 혼자 먼저 열기(24f = 24d 같은 화면) · 뒤에 게스트가 골라도 호스트 화면은 그대로
 *   BR5 켜짐 + pick 응답이 걸음 ② 진입보다 늦음(D-A1) — 진입 때 앞면 · 응답이 오면 공개 문(24b)이 서고 · 상대가 고르면 24c → 24d
 *   BR4 켜짐 + 서버가 비트를 모름(목 스위치 꺼짐 = 옛 서버) — pick 0 · 24e 같은 화면
 *
 * ⚠️못 보는 것: 실 시계 어긋남(ms) · 두 번째 실기기 · 360 · 390 치수 · reduced-motion 실 매체 질의 · 24g(기존 사라짐 화면 재사용 — v2Room.test.js B4 가 든다) ·
 *   글자의 시각 배치(캡처 하네스 몫). 시계는 실제다(숫자는 1 초 간격 3 칸 — 대기가 길다).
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
const J = (x) => JSON.stringify(x);

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }
const OPTS = { skip: SKIP, timeout: 180000 };
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };

let PICK_DELAY_MS = 0;   // BR5 — pick 응답을 늦춘다(0 = 지금까지와 같다)
async function withEnv(pick, fn) {
  if (pick) delete process.env.LUMI_MOCK_NO_PICK; else process.env.LUMI_MOCK_NO_PICK = '1'; // 12-S: 목 기본 켜짐 · 끔 = LUMI_MOCK_NO_PICK
  const { handleMockApi } = await import('../tools/mock-api.mjs');
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    if (PICK_DELAY_MS > 0 && url.searchParams.get('action') === 'pick') await new Promise((r) => setTimeout(r, PICK_DELAY_MS));
    if (await handleMockApi(req, res, url)) return;
    const file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(body);
  });
  const base = await new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${server.address().port}`)));
  const browser = await (await import('playwright')).chromium.launch();
  try { return await fn({ base, browser }); } finally { delete process.env.LUMI_MOCK_NO_PICK; await browser.close(); server.close(); }
}
async function device(env, seed) {
  const ctx = await env.browser.newContext({ viewport: { width: 430, height: 932 }, locale: 'ko-KR' });
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem('__seeded')) return;
    localStorage.clear();
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    sessionStorage.setItem('__seeded', '1');
  }, seed);
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  const errors = []; const calls = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  page.on('request', (r) => { if (r.url().includes('/api/')) calls.push({ url: r.url(), body: r.postData() }); });
  return { ctx, page, errors, calls };
}
const SEED = (flags) => ({
  'lumi:anonId': 'anon_fixed_12m', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-05-17', 'lumi:selfBirthHour': '10',
  'lumi:flagOverrides': J({ v2CoupleDoor: true, ...flags }),
});
const GUEST_SEED = (flags) => ({ 'lumi:anonId': 'anon_guest_12m', 'lumi:flagOverrides': J(flags) });
const pickCalls = (d) => d.calls.filter((c) => /action=pick/.test(c.url));

/** 호스트 19a → 게스트 합류 → 둘 다 관계 고르기 자리. 걸음 시작은 부르는 쪽이 누른다. */
async function seat(env, flags) {
  const H = await device(env, SEED(flags));
  const G = await device(env, GUEST_SEED(flags));
  await H.page.goto(`${env.base}/public/index.html#/v2/room`);
  await H.page.waitForSelector('[data-room-state="half"]');
  const roomId = decodeURIComponent(H.page.url().split('id=')[1]);
  await G.page.goto(`${env.base}/public/join.html?room=${encodeURIComponent(roomId)}`);
  await G.page.waitForSelector('[data-room-state="join"]');
  await G.page.fill('#v2r-guest', '19940302');
  await G.page.fill('#v2r-guest-name', '가나');
  await G.page.click('[data-role="enter"]');
  await G.page.waitForSelector('[data-room-state="steps"] .v2-steps__face-start');
  await H.page.waitForSelector('[data-room-state="steps"] .v2-steps__face-start', { timeout: 15000 });
  return { H, G, roomId };
}
/** 걸음 시작 → ① 굴리기 → 다음 → ② 입구. */
async function toStepTwo(d) {
  await d.page.click('.v2-steps__face-start');
  await d.page.click('.v2-step--1 .v2-step__act');
  await d.page.click('.v2-step--1 .v2-step__next');
}
const stepTwo = (page) => page.evaluate(() => {
  const s = document.querySelector('.v2-step--2');
  const vis = (n) => !!n && !n.hidden && n.getClientRects().length > 0 && getComputedStyle(n).visibility !== 'hidden';
  const q = (sel) => s.querySelector(sel);
  return {
    stepVisible: vis(s),
    back: vis(q('[data-role="cardBack"]')),
    front: vis(q('.v2-step__pair-frame')),
    status: q('[data-role="revealStatus"]') ? q('[data-role="revealStatus"]').textContent : null,
    count: q('[data-role="revealCount"]') ? q('[data-role="revealCount"]').textContent : null,
    solo: vis(q('[data-role="revealSolo"]')),
    interp: vis(q('.v2-couple__card')),
    next: vis(q('.v2-step__next')),
    step3Visible: vis(document.querySelector('.v2-step--3')),
    cards: [...s.querySelectorAll('.v2-step__pair-frame, [data-role="cardBack"]')].filter(vis).length,   // 걸음 ② 에 보이는 카드(앞면 틀 + 뒷면)
    html: s.outerHTML,
  };
});

test('BR1 플래그 꺼짐 — 두 기기 걸음 ②: pick 요청 0 · 뒷면 · 상태 줄 · 혼자 열기 0 · 카드 바로 앞면(지금 화면 그대로)', OPTS, () => withEnv(true, async (env) => {
  const { H, G } = await seat(env, { v2PairReveal: false }); // 2026-11-23: kr 설정이 켜졌으므로 꺼짐 기준선은 명시로 고정
  try {
    for (const d of [H, G]) {
      await toStepTwo(d);
      const s = await stepTwo(d.page);
      assert.ok(s.stepVisible && s.front && s.interp && s.next, '꺼짐인데 걸음 ② 가 지금 화면이 아니다');
      assert.ok(!s.back && s.status === null && s.count === null && !s.solo, '꺼짐인데 공개 문 DOM 이 섰다');
      assert.equal(s.cards, 1, '걸음 ② 에 카드가 한 장이 아니다');
      assert.ok(!/revealStatus|revealSolo|cardBack|revealCount|v2-room__card/.test(s.html), '꺼짐 DOM 에 공개 문 흔적');
      assert.equal(pickCalls(d).length, 0, '꺼짐인데 pick 을 보냈다');
      assert.ok(!d.calls.some((c) => c.body && /memberId/.test(c.body)), '꺼짐인데 몸에 memberId');
      assert.deepEqual(d.errors, []);
    }
  } finally { await H.ctx.close(); await G.ctx.close(); }
}));

test('BR2 켜짐 — 호스트 먼저(24b) → 게스트 고름(24c 숫자 · 혼자 열기 0) → 두 기기 앞면(24d) · 보이는 카드 한 장 · 걸음 ③ 미리 0', OPTS, () => withEnv(true, async (env) => {
  const { H, G } = await seat(env, { v2PairReveal: true });
  try {
    await toStepTwo(H);
    const w = await stepTwo(H.page);
    assert.ok(w.stepVisible && w.back && !w.front, '24b 오른쪽 틀이 뒷면이 아니다');
    assert.equal(w.cards, 1, '24b 걸음 ② 에 보이는 카드가 한 장이 아니다');
    assert.equal(w.status, KO.v2room.revealWait.replace('{name}', '가나'), '24b 상태 줄 글자');
    assert.ok(w.solo, '24b 혼자 먼저 열기가 없다');
    assert.ok(!w.interp && !w.next, '24b 신호 · 해석 카드 · 「다음」 이 공개 전에 보인다');
    assert.ok(!w.step3Visible, '걸음 ③ 이 미리 보인다');
    assert.equal(await H.page.$eval('[data-role="revealSolo"]', (n) => n.textContent), KO.v2room.revealSolo);
    assert.equal(pickCalls(H).length, 1);
    assert.equal(J(Object.keys(JSON.parse(pickCalls(H)[0].body))), J(['roomId', 'memberId']));

    await toStepTwo(G);                                        // 나중에 고른 쪽 = 자기 pick 응답에서 바로 both
    const g = await stepTwo(G.page);
    assert.ok(g.back && !g.front && g.cards === 1, '24c 게스트 뒷면 한 장');
    assert.equal(g.status, KO.v2room.revealBoth.replace('{name}', KO.v2steps.namePlaceholder), '24c 상태 줄(상대 = 호스트 자리 이름)');
    assert.ok(!g.solo, '24c 숫자 도는 동안 혼자 열기가 있다');
    assert.ok(['3', '2', '1'].includes(g.count), `24c 숫자 ${g.count}`);
    assert.ok(!g.interp && !g.next, '24c 공개 전 카드 · 다음');
    await H.page.waitForSelector('[data-role="revealCount"]', { timeout: 15000 });   // 먼저 고른 쪽 = 대기 폴링 틱에서 both
    assert.ok(!(await stepTwo(H.page)).solo, '24c 호스트에 혼자 열기가 남았다');

    for (const d of [H, G]) {                                   // 3 · 2 · 1 뒤 24d
      await d.page.waitForFunction(() => { const s = document.querySelector('.v2-step--2'); return s && !s.querySelector('[data-role="revealStatus"]') && s.querySelector('.v2-couple__card') && !s.querySelector('.v2-couple__card').hidden; }, null, { timeout: 15000 });
      const s = await stepTwo(d.page);
      assert.ok(s.front && !s.back && s.interp && s.next, '24d 공개 뒤가 앞면 · 풀이 · 다음이 아니다');
      assert.equal(s.cards, 1, '24d 보이는 카드 한 장');
      assert.ok(s.status === null && s.count === null && !s.solo, '24d 뒤에 상태 줄 · 숫자 · 버튼이 남았다');
      assert.ok(!s.step3Visible);
      assert.deepEqual(d.errors, []);
    }
    await H.page.click('.v2-step--2 .v2-step__next');           // 걸음 ③ — 흐름 카드는 이미 앞면
    const three = await H.page.evaluate(() => { const s = document.querySelector('.v2-step--3'); const f = s.querySelector('.v2-step__pair-frame'); return { stepVisible: !s.hidden, frame: !!f && !f.hidden && !f.classList.contains('v2-room__card-fade'), back: !!s.querySelector('[data-role="cardBack"]') }; });
    assert.ok(three.stepVisible && three.frame && !three.back, '걸음 ③ 카드가 이미 앞면이 아니다');
    for (const d of [H, G]) {                                   // 저장 0 · 분석 0
      const store = await d.page.evaluate(() => [...Object.entries(localStorage), ...Object.entries(sessionStorage)]);
      assert.ok(store.length > 3, '저장소 관측 창이 비었다');
      assert.deepEqual(store.filter(([k, v]) => /pick/i.test(k) || /"picked"|pickedAt/.test(v)), [], '저장소에 비트 흔적');
      assert.ok(!d.calls.some((c) => /analytics|collect|gtag/.test(c.url)), '분석 호출');
    }
  } finally { await H.ctx.close(); await G.ctx.close(); }
}));

test('BR3 켜짐 — 호스트 혼자 먼저 열기(24f 앞면 바로) · 뒤에 게스트가 골라도 호스트 화면은 그대로', OPTS, () => withEnv(true, async (env) => {
  const { H, G } = await seat(env, { v2PairReveal: true });
  try {
    await toStepTwo(H);
    await H.page.click('[data-role="revealSolo"]');
    const a = await stepTwo(H.page);
    assert.ok(a.front && !a.back && a.interp && a.next && a.status === null && a.count === null && !a.solo, '24f 가 24d 와 같은 그림이 아니다');
    assert.equal(a.cards, 1);
    await toStepTwo(G);                                          // 이제 상대가 고른다
    await H.page.waitForTimeout(3500);                           // 대기 폴러가 살아 있었다면 한 틱 이상
    const b = await stepTwo(H.page);
    const clean = (h) => h.replace(/ v2-room__card-fade/g, '');
    assert.equal(clean(b.html), clean(a.html), '24f 뒤에 상대가 골랐더니 화면이 바뀌었다');
    assert.deepEqual([...H.errors, ...G.errors], []);
  } finally { await H.ctx.close(); await G.ctx.close(); }
}));

test('BR4 켜짐 + 서버가 비트를 모름 — pick 0 · 24e 같은 화면(대기 0 · 숫자 0 · 혼자 열기 0)', OPTS, () => withEnv(false, async (env) => {
  const { H, G } = await seat(env, { v2PairReveal: true });
  try {
    for (const d of [H, G]) {
      await toStepTwo(d);
      const s = await stepTwo(d.page);
      assert.ok(s.front && s.interp && s.next && !s.back && s.status === null && s.count === null && !s.solo, '24e 가 지금 화면이 아니다');
      assert.equal(pickCalls(d).length, 0, 'picked 키 없는 서버에 pick 을 보냈다');
      assert.deepEqual(d.errors, []);
    }
  } finally { await H.ctx.close(); await G.ctx.close(); }
}));

test('BR6 켜짐 + pick 이 끝내 안 닿음 — 고른 사람에게 알리고, 다시 시도를 누르면 상대 화면에 닿는다', OPTS, () => withEnv(true, async (env) => {
  const { H, G } = await seat(env, { v2PairReveal: true });
  try {
    let cut = true;
    await H.page.route((url) => /action=pick/.test(url.href), (route) => (cut ? route.abort() : route.continue()));
    await toStepTwo(H);
    const note = H.page.getByRole('status').filter({ hasText: KO.error.generic });
    await note.waitFor({ timeout: 25000 });                    // 다시 보내기 셋(2.5 s 간격) 뒤
    assert.equal(pickCalls(H).length, 4);
    cut = false;
    await note.getByRole('button', { name: KO.offline.retry }).click();
    await note.waitFor({ state: 'hidden' });
    assert.equal(pickCalls(H).length, 5);
    await toStepTwo(G);
    const g = await stepTwo(G.page);
    assert.equal(g.status, KO.v2room.revealBoth.replace('{name}', KO.v2steps.namePlaceholder), '다시 보낸 뒤에도 상대는 내가 고른 줄 모른다');
    assert.deepEqual([...H.errors, ...G.errors], []);
  } finally { await H.ctx.close(); await G.ctx.close(); }
}));

test('BR5 D-A1 켜짐 + pick 응답이 걸음 ② 진입보다 늦음 — 진입 때 앞면(24a) · 응답이 오면 공개 문 24b(뒷면 · 상태 줄 · 혼자 열기)', OPTS, async () => {
  PICK_DELAY_MS = 3000;
  try {
    await withEnv(true, async (env) => {
      const { H, G } = await seat(env, { v2PairReveal: true });
      try {
        await toStepTwo(H);
        const a = await stepTwo(H.page);
        assert.ok(a.front && !a.back && a.status === null && !a.solo, '진입 때(응답 전)는 24a 지금 화면이어야 한다');
        await H.page.waitForSelector('.v2-step--2 [data-role="cardBack"]', { timeout: 15000 });
        const w = await stepTwo(H.page);
        assert.ok(w.back && !w.front && w.solo && !w.interp && !w.next, '늦게 온 waiting 에 24b 가 서지 않았다');
        assert.equal(w.cards, 1);
        assert.equal(w.status, KO.v2room.revealWait.replace('{name}', '가나'));
        assert.deepEqual([...H.errors, ...G.errors], []);
      } finally { await H.ctx.close(); await G.ctx.close(); }
    });
  } finally { PICK_DELAY_MS = 0; }
});
