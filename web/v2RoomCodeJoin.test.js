/**
 * v2 두 사람 방 — 코드로 들어온 게스트 = 19b (0364 §18-3 DR2b). 서버 계약 = DB4(api/room.php action=resolve · {roomId} 만).
 *
 * 규칙(이름 붙은 규칙 · 시험 각 갈래 하나):
 *   codeJoin.v2Branch      resolve → get → kind==='pair' ∧ day 있음 → 19b 로 바꿔 그린다(join 요청 0 · 쓰기 0).
 *   codeJoin.fallbackHead  그 밖 전부 = HEAD 길 그대로 join({code, birth, nickname}) — 요청 몸 HEAD 바이트.
 *
 * 노드(fetch 스텁 · 실 roomClient):
 *   C1 v2 방 → route 'v2' · 요청 = resolve · get 둘뿐(join 0) · resolve 몸 = {code} 하나.
 *   C2 옛 서버(resolve = action 모름 400) → join 몸 = HEAD 바이트.
 *   C3 파티 코드 → join 몸 = HEAD 바이트.
 *   C4 v1 pair(day 없음) → join 몸 = HEAD 바이트.
 *   C5 resolve 오류(404 · 410) → join 몸 = HEAD 바이트(오류 화면은 join 응답이 정한다).
 *   C6 resolve 망 끊김 → HEAD 길.   C7 get 망 끊김 → HEAD 길.   C8 get 오류 → HEAD 길.
 *   C9 lumi:* 저장소 쓰기 0(local · session 둘 다 · 모든 갈래).
 *   C10 resolveCode 몸 = {code} 하나 · POST resolve.
 * 브라우저(playwright · 목 백엔드 실제 — 없으면 건너뜀):
 *   B1 ★코드 길 게스트와 링크 길 게스트 — v1 폼 생일 · 이름이 19b 초깃값 · 합류 몸 키 집합 · 값 같음(hour · cal 포함) ·
 *      19b 도달 때까지 lumi:* 쓰기 0.
 *   B2 옛 서버(resolve 400) → 19b 0 · 몸 = HEAD 바이트.   B3 파티 코드 → 19b 0 · 몸 = HEAD 바이트.
 *
 * ⚠️★이 자가 못 보는 것: 실서버(PHP · DB4 하네스가 본다) · 레이트리밋 30/3600 · 다크 · vi · 360 폭 · 실기기.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import * as JOIN from './join.js';
import * as RC from './roomClient.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const J = (x) => JSON.stringify(x);
const CODE = '123456';
const BIRTH = '1994-03-02';
const NICK = '가나';
/** HEAD 가 내보내던 join 몸(바이트) — joinBody 네 키 · undefined 는 JSON 에서 빠진다. */
const HEAD_BODY = (nickname) => J({ code: CODE, birth: BIRTH, ...(nickname ? { nickname } : {}) });

/* ═══════════════════════ 노드: fetch 스텁 ═══════════════════════ */

/** 서버 흉내 — 갈래별 응답. 기록 = [{action, body}]. */
function stubServer(script) {
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const u = new URL(String(url));
    const action = u.searchParams.get('action');
    const body = init.body ? JSON.parse(init.body) : null;
    calls.push({ action, body, raw: init.body || null });
    const r = script[action] ? script[action](body, u) : { status: 200, json: {} };
    if (r === 'throw') throw new TypeError('network down');
    return { status: r.status, json: async () => r.json };
  };
  return { calls, restore: () => { globalThis.fetch = realFetch; } };
}
const V2_ROOM = { id: 'r1', kind: 'pair', day: '2026-10-23', hostId: 'h1', members: [] };
const JOIN_OK = { status: 200, json: { roomId: 'r1', memberId: 'm1' } };

async function run(script, input = { code: CODE, birth: BIRTH, nickname: '' }) {
  const s = stubServer(script);
  try {
    const out = await JOIN.codeJoinRoute(input);
    return { out, calls: s.calls };
  } finally { s.restore(); }
}
const joinCalls = (calls) => calls.filter((c) => c.action === 'join');

