/**
 * 홈 2a 의 19f 「이어서 보기」 행 — 판정 `0366 §18-4 RO` (판 `2a-2` · 근거 09장 §2-f 이동 ④ · 10장 방 포인터 행 · OPEN-1 (165)).
 *
 * 브라우저(playwright · 목 백엔드 · 없으면 건너뜀 · 날짜 = 실제 · 이름 · 생일 · anonId 고정 · 고정 상태 변수 목록 = 아래 STATE_FIXED):
 *   H1 ★켬 ∧ 살아 있는 포인터 → 홈에 [data-role=resume] 정확히 1 · 케미 보드 바로 다음 · 작은 칸 앞(Duet 12/23) · href = roomHashOf(포인터) ·
 *      행 안 글자 = v2room.resumeQ + v2room.resumeCta 뿐(상대 이름 · 방 번호 · 남은 시간 0 — 포인터 코드/날짜가 문서에 0).
 *   H2 ★ⓐ 꺼짐 또는 포인터 0 또는 만료 또는 VN → 행 0 · #app 바이트 = 「꺼짐 · 포인터 없음」 판과 같음.
 *   H3 ★ⓒ 360 · 430 실렌더(N=3 같음) — 행 아래 끝 < 첫 화면 끝 · 행 높이 · 행 아래 형제가 밀린 거리 = 판 96 ± 2 · 행이 없는 쪽의 모든 형제는 x · 폭 · 높이 같음.
 *   H4 ★ⓓ 「이어서 보기」 클릭 → 그 방(호스트 화면) 착지 · 포인터 쓰기 0(홈을 본 뒤 키 · 값 같음).
 *   H4b ★0366 TQ-b(D-RO1) 덧(H4 옆 시험): localStorage set/remove/clear **스파이**로 칸마다 잰다 — 켬 ∧ {만료 · 깨짐} = 그 키 정확히 하나 remove(다른 키 바이트 불변) ·
 *      켬 ∧ 살아 있음 = 포인터 쓰기 0 · 꺼짐(덮어쓰기 꺼짐 · VN) × {살아 · 만료 · 깨짐} = 포인터 쓰기 0. KR 기본 = 켬(K-023 ①) → krDefault 는 on 과 같은 규칙.
 *      ★홈이 죽은 포인터(6 시간 넘음 · 꼴 깨짐)를 지우는 것 = 의도(문 화면과 같은 정책 · latestRoomPointer 가 읽는 김에 지운다 · 0366 §23-2 ②).
 *      「포인터 쓰기 0」 은 **살아 있는 포인터**에 대한 말이다. 스파이 범위 = 방 포인터 키 가족(lumi:room:pair:*) + 심어 둔 모든 키의 바이트 비교.
 *
 * ⚠️★이 자가 못 보는 것: 실서버(목) · 다크 · 폰트 로드 뒤 줄바꿈(행 70 은 단어 한 줄 가정 · 360 에서 질문이 두 줄이 되면 H3 이 운다) ·
 *   v2 옷(CSS 링크)이 로드되기 전 한 프레임(행이 옷 없이 서는 시간) · 실기기.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { OLD_VN_FLAGS } from '../tools/measure/0601-vn-screens.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const J = (x) => JSON.stringify(x);

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }
const OPTS = { skip: SKIP, timeout: 600000 };
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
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

/** 고정 상태 변수(5): anonId · 나이 확인 · 내 생일 · 플래그 덮어쓰기 · 이름(없음 = 인사 익명 꼴). 날짜는 실제(같은 판 안에서 같은 날). */
const STATE_FIXED = {
  'lumi:anonId': 'anon_fixed_0366ro', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-05-17', 'lumi:selfBirthHour': '10',
};
const ON = { 'lumi:flagOverrides': J({ v2CoupleDoor: true }) };
const OFF = { 'lumi:flagOverrides': J({ v2CoupleDoor: false }) };
const OLD_VN = { 'lumi:lang': 'vi', 'lumi:flagOverrides': J(OLD_VN_FLAGS) };
const PTR_CODE = '987654';
const ptr = (roomId, at = Date.now()) => ({ [`lumi:room:pair:${roomId}`]: J({ code: PTR_CODE, day: '2026-10-23', at }) });
const SEVEN_H = 7 * 60 * 60 * 1000;

