/**
 * 「상대의 오늘 보기 ›」 문 + 부르는 이름 비움 잠금 — ★판정 `0336 §2-2` · §3 A1 · 걷기 `_workspace/0335/walk/A-09`→`A-10`.
 *
 *   PA ★걸음 ① 「상대의 오늘 보기 ›」 → 상대 보기에 **폼 0** · 제목 = `v2steps.theirToday` 에 저장된 이름 ·
 *        한 줄 = 걸음 ① 오른쪽 카드의 한 줄과 같다(같은 사람 · 같은 날 · 같은 시) · 주소에 상대 생일 0 · 그 왕복 동안 요청 0.
 *        시 있는 판(시 3)과 시 없는 판 둘을 잰다.
 *   PB ★왕복(링크 → 상대 보기 → 「궁합 걸음으로」) 뒤 `callNameOf(상대 생일) === '하늘'`.
 *        (상대 보기가 폼으로 열리는 판이면 걷는 사람처럼 생일만 넣고 「다음」 — 0335 걷기 A-09→A-10 그대로.)
 *   PC ★상대 보기 주소 직접 진입 폼 — 생일만 넣고 제출 → 저장된 이름 그대로(칸이 다시 채워진다).
 *   PD ★보드 — 이름 칸을 안 건드리고 제출 → 저장된 이름 그대로(칸이 다시 채워진다).
 *   PE ★다시 채운 칸을 사람이 비우고 제출 → 지워진다(삭제 기능은 산다) — 궁합 · 상대 보기 · 보드 셋.
 *        ⚠️「다시 채운 칸」이 전제다 — 다시 채워지지 않은 판은 이 시험이 그 전제에서 운다(빈 칸 제출은 원래 지웠다).
 *   PF ★잡은 상대는 돌아오면 놓인다(qa 0336 A1 G1 · 변이 Q2「take 가 상대를 남긴다」가 24개 시험을 다 살아 넘었다) —
 *        링크 → 상대 보기 → 「궁합 걸음으로」 → 궁합 → **주소 직접** 상대 보기 = 폼(저장된 「하늘」이 아니다) ·
 *        링크 → 상대 보기 → 브라우저 뒤로 → 브라우저 앞으로 = 폼. 상대 보기가 폼 없이 열리는 건 **링크로 온 한 번뿐**이다.
 *
 * ★정규화·제외(실행 규칙 5): 정규화 0 · 제외 0. 요청 셈 = `page.on('request')` 전부(정적 파일 포함) — 왕복 창 안에서 0 이어야 한다
 *   (팩·모듈은 왕복 전에 이미 받았다 · 캐시된 모듈 재요청이 없다는 것까지 본다).
 * ⚠️★**이 자가 안 보는 것**: 다시 읽기(reload) 뒤 상대 보기(메모리 0 → 폼 · 의도) · 저장소 차단 · 붙여넣기·자동 완성(input 사건 없음) ·
 *   vi · 다크 · 360 뷰포트 · 옷(색·간격) · 보드 셋째 이상 칸 · PF 는 「폼이 보인다/안 보인다」(높이>0)와 제목·한 줄만 본다 —
 *   다른 곳(보드·설정 등)을 거쳐 오는 길(G7 · v2CoupleHold 잠금 쪽)은 안 본다.
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 listen(0) + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { callNameKey } from './callName.js';
import { FIXED_DATE, FIXED_TZ } from '../tools/harness-clock.mjs';
/* 0394 SS — 상대 칸 선택 칸(부르는 이름 · 태어난 시)이 접힌 두 행으로 선다(판 RC29-S 20a ⓐ) · 행을 눌러 편 뒤 채운다. */
const OPEN_FOLD = () => { for (const r of [...document.querySelectorAll('[data-act="optRow"]')]) r.click(); if (document.activeElement) document.activeElement.blur(); };   // 편 칸이 가져간 포커스를 놓는다(앞 판 = 처음 포커스 0)

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const ME = { birth: '1990-05-12', hour: 10 };
const TARGET = '1993-08-21';
const OTHER = '1988-02-03';
const NAME = '하늘';
const HOUR = 3;

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2',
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
      resolve({ server, base: 'http://127.0.0.1:' + server.address().port });
    });
  });
}

