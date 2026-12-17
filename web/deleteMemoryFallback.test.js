/**
 * ★★「내 데이터 삭제」가 **저장소가 막힌 환경의 인메모리 폴백**까지 지우나 — v2 액션 장면 · 그날 plan(0334 B1/B2 qa).
 *
 *   qa 실측(`_workspace/0334/qa-b1/check5-delete.raw.txt` C5.probeBlocked): 저장소가 막히면 궁합 장면이
 *   `actionStore` 의 `_memory` 에만 있고(키 = `lumi:action:couple:p:<상대 생일>|…` · 제3자 생일) `lumi:*` 일괄 삭제가 그걸 못 봐서
 *   삭제 뒤 같은 사람을 다시 열면 굴린 장면이 **되살아났다**(`rolled = 1`). `planStore` 도 같은 꼴(도장 = 내 생일).
 *
 *   M1 전제 — 두 모듈의 저장소 탐침을 던지게 해 폴백으로 몬다 · `lumi:action:` 저장소 키 0 · 폴백 키 ≥ 1(plan · 궁합) ·
 *      궁합 폴백 키에 상대 생일이 든다 · 대조군: 삭제 **전** 같은 사람을 다시 열면 굴린 장면(폴백 복원이 살아 있다 — 아래 0 이 공허하지 않다).
 *   M2 ★삭제 뒤 두 폴백이 **비었다**(`_memoryKeys()` = []).
 *   M3 ★삭제 뒤 같은 사람을 다시 열면 **굴리기 전**(마름모 · 「굴리기」 보임 · data-rolled 0).
 *   M4 원자료 3 회 동일(시계 · 생일 · 표본 · 다시 읽기 0).
 *
 * ★다시 읽기(reload)를 **쓰지 않는다** — 다시 읽으면 모듈이 새로 떠 `_memory` 가 저절로 빈다(그러면 M2·M3 이 공허하다).
 *   화면 이동은 전부 해시로 한다(같은 문서 · 같은 모듈 인스턴스).
 *   M2b(0334 mem-clear) 저장한 사람(제3자 생일) · 지난 모임 · 리포트 핀 폴백 — 삭제 뒤 · 다시 들어온 뒤 0.
 *      ⚠️이 셋은 화면이 아니라 **같은 모듈을 직접 불러** 앉힌다(사람 저장은 공유 탐침이라 그 순간에만 막는다).
 * ⚠️★**이 자가 안 보는 것**: 익명 id · 연령 확인/매운맛 · 방 핸들 · 「나」의 PII 폴백(탐침을 막으면 면이 안 선다 —
 *   그 배선은 `web/deleteData.test.js` DD3 의 **도출 전수**가 소스로 든다) ·
 *   저장소가 열린 환경(그 길은 `lumi:*` 일괄 삭제가 지운다 · `web/deleteData.test.js`) · 서버 · vi · 360.
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { FIXED_TIME, FIXED_TZ } from '../tools/harness-clock.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const CONFIRM_YES = KO.settings.deleteConfirmYes;

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const SAMPLE = Object.freeze({ me: { birth: '1990-05-17', hour: 10 }, target: '1985-02-12', face: 'none' });
const RUNS = 3;
const ANON = 'anon_fixed_0334gap2';
/* ⚠️탐침 이름은 두 모듈의 `safeStorage()` 와 같아야 한다 — 다르면 폴백으로 안 몰려 이 자가 공허해진다(M1 이 「저장소 키 0」으로 든다). */
const PROBES = ['__lumi_aprobe__', '__lumi_pprobe__', '__lumi_hprobe__', '__lumi_rprobe__'];
/* ★`savedPeople` 의 탐침은 `identity` 와 **같은 이름**(`__lumi_probe__`)이다 — 상시로 막으면 「나」의 생일까지 폴백으로 가
 *   오늘·궁합 면이 안 선다. ⇒ 저장한 사람을 **쓰고 읽는 순간에만** 막는다(`window.__lumiExtraBlock`). */
const SHARED_PROBE = '__lumi_probe__';
/** 리포트 핀·지난 모임 표본(고정 · 사람 = 상대 생일). */
const WHEN = '2026-01-15';
const HISTORY_ROOM = 'room_fixed_0334mem';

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

/** 다섯 폴백의 내용 — 앱이 쓰는 **같은 모듈 인스턴스**(같은 URL)를 import 한다.
 *  저장한 사람은 공유 탐침을 그 순간에만 막고 읽는다(그래야 저장소가 아니라 폴백을 읽는다). ⛔무작위 값(id)은 안 담는다. */
