import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
import { afterW8Copy } from '../tools/measure/0451-w8-copy.mjs';
import { afterCoupleCopy, beforeCoupleCopy } from '../tools/measure/0451-couple-copy-expectations.mjs';
/**
 * v2 궁합 상대 칸의 「두 사람 방」 진입 손잡이 잠금 — ★판정 `0364 §17-7` DR3 · 판 RC27-Q 19i · 19i-2(반입 2/2 · 7e-ref 손 0).
 *   장 = 09장 §2-f · 플래그 `v2CoupleDoor`(꺼짐 = 손잡이 0 = HEAD 바이트 동일).
 *
 *   a 켜짐 ∧ 방 밖 → a[href=ROOM_HASH](쿼리 0) · 글자 = v2room.openCta · 바로 위 캡션 = v2room.openHint ·
 *     DOM 순서 = 달력 피커 el 뒤 · 부르는 이름 칸 앞(한 묶음 · 사이 0).
 *     ★0366 (153) 뒤 — 라벨 · 칸 · 피커가 묶음(.v2-couple__field)에 들어갔다 ⇒ 이웃 = 생년월일 묶음(끝 = 피커 el) · 부르는 이름 묶음(첫 = 라벨).
 *   b 켜짐 ∧ 생일 여덟 자리를 친 뒤 → 그대로 있다(19i-2 · 상태 분기 0).
 *   c 켜짐 ∧ room 있음 → 0 · 꺼짐 → 상대 칸 직렬화 = 켜짐 직렬화에서 손잡이 묶음만 뺀 것과 같다 · curious 상대 칸 → 0.
 *   d 손잡이 누름 → 누름 처리 동안 localStorage/sessionStorage 쓰기 0(스파이) · location.hash = ROOM_HASH.
 *   e i18n 패리티 · v2room 20(17 + 12-M 카드 같이 열기 셋 — revealWait · revealBoth · revealSolo) · vi = "[VI-TODO] " + ko.
 *   f ★실렌더(360×800 · 430×932 · 같은 상태 꺼짐 대조 · N=3 같은 값): 묶음 위 요소 차이 0 · 아래 요소 차이 = 묶음 높이 + 간격 하나(±0.5) 일괄 ·
 *     ★묶음 아래 끝 ≤ 첫 화면 끝(창 높이 − 탭바 · 360 에서 넘으면 이 시험이 빨개진다 = 게이트).
 *     「다음」 아래 끝 · 첫 화면 끝 · 차이 = 수만 적는다(게이트 아님). 원자료 = _workspace/0364/DR3/render-<폭>.json · PNG 같은 곳.
 *
 * ⚠️★이 자가 안 보는 것: 실서버 방 생성(손잡이 → 방 생성 → 뒤로 = qa-DR 몫 · 여기선 이동 주소까지) · 다크 · vi(VN 문 꺼짐) ·
 *   자판이 열린 상태 · 달력 피커를 펼친 상태의 높이 · 면(?face=) 미리 고름이 방에 따라가는지(이동 주소는 쿼리 0 = §17-5) ·
 *   「꺼짐 = HEAD 바이트 동일」은 같은 코드의 꺼짐 직렬화와 손잡이를 뺀 켜짐 직렬화의 비교다(HEAD 판 원문과의 직접 비교는 아님).
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { ROOM_HASH } from './screens/v2-room.js';
/* 0394 SS — 상대 칸 선택 칸(부르는 이름 · 태어난 시)이 접힌 두 행으로 선다(판 RC29-S 20a ⓐ) · 행을 눌러 편 뒤 채운다. */
const OPEN_FOLD = () => { for (const r of [...document.querySelectorAll('[data-act="optRow"]')]) r.click(); if (document.activeElement) document.activeElement.blur(); };   // 편 칸이 가져간 포커스를 놓는다(앞 판 = 처음 포커스 0)

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const VI = beforeViFill('i18n/vi.json', JSON.parse(readFileSync(join(ROOT, 'i18n/vi.json'), 'utf8')));
const OUT = join(ROOT, '_workspace/0364/DR3');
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