const SEED = { 'lumi:anonId': 'anon_fixed_0336a1', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': ME.birth, 'lumi:selfBirthHour': String(ME.hour) };
const STORED = { ...SEED, [callNameKey(TARGET)]: NAME };
const nameOf = (page, birth) => page.evaluate((k) => localStorage.getItem(k), callNameKey(birth));

async function open(browser, base, hash, seed) {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, timezoneId: FIXED_TZ, locale: 'ko-KR' });
  await ctx.clock.setFixedTime(new Date(`${FIXED_DATE}T09:00:00+09:00`));
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem('__0336a1')) return;
    sessionStorage.setItem('__0336a1', '1');
    localStorage.clear();
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, { 'lumi:flagOverrides': JSON.stringify({ v2Category4: false, v2FriendTalk: false }), ...seed });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  const reqs = [];
  page.on('request', (r) => reqs.push(r.url().replace(base, '')));
  await page.goto(`${base}/public/index.html${hash}`, { waitUntil: 'domcontentloaded' });
  return { ctx, page, errors, reqs };
}

async function typeInto(page, sel, birth) {
  const input = page.locator(sel);
  await input.waitFor({ state: 'visible', timeout: 20000 });
  await input.fill('');
  await input.click();
  await input.type(birth.replace(/-/g, ''), { delay: 5 });
}

/** 궁합 면에서 상대(+ 이름 + 시)를 넣고 걸음 ① 까지. */
async function coupleStepOne(page, { name, hour }) {
  await typeInto(page, '#v2c-target', TARGET);
  await page.evaluate(OPEN_FOLD);
  if (name != null) await page.locator('#v2c-target-name').fill(name);
  if (hour != null) await page.locator('#v2c-target-hour').selectOption(String(hour));
  await page.locator('.v2-steps--couple .v2-skeleton__go').click();
  await page.locator('[data-face="none"]').click();
  await page.locator('[data-couple-step="attract"]').waitFor({ state: 'visible' });
}

/** PA·PB 한 판 — 걸음 ① → 링크 → 상대 보기(원자료) → 「궁합 걸음으로」(폼이면 생일만 넣고 「다음」). */
async function doorRun(browser, base, hour) {
  const { ctx, page, errors, reqs } = await open(browser, base, '#/v2/couple', SEED);
  try {
    await coupleStepOne(page, { name: NAME, hour });
    const card = await page.locator('.v2-couple__today-card[data-side="them"] .v2-couple__today-signal').textContent();
    const stored0 = await nameOf(page, TARGET);
    const r0 = reqs.length;
    await page.locator('[data-couple-step="attract"] .v2-couple__today-link').click();
    await page.locator('.v2-steps--curious').waitFor({ state: 'attached' });
    await page.waitForTimeout(150);
    const cur = await page.evaluate(() => {
      const root = document.querySelector('.v2-steps--curious');
      const vis = (el) => !!el && el.getBoundingClientRect().height > 0;
      const sig = root.querySelector('.v2-step__signal0');
      return {
        formVisible: vis(root.querySelector('.v2-skeleton__target')),
        title: (root.querySelector('.v2-steps__title') || {}).textContent ?? null,
        signal: sig ? sig.textContent : null,
        cardLabel: (root.querySelector('.v2-step__card-label') || {}).textContent ?? null,
        backVisible: vis(root.querySelector('.v2-curious__to-couple')),
        hash: location.hash,
      };
    });
    const reqsInCurious = reqs.slice(r0);
    if (cur.formVisible) {
      /* 0335 걷기 A-09→A-10 그대로 — 걷는 사람은 생일만 넣고 「다음」. */
      await typeInto(page, '#v2cur-target', TARGET);
      await page.locator('.v2-steps--curious .v2-skeleton__go').click();
    }
    await page.locator('.v2-curious__to-couple').waitFor({ state: 'visible' });
    await page.locator('.v2-curious__to-couple').click();
    await page.locator('.v2-steps--couple').waitFor({ state: 'attached' });
    await page.waitForTimeout(50);
    const storedAfter = await nameOf(page, TARGET);
    return { card, stored0, cur, reqsInCurious, storedAfter, errors };
  } finally { await ctx.close(); }
}