let ENV = null;
async function withEnv(fn) {
  const { server, base } = await serve();
  const browser = await (await import('playwright')).chromium.launch();
  ENV = { base, browser };
  try { return await fn(); } finally { ENV = null; await browser.close(); server.close(); }
}
async function device(seed, { width = 430, height = 932 } = {}) {
  const ctx = await ENV.browser.newContext({ viewport: { width, height }, locale: 'ko-KR' });
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem('__seeded')) return;
    localStorage.clear();
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    sessionStorage.setItem('__seeded', '1');
  }, { ...STATE_FIXED, ...seed });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  return { ctx, page, errors };
}
/** 홈이 서고(상황 타일 · 케미 보드 CTA) 비동기 두 번째 그리기 · v2 옷 로드까지 가라앉은 뒤. */
async function openHome(d) {
  await d.page.goto(`${ENV.base}/public/index.html#/`);
  try {
    await d.page.waitForSelector('[data-act="createRoom"]');
  } catch (error) {
    /* 시한을 넘기면 부팅 상태를 실패 글에 붙인다(12/18 전수에서 한 번 넘겼고 단독은 통과 — 원인 미확인). */
    const seen = await d.page.evaluate(() => ({
      ready: document.readyState, hash: location.hash, loaded: performance.getEntriesByType('resource').length,
      app: (document.querySelector('#app')?.innerText || '').slice(0, 120),
    })).catch((e) => String(e.message));
    throw new Error(`${error.message}\nboot state: ${JSON.stringify({ seen, errors: d.errors })}`, { cause: error });
  }
  await d.page.waitForFunction(() => [...document.styleSheets].every((s) => { try { void s.cssRules; return true; } catch { return false; } }));
  await d.page.waitForTimeout(700);
}
const appHtml = (d) => d.page.evaluate(() => document.getElementById('app').innerHTML);
const rowCount = (d) => d.page.$$eval('[data-role="resume"]', (n) => n.length);