function memoryInPage(arg) {
  return Promise.all([import('/web/actionStore.js'), import('/web/planStore.js'), import('/web/savedPeople.js'),
    import('/web/history.js'), import('/web/v2ReportPin.js')])
    .then(([a, p, s, h, r]) => {
      window.__lumiExtraBlock = [arg.shared];
      try {
        return {
          action: a._memoryKeys(), plan: p._memoryKeys(),
          people: s.listPeople().map((x) => x.birth),
          history: h.listHistory().map((x) => x.roomId),
          pin: r.readPin({ birth: arg.target }, arg.when) ? 1 : 0,
        };
      } finally { window.__lumiExtraBlock = []; }
    });
}

/** 저장소가 막힌 채로 사람 저장(제3자 생일) · 지난 모임 기록 · 리포트 핀을 박는다(화면 대신 같은 모듈을 직접 부른다). */
function seedOthersInPage(arg) {
  return Promise.all([import('/web/savedPeople.js'), import('/web/history.js'), import('/web/v2ReportPin.js')])
    .then(([s, h, r]) => {
      window.__lumiExtraBlock = [arg.shared];
      try {
        s.savePerson({ nickname: 'P0334', birth: arg.target, relation: 'friend' });
        h.saveHistory({ roomId: arg.room, date: arg.when, memberNicknames: ['A', 'B'], topPairs: [], closeFriends: false });
        const out = r.savePinOnce({ birth: arg.target }, arg.when, { fixed: 1 }, { savedAt: 'fixed' });
        return { pinSaved: out.saved, pinReason: out.reason };
      } finally { window.__lumiExtraBlock = []; }
    });
}

/** 다섯 폴백 대상의 **저장소** 키 — 폴백으로 몰렸으면 0 이어야 한다(아니면 이 자가 공허하다). */
const otherStorageKeys = (page) => page.evaluate(() => Object.keys(localStorage)
  .filter((k) => k === 'lumi:people' || k === 'lumi:history' || k.startsWith('lumi:v2report:')));

function sceneInPage() {
  const vis = (el) => !!el && el.getBoundingClientRect().height > 0;
  const step = document.querySelector('[data-couple-step="attract"]');
  if (!step) return { error: 'no attract step' };
  /* v2Art 켬: 주사위 = 점 9칸 격자(켠 눈 5 = 멈춤 · 3 = 굴리기 전). */
  const die = step.querySelector('.v2-shape--dice, .v2-art-die');
  const on = die ? die.querySelectorAll('.v2-art-pip.on').length : 0;
  return {
    rolled: step.getAttribute('data-rolled'),
    die: !die ? null : die.classList.contains('v2-art-die') ? (on === 5 ? 'acted' : on === 3 ? 'idle' : `art-on-${on}`)
      : (die.classList.contains('v2-shape--acted') ? 'acted' : 'idle'),
    rollVisible: vis(step.querySelector('.v2-step__act')),
  };
}

const actionStorageKeys = (page) => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('lumi:action:')));

/** 해시로 궁합 면에 들어가 같은 사람을 고른다(⛔다시 읽기 0). */
async function enterCouple(page) {
  await page.evaluate(() => { location.hash = '#/'; });
  await page.waitForTimeout(300);
  await page.evaluate(() => { location.hash = '#/v2/couple'; });
  await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
  await page.locator('#v2c-target').click();
  await page.locator('#v2c-target').type(SAMPLE.target.replace(/-/g, ''), { delay: 5 });
  await page.locator('.v2-skeleton__go').click();
  const chip = page.locator(`.v2-steps__picker [data-face="${SAMPLE.face}"]`).first();
  await chip.waitFor({ state: 'visible' });
  await chip.click();
  await page.locator('[data-couple-step="attract"]').waitFor({ state: 'attached' });
}

async function deleteMyData(page) {
  await page.evaluate(() => { location.hash = '#/settings'; });
  const row = page.locator('[data-row="delete"]');
  await row.first().waitFor({ state: 'visible', timeout: 20000 });
  await row.first().click();
  // RC40: 삭제 행 1회로 확인창. 메모리 잔존/복원 단언은 그대로 유지한다.
  const yes = page.locator('[role="dialog"] button, [role="alertdialog"] button').filter({ hasText: CONFIRM_YES });
  await yes.first().waitFor({ state: 'visible' });
  await yes.first().click();
  await page.waitForFunction(() => !Object.keys(localStorage).some((k) => k === 'lumi:selfBirth'), null, { timeout: 15000 });
  await page.waitForTimeout(300);
}

