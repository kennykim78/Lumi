/**
 * 궁합 면 걸음 ① **굴린 장면 저장·복원** 잠금 — ★판정 `0334 §2-3` G1 (A) · §3 B1 · 10장 §1 ⓑ · §3 · §5.
 *
 *   10장 §1 ⓑ: 굴리기는 렌즈 액션 — 아무것도 안 만든다 · 저장하는 이유는 「같은 날 다시 열었을 때 같은 장면」 하나뿐.
 *   10장 §3: 궁합 키 `lumi:action:couple:<pairId>:<date>` · 도구 결과(ⓑ)는 **같은 키 안** · 수명 그날.
 *   10장 §5: 화면 장면은 **저장에서** 온다(재계산 아님).
 *
 *   S1 같은 날 다시 열면 굴린 장면 — 멈춘 눈(acted) · 「끌림」 라벨 · {attract} 보임 · 「다음」 보임 · 「굴리기」 0 · 움직임 0.
 *   S2 다음 날(시계를 하루 민다) — 굴리기 전(마름모 · 「굴리기」 보임 · {attract} 숨음) · 옛 날 키는 청소됐다.
 *   S3 저장 — 굴리기 전·뒤 저장소 **키 집합이 같다**(새 키 0) · `lumi:action:` 키는 정확히 하나 = 궁합 키 ·
 *      그 값은 굴리기 전 값에 `tool:{rolled:true}` **하나만** 더한 것 · 다른 키 값 바이트 동일 · 다시 열어도 저장소 불변.
 *   S4 {attract} · 카드 · 걸음 글자 전체 = 굴리지 않은 새 판(저장소 빈 컨텍스트)과 바이트 동일 ·
 *      액션 상태를 지우고 다시 열어도 같은 글자(10장 §1 ⇒ 검사 · 0334 B1 수락 「actionState 를 지우고 다시 계산해도 바이트 동일」).
 *   S6 같은 날 다시 열기 = `lumi:action:` 쓰기 0(`Storage.prototype.setItem` 을 다시 열기 단계부터 감싸 센다 · 대조군 = 지우고 다시 연 판 ≥ 1) —
 *      손(클릭)으로 복원하면 같은 값으로 다시 쓰여 S3 「값 불변」이 못 가른다(0334 B1 qa M5).
 *   S5 원자료 3 회 동일(실행 규칙 5 · 상태 전부 고정: 시계 · anonId · 생일 · 표본).
 *
 * ⚠️★**이 자가 안 보는 것**: 면을 고른 길(표본은 「고르지 않음」 하나 · 면은 저장하지 않으므로 같은 키) · 걸음 ②③④ 진행도(ⓒ — 저장 안 함 · B2 몫) ·
 *   다른 상대 같은 날(다른 키 — `web/actionStore.test.js` 가 키 꼴을 든다) · 저장소 차단(메모리 폴백) · 360 뷰포트 · vi · 다크 · 옷(값은 v2CoupleRoll.test.js R1·R2).
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { FIXED_DATE, FIXED_TZ } from '../tools/harness-clock.mjs';
import { pairDeckId } from '../engine/tarot2/spread.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const SAMPLE = Object.freeze({ me: { birth: '1990-05-17', hour: 10 }, target: '1985-02-12', face: 'none' });
const NEXT_DATE = '2026-08-06';
const NEXT_TIME = `${NEXT_DATE}T09:00:00+09:00`;
const RUNS = 3;
const ANON = 'anon_fixed_0334b1';
const ACTION_PREFIX = 'lumi:action:';
const keyOf = (date) => `lumi:action:couple:${pairDeckId(`p:${SAMPLE.me.birth}`, `p:${SAMPLE.target}`)}:${date}`;

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2',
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

/** 걸음 ① 장면 + 걸음 글자 전부. 페이지 안 · 바깥 변수 0. */
function sceneInPage() {
  const vis = (el) => !!el && el.getBoundingClientRect().height > 0;
  const root = document.querySelector('.v2-steps--couple');
  const host = root.querySelector('.v2-steps__steps');
  const step = root.querySelector('[data-couple-step="attract"]');
  if (!step) return { error: 'no attract step' };
  /* v2Art 켬: 주사위 = 점 9칸 격자(켠 눈 5 = 멈춤 · 3 = 굴리기 전). 그 밖의 수는 그대로 드러낸다. */
  const die = step.querySelector('.v2-shape--dice, .v2-art-die');
  const art = !!die && die.classList.contains('v2-art-die');
  const on = art ? die.querySelectorAll('.v2-art-pip.on').length : 0;
  const body = step.querySelector(':scope > .v2-couple__card > .v2-step__body');   // ★흰 카드 틀 안(0334 §3 B5)
  const label = step.querySelector('.v2-step__step-label');
  return {
    rolled: step.getAttribute('data-rolled'),
    stepVisible: vis(step),
    die: art ? (on === 5 ? 'v2-shape--acted' : on === 3 ? 'v2-shape--idle' : `art-on-${on}`)
      : die ? [...die.classList].filter((c) => c === 'v2-shape--idle' || c === 'v2-shape--acted').join(' ') : null,
    dice: root.querySelectorAll('.v2-shape--dice, .v2-art-die').length,
    pips: art ? on : die ? die.querySelectorAll('.v2-shape__pip').length : 0,
    rollVisible: vis(step.querySelector('.v2-step__act')),
    rollCount: step.querySelectorAll('.v2-step__act').length,
    labelVisible: vis(label),
    bodyVisible: vis(body),
    nextVisible: vis(step.querySelector(':scope > .v2-step__next')),
    animations: typeof document.getAnimations === 'function' ? document.getAnimations().filter((a) => !String(a.animationName).startsWith('art-')).length : null, // art- = 그림의 잔움직임(Kenny 12/22)
    attract: body ? body.textContent : null,
    todayCards: [...step.querySelectorAll('.v2-couple__today-card')].map((c) => c.textContent),
    pairCards: [...host.querySelectorAll('.v2-step__pair')].map((c) => c.textContent),
    allText: host.textContent,
  };
}