test('C1 codeJoin.v2Branch — v2 방 → 19b 갈래 · join 요청 0 · resolve 몸 = {code}', async () => {
  assert.equal(typeof JOIN.codeJoinRoute, 'function', '★codeJoinRoute 가 없다(코드 길 갈래 판정 함수)');
  const { out, calls } = await run({
    resolve: () => ({ status: 200, json: { roomId: 'r1' } }),
    get: () => ({ status: 200, json: V2_ROOM }),
    join: () => JOIN_OK,
  });
  assert.equal(out.route, 'v2');
  assert.equal(out.roomId, 'r1');
  assert.equal(J(calls.map((c) => c.action)), J(['resolve', 'get']), '★v2 갈래의 요청이 resolve · get 둘이 아니다');
  assert.equal(calls[0].raw, J({ code: CODE }), '★resolve 몸이 {code} 하나가 아니다');
});

test('C2 codeJoin.fallbackHead — 옛 서버(action 모름) → join 몸 = HEAD 바이트', async () => {
  const { out, calls } = await run({
    resolve: () => ({ status: 400, json: { error: 'unknown_action', message: 'action 은 create|join|get|update' } }),
    join: () => JOIN_OK,
  });
  assert.equal(out.route, 'head');
  assert.equal(joinCalls(calls).length, 1);
  assert.equal(joinCalls(calls)[0].raw, HEAD_BODY(''), '★옛 서버 join 몸이 HEAD 바이트가 아니다');
});

test('C3 codeJoin.fallbackHead — 파티 코드 → join 몸 = HEAD 바이트', async () => {
  const { out, calls } = await run({
    resolve: () => ({ status: 200, json: { roomId: 'r1' } }),
    get: () => ({ status: 200, json: { id: 'r1', kind: 'party', members: [] } }),
    join: () => JOIN_OK,
  }, { code: CODE, birth: BIRTH, nickname: NICK });
  assert.equal(out.route, 'head');
  assert.equal(joinCalls(calls)[0].raw, HEAD_BODY(NICK), '★파티 코드 join 몸이 HEAD 바이트가 아니다');
});

test('C4 codeJoin.fallbackHead — v1 pair(day 없음) → join 몸 = HEAD 바이트', async () => {
  const { out, calls } = await run({
    resolve: () => ({ status: 200, json: { roomId: 'r1' } }),
    get: () => ({ status: 200, json: { id: 'r1', kind: 'pair', members: [] } }),
    join: () => JOIN_OK,
  });
  assert.equal(out.route, 'head');
  assert.equal(joinCalls(calls)[0].raw, HEAD_BODY(''));
});

test('C5 codeJoin.fallbackHead — resolve 404 · 410 · 409(room_full · 0364 §21 DB5) → join 몸 = HEAD 바이트 · 오류는 join 응답이 말한다', async () => {
  const FULL = { error: 'room_full', message: '방 인원 상한(2) 초과' };
  for (const [status, json] of [[404, { error: 'room_not_found' }], [410, { error: 'room_expired' }], [409, FULL]]) {
    const { error } = json;
    const { out, calls } = await run({
      resolve: () => ({ status, json }),
      join: () => ({ status, json }),
    });
    assert.equal(out.route, 'head', `${error}`);
    assert.equal(out.res.error, error, `★오류 화면 입력이 join 응답이 아니다(${error})`);
    assert.equal(J(out.res), J(json), `★오류 화면 입력이 join 응답 몸 그대로가 아니다(${error})`);
    assert.equal(joinCalls(calls).length, 1, `★${error}: join 이 한 번이 아니다`);
    assert.equal(joinCalls(calls)[0].raw, HEAD_BODY(''));
    assert.equal(calls.filter((c) => c.action === 'get').length, 0, `★${error}: resolve 오류 뒤에 get 이 나갔다`);
  }
});

test('C6 codeJoin.fallbackHead — resolve 망 끊김 → HEAD 길', async () => {
  const { out, calls } = await run({ resolve: () => 'throw', join: () => JOIN_OK });
  assert.equal(out.route, 'head');
  assert.equal(joinCalls(calls)[0].raw, HEAD_BODY(''));
});

test('C7 codeJoin.fallbackHead — get 망 끊김 → HEAD 길', async () => {
  const { out, calls } = await run({
    resolve: () => ({ status: 200, json: { roomId: 'r1' } }), get: () => 'throw', join: () => JOIN_OK,
  });
  assert.equal(out.route, 'head');
  assert.equal(joinCalls(calls)[0].raw, HEAD_BODY(''));
});