/** PC·PE(상대 보기) — 주소 직접 진입 폼. clear=true 면 다시 채운 칸을 사람이 비운다. */
async function curiousDirect(browser, base, clear) {
  const { ctx, page, errors } = await open(browser, base, '#/v2/curious', STORED);
  try {
    await typeInto(page, '#v2cur-target', TARGET);
    const refilled = await page.locator('#v2cur-target-name').inputValue();
    if (clear) await page.locator('#v2cur-target-name').fill('');
    await page.locator('.v2-steps--curious .v2-skeleton__go').click();
    await page.locator('.v2-curious__to-couple').waitFor({ state: 'visible' });
    const title = await page.locator('.v2-steps--curious .v2-steps__title').textContent();
    return { refilled, title, stored: await nameOf(page, TARGET), errors };
  } finally { await ctx.close(); }
}

/** PD·PE(보드) — 첫 칸 = 저장된 이름이 있는 사람 · 둘째 칸 = 다른 사람. */
async function boardRun(browser, base, clear) {
  const { ctx, page, errors } = await open(browser, base, '#/v2/board', STORED);
  try {
    await typeInto(page, '#v2b-member1', TARGET);
    await typeInto(page, '#v2b-member2', OTHER);
    const refilled = await page.locator('#v2b-name1').inputValue();
    const other = await page.locator('#v2b-name2').inputValue();
    if (clear) await page.locator('#v2b-name1').fill('');
    await page.locator('.v2-board__go, .v2-steps--board .v2-skeleton__go, .v2-skeleton__go').first().click();
    await page.locator('.v2-board__ask').waitFor({ state: 'visible' });
    return { refilled, other, stored: await nameOf(page, TARGET), otherStored: await nameOf(page, OTHER), errors };
  } finally { await ctx.close(); }
}

/** PE(궁합) — 저장된 이름이 다시 채워진 칸을 사람이 비우고 「다음」. */
async function coupleClear(browser, base) {
  const { ctx, page, errors } = await open(browser, base, '#/v2/couple', STORED);
  try {
    await typeInto(page, '#v2c-target', TARGET);
    await page.evaluate(OPEN_FOLD);
    const refilled = await page.locator('#v2c-target-name').inputValue();
    await page.locator('#v2c-target-name').fill('');
    await page.locator('.v2-steps--couple .v2-skeleton__go').click();
    await page.locator('[data-face="none"]').waitFor({ state: 'visible' });
    return { refilled, stored: await nameOf(page, TARGET), errors };
  } finally { await ctx.close(); }
}

/** PF — 돌아온 뒤 주소 직접 진입 / 브라우저 뒤로·앞으로. 상대 보기가 폼인지(높이>0)만 잰다. */
async function curState(page) {
  await page.waitForTimeout(300);
  return page.evaluate(() => {
    const root = document.querySelector('.v2-steps--curious');
    if (!root) return { curious: false, hash: location.hash };
    const vis = (el) => !!el && el.getBoundingClientRect().height > 0;
    const sig = root.querySelector('.v2-step__signal0');
    return { curious: true, formVisible: vis(root.querySelector('.v2-skeleton__target')), title: (root.querySelector('.v2-steps__title') || {}).textContent ?? null, signal: sig ? sig.textContent : null, hash: location.hash };
  });
}
async function staleRun(browser, base) {
  const out = {};
  {
    const { ctx, page, errors } = await open(browser, base, '#/v2/couple', SEED);
    try {
      await coupleStepOne(page, { name: NAME, hour: null });
      await page.locator('[data-couple-step="attract"] .v2-couple__today-link').click();
      out.viaLink = await curState(page);
      await page.locator('.v2-curious__to-couple').click();
      await page.locator('.v2-steps--couple').waitFor({ state: 'attached' });
      await page.evaluate(() => { location.hash = '#/v2/curious'; });
      await page.waitForTimeout(350);
      out.afterCoupleDirect = await curState(page);
      out.errorsA = errors;
    } finally { await ctx.close(); }
  }
  {
    const { ctx, page, errors } = await open(browser, base, '#/v2/couple', SEED);
    try {
      await coupleStepOne(page, { name: NAME, hour: null });
      await page.locator('[data-couple-step="attract"] .v2-couple__today-link').click();
      await curState(page);
      await page.goBack();
      await page.waitForTimeout(400);
      out.backAt = await page.evaluate(() => ({ hash: location.hash, attract: !!document.querySelector('.v2-steps--couple [data-couple-step="attract"]') }));
      await page.goForward();
      out.afterForward = await curState(page);
      out.errorsB = errors;
    } finally { await ctx.close(); }
  }
  return out;
}