async function oneRun(browser, base) {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, timezoneId: FIXED_TZ, locale: 'ko-KR' });
  await ctx.clock.setFixedTime(new Date(FIXED_TIME));
  const seed = { 'lumi:anonId': ANON, 'lumi:ageConfirmed': '1', 'lumi:selfBirth': SAMPLE.me.birth,
    'lumi:selfBirthHour': String(SAMPLE.me.hour) };
  /* ★저장한 사람은 서버 백업을 쏜다(best-effort) — 이 자는 **밖으로 한 발도** 안 나간다(제 서버 밖·api 는 막는다). */
  await ctx.route((url) => !String(url).startsWith(base) || /\/api\//.test(String(url)), (r) => r.abort());
  await ctx.addInitScript(({ sd, probes }) => {
    const orig = Storage.prototype.setItem;
    window.__lumiExtraBlock = [];
    Storage.prototype.setItem = function (k, v) {
      if (probes.includes(String(k)) || window.__lumiExtraBlock.includes(String(k))) throw new Error('blocked');
      return orig.call(this, k, v);
    };
    localStorage.clear();
    for (const [k, v] of Object.entries(sd)) localStorage.setItem(k, v);
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
  }, { sd: seed, probes: PROBES });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));

  /* 오늘 면 — plan 이 폴백에 앉는다. */
  await page.goto(`${base}/public/index.html#/v2/today`, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-instrument]').first().waitFor({ state: 'attached', timeout: 20000 });
  /* 궁합 면 — 굴린다(장면이 폴백에 앉는다). */
  await enterCouple(page);
  await page.locator('[data-couple-step="attract"] .v2-step__act').click();
  await page.locator('[data-couple-step="attract"][data-rolled="1"]').waitFor({ state: 'attached' });
  const rolled = await page.evaluate(sceneInPage);
  /* 대조군 — 삭제 전 같은 사람을 다시 열면 굴린 장면(폴백 복원이 산다). */
  await enterCouple(page);
  const control = await page.evaluate(sceneInPage);
  /* 저장한 사람(제3자 생일) · 지난 모임 · 리포트 핀 — 저장소가 막힌 채로 폴백에 앉힌다. */
  const arg = { shared: SHARED_PROBE, target: SAMPLE.target, when: WHEN, room: HISTORY_ROOM };
  const seeded = await page.evaluate(seedOthersInPage, arg);
  const memBefore = await page.evaluate(memoryInPage, arg);
  const storageBefore = await actionStorageKeys(page);
  const otherStorageBefore = await otherStorageKeys(page);

  await deleteMyData(page);
  const memAfter = await page.evaluate(memoryInPage, arg);

  /* 같은 「나」로 다시 선다(삭제가 생일을 지웠다) · ⛔다시 읽기 0. */
  /* 삭제 직후에는 온보딩만 열린다(주소 이동 차단) — 사용자처럼 마치고 들어간다. */
  const [year, month, day] = SAMPLE.me.birth.split('-').map(Number);
  await page.locator('.birth-picker__year').selectOption(String(year));
  await page.locator('.birth-picker__month').selectOption(String(month));
  await page.locator(`[data-day="${day}"]`).click();
  await page.locator('[data-act="start"]').click();
  /* 0451③ 환영 안내는 「다음」을 눌러야 홈으로 넘어간다. */
  await page.getByRole('button', { name: '다음', exact: true }).click();
  await page.locator('.tabbar').waitFor();
  await page.evaluate((sd) => { for (const [k, v] of Object.entries(sd)) localStorage.setItem(k, v); localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false })); }, seed);
  await enterCouple(page);
  /* 다시 들어온 뒤 사람 목록·지난 모임 화면도 한 번씩 연다(그 길이 폴백을 되살리지 않는지). */
  await page.evaluate(() => { location.hash = '#/people'; });
  await page.waitForTimeout(400);
  await page.evaluate((room) => { location.hash = `#/history/${room}`; }, HISTORY_ROOM);
  await page.waitForTimeout(400);
  await enterCouple(page);
  const reentered = await page.evaluate(sceneInPage);
  const memReentered = await page.evaluate(memoryInPage, arg);
  await ctx.close();
  return { rolled, control, seeded, memBefore, storageBefore, otherStorageBefore, memAfter, reentered, memReentered, errors };
}