const SEED = { 'lumi:anonId': 'anon_fixed_0364dr3', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-05-17', 'lumi:selfBirthHour': '10' };
const ON = { ...SEED, 'lumi:flagOverrides': J({ v2CoupleDoor: true }) };
const OFF = { ...SEED, 'lumi:flagOverrides': J({ v2CoupleDoor: false }) };

let ENV = null;
async function withEnv(fn) {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  ENV = { base, browser };
  try { return await fn(); } finally { ENV = null; await browser.close(); server.close(); }
}
async function device(seed, { width = 430, height = 932 } = {}) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await ENV.browser.newContext(fixedContextOptions({ viewport: { width, height } }));
  await fixClock(ctx);
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem('__seeded')) return;
    localStorage.clear();
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
    sessionStorage.setItem('__seeded', '1');
  }, seed);
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  return { ctx, page, errors };
}
async function openCouple(d) {
  await d.page.goto(`${ENV.base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
  await d.page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
  await d.page.evaluate(OPEN_FOLD);
  const { fontsInPage } = await import('./v2FontProbe.js');
  await d.page.evaluate(fontsInPage);
}

/** 상대 칸 폼의 직접 자식 목록(클래스 첫 토큰) + 손잡이 묶음 사실. 페이지 안 · 바깥 변수 0. */
function entryFactsInPage(roomHash) {
  const form = document.querySelector('.v2-steps--couple .v2-skeleton__target');
  if (!form) return { error: 'no form' };
  const kids = [...form.children];
  const cls = kids.map((k) => k.className.split(' ')[0] || k.tagName.toLowerCase());
  const links = [...document.querySelectorAll(`a[href="${roomHash}"]`)];
  const wrap = form.querySelector('[data-role="roomEntry"]');
  const link = wrap ? wrap.querySelector('a') : null;
  const note = wrap ? wrap.firstElementChild : null;
  return {
    cls,
    linkCount: links.length,
    anyRoomHref: [...document.querySelectorAll('a')].filter((a) => (a.getAttribute('href') || '').startsWith('#/v2/room')).length,
    wrap: !!wrap,
    wrapSubject: wrap ? wrap.getAttribute('data-subject') : null,
    href: link ? link.getAttribute('href') : null,
    linkText: link ? link.textContent : null,
    noteText: note && note !== link ? note.textContent : null,
    noteBeforeLink: !!(note && link && note.nextElementSibling === link),
    prevCls: wrap && wrap.previousElementSibling ? wrap.previousElementSibling.className : null,
    nextCls: wrap && wrap.nextElementSibling ? wrap.nextElementSibling.className : null,
    /* ★0366 (153) — 이웃은 묶음(.v2-couple__field)이다 · 그 묶음의 끝 / 첫 자식이 피커 el / 부르는 이름 라벨 */
    prevLastCls: wrap && wrap.previousElementSibling && wrap.previousElementSibling.lastElementChild ? wrap.previousElementSibling.lastElementChild.className : null,
    /* 0394 SS — 다음 형제가 접힘 그릇이면 그 안 첫 묶음의 첫 자식(편 판 = 부르는 이름 라벨). */
    nextFirstCls: (() => {
      let n = wrap && wrap.nextElementSibling;
      if (n && n.classList.contains('opt-fold')) n = n.firstElementChild;
      return n && n.firstElementChild ? n.firstElementChild.className : null;
    })(),
    formHtml: form.outerHTML,
    formHtmlSansEntry: (() => { const c = form.cloneNode(true); const w = c.querySelector('[data-role="roomEntry"]'); if (w) w.remove(); return c.outerHTML; })(),
    linkIsAnchor: !!(link && link.tagName === 'A'),
  };
}

test('a ★켜짐 ∧ 방 밖 → 손잡이 하나(href = ROOM_HASH · 쿼리 0) · 캡션 바로 위 · 피커 뒤 · 이름 칸 앞', { skip: SKIP }, async () => {
  await withEnv(async () => {
    const d = await device(ON);
    await openCouple(d);
    const f = await d.page.evaluate(entryFactsInPage, ROOM_HASH);
    assert.equal(f.error, undefined);
    assert.equal(KO.v2room.openCta, afterCoupleCopy('v2room.openCta', '초대 링크로 같이 보기'), '★키 글자 = 지시 그대로');
    assert.equal(KO.v2room.openHint, afterW8Copy('i18n/ko.json', 'v2room.openHint', afterCoupleCopy('v2room.openHint', '상대 생일을 몰라도 같이 볼 수 있어요')), '★키 글자 = 지시 그대로');
    assert.equal(f.linkCount, 1, '★a[href=ROOM_HASH] 1');
    assert.equal(f.anyRoomHref, 1, '★방 주소로 가는 링크는 그 하나뿐(쿼리 0)');
    assert.equal(f.href, ROOM_HASH);
    assert.ok(!f.href.includes('?'), '★쿼리 0(§17-5)');
    assert.equal(f.linkText, KO.v2room.openCta);
    assert.equal(f.noteText, KO.v2room.openHint, '★바로 위 캡션 = openHint');
    assert.ok(f.noteBeforeLink, '★캡션 바로 뒤가 손잡이(사이 0)');
    assert.equal(f.wrapSubject, 'link', '★flow-qa 주어 격자 = link');
    assert.ok(f.linkIsAnchor);
    /* 0451③ F4 — 초대 안내 묶음은 「다음」 아래(폼 맨 끝)로 옮겼다 · 바로 앞 = 「다음」, 바로 뒤 = 없음. */
    assert.match(f.prevCls, /v2-skeleton__go/, `★바로 앞 = 「다음」(0451③ F4): ${f.prevCls}`);
    assert.equal(f.nextCls, null, `★바로 뒤 = 없음(폼 맨 끝 · 0451③ F4): ${f.nextCls}`);
    assert.deepEqual(d.errors, [], 'pageerror');
    await d.ctx.close();
  });
});

test('b ★켜짐 ∧ 생일 여덟 자리를 친 뒤에도 그대로(19i-2)', { skip: SKIP }, async () => {
  await withEnv(async () => {
    const d = await device(ON, { width: 390, height: 844 });
    await openCouple(d);
    const before = await d.page.evaluate(entryFactsInPage, ROOM_HASH);
    await d.page.locator('#v2c-target').fill('19940315');
    await d.page.locator('#v2c-target').dispatchEvent('input');
    const after = await d.page.evaluate(entryFactsInPage, ROOM_HASH);
    assert.equal(after.linkCount, 1);
    assert.equal(after.linkText, KO.v2room.openCta);
    assert.equal(after.noteText, KO.v2room.openHint);
    assert.match(after.prevCls, /v2-skeleton__go/);
    assert.deepEqual(after.cls, before.cls, '★칸을 채워도 폼 자식 순서가 같다');
    assert.deepEqual(d.errors, [], 'pageerror');
    await d.ctx.close();
  });
});

test('c ★방 안 0 · 꺼짐 = 손잡이만 뺀 직렬화 · curious 0', { skip: SKIP }, async () => {
  await withEnv(async () => {
    /* 방 안 — 같은 켜짐 문서에서 room 주입으로 직접 그린다(방 안 상대 칸은 앱에선 안 서지만 모듈이 자기 가드로 문다). */
    const d = await device(ON);
    await openCouple(d);
    const inRoom = await d.page.evaluate(async () => {
      const M = await import('/web/screens/v2-couple-steps.js');
      const root = M.renderV2CoupleSteps({ birth: '1990-05-17', hour: 10 }, '2026-08-05',
        { room: { chipName: '가나', ttl: 'x', onLeave() {} } });
      const flagOn = (await import('/web/flags.js')).flag(M.COUPLE_DOOR_FLAG);
      return { flagOn, entries: root.querySelectorAll('[data-role="roomEntry"]').length, links: root.querySelectorAll('a[href^="#/v2/room"]').length };
    });
    assert.equal(inRoom.flagOn, true, '★이 문서에서 플래그가 정말 켜져 있다(대조군)');
    assert.equal(inRoom.entries, 0, '★방 안 상대 칸에는 손잡이 0');
    assert.equal(inRoom.links, 0);
    const on = await d.page.evaluate(entryFactsInPage, ROOM_HASH);
    assert.equal(on.wrap, true, '★대조군: 같은 문서의 방 밖 상대 칸에는 손잡이가 선다');
    await d.ctx.close();

    /* 꺼짐 */
    const o = await device(OFF);
    await openCouple(o);
    const off = await o.page.evaluate(entryFactsInPage, ROOM_HASH);
    assert.equal(off.wrap, false, '★꺼짐 → 손잡이 0');
    assert.equal(off.anyRoomHref, 0);
    assert.equal(off.formHtml, on.formHtmlSansEntry, '★꺼짐 직렬화 = 켜짐 직렬화에서 손잡이 묶음만 뺀 것');
    assert.deepEqual(o.errors, [], 'pageerror');
    await o.ctx.close();

    /* curious 상대 칸 */
    const c = await device(ON);
    await c.page.goto(`${ENV.base}/public/index.html#/v2/curious`, { waitUntil: 'domcontentloaded' });
    await c.page.locator('#v2cur-target').waitFor({ state: 'visible', timeout: 20000 });
    const cur = await c.page.evaluate((h) => ({
      wrap: document.querySelectorAll('[data-role="roomEntry"]').length,
      links: [...document.querySelectorAll('a')].filter((a) => (a.getAttribute('href') || '').startsWith(h)).length,
    }), ROOM_HASH);
    assert.deepEqual(cur, { wrap: 0, links: 0 }, '★그 사람 보기(curious) 상대 칸 0');
    await c.ctx.close();
  });
});