/** 저장소 전부(키 차례 고정). */
function storageInPage() {
  const out = {};
  for (const k of Object.keys(localStorage).sort()) out[k] = localStorage.getItem(k);
  return out;
}

async function openCouple(page, base, reload = false) {
  if (reload) await page.reload({ waitUntil: 'domcontentloaded' });
  else await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
  await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
  await page.locator('#v2c-target').click();
  await page.locator('#v2c-target').type(SAMPLE.target.replace(/-/g, ''), { delay: 5 });
  await page.locator('.v2-skeleton__go').click();
  const chip = page.locator(`.v2-steps__picker [data-face="${SAMPLE.face}"]`).first();
  await chip.waitFor({ state: 'visible' });
  await chip.click();
  await page.locator('[data-couple-step="attract"]').waitFor({ state: 'attached' });
}

async function newCtx(browser, chromiumCtxOpts) {
  const ctx = await browser.newContext(chromiumCtxOpts);
  await ctx.clock.setFixedTime(new Date(`${FIXED_DATE}T09:00:00+09:00`));
  const seed = { 'lumi:anonId': ANON, 'lumi:ageConfirmed': '1', 'lumi:selfBirth': SAMPLE.me.birth,
    'lumi:selfBirthHour': String(SAMPLE.me.hour) };
  /* ★한 번만 심는다 — 다시 읽기(reload)마다 비우면 복원을 잴 수 없다. */
  /* ⚠️표지는 객체 색인이 아니라 따로 넘긴다(silent-read 축 — 키 색인 0). */
  await ctx.addInitScript(({ sd, anon }) => {
    if (localStorage.getItem('lumi:anonId') === anon) return;
    localStorage.clear();
    for (const [k, v] of Object.entries(sd)) localStorage.setItem(k, v);
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
  }, { sd: seed, anon: ANON });
  return ctx;
}