test('C8 codeJoin.fallbackHead — get 오류 → HEAD 길', async () => {
  const { out, calls } = await run({
    resolve: () => ({ status: 200, json: { roomId: 'r1' } }),
    get: () => ({ status: 404, json: { error: 'room_not_found' } }),
    join: () => JOIN_OK,
  });
  assert.equal(out.route, 'head');
  assert.equal(joinCalls(calls)[0].raw, HEAD_BODY(''));
});

test('C9 lumi:* 저장소 쓰기 0 — 모든 갈래', async () => {
  const writes = [];
  const spy = (name) => new Proxy({}, {
    get: (_t, k) => (k === 'setItem' || k === 'removeItem' || k === 'clear')
      ? (...a) => writes.push(`${name}.${String(k)}(${a[0] ?? ''})`) : () => null,
  });
  const prevL = globalThis.localStorage; const prevS = globalThis.sessionStorage;
  Object.defineProperty(globalThis, 'localStorage', { value: spy('local'), configurable: true });
  Object.defineProperty(globalThis, 'sessionStorage', { value: spy('session'), configurable: true });
  try {
    await run({ resolve: () => ({ status: 200, json: { roomId: 'r1' } }), get: () => ({ status: 200, json: V2_ROOM }) });
    await run({ resolve: () => ({ status: 400, json: { error: 'unknown_action' } }), join: () => JOIN_OK });
    await run({ resolve: () => 'throw', join: () => JOIN_OK });
  } finally {
    Object.defineProperty(globalThis, 'localStorage', { value: prevL, configurable: true });
    Object.defineProperty(globalThis, 'sessionStorage', { value: prevS, configurable: true });
  }
  assert.equal(J(writes), '[]', `★저장소 쓰기가 있다: ${writes}`);
  assert.equal(J(Object.keys(JOIN).filter((k) => k.startsWith('lumi:'))), '[]');
});

test('C10 resolveCode — POST resolve · 몸 {code} 하나', async () => {
  const s = stubServer({ resolve: () => ({ status: 200, json: { roomId: 'r1' } }) });
  try {
    assert.equal(typeof RC.resolveCode, 'function', '★resolveCode 가 없다');
    const res = await RC.resolveCode(CODE);
    assert.equal(res.roomId, 'r1');
    assert.equal(s.calls[0].action, 'resolve');
    assert.equal(s.calls[0].raw, J({ code: CODE }));
  } finally { s.restore(); }
});