test('d ★손잡이 누름 → 저장 쓰기 0 · location.hash = ROOM_HASH', { skip: SKIP }, async () => {
  await withEnv(async () => {
    const d = await device(ON);
    await openCouple(d);
    await d.page.evaluate(() => {
      window.__writes = { before: 0, at: 0 };
      let n = 0;
      for (const name of ['setItem', 'removeItem', 'clear']) {
        const orig = Storage.prototype[name];
        Storage.prototype[name] = function (...a) { n += 1; return orig.apply(this, a); };
      }
      /* 누름 처리 구간 = 캡처 단계(처리기보다 앞)부터 버블 단계(처리기 뒤 · 이동 전)까지 */
      window.addEventListener('click', () => { window.__writes.before = n; }, true);
      window.addEventListener('click', () => { window.__writes.at = n; }, false);
    });
    await d.page.locator(`a[href="${ROOM_HASH}"]`).click();
    await d.page.waitForFunction((h) => location.hash === h, ROOM_HASH);
    const w = await d.page.evaluate(() => window.__writes);
    assert.equal(w.at - w.before, 0, `★누름 처리 중 저장 쓰기 ${w.at - w.before}`);
    assert.equal(await d.page.evaluate(() => location.hash), ROOM_HASH);
    await d.ctx.close();
  });
});