let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      return {
        door: await doorRun(browser, base, null),
        doorHour: await doorRun(browser, base, HOUR),
        curious: await curiousDirect(browser, base, false),
        curiousClear: await curiousDirect(browser, base, true),
        board: await boardRun(browser, base, false),
        boardClear: await boardRun(browser, base, true),
        coupleClear: await coupleClear(browser, base),
        stale: await staleRun(browser, base),
      };
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return walked;
}

const theirToday = (name) => KO.v2steps.theirToday.replace('{name}', name);

test('PA ★걸음 ① 「상대의 오늘 보기 ›」 → 폼 0 · 제목에 저장된 이름 · 카드와 같은 한 줄 · 주소에 생일 0 · 요청 0', { skip: SKIP }, async (t) => {
  const o = await walk();
  for (const k of ['door', 'doorHour']) {
    const r = o[k];
    t.diagnostic(`RAW ${k} ${JSON.stringify({ card: r.card, cur: r.cur, reqs: r.reqsInCurious, errors: r.errors })}`);
    assert.deepEqual(r.errors, [], `${k} pageerror`);
    assert.equal(r.stored0, NAME, `${k} 대조군 — 궁합 면이 이름을 저장하지 않았다(이 시험의 전제)`);
    assert.equal(r.cur.formVisible, false, `${k} ★상대 보기가 빈 폼으로 열렸다 — 문이 상대를 넘기지 않는다(0335 A-09)`);
    assert.equal(r.cur.title, theirToday(NAME), `${k} ★제목 ${JSON.stringify(r.cur.title)} — 저장된 이름이 아니다`);
    assert.equal(r.cur.cardLabel, NAME, `${k} 카드 라벨`);
    assert.equal(r.cur.signal, r.card, `${k} ★상대 보기 한 줄 ≠ 걸음 ① 오른쪽 카드 한 줄(같은 사람 · 같은 날)`);
    assert.equal(r.cur.backVisible, true, `${k} 「궁합 걸음으로」 가 안 보인다`);
    assert.equal(r.cur.hash.includes(TARGET.replace(/-/g, '')) || r.cur.hash.includes(TARGET), false, `${k} ★주소에 상대 생일(${r.cur.hash})`);
    /* 0451③ 문 화면에 제목·안내 글자가 늘어 글꼴 조각(unicode-range 부분집합) 하나가 처음 내려받힌다 — 정적 글꼴 파일은 데이터 요청이 아니다.
       이 단언의 뜻(생일·이름이 어디로도 안 나간다)은 글꼴 밖 요청 0 으로 그대로 지킨다. */
    const dataReqs = r.reqsInCurious.filter((u) => !/^\/public\/assets\/fonts\/[^?]+\.woff2$/.test(String(u)));
    assert.deepEqual(dataReqs, [], `${k} ★문 왕복 동안 요청 ${JSON.stringify(r.reqsInCurious)}`);
  }
});

test('PB ★왕복 뒤 callNameOf(상대 생일) === 하늘', { skip: SKIP }, async () => {
  const o = await walk();
  for (const k of ['door', 'doorHour']) {
    assert.equal(o[k].stored0, NAME, `${k} 대조군`);
    assert.equal(o[k].storedAfter, NAME, `${k} ★왕복이 부르는 이름을 지웠다(${JSON.stringify(o[k].storedAfter)})`);
  }
});