/* ═══════════════════════ 브라우저(목 백엔드 실제) ═══════════════════════ */

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }
const OPTS = { skip: SKIP, timeout: 300000 };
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
    res.end(body);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` })));
}
async function withEnv(fn) {
  const { server, base } = await serve();
  const browser = await (await import('playwright')).chromium.launch();
  try { return await fn({ base, browser }); } finally { await browser.close(); server.close(); }
}
const pad = (n) => String(n).padStart(2, '0');
async function makeRoom(base, kind) {
  const d = new Date();
  const day = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const body = kind === 'pair'
    ? { country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '', kind: 'pair', hour: 10, cal: null, day }
    : { country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '', kind: 'party' };
  return fetch(`${base}/api/room.php?action=create`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: J(body) }).then((r) => r.json());
}
async function guest(env) {
  const ctx = await env.browser.newContext({ viewport: { width: 430, height: 932 }, locale: 'ko-KR' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  const joins = [];
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  page.on('request', (r) => {
    if (r.url().includes('action=join')) joins.push(r.postData());
  });
  return { ctx, page, joins, errors };
}
const storageKeys = (page) => page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)].filter((k) => k.startsWith('lumi:')));
async function codeForm(page, base, code) {
  await page.goto(`${base}/public/join.html`);
  await page.waitForSelector('[data-role="code"]');
  await page.fill('[data-role="code"]', code);
  await page.fill('[data-role="birth"]', '19940302');
  await page.fill('[data-role="nick"]', NICK);
}

test('B1 ★코드 길 게스트 = 링크 길 게스트 — 초깃값 · 몸 키 집합 · 값 같음(hour · cal) · 쓰기 0', OPTS, () => withEnv(async (env) => {
  const roomA = await makeRoom(env.base, 'pair');
  const roomB = await makeRoom(env.base, 'pair');
  const pickAndEnter = async (page) => {
    await page.click('.birth-picker__opt[data-value="lunar"]');
    await page.selectOption('#v2r-guest-hour', '14');
    await page.click('[data-role="enter"]');
    await page.waitForSelector('[data-room-state="steps"]');
  };

  const C = await guest(env);
  await codeForm(C.page, env.base, roomA.code);
  await C.page.click('[data-act="join"]');
  await C.page.waitForSelector('[data-room-state="join"]');
  assert.equal(await C.page.inputValue('#v2r-guest'), '1994.03.02', '★19b 생일 초깃값이 v1 폼에 친 생일이 아니다');
  assert.equal(await C.page.inputValue('#v2r-guest-name'), NICK, '★19b 이름 초깃값이 v1 폼에 친 이름이 아니다');
  assert.equal(C.joins.length, 0, '★19b 가 서기 전에 join 요청이 나갔다');
  assert.equal(J(await storageKeys(C.page)), '[]', '★19b 도달까지 lumi:* 쓰기가 있다');
  await pickAndEnter(C.page);

  const L = await guest(env);
  await L.page.goto(`${env.base}/public/join.html?room=${encodeURIComponent(roomB.roomId)}`);
  await L.page.waitForSelector('[data-room-state="join"]');
  await L.page.fill('#v2r-guest', '19940302');
  await L.page.fill('#v2r-guest-name', NICK);
  await pickAndEnter(L.page);

  assert.equal(C.joins.length, 1);
  assert.equal(L.joins.length, 1);
  const cb = JSON.parse(C.joins[0]);
  const lb = JSON.parse(L.joins[0]);
  assert.equal(cb.roomId, roomA.roomId, '★코드 길 몸의 roomId 가 resolve 한 방이 아니다');
  assert.equal(lb.roomId, roomB.roomId);
  assert.equal(J(Object.keys(cb)), J(Object.keys(lb)), '★합류 몸 키 집합이 다르다');
  delete cb.roomId; delete lb.roomId;
  assert.equal(J(cb), J(lb), '★합류 몸 값이 다르다(hour · cal 포함)');
  assert.equal(cb.hour, 14);
  assert.ok(typeof cb.cal === 'string' && cb.cal.startsWith('lunar'), `★음력 cal 이 안 실렸다: ${cb.cal}`);
  assert.equal(J(C.errors), '[]');
}));

test('B2 codeJoin.fallbackHead — 옛 서버(resolve 400) → 19b 0 · 몸 = HEAD 바이트', OPTS, () => withEnv(async (env) => {
  const room = await makeRoom(env.base, 'pair');
  const G = await guest(env);
  await G.page.route('**/api/room.php?action=resolve*', (r) => r.fulfill({
    status: 400, contentType: 'application/json', body: J({ error: 'unknown_action', message: 'x' }),
  }));
  await codeForm(G.page, env.base, room.code);
  await G.page.click('[data-act="join"]');
  await G.page.waitForFunction(() => document.querySelector('[data-room-state]') || document.body.textContent.length > 0);
  await G.page.waitForTimeout(800);
  assert.equal(await G.page.$$eval('[data-room-state="join"]', (n) => n.length), 0, '★옛 서버인데 19b 가 섰다');
  assert.equal(G.joins.length, 1);
  assert.equal(G.joins[0], J({ code: room.code, birth: BIRTH, nickname: NICK }), '★옛 서버 join 몸이 HEAD 바이트가 아니다');
}));

test('B3 codeJoin.fallbackHead — 파티 코드 → 19b 0 · 몸 = HEAD 바이트', OPTS, () => withEnv(async (env) => {
  const room = await makeRoom(env.base, 'party');
  const G = await guest(env);
  await codeForm(G.page, env.base, room.code);
  await G.page.click('[data-act="join"]');
  await G.page.waitForTimeout(1200);
  assert.equal(await G.page.$$eval('[data-room-state="join"]', (n) => n.length), 0, '★파티 코드인데 19b 가 섰다');
  assert.equal(G.joins.length, 1);
  assert.equal(G.joins[0], J({ code: room.code, birth: BIRTH, nickname: NICK }), '★파티 코드 join 몸이 HEAD 바이트가 아니다');
}));