test('e i18n — v2room 20 키(17 + 12-M 셋) · ko 글자 그대로 · vi = "[VI-TODO] " + ko · 새 키 둘', () => {
  assert.equal(Object.keys(KO.v2room).length, 20, '★ko v2room 20(17 + 카드 같이 열기 셋 · 12-M · 0429 행 3)');
  assert.equal(J(Object.keys(VI.v2room).sort()), J(Object.keys(KO.v2room).sort()), '★vi v2room 키 집합 = ko');
  for (const k of ['openHint', 'openCta']) {
    assert.equal(typeof KO.v2room[k], 'string', `ko ${k}`);
    assert.equal(VI.v2room[k], `[VI-TODO] ${beforeCoupleCopy('i18n/ko.json', KO).v2room[k]}`, `vi ${k} 꼴`);
  }
  // 0451③ 전송 안내: 뒤 회차가 openHint 를 다시 바꿨다.
  assert.equal(KO.v2room.openHint, '내 생일과 입력한 시각을 서버로 보내요. 함께 궁합을 볼 방을 만들어요. 초대받은 사람이 자기 생일을 직접 입력해요.');
  assert.equal(KO.v2room.openCta, afterCoupleCopy('v2room.openCta', '초대 링크로 같이 보기'));
});

/* ── f ★실렌더 ── */
const r1 = (x) => Math.round(x * 10) / 10;
function measureInPage() {
  const form = document.querySelector('.v2-steps--couple .v2-skeleton__target');
  const kids = [...form.children].map((k) => {
    const b = k.getBoundingClientRect();
    return { cls: k.className.split(' ')[0] || k.tagName.toLowerCase(), top: b.top + scrollY, bottom: b.bottom + scrollY };
  });
  const tab = document.querySelector('nav.tabbar');
  const tabH = tab ? tab.getBoundingClientRect().height : 0;
  const go = form.querySelector('.v2-skeleton__go').getBoundingClientRect();
  return {
    kids, gap: parseFloat(getComputedStyle(form).rowGap) || 0, tabH, innerH: innerHeight, scrollY, goBottom: go.bottom + scrollY,
    firstScreenEnd: innerHeight - tabH,
  };
}
async function measure(seed, size, round, shot) {
  const d = await device(seed, size);
  await openCouple(d);
  await d.page.evaluate(() => window.scrollTo(0, 0));
  const m = await d.page.evaluate(measureInPage);
  if (shot) await d.page.screenshot({ path: join(OUT, shot) });
  assert.deepEqual(d.errors, [], 'pageerror');
  await d.ctx.close();
  return { round, ...m };
}