async function walkOnce(browser, base) {
  const opts = { viewport: { width: 430, height: 932 }, timezoneId: FIXED_TZ, locale: 'ko-KR' };
  const errors = [];
  const watch = (page) => page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));

  /* U — 굴리지 않은 새 판(액션 상태 0). */
  const uctx = await newCtx(browser, opts);
  const upage = await uctx.newPage();
  upage.setDefaultTimeout(15000);
  watch(upage);
  await openCouple(upage, base);
  const unrolled = await upage.evaluate(sceneInPage);
  await uctx.close();

  /* A — 굴린다 · 같은 날 다시 연다 · 액션 상태를 지우고 다시 연다 · 하루 민다. */
  const ctx = await newCtx(browser, opts);
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  watch(page);
  await openCouple(page, base);
  const before = await page.evaluate(sceneInPage);
  const storeBefore = await page.evaluate(storageInPage);
  await page.locator('[data-couple-step="attract"] .v2-step__act').click();
  await page.locator('[data-couple-step="attract"][data-rolled="1"]').waitFor({ state: 'attached' });
  const after = await page.evaluate(sceneInPage);
  const storeAfter = await page.evaluate(storageInPage);

  /* ★다시 열기 단계부터 `lumi:action:` 쓰기를 센다(0334 B1 qa M5) — 복원이 손(클릭)을 거치면 **같은 값으로 다시 쓰여**
     S3 의 「값 불변」은 못 가른다. 문서마다 새로 센다(다시 읽기 = 새 문서 · 카운터 0 에서 시작). */
  await ctx.addInitScript((pre) => {
    window.__actionWrites = [];
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (String(k).startsWith(pre)) window.__actionWrites.push(String(k));
      return orig.call(this, k, v);
    };
  }, ACTION_PREFIX);
  const writesOf = () => page.evaluate(() => (window.__actionWrites ? window.__actionWrites.length : -1));

  await openCouple(page, base, true);
  const reopened = await page.evaluate(sceneInPage);
  const writesReopened = await writesOf();
  const storeReopened = await page.evaluate(storageInPage);

  await page.evaluate((pre) => {
    for (const k of Object.keys(localStorage)) if (k.startsWith(pre)) localStorage.removeItem(k);
  }, ACTION_PREFIX);
  await openCouple(page, base, true);
  const wiped = await page.evaluate(sceneInPage);
  const writesWiped = await writesOf();

  /* 다시 굴려 두고 하루 민다 — 「앞날에 굴린 것」이 있는 상태에서 다음 날이 굴리기 전인가. */
  await page.locator('[data-couple-step="attract"] .v2-step__act').click();
  const storeRolledAgain = await page.evaluate(storageInPage);
  await openCouple(page, base, true);
  const sameDayAgain = await page.evaluate(sceneInPage);
  const writesSameDayAgain = await writesOf();
  await ctx.clock.setFixedTime(new Date(NEXT_TIME));
  await openCouple(page, base, true);
  const nextDay = await page.evaluate(sceneInPage);
  const storeNextDay = await page.evaluate(storageInPage);
  await ctx.close();

  return { unrolled, before, after, reopened, wiped, sameDayAgain, nextDay,
    writes: { reopened: writesReopened, wiped: writesWiped, sameDayAgain: writesSameDayAgain },
    store: { before: storeBefore, after: storeAfter, reopened: storeReopened, rolledAgain: storeRolledAgain, nextDay: storeNextDay },
    errors };
}

let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const runs = [];
      for (let i = 0; i < RUNS; i += 1) runs.push(await walkOnce(browser, base));
      return runs;
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return walked;
}

const actionKeys = (store) => Object.keys(store).filter((k) => k.startsWith(ACTION_PREFIX));

test('S0 ★전제 — 표본 · pageerror 0 · 굴리기 전 판이 정말 굴리기 전이다', { skip: SKIP }, async (t) => {
  const runs = await walk();
  t.diagnostic(`RAW ${JSON.stringify(runs[0])}`);
  for (const [i, r] of runs.entries()) {
    assert.deepEqual(r.errors, [], `회차 ${i + 1} pageerror`);
    for (const k of ['unrolled', 'before', 'after', 'reopened', 'wiped', 'sameDayAgain', 'nextDay']) assert.equal(r[k].error, undefined, `회차 ${i + 1} ${k} ${r[k].error}`);
    assert.equal(r.before.rolled, '0', '굴리기 전 data-rolled');
    assert.equal(r.before.rollVisible, true, '굴리기 전 「굴리기」 안 보임');
    assert.equal(r.before.bodyVisible, false, '굴리기 전 {attract} 보임');
    assert.equal(r.after.rolled, '1', '누른 뒤 data-rolled');
    assert.ok(typeof r.unrolled.attract === 'string' && r.unrolled.attract.length > 0, '표본에 {attract} 가 없다 — 끌림 걸음이 서는 표본이어야 한다');
  }
});