test('PC ★상대 보기 직접 진입 폼 — 생일만 넣고 제출 → 저장된 이름 그대로', { skip: SKIP }, async (t) => {
  const o = await walk();
  t.diagnostic(`RAW curious ${JSON.stringify(o.curious)}`);
  assert.deepEqual(o.curious.errors, [], 'pageerror');
  assert.equal(o.curious.stored, NAME, `★생일만 넣고 제출했더니 저장된 이름이 ${JSON.stringify(o.curious.stored)}`);
  assert.equal(o.curious.title, theirToday(NAME), '제목이 저장된 이름이 아니다');
});

test('PD ★보드 — 이름 칸을 안 건드리고 제출 → 저장된 이름 그대로', { skip: SKIP }, async (t) => {
  const o = await walk();
  t.diagnostic(`RAW board ${JSON.stringify(o.board)}`);
  assert.deepEqual(o.board.errors, [], 'pageerror');
  assert.equal(o.board.stored, NAME, `★이름 칸을 안 건드렸는데 저장된 이름이 ${JSON.stringify(o.board.stored)}`);
  assert.equal(o.board.other, '', '저장 값이 없는 칸은 빈 칸 그대로');
  assert.equal(o.board.otherStored, null, '저장 값이 없는 사람은 여전히 없음');
});

test('PE ★다시 채운 칸을 사람이 비우고 제출 → 지워진다(궁합 · 상대 보기 · 보드)', { skip: SKIP }, async (t) => {
  const o = await walk();
  t.diagnostic(`RAW clear ${JSON.stringify({ couple: o.coupleClear, curious: o.curiousClear, board: o.boardClear })}`);
  for (const k of ['coupleClear', 'curiousClear', 'boardClear']) {
    assert.deepEqual(o[k].errors, [], `${k} pageerror`);
    assert.equal(o[k].refilled, NAME, `${k} ★전제 — 칸이 저장된 이름으로 다시 채워지지 않았다`);
    assert.equal(o[k].stored, null, `${k} ★사람이 비웠는데 이름이 남았다 — 삭제 기능이 죽었다`);
  }
});

test('PF ★잡은 상대는 돌아오면 놓인다 — 「궁합 걸음으로」 · 브라우저 뒤로 뒤 상대 보기 직접 진입은 폼', { skip: SKIP }, async (t) => {
  const o = (await walk()).stale;
  t.diagnostic(`RAW stale ${JSON.stringify(o)}`);
  assert.deepEqual([...o.errorsA, ...o.errorsB], [], 'pageerror');
  assert.equal(o.viaLink.formVisible, false, '대조군 — 링크로 온 상대 보기는 폼 없이 열린다(이 시험의 전제)');
  assert.equal(o.viaLink.title, theirToday(NAME), '대조군 — 제목');
  const form = theirToday(NAME);
  assert.equal(o.afterCoupleDirect.hash, '#/v2/curious', '직접 진입 주소');
  assert.equal(o.afterCoupleDirect.formVisible, true, `★「궁합 걸음으로」 뒤 직접 진입이 폼이 아니다 — 잡은 상대(${JSON.stringify(o.afterCoupleDirect.title)})가 남았다`);
  assert.notEqual(o.afterCoupleDirect.title, form, '★옛 상대 이름이 제목에 남았다');
  assert.equal(o.afterCoupleDirect.signal, null, '★옛 상대의 한 줄이 남았다');
  assert.equal(o.backAt.attract, true, '브라우저 뒤로 = 걸음 ① 으로 돌아온다(전제)');
  assert.equal(o.afterForward.formVisible, true, `★뒤로 뒤 앞으로가 폼이 아니다 — 잡은 상대(${JSON.stringify(o.afterForward.title)})가 남았다`);
  assert.notEqual(o.afterForward.title, form, '★옛 상대 이름이 제목에 남았다(앞으로)');
  assert.equal(o.afterForward.signal, null, '★옛 상대의 한 줄이 남았다(앞으로)');
});