for (const [w, h] of [[360, 800], [430, 932]]) {
  test(`f ★실렌더 ${w}×${h} — 위 차이 0 · 아래 일괄 = 묶음 높이 + 간격 · 묶음 끝 ≤ 첫 화면 끝 · N=3 같은 값`, { skip: SKIP }, async (t) => {
    mkdirSync(OUT, { recursive: true });
    const rounds = [];
    await withEnv(async () => {
      for (let i = 0; i < 3; i += 1) {
        const on = await measure(ON, { width: w, height: h }, i, i === 0 ? `entry-${w}.png` : null);
        const off = await measure(OFF, { width: w, height: h }, i, i === 0 ? `head-off-${w}.png` : null);
        rounds.push({ on, off });
      }
    });
    const summarize = ({ on, off }) => {
      const iw = on.kids.findIndex((k) => k.cls === 'v2-steps__entry');
      assert.ok(iw > 0, '★켜짐 폼에 손잡이 묶음이 없다');
      const offKids = off.kids;
      const onSans = on.kids.filter((_, i) => i !== iw);
      assert.deepEqual(onSans.map((k) => k.cls), offKids.map((k) => k.cls), '★손잡이를 빼면 꺼짐과 같은 자식 순서');
      const wrap = on.kids[iw];
      const wrapH = r1(wrap.bottom - wrap.top);
      const shift = r1(wrapH + on.gap);
      const above = onSans.slice(0, iw).map((k, i) => ({ cls: k.cls, dTop: r1(k.top - offKids[i].top), dBottom: r1(k.bottom - offKids[i].bottom) }));
      const below = onSans.slice(iw).map((k, j) => ({ cls: k.cls, dTop: r1(k.top - offKids[iw + j].top), dBottom: r1(k.bottom - offKids[iw + j].bottom) }));
      return {
        wrapH, gap: on.gap, shift, wrapBottom: r1(wrap.bottom), firstScreenEnd: r1(on.firstScreenEnd), tabH: r1(on.tabH),
        above, below,
        goBottomOn: r1(on.goBottom), goBottomOff: r1(off.goBottom),
        goOverFirstScreenOn: r1(on.goBottom - on.firstScreenEnd), goOverFirstScreenOff: r1(off.goBottom - off.firstScreenEnd),
      };
    };
    const sums = rounds.map(summarize);
    writeFileSync(join(OUT, `render-${w}.json`), JSON.stringify({ viewport: { w, h }, rawRounds: rounds, summaries: sums }, null, 1) + '\n');
    const s = sums[0];
    t.diagnostic(`${w}×${h} 묶음 높이 ${s.wrapH} · 간격 ${s.gap} · 이동 ${s.shift} · 묶음 아래 끝 ${s.wrapBottom} ≤ 첫 화면 끝 ${s.firstScreenEnd}(탭바 ${s.tabH}) · `
      + `「다음」 아래 끝 켜짐 ${s.goBottomOn} / 꺼짐 ${s.goBottomOff} · 첫 화면 끝 대비 켜짐 ${s.goOverFirstScreenOn} / 꺼짐 ${s.goOverFirstScreenOff}`);
    assert.equal(J(sums[1]), J(sums[0]), '★N=3 둘째 회차가 첫 회차와 다르다');
    assert.equal(J(sums[2]), J(sums[0]), '★N=3 셋째 회차가 첫 회차와 다르다');
    for (const a of s.above) assert.deepEqual([a.dTop, a.dBottom], [0, 0], `★묶음 위 요소 차이 ${a.cls}`);
    for (const b of s.below) {
      assert.ok(Math.abs(b.dTop - s.shift) <= 0.5, `★아래 요소 위쪽 이동 ${b.cls}: ${b.dTop} ≠ ${s.shift}`);
      assert.ok(Math.abs(b.dBottom - s.shift) <= 0.5, `★아래 요소 아래쪽 이동 ${b.cls}: ${b.dBottom} ≠ ${s.shift}`);
    }
    /* 0394 SS · 0395 T — 정확한 수: 손잡이 아래 폼 직계 = 접힘 그릇 1 · 저장 안내 1 · 「다음」 1 = 3.
       (앞 판 4 = 이름 묶음 · 시 묶음 · 안내 · 다음 — 이름 · 시가 접힘 그릇 하나(opt-fold)로 합쳐져 4→3. `>= 3` 완화는 반려: 그릇이 둘로 쪼개지거나 요소가 새도 못 잡는다.)
       잠금: web/v2SmallScreenStructure.test.js SD1. 실행: 브라우저(이 파일 f). */
    /* 0451③ F4 — 손잡이는 「다음」 아래(폼 맨 끝)라 그 아래 폼 직계 = 0 (옛 3 = 접힘 그릇 · 저장 안내 · 「다음」). 「다음」 은 위 요소라 차이 0 으로 위 검사가 문다. */
    assert.ok(s.below.length === 0, `★아래 요소 수 ${s.below.length} (손잡이가 폼 맨 끝 = 0)`);
    assert.ok(s.tabH > 0, '★탭바가 없어 첫 화면 끝이 창 높이 그대로다(대조군 깨짐)');
    /* 0451③ F4 — 묶음은 「다음」 아래라 첫 화면 밖이 의도 · 지킬 것은 켜짐 = 꺼짐(안내 묶음이 「다음」 을 밀지 않음). */
    /* 절대 첫 화면 대조는 SmallScreenFold 가 문다(이 파일 꺼짐 기준선도 360 에서 이미 첫 화면을 넘는다). */
    assert.equal(s.goBottomOn, s.goBottomOff, '★안내 묶음이 「다음」 위치를 바꾸면 안 된다');
  });
}