let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const runs = [];
      for (let i = 0; i < RUNS; i += 1) runs.push(await oneRun(browser, base));
      return runs;
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return walked;
}

const OPTS = { skip: SKIP, timeout: 300000 };

test('M1 ★전제 — 폴백으로 몰렸다 · 폴백에 plan · 궁합 키(상대 생일) · 대조군: 삭제 전 다시 열면 굴린 장면 · pageerror 0', OPTS, async (t) => {
  const runs = await walk();
  t.diagnostic(`RAW ${JSON.stringify(runs[0])}`);
  for (const [i, r] of runs.entries()) {
    const at = `회차 ${i + 1}`;
    assert.deepEqual(r.errors, [], `${at} pageerror`);
    assert.equal(r.rolled.rolled, '1', `${at} 굴렸는데 굴린 장면이 아니다`);
    assert.deepEqual(r.storageBefore, [], `${at} 저장소에 액션 키가 있다 — 폴백으로 안 몰렸다(이 자가 공허하다)`);
    assert.ok(r.memBefore.plan.length >= 1, `${at} plan 폴백이 비었다 — 오늘 면이 plan 을 안 앉혔다(clearPlans 를 못 잰다)`);
    assert.ok(r.memBefore.action.some((k) => k.startsWith('lumi:action:couple:') && k.includes(SAMPLE.target)),
      `${at} 궁합 폴백 키에 상대 생일이 없다 ${JSON.stringify(r.memBefore.action)}`);
    assert.equal(r.control.rolled, '1', `${at} 대조군 — 삭제 전 다시 열었는데 굴리기 전이다(폴백 복원이 죽어 있으면 M3 의 0 이 공허하다)`);
    /* 0334 mem-clear — 저장한 사람·지난 모임·리포트 핀도 **폴백에** 앉았다(저장소 키 0 · 폴백 ≥ 1). */
    assert.deepEqual(r.otherStorageBefore, [], `${at} 사람/모임/핀이 저장소에 갔다 — 폴백으로 안 몰렸다(이 자가 공허하다)`);
    assert.equal(r.seeded.pinSaved, false, `${at} 핀이 저장소에 박혔다 — 폴백으로 안 몰렸다`);
    assert.deepEqual(r.memBefore.people, [SAMPLE.target], `${at} 저장한 사람 폴백에 상대 생일이 없다 ${JSON.stringify(r.memBefore.people)}`);
    assert.deepEqual(r.memBefore.history, [HISTORY_ROOM], `${at} 지난 모임 폴백이 비었다`);
    assert.equal(r.memBefore.pin, 1, `${at} 리포트 핀 폴백이 비었다`);
  }
});

test('M2b ★★삭제 뒤 저장한 사람(제3자 생일) · 지난 모임 · 리포트 핀 폴백이 비었다 · 다시 들어와도 되살아나지 않는다 (0334 mem-clear)', OPTS, async () => {
  const runs = await walk();
  for (const [i, r] of runs.entries()) {
    const at = `회차 ${i + 1}`;
    for (const [label, mem] of [['삭제 뒤', r.memAfter], ['다시 들어온 뒤', r.memReentered]]) {
      assert.deepEqual(mem.people, [], `${at} ${label} savedPeople 폴백에 ${JSON.stringify(mem.people)} — clearAllLocal 이 clearPeople 을 안 불렀다`);
      assert.deepEqual(mem.history, [], `${at} ${label} history 폴백에 ${JSON.stringify(mem.history)} — clearHistory 를 안 불렀다`);
      assert.equal(mem.pin, 0, `${at} ${label} v2ReportPin 폴백에 핀이 남았다 — clearPins 를 안 불렀다`);
    }
  }
});

test('M2 ★★삭제 뒤 두 폴백이 비었다(제3자 생일 키 잔존 0)', OPTS, async () => {
  const runs = await walk();
  for (const [i, r] of runs.entries()) {
    const at = `회차 ${i + 1}`;
    assert.deepEqual(r.memAfter.action, [], `${at} 삭제 뒤 actionStore 폴백이 남았다 ${JSON.stringify(r.memAfter.action)} — clearAllLocal 이 clearActions 를 안 불렀다`);
    assert.deepEqual(r.memAfter.plan, [], `${at} 삭제 뒤 planStore 폴백이 남았다 ${JSON.stringify(r.memAfter.plan)} — clearAllLocal 이 clearPlans 를 안 불렀다`);
  }
});