test('S1 ★★같은 날 다시 열면 굴린 장면 — 멈춘 눈 · 「끌림」 · {attract} · 「다음」 · 「굴리기」 0 · 움직임 0', { skip: SKIP }, async () => {
  const runs = await walk();
  for (const [i, r] of runs.entries()) {
    const m = r.reopened;
    const at = `회차 ${i + 1}`;
    assert.equal(m.rolled, '1', `${at} 다시 열었더니 굴리기 전 — 굴린 장면이 저장·복원되지 않았다(10장 §1 ⓑ · §5)`);
    assert.equal(m.die, 'v2-shape--acted', `${at} 멈춘 눈이 아니다(${m.die})`);
    assert.equal(m.dice, 1, `${at} 주사위 ${m.dice}`);
    assert.equal(m.pips, r.after.pips, `${at} 눈 수 ≠ 굴린 직후`);
    assert.equal(m.rollVisible, false, `${at} 「굴리기」 보임`);
    assert.equal(m.labelVisible, true, `${at} 「끌림」 라벨 안 보임`);
    assert.equal(m.bodyVisible, true, `${at} {attract} 안 보임`);
    assert.equal(m.nextVisible, true, `${at} 「다음」 안 보임`);
    assert.equal(m.animations, 0, `${at} 움직임 ${m.animations}`);
    for (const f of ['die', 'pips', 'rollVisible', 'labelVisible', 'bodyVisible', 'nextVisible', 'attract', 'allText']) {
      assert.deepEqual(m[f], r.after[f], `${at} 다시 연 장면 ${f} ≠ 굴린 직후`);
    }
  }
});

test('S2 ★★다음 날은 굴리기 전 — 마름모 · 「굴리기」 · {attract} 숨음 · 옛 날 키 청소', { skip: SKIP }, async () => {
  const runs = await walk();
  for (const [i, r] of runs.entries()) {
    const m = r.nextDay;
    const at = `회차 ${i + 1}`;
    assert.equal(r.sameDayAgain.rolled, '1', `${at} 전제 — 하루 밀기 직전 같은 날 다시 열면 굴린 장면이어야 한다`);
    assert.equal(m.rolled, '0', `${at} 다음 날인데 굴린 장면이다 — 날을 넘어 복원했다(10장 §3 수명 = 그날)`);
    assert.equal(m.die, 'v2-shape--idle', `${at} 다음 날 주사위 ${m.die}`);
    assert.equal(m.rollVisible, true, `${at} 다음 날 「굴리기」 안 보임`);
    assert.equal(m.bodyVisible, false, `${at} 다음 날 {attract} 보임`);
    assert.equal(m.nextVisible, false, `${at} 다음 날 「다음」 보임`);
    assert.equal(r.store.nextDay[keyOf(FIXED_DATE)], undefined, `${at} 옛 날 키가 남았다(열 때 청소)`);
    const nk = r.store.nextDay[keyOf(NEXT_DATE)];
    assert.ok(nk, `${at} 다음 날 궁합 키가 없다`);
    assert.equal(JSON.parse(nk).tool, null, `${at} 다음 날 키에 장면이 있다`);
  }
});