async function apiRoom(base) {
  const post = (action, body) => fetch(`${base}/api/room.php?action=${action}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: J(body) }).then((r) => r.json());
  const t = new Date();
  const p2 = (n) => String(n).padStart(2, '0');
  const day = `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`;
  const c = await post('create', { country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '', kind: 'pair', hour: 10, cal: null, day });
  return { roomId: c.roomId, day };
}

test('H1 ★켬 ∧ 살아 있는 포인터 = 행 1 · 케미 보드 바로 다음 · 작은 칸 앞 · href = 방 주소 · 상대 정보 글자 0', OPTS, () => withEnv(async () => {
  const d = await device({ ...ON, ...ptr('abc') });
  try {
    await openHome(d);
    assert.equal(await rowCount(d), 1, '★홈에 다시 열기 행이 정확히 1 이 아니다');
    const at = await d.page.evaluate(() => {
      const row = document.querySelector('[data-role="resume"]');
      /* 행은 본문 묶음의 둘째 자식 — 앞 형제는 케미 보드 하나, 그 묶음 바로 앞 형제가 인사 머리(워드마크 줄). */
      const head = row.parentElement.previousElementSibling;
      const prev = row.previousElementSibling;
      return {
        prevIsBoard: !!prev && !!prev.querySelector('[data-act="createRoom"]'),
        onlyBoardAbove: !!prev && prev.previousElementSibling === null && !!head && !head.querySelector('[data-act]') && head.textContent.includes('ye'),
        beforeTiles: !!(row.compareDocumentPosition(document.querySelector('[data-act="category"]')) & Node.DOCUMENT_POSITION_FOLLOWING),
        text: row.textContent,
        html: row.outerHTML,
        href: row.querySelector('a').getAttribute('href'),
      };
    });
    assert.equal(at.beforeTiles, true, '★행이 상황 타일 뒤에 섰다');
    assert.equal(at.prevIsBoard, true, '★행 바로 앞 형제가 케미 보드가 아니다');
    assert.equal(at.onlyBoardAbove, true, '★케미 보드 위에 인사 머리 말고 다른 것이 있다');
    assert.equal(at.href, '#/v2/room?id=abc', `★href 가 roomHashOf(포인터) 가 아니다: ${at.href}`);
    assert.equal(at.text, KO.v2room.resumeQ + KO.v2room.resumeCta, `★행 글자가 새 글자를 든다: ${at.text}`);
    for (const leak of [PTR_CODE, '2026-10-23', 'abc']) {
      assert.ok(!at.text.includes(leak), `★행 글자에 포인터 값(${leak})`);
    }
    assert.ok(!at.html.includes(PTR_CODE), '★행 마크업에 방 번호');
    assert.deepEqual(d.errors, []);
  } finally { await d.ctx.close(); }
}));

test('H2 ★ⓐ 꺼짐 · 포인터 0 · 만료 7 시간 · VN → 행 0 · #app 바이트 = 「꺼짐 · 포인터 없음」', OPTS, () => withEnv(async () => {
  const cases = {
    offNoPtr: OFF,
    offPtr: { ...OFF, ...ptr('abc') },
    onNoPtr: ON,
    onExpired: { ...ON, ...ptr('old7h', Date.now() - SEVEN_H) },
    viPtr: { ...OLD_VN, ...ptr('abc') },                   // VN 기기 · 앞 판 플래그 고정
    viNoPtr: OLD_VN,
  };
  const out = {};
  for (const [name, seed] of Object.entries(cases)) {
    const d = await device(seed);
    try {
      await openHome(d);
      out[name] = { n: await rowCount(d), html: await appHtml(d) };
      assert.deepEqual(d.errors, [], name);
    } finally { await d.ctx.close(); }
  }
  for (const k of Object.keys(out)) assert.equal(out[k].n, 0, `★${k} 에 다시 열기 행`);
  for (const k of ['offPtr', 'onNoPtr', 'onExpired']) assert.equal(out[k].html, out.offNoPtr.html, `★${k} 의 홈 바이트가 「꺼짐 · 포인터 없음」과 다르다`);
  assert.equal(out.viPtr.html, out.viNoPtr.html, '★VN 기기에서 포인터가 홈 바이트를 바꿨다');
  assert.ok(out.offNoPtr.html.length > 2000, '★홈이 비었다 — 잠금이 공허');
  /* ★KR 기본 = 켬(K-023 ①) — 하드코딩된 기대(config 를 읽지 않는다): 덮어쓰기 없음 ∧ 살아 있는 포인터 = 행 1 · 바이트 = {...ON, ...ptr('abc')} 판. */
  const kr = await device({ ...ptr('abc') });
  const onLive = await device({ ...ON, ...ptr('abc') });
  try {
    await openHome(kr); await openHome(onLive);
    assert.equal(await rowCount(kr), 1, '★defaultKrPtr(덮어쓰기 없음 · KR 기본 켬) 에 다시 열기 행이 정확히 1 이 아니다');
    assert.equal(await appHtml(kr), await appHtml(onLive), '★defaultKrPtr 의 홈 바이트가 「켬 · 살아 있는 포인터」 판과 다르다');
    assert.deepEqual(kr.errors, [], 'defaultKrPtr');
  } finally { await kr.ctx.close(); await onLive.ctx.close(); }
}));

test('H3 ★ⓒ 360 · 430 — 행 아래 끝 < 첫 화면 끝 · 행 아래 형제 민 거리 = 판 96 ± 2 · 다른 형제 x · 폭 · 높이 같음(N=3 같음)', OPTS, (tc) => withEnv(async () => {
  const measure = (vp) => vp.page.evaluate(() => {
    const row = document.querySelector('[data-role="resume"]');
    const board = document.querySelector('[data-act="createRoom"]').parentElement.parentElement;   // 케미 보드 카드
    const body = board.parentElement;
    const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y + window.scrollY, w: r.width, h: r.height }; };
    return {
      vh: window.innerHeight,
      row: row ? box(row) : null,
      kids: [...body.children].filter((c) => !c.hasAttribute('data-role')).map(box),
      bodyKids: [...body.children].map((c) => c.getAttribute('data-role') || 'x').join(','),
    };
  });
  const SIZES = [[360, 800], [430, 932]];
  for (const [w, h] of SIZES) {
    const runs = [];
    for (let i = 0; i < 3; i += 1) {
      const a = await device({ ...ON }, { width: w, height: h });
      const b = await device({ ...ON, ...ptr('abc') }, { width: w, height: h });
      try {
        await openHome(a); await openHome(b);
        runs.push({ no: await measure(a), yes: await measure(b) });
        if (i === 0 && process.env.RO_PNG_DIR) {   // 캡처는 하네스가 디렉터리를 줄 때만(저장소에 PNG 0)
          await a.page.screenshot({ path: join(process.env.RO_PNG_DIR, `RO-${w}-no-row.png`) });
          await b.page.screenshot({ path: join(process.env.RO_PNG_DIR, `RO-${w}-row.png`) });
        }
      } finally { await a.ctx.close(); await b.ctx.close(); }
    }
    const first = J(runs[0]);
    for (const r of runs) assert.equal(J(r), first, `★${w} N=3 측정이 흔들린다`);
    const { no, yes } = runs[0];
    assert.equal(no.row, null);
    assert.equal(no.kids.length, yes.kids.length, `★${w} 형제 수가 다르다`);
    const rowBottom = yes.row.y + yes.row.h;
    const deltas = yes.kids.map((k, i) => k.y - no.kids[i].y);
    tc.diagnostic(`${w}x${h} 행 y ${yes.row.y}..${rowBottom} (높이 ${yes.row.h}) · 첫 화면 끝 ${yes.vh} · 형제 민 거리 ${J(deltas)} · 행 쪽 ${yes.bodyKids} / 없는 쪽 ${no.bodyKids}`);
    assert.ok(rowBottom < yes.vh, `★${w} 행 아래 끝(${rowBottom})이 첫 화면 끝(${yes.vh}) 밖`);
    assert.ok(Math.abs(yes.row.h - 70) <= 2, `★${w} 행 높이 ${yes.row.h} ≠ 판 70 ± 2`);
    assert.equal(deltas[0], 0, `★${w} 행 위의 케미 보드가 밀렸다`);
    for (const dlt of deltas.slice(1)) assert.ok(Math.abs(dlt - 94) <= 2, `★${w} 행 아래 형제 민 거리 ${dlt} ≠ 판 94 ± 2(행 70 + 간격 24)`);
    yes.kids.forEach((k, i) => {
      assert.equal(k.x, no.kids[i].x, `★${w} 형제 ${i} x 달라짐`);
      assert.equal(k.w, no.kids[i].w, `★${w} 형제 ${i} 폭 달라짐`);
      assert.equal(k.h, no.kids[i].h, `★${w} 형제 ${i} 높이 달라짐`);
    });
  }
}));

test('H4 ★ⓓ 「이어서 보기」 클릭 → 그 방 호스트 화면 · 홈을 본 뒤 포인터 키 · 값 같음(쓰기 0)', OPTS, () => withEnv(async () => {
  const room = await apiRoom(ENV.base);
  const d = await device({ ...ON, ...ptr(room.roomId) });
  try {
    await openHome(d);
    const before = await d.page.evaluate(() => Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)]));
    assert.equal(await rowCount(d), 1);
    await d.page.click('[data-role="resume"] a');
    await d.page.waitForSelector('[data-room-state]');
    const hash = await d.page.evaluate(() => location.hash);
    assert.equal(hash, `#/v2/room?id=${room.roomId}`, `★착지 주소: ${hash}`);
    const after = await d.page.evaluate(() => Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)]));
    const ptrKey = `lumi:room:pair:${room.roomId}`;
    assert.equal(J(after.filter(([k]) => k === ptrKey)), J(before.filter(([k]) => k === ptrKey)), '★포인터 값이 바뀌었다(읽기만이어야 한다)');
    assert.deepEqual(d.errors, []);
  } finally { await d.ctx.close(); }
}));