test('M3 ★★삭제 뒤 같은 사람을 다시 열면 굴리기 전 — 장면이 되살아나지 않는다', OPTS, async () => {
  const runs = await walk();
  for (const [i, r] of runs.entries()) {
    const at = `회차 ${i + 1}`;
    assert.equal(r.reentered.error, undefined, `${at} ${r.reentered.error}`);
    assert.equal(r.reentered.rolled, '0', `${at} 삭제 뒤 다시 열었더니 굴린 장면이 되살아났다(인메모리 폴백 잔존)`);
    assert.equal(r.reentered.die, 'idle', `${at} 삭제 뒤 주사위 ${r.reentered.die}`);
    assert.equal(r.reentered.rollVisible, true, `${at} 삭제 뒤 「굴리기」 안 보임`);
  }
});

test('M4 ★원자료 3 회 동일', OPTS, async () => {
  const runs = await walk();
  assert.equal(runs.length, RUNS);
  for (let i = 1; i < runs.length; i += 1) assert.deepEqual(runs[i], runs[0], `회차 ${i + 1} 원자료 ≠ 회차 1`);
});

/* M5 ★(0334 mem-clear qa · 뮤테이션 D2) 연령 확인 · 매운맛 폴백 — 저장소가 막힌 채 켜고 → 삭제 → 폴백이 비었다.
 *   브라우저가 아니라 **모듈 직접**(`settingsStore` 는 DOM 없음 · 시계/시드 무관 · 무겁지 않아 playwright 없이도 돈다).
 *   ⚠️`web/deleteData.test.js` DD3 는 소스 꼴만 본다(비우는 우변인가) — 여기가 **값**을 본다.
 *   ⚠️이 자가 안 보는 것: 저장소가 열린 환경(`lumi:*` 일괄 삭제) · 실제 「삭제」 버튼 경로(M2/M3 가 다른 폴백으로 본다). */
test('M5 ★삭제(clearSettings) 뒤 연령 확인·매운맛 폴백이 비었다 — 저장소 차단 환경', async () => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); }, getItem() { throw new Error('blocked'); } },
  });
  try {
    const s = await import('./settingsStore.js');
    s.confirmAge();
    s.setSpicyOptOut(true);
    assert.equal(s.isAgeConfirmed(), true, '전제 — 차단 환경에서 연령 확인이 폴백에 앉아야 한다(이 자가 공허하다)');
    assert.equal(s.isSpicyOptedOut(), true, '전제 — 차단 환경에서 매운맛 옵트아웃이 폴백에 앉아야 한다');
    s.clearSettings();
    assert.equal(s.isAgeConfirmed(), false, '★삭제 뒤 연령 확인 폴백이 남았다 — clearSettings 가 _memoryAge 를 안 비운다');
    assert.equal(s.isSpicyOptedOut(), false, '★삭제 뒤 매운맛 옵트아웃 폴백이 남았다 — clearSettings 가 _memorySpicy 를 안 비운다');
  } finally {
    if (had) Object.defineProperty(globalThis, 'localStorage', had); else delete globalThis.localStorage;
  }
});

test('Q5 ★값 잠금 — 저장소 차단 + 생시 7 을 둔 뒤 삭제 → getSelfBirthHour() === null (0336 A2 · 0 은 자시라 유효값)', async () => {
  const id = await import('./identity.js');
  // 노드엔 localStorage 가 없어(또는 잠겨) safeStorage() === null → 메모리 폴백 경로다.
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('blocked'); } });
  try {
    id.setSelfBirthHour(7);
    assert.equal(id.getSelfBirthHour(), 7, '대조군: 차단 환경에서 폴백이 7 을 들고 있다');
    id.clearSelfMemory();
    assert.strictEqual(id.getSelfBirthHour(), null, '★삭제 뒤 생시가 null 이 아니다(0 = 자시로 바뀌면 안 된다)');
    id.setSelfBirthHour(0);
    assert.strictEqual(id.getSelfBirthHour(), 0, '대조군: 0(자시)은 유효 값');
    id.clearSelfMemory();
    assert.strictEqual(id.getSelfBirthHour(), null);
  } finally {
    if (saved) Object.defineProperty(globalThis, 'localStorage', saved); else delete globalThis.localStorage;
  }
});