test('S3 ★★저장 = 같은 키 안 `tool.rolled` 하나 — 새 키 0 · 다른 값 불변 · 다시 열어도 불변', { skip: SKIP }, async () => {
  const runs = await walk();
  for (const [i, r] of runs.entries()) {
    const at = `회차 ${i + 1}`;
    const { before, after, reopened } = r.store;
    assert.deepEqual(Object.keys(after), Object.keys(before), `${at} 굴리기 전·뒤 키 집합이 다르다 — 새 키를 지었다`);
    assert.deepEqual(actionKeys(after), [keyOf(FIXED_DATE)], `${at} 액션 키 ${JSON.stringify(actionKeys(after))} ≠ 궁합 키 하나`);
    for (const k of Object.keys(before)) {
      if (k === keyOf(FIXED_DATE)) continue;
      assert.equal(after[k], before[k], `${at} 굴렸더니 다른 키 ${k} 값이 바뀌었다`);
    }
    const b = JSON.parse(before[keyOf(FIXED_DATE)]);
    const a = JSON.parse(after[keyOf(FIXED_DATE)]);
    assert.equal(b.tool, null, `${at} 굴리기 전부터 장면이 있다`);
    assert.ok(b.picks, `${at} 전제 — 궁합 키에 picks 가 앉아 있어야 한다`);
    assert.deepEqual(a.tool, { rolled: true }, `${at} 저장된 장면 ${JSON.stringify(a.tool)} ≠ {rolled:true}`);
    const { tool: _a, ...aRest } = a;
    const { tool: _b, ...bRest } = b;
    assert.deepEqual(aRest, bRest, `${at} 굴렸더니 tool 밖 필드가 바뀌었다(picks·도장·진행도)`);
    assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort(), `${at} 필드 집합이 바뀌었다`);
    /* ⚠️다시 읽기(reload)는 방문 수(`lumi:visits`)를 올린다 — 앱 부팅의 일이라 비교 밖 · 액션 키만 본다(제외 1 · 세고 적는다). */
    assert.deepEqual(actionKeys(reopened), actionKeys(after), `${at} 다시 열었더니 액션 키 집합이 바뀌었다`);
    assert.equal(reopened[keyOf(FIXED_DATE)], after[keyOf(FIXED_DATE)], `${at} 다시 열기가 궁합 키 값을 바꿨다`);
  }
});

test('S6 ★★같은 날 다시 열기는 `lumi:action:` 에 **안 쓴다** — 복원은 손(클릭)이 아니다(0334 B1 qa M5)', { skip: SKIP }, async () => {
  const runs = await walk();
  for (const [i, r] of runs.entries()) {
    const at = `회차 ${i + 1}`;
    /* 대조군 — 액션 상태를 지우고 다시 열면 picks 를 다시 앉힌다(쓰기 ≥ 1) · 세는 자가 죽어 있으면 여기서 운다. */
    assert.ok(r.writes.wiped >= 1, `${at} 대조군 — 지우고 다시 연 판의 쓰기 ${r.writes.wiped} — 세는 자가 안 돈다(0 이 공허하다)`);
    assert.equal(r.writes.reopened, 0, `${at} 같은 날 다시 열었더니 액션 키 쓰기 ${r.writes.reopened} — 복원이 저장을 다시 썼다(손으로 복원했다 · setPicksOnce 는 kept 라 0 이어야 한다)`);
    assert.equal(r.writes.sameDayAgain, 0, `${at} 둘째 같은 날 다시 열기 쓰기 ${r.writes.sameDayAgain}`);
  }
});

test('S4 ★★{attract} · 카드 · 걸음 글자 = 굴리지 않은 새 판과 바이트 동일 · 액션 상태를 지워도 같다', { skip: SKIP }, async () => {
  const runs = await walk();
  for (const [i, r] of runs.entries()) {
    const at = `회차 ${i + 1}`;
    const u = r.unrolled;
    assert.ok(u.pairCards.length >= 1, `${at} 전제 — 카드 틀이 있어야 한다(${u.pairCards.length})`);
    for (const [name, m] of [['굴리기 전', r.before], ['굴린 직후', r.after], ['다시 연', r.reopened], ['지우고 다시 연', r.wiped]]) {
      assert.equal(m.attract, u.attract, `${at} ${name} {attract} ≠ 굴리지 않은 판`);
      assert.deepEqual(m.todayCards, u.todayCards, `${at} ${name} 두 카드 ≠ 굴리지 않은 판`);
      assert.deepEqual(m.pairCards, u.pairCards, `${at} ${name} 카드 틀 ≠ 굴리지 않은 판`);
      assert.equal(m.allText, u.allText, `${at} ${name} 걸음 글자 ≠ 굴리지 않은 판`);
    }
    assert.equal(r.wiped.rolled, '0', `${at} 액션 상태를 지웠는데 굴린 장면이다`);
  }
});

test('S5 ★원자료 3 회 동일(시계 · anonId · 생일 · 표본 고정)', { skip: SKIP }, async () => {
  const runs = await walk();
  assert.equal(runs.length, RUNS);
  for (let i = 1; i < runs.length; i += 1) assert.deepEqual(runs[i], runs[0], `회차 ${i + 1} 원자료 ≠ 회차 1`);
});