test('H4b ★0366 TQ-b(D-RO1) 포인터 쓰기 스파이 13 칸 — 홈이 죽은 포인터(만료·깨짐)를 지우는 것 = 의도(문 화면과 같은 정책) · 켬 ∧ 만료·깨짐 = 그 키 하나 remove · 켬 ∧ 살아 있음 · 꺼짐 = 포인터 쓰기 0', OPTS, (tc) => withEnv(async () => {
  /* ── ★0366 TQ-b(D-RO1) 스파이 칸 — 홈이 포인터를 쓰는 때 · 안 쓰는 때(정의대로 다시 세운다: 심은 값 → 홈 → 쓰기 기록 · 남은 값). ── */
  const FAM = 'lumi:room:pair:';
  const OTHER = { 'lumi:probe-other': 'keep-0366' };                                   // 포인터가 아닌 심은 키 — 바이트 불변이어야 한다
  const LIVE = ptr('live');                                                           // 곁의 살아 있는 포인터 — 건드리면 안 된다
  const CELL = `${FAM}cell`;
  const VAR = {
    alive: ptr('cell'),
    expired: ptr('cell', Date.now() - SEVEN_H),
    broken: { [CELL]: '{not json' },
    brokenShape: { [CELL]: J({ code: 'x' }) },                                        // JSON 은 되나 at 이 없다 = 꼴 깨짐
  };
  const MODES = {
    on: ON,
    offOverride: OFF,
    krDefault: {},                                                                    // 덮어쓰기 없음 = config 기본(KR 켬 · K-023 ①) — 규칙은 on 과 같다
    offVn: OLD_VN,                                                                    // VN 기기 · 앞 판 플래그 고정
  };
  const names = [];
  const diag = [];
  let cells = 0;
  for (const [mode, modeSeed] of Object.entries(MODES)) {
    for (const [vname, vseed] of Object.entries(VAR)) {
      if (mode !== 'on' && vname === 'brokenShape') continue;                         // 꺼짐 칸은 {살아 · 만료 · 깨짐} 셋
      const seed = { ...modeSeed, ...OTHER, ...LIVE, ...vseed };
      const full = { ...STATE_FIXED, ...seed };
      const isOn = mode === 'on' || mode === 'krDefault';                             // 켬 규칙(krDefault = KR 기본 켬)
      const cellId = `${mode}:${vname}`;
      const m = await device(seed);
      cells += 1;
      try {
        await m.ctx.addInitScript(() => {                                              // 심기(앞선 init script) 뒤에 건다 — 심는 쓰기는 안 센다
          window.__w = [];
          const P = Storage.prototype;
          const s0 = P.setItem; const r0 = P.removeItem; const c0 = P.clear;
          P.setItem = function (k, v) { window.__w.push(['set', String(k), String(v)]); return s0.call(this, k, v); };
          P.removeItem = function (k) { window.__w.push(['remove', String(k)]); return r0.call(this, k); };
          P.clear = function () { window.__w.push(['clear']); return c0.call(this); };
        });
        await openHome(m);
        const got = await m.page.evaluate(() => ({ w: window.__w, kv: Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])) }));
        const fam = got.w.filter((x) => x[0] === 'clear' || (x[1] && x[1].startsWith(FAM)));
        diag.push(`${cellId}: writes=${got.w.length} (family ${fam.length}) ${J(got.w.map((x) => x[0] + (x[1] ? ':' + x[1] : '')))}`);
        const dead = isOn && vname !== 'alive';
        if (dead) {
          if (J(fam) !== J([['remove', CELL]])) names.push(`${cellId}:remove≠그키하나(${J(fam)})`);
          if (CELL in got.kv) names.push(`${cellId}:남았다`);
        } else if (fam.length !== 0) names.push(`${cellId}:포인터쓰기≠0(${J(fam)})`);
        for (const [k, v] of Object.entries(full)) {
          if (dead && k === CELL) continue;
          if (got.kv[k] !== v) names.push(`${cellId}:바이트달라짐(${k})`);
        }
        const rows = await rowCount(m);
        if (isOn && rows !== 1) names.push(`${cellId}:행≠1(${rows})`);                   // 곁의 살아 있는 포인터(LIVE)가 늘 있다
        if (!isOn && rows !== 0) names.push(`${cellId}:꺼짐인데행(${rows})`);
        assert.deepEqual(m.errors, [], cellId);
      } finally { await m.ctx.close(); }
    }
  }
  tc.diagnostic([`TQ-b 칸 ${cells} · 새 문맥 ${cells} (이 파일의 브라우저 안 · 새 브라우저 0)`, ...diag].join(String.fromCharCode(10)));
  assert.equal(cells, 13, '★칸 수(on 4 + 꺼짐 3×3)');
  assert.deepEqual(names, [], `★TQ-b 어긋난 칸 ${names.length}: ${names.join(' | ')}`);
}));
