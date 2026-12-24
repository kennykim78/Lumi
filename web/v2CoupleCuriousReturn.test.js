/**
 * 궁합 면 「상대의 오늘 보기 ›」 왕복 잠금 — ★판정 `0334 §2-13` G6 · §3 B4 · 컴프 `7f`(정본 ① `live-Lumi-v2.dc.html`).
 *
 *   7f 판 글자(정본): 「돌아가는 길은 둘입니다 — 머리의 뒤로와 아래 테두리 버튼 「궁합 걸음으로」.
 *   둘 다 연 자리(걸음 ①)로 돌아가고 걸음 진행은 그대로입니다.」
 *
 *   G0 대조군 — 정본 7f 에 그 글자가 있다(이 자가 재는 규칙의 출처 · 없으면 이 잠금이 공허하다).
 *   G1 ★머리 뒤로 — 걸음 ① (굴리기 전) 에서 링크 → 상대 보기 → 머리 「‹」 → 걸음 ① · 장면이 나가기 전과 같다.
 *   G2 ★머리 뒤로 — 걸음 ① (굴린 뒤 · 면 「연인」) → 같은 왕복 → 굴린 장면 · 면 칩 · 질문 · 레일 · 칸 값 그대로.
 *   G3 ★「궁합 걸음으로」 — 같은 출발(굴린 뒤) → 상대 보기 → 테두리 버튼 → 같은 장면.
 *   G4 ★드러낸 장면(걸음 ④ ⓒ · 같은 키 tool.revealed)이 있는 판 — 두 길 다 왕복 뒤 ④ = done 그대로.
 *   G5 ★왕복은 저장하지 않는다 — 왕복 동안 `lumi:action:` 쓰기 0 · 저장소 전체 바이트 동일(새 키 0).
 *   G7 범위 — 상대 보기에서 다른 곳(홈)을 거쳐 궁합 면을 다시 열면 새로 연다(HEAD 와 같음 · 잡은 자리는 놓였다).
 *   G8 범위 — 상대 보기에 있는 동안 날이 바뀌면 돌아와도 새로 연다(열쇠 = 나 · 날 · 10장 §3 수명 그날).
 *   G6 원자료 3 회 동일(시계 · anonId · 생일 · 표본 고정).
 *
 * ★장면(비교 대상) = 상대 칸 보임 · 고르기 보임 · 보이는 걸음 · 걸음 ① 굴림 상태(멈춘 눈 · 「굴리기」 · 라벨 · {attract} · 「다음」) ·
 *   걸음 ④ 드러냄 상태 · 머리 면 칩 · 레일(찬 칸 / 전체) · 상대 칸 값 · 부르는 이름 칸 값 · 두 카드 글자 · 걸음 글자 전부.
 * ★정규화·제외(세고 적는다 — 실행 규칙 5): 정규화 0 · 제외 1 — 머리 제목 글자(상대 보기 면의 머리는 다른 면이라 비교 밖 · 궁합 머리만 본다).
 * ⚠️★「궁합 걸음으로」 는 상대 보기의 **결과 줄 뒤**에만 선다. 상대 보기가 입력 칸으로 열리면(링크가 상대를 안 넘기는 판)
 *   같은 생일·같은 부르는 이름을 넣어 결과를 세운다 — 다른 이름을 넣으면 그 화면이 부르는 이름을 지운다(G5 가 운다).
 *   그 칸이 열렸는지는 RAW `curiousForm` 에 남긴다(판정 0334 §2-10 「폼은 주소 직접 진입에서만」 과의 어긋남 — 이 자는 단언하지 않는다).
 * ⚠️★**이 자가 안 보는 것**: 다시 읽기(reload) 뒤 왕복(메모리 0 — 그때 장면은 B1 저장 복원 경로 · v2CoupleRollRestore 가 든다) ·
 *   브라우저 뒤로 가기(7f 의 두 길 밖) · 걸음 ②③ 에서 떠나는 길(링크는 걸음 ① 에만 있다) · 저장소 차단 · 360 뷰포트 · vi · 다크 · 옷.
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { FIXED_DATE, FIXED_TZ } from '../tools/harness-clock.mjs';
/* 0394 SS — 상대 칸 선택 칸(부르는 이름 · 태어난 시)이 접힌 두 행으로 선다(판 RC29-S 20a ⓐ) · 행을 눌러 편 뒤 채운다. */
const OPEN_FOLD = () => { for (const r of [...document.querySelectorAll('[data-act="optRow"]')]) r.click(); if (document.activeElement) document.activeElement.blur(); };   // 편 칸이 가져간 포커스를 놓는다(앞 판 = 처음 포커스 0)

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const COMP = join(ROOT, '_comp-import/live-Lumi-v2.dc.html');

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const SAMPLE = Object.freeze({ me: { birth: '1990-05-17', hour: 10 }, target: '1985-02-12', name: 'Mina', face: 'lover' });
const RUNS = 3;
const ANON = 'anon_fixed_0334b4';
const ACTION_PREFIX = 'lumi:action:';
const NEXT_TIME = '2026-08-06T09:00:00+09:00';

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

/** 궁합 면 장면 전부. 페이지 안 · 바깥 변수 0. 궁합 면이 없으면 `error`. */
function sceneInPage() {
  const vis = (el) => !!el && el.getBoundingClientRect().height > 0;
  const root = document.querySelector('.v2-steps--couple');
  if (!root) return { error: 'no couple root' };
  const host = root.querySelector('.v2-steps__steps');
  const attract = root.querySelector('[data-couple-step="attract"]');
  const understand = root.querySelector('[data-couple-step="understand"]');
  /* v2Art 켬: 주사위 = 점 9칸 격자(켠 눈 5 = 멈춤 · 3 = 굴리기 전). */
  const die = attract ? attract.querySelector('.v2-shape--dice, .v2-art-die') : null;
  const on = die ? die.querySelectorAll('.v2-art-pip.on').length : 0;
  const chip = root.querySelector('.v2-steps__head .v2-step__face-chip');
  const bar = root.querySelector(':scope > .v2-step__bar');
  const q = attract ? attract.querySelector('.v2-step__q') : null;
  return {
    formVisible: vis(root.querySelector('.v2-skeleton__target')),
    pickerVisible: vis(root.querySelector('.v2-steps__picker')),
    visibleSteps: [...root.querySelectorAll('[data-couple-step]')].filter(vis).map((s) => s.getAttribute('data-couple-step')),
    rolled: attract ? attract.getAttribute('data-rolled') : null,
    die: !die ? null : die.classList.contains('v2-art-die') ? (on === 5 ? 'v2-shape--acted' : on === 3 ? 'v2-shape--idle' : `art-on-${on}`)
      : [...die.classList].filter((c) => c === 'v2-shape--idle' || c === 'v2-shape--acted').join(' '),
    rollVisible: attract ? vis(attract.querySelector('.v2-step__act')) : null,
    labelVisible: attract ? vis(attract.querySelector('.v2-step__step-label')) : null,
    bodyVisible: attract ? vis(attract.querySelector(':scope > .v2-couple__card > .v2-step__body')) : null,   // ★흰 카드 틀 안(0334 §3 B5)
    nextVisible: attract ? vis(attract.querySelector(':scope > .v2-step__next')) : null,
    reveal: understand ? understand.getAttribute('data-reveal') : null,
    chip: chip ? chip.getAttribute('data-face') : null,
    rail: bar ? [bar.querySelectorAll('[data-filled]').length, bar.children.length] : null,
    targetValue: (root.querySelector('#v2c-target') || {}).value ?? null,
    nameValue: (root.querySelector('.v2-skeleton__name-input') || {}).value ?? null,
    question: q ? q.textContent : null,
    todayCards: attract ? [...attract.querySelectorAll('.v2-couple__today-card')].map((c) => c.textContent) : [],
    allText: host ? host.textContent : null,
  };
}

const storeOf = (page) => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
const writesOf = (page) => page.evaluate(() => (window.__actionWrites ? window.__actionWrites.length : -1));

/** 상대를 넣고 면을 골라 걸음 ① 을 연다(7e ③ 판 꼴 — 줄을 고르고 「걸음 시작」). */
async function openStepOne(page, fill = true) {
  if (fill) {
    await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 60000 });
    await page.evaluate(OPEN_FOLD);
    await page.locator('#v2c-target').click();
    await page.locator('#v2c-target').type(SAMPLE.target.replace(/-/g, ''), { delay: 5 });
    await page.locator('.v2-steps--couple .v2-skeleton__name-input').fill(SAMPLE.name);
  }
  await page.locator('.v2-steps--couple .v2-skeleton__go').click();
  const row = page.locator(`.v2-steps__picker .v2-steps__face[data-face="${SAMPLE.face}"]`);
  await row.waitFor({ state: 'visible' });
  await row.click();
  await page.locator('.v2-steps__face-start').click();
  await page.locator('[data-couple-step="attract"]').waitFor({ state: 'visible' });
}

/** 상대 보기로 갔다 돌아온다 — way = 'head'(머리 「‹」) | 'button'(「궁합 걸음으로」). 돌아온 뒤 장면과 원자료를 돌려준다. */
async function roundTrip(page, way) {
  const store0 = await storeOf(page);
  const w0 = await writesOf(page);
  await page.locator('[data-couple-step="attract"] .v2-couple__today-link').click();
  await page.locator('.v2-steps--curious').waitFor({ state: 'attached' });
  const curiousForm = await page.locator('#v2cur-target').isVisible();
  if (way === 'head') {
    await page.locator('.v2-steps--curious .v2-steps__head .v2-steps__back').click();
  } else {
    if (curiousForm) {
      await page.locator('#v2cur-target').click();
      await page.locator('#v2cur-target').type(SAMPLE.target.replace(/-/g, ''), { delay: 5 });
      await page.locator('.v2-steps--curious .v2-skeleton__name-input').fill(SAMPLE.name);
      await page.locator('.v2-steps--curious .v2-skeleton__go').click();
    }
    await page.locator('.v2-curious__to-couple').waitFor({ state: 'visible' });
    await page.locator('.v2-curious__to-couple').click();
  }
  await page.locator('.v2-steps--couple').waitFor({ state: 'attached' });
  await page.waitForTimeout(50);
  const scene = await page.evaluate(sceneInPage);
  return { scene, curiousForm, hash: await page.evaluate(() => location.hash),
    writes: (await writesOf(page)) - w0, storeSame: JSON.stringify(await storeOf(page)) === JSON.stringify(store0) };
}

async function walkOnce(browser, base) {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, timezoneId: FIXED_TZ, locale: 'ko-KR' });
  await ctx.clock.setFixedTime(new Date(`${FIXED_DATE}T09:00:00+09:00`));
  const seed = { 'lumi:flagOverrides': JSON.stringify({ v2Category4: false, v2LoverTalk: false }), 'lumi:anonId': ANON, 'lumi:ageConfirmed': '1', 'lumi:selfBirth': SAMPLE.me.birth,
    'lumi:selfBirthHour': String(SAMPLE.me.hour) };
  await ctx.addInitScript(({ sd, pre }) => {
    localStorage.clear();
    for (const [k, v] of Object.entries(sd)) localStorage.setItem(k, v);
    window.__actionWrites = [];
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (String(k).startsWith(pre)) window.__actionWrites.push(String(k));
      return orig.call(this, k, v);
    };
  }, { sd: seed, pre: ACTION_PREFIX });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });

  await openStepOne(page);
  const unrolled = await page.evaluate(sceneInPage);
  const headUnrolled = await roundTrip(page, 'head');

  /* 굴린 판 — 돌아온 판이 걸음 ① 이 아니면 다시 열어 굴린다(그래야 다음 길도 같은 출발에서 잰다). */
  if (headUnrolled.scene.error || headUnrolled.scene.formVisible) await openStepOne(page, !headUnrolled.scene.targetValue);
  await page.locator('[data-couple-step="attract"] .v2-step__act').click();
  await page.locator('[data-couple-step="attract"][data-rolled="1"]').waitFor({ state: 'attached' });
  const rolled = await page.evaluate(sceneInPage);
  const headRolled = await roundTrip(page, 'head');
  if (headRolled.scene.formVisible) await openStepOne(page, !headRolled.scene.targetValue);
  const rolledAgain = await page.evaluate(sceneInPage);
  const buttonRolled = await roundTrip(page, 'button');

  /* 드러낸 판 — 걸음 ④ 까지 가서 구를 만지고(ⓒ) · 머리 뒤로 상대 칸 · 다시 걸음 ① (같은 키 복원) → 두 길. */
  if (buttonRolled.scene.formVisible) await openStepOne(page, !buttonRolled.scene.targetValue);
  for (let i = 0; i < 4; i += 1) {
    if (await page.locator('[data-couple-step="understand"]:not([hidden])').count()) break;
    await page.locator('.v2-step:not([hidden]) .v2-step__next:visible').first().click();
  }
  await page.locator('[data-couple-step="understand"]:not([hidden]) .v2-step__act:visible').click();
  await page.locator('[data-couple-step="understand"][data-reveal="done"]').waitFor({ state: 'attached' });
  await page.locator('.v2-steps--couple .v2-steps__head .v2-steps__back').click();
  await openStepOne(page, false);
  const revealed = await page.evaluate(sceneInPage);
  const headRevealed = await roundTrip(page, 'head');
  if (headRevealed.scene.formVisible) await openStepOne(page, !headRevealed.scene.targetValue);
  const revealedAgain = await page.evaluate(sceneInPage);
  const buttonRevealed = await roundTrip(page, 'button');

  /* 범위 밖 둘 — 이 손이 왕복 말고는 아무것도 안 붙잡는가. */
  /* G7 상대 보기에서 다른 곳(홈)을 거쳐 궁합 면을 다시 열면 새로 연다(HEAD 와 같음 · 잡은 자리는 놓였다). */
  if (buttonRevealed.scene.formVisible) await openStepOne(page, !buttonRevealed.scene.targetValue);
  await page.locator('[data-couple-step="attract"] .v2-couple__today-link').click();
  await page.locator('.v2-steps--curious').waitFor({ state: 'attached' });
  await page.evaluate(() => { location.hash = '#/'; });
  await page.waitForFunction(() => !document.querySelector('.v2-steps--curious'));
  await page.evaluate(() => { location.hash = '#/v2/couple'; });
  await page.locator('.v2-steps--couple').waitFor({ state: 'attached' });
  await page.waitForTimeout(50);
  const viaElsewhere = await page.evaluate(sceneInPage);
  /* G8 상대 보기에 있는 동안 날이 바뀌면 돌아와도 새로 연다(연 자리 열쇠 = 나 · 날 · 10장 §3 수명 그날). */
  /* ⚠️잡은 자리를 안 놓은 판(뮤테이션)이면 걸음 ① 이 붙어 있다 — 머리 뒤로 상대 칸에 가서 잇는다(판 전체가 터지지 않고 G7 이 운다). */
  if (!viaElsewhere.formVisible) await page.locator('.v2-steps--couple .v2-steps__head .v2-steps__back').click();
  await openStepOne(page, !viaElsewhere.targetValue);
  await page.locator('[data-couple-step="attract"] .v2-couple__today-link').click();
  await page.locator('.v2-steps--curious').waitFor({ state: 'attached' });
  await ctx.clock.setFixedTime(new Date(NEXT_TIME));
  await page.locator('.v2-steps--curious .v2-steps__head .v2-steps__back').click();
  await page.locator('.v2-steps--couple').waitFor({ state: 'attached' });
  await page.waitForTimeout(50);
  const nextDay = await page.evaluate(sceneInPage);
  const totalWrites = await writesOf(page);

  await ctx.close();
  return { viaElsewhere, nextDay, totalWrites, unrolled, headUnrolled, rolled, headRolled, rolledAgain, buttonRolled,
    revealed, headRevealed, revealedAgain, buttonRevealed, errors };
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

/** 돌아온 장면 = 나가기 전 장면(필드 전부) + 걸음 ① 이 보인다. */
function assertSame(back, before, at) {
  assert.equal(back.scene.error, undefined, `${at} 돌아온 판에 궁합 면이 없다(${back.scene.error})`);
  assert.equal(back.hash, '#/v2/couple', `${at} 돌아온 주소 ${back.hash}`);
  assert.deepEqual(back.scene.visibleSteps, ['attract'], `${at} ★돌아온 판이 걸음 ① 이 아니다 — 보이는 걸음 ${JSON.stringify(back.scene.visibleSteps)} · 상대 칸 보임 ${back.scene.formVisible} · 고르기 보임 ${back.scene.pickerVisible}(7f 「연 자리(걸음 ①)로」)`);
  for (const k of Object.keys(before)) {
    assert.deepEqual(back.scene[k], before[k], `${at} ★돌아온 장면 ${k} ≠ 나가기 전(${JSON.stringify(back.scene[k])} ↔ ${JSON.stringify(before[k])}) — 7f 「걸음 진행은 그대로」`);
  }
}

test('G0 대조군 — 정본 7f 에 「둘 다 연 자리(걸음 ①)로 돌아가고 걸음 진행은 그대로」 가 있다', () => {
  const comp = readFileSync(COMP, 'utf8');
  const at = comp.indexOf('id="7f"');
  assert.ok(at > 0, '정본에 7f 판이 없다');
  const board = comp.slice(at, comp.indexOf('id="7f2"', at));
  assert.ok(board.includes('둘 다 연 자리(걸음 ①)로 돌아가고 걸음 진행은 그대로입니다'), '7f 판 글자가 없다 — 이 잠금의 출처가 사라졌다');
  assert.ok(board.includes('궁합 걸음으로'), '7f 판에 「궁합 걸음으로」 가 없다');
});

test('G1~G4 전제 — pageerror 0 · 출발 장면이 걸음 ① · 굴린 판은 굴렸고 드러낸 판은 드러냈다', { skip: SKIP }, async (t) => {
  const runs = await walk();
  t.diagnostic(`RAW ${JSON.stringify(runs[0])}`);
  for (const [i, r] of runs.entries()) {
    const at = `회차 ${i + 1}`;
    assert.deepEqual(r.errors, [], `${at} pageerror`);
    for (const k of ['unrolled', 'rolled', 'rolledAgain', 'revealed', 'revealedAgain']) {
      assert.deepEqual(r[k].visibleSteps, ['attract'], `${at} 전제 ${k} 가 걸음 ① 이 아니다`);
      assert.equal(r[k].chip, SAMPLE.face, `${at} 전제 ${k} 면 칩 ${r[k].chip}`);
    }
    assert.equal(r.unrolled.rolled, '0', `${at} 전제 — 굴리기 전 판`);
    assert.equal(r.rolled.rolled, '1', `${at} 전제 — 굴린 판`);
    assert.equal(r.revealed.reveal, 'done', `${at} 전제 — 드러낸 판(같은 키 복원)`);
  }
});

test('G1 ★머리 뒤로 — 굴리기 전 걸음 ① 으로 돌아온다 · 장면 그대로', { skip: SKIP }, async () => {
  const runs = await walk();
  for (const [i, r] of runs.entries()) assertSame(r.headUnrolled, r.unrolled, `회차 ${i + 1} 머리 뒤로(굴리기 전)`);
});

test('G2 ★머리 뒤로 — 굴린 걸음 ① 으로 돌아온다 · 멈춘 눈 · 면 칩 · 질문 · 레일 · 칸 값 그대로', { skip: SKIP }, async () => {
  const runs = await walk();
  for (const [i, r] of runs.entries()) assertSame(r.headRolled, r.rolled, `회차 ${i + 1} 머리 뒤로(굴린 뒤)`);
});

test('G3 ★「궁합 걸음으로」 — 굴린 걸음 ① 으로 돌아온다 · 장면 그대로', { skip: SKIP }, async () => {
  const runs = await walk();
  for (const [i, r] of runs.entries()) assertSame(r.buttonRolled, r.rolledAgain, `회차 ${i + 1} 궁합 걸음으로(굴린 뒤)`);
});

test('G4 ★드러낸 판 — 두 길 다 왕복 뒤 걸음 ① · 걸음 ④ ⓒ 그대로', { skip: SKIP }, async () => {
  const runs = await walk();
  for (const [i, r] of runs.entries()) {
    assertSame(r.headRevealed, r.revealed, `회차 ${i + 1} 머리 뒤로(드러낸 판)`);
    assertSame(r.buttonRevealed, r.revealedAgain, `회차 ${i + 1} 궁합 걸음으로(드러낸 판)`);
  }
});

test('G5 ★왕복은 저장하지 않는다 — `lumi:action:` 쓰기 0 · 저장소 바이트 동일', { skip: SKIP }, async () => {
  const runs = await walk();
  for (const [i, r] of runs.entries()) {
    for (const k of ['headUnrolled', 'headRolled', 'buttonRolled', 'headRevealed', 'buttonRevealed']) {
      assert.ok(r[k].writes >= 0, `회차 ${i + 1} ${k} 세는 자가 안 돈다(${r[k].writes})`);
      /* 대조군 — 같은 판에서 열기·굴리기·드러내기가 액션 키를 쓴다(≥ 1) · 세는 자가 죽어 있으면 여기서 운다. */
      assert.ok(r.totalWrites >= 1, `회차 ${i + 1} 대조군 — 판 전체 액션 키 쓰기 ${r.totalWrites}(0 이 공허하다)`);
      assert.equal(r[k].writes, 0, `회차 ${i + 1} ${k} 왕복 동안 액션 키 쓰기 ${r[k].writes}`);
      assert.equal(r[k].storeSame, true, `회차 ${i + 1} ${k} 왕복이 저장소를 바꿨다`);
    }
  }
});

test('G7 범위 — 상대 보기에서 다른 곳을 거쳐 오면 새로 연다(잡은 자리는 놓였다 · HEAD 와 같음)', { skip: SKIP }, async () => {
  const runs = await walk();
  for (const [i, r] of runs.entries()) {
    assert.equal(r.viaElsewhere.formVisible, true, `회차 ${i + 1} 홈을 거쳐 왔는데 상대 칸이 아니다 — 잡은 자리를 안 놓았다`);
    assert.deepEqual(r.viaElsewhere.visibleSteps, [], `회차 ${i + 1} 홈을 거쳐 왔는데 걸음이 보인다`);
    assert.equal(r.viaElsewhere.targetValue, '', `회차 ${i + 1} 홈을 거쳐 왔는데 상대 칸 값이 남았다`);
  }
});

test('G8 범위 — 상대 보기에 있는 동안 날이 바뀌면 돌아와도 새로 연다(열쇠 = 나 · 날)', { skip: SKIP }, async () => {
  const runs = await walk();
  for (const [i, r] of runs.entries()) {
    assert.equal(r.nextDay.formVisible, true, `회차 ${i + 1} 날이 바뀌었는데 어제 연 자리를 붙였다`);
    assert.deepEqual(r.nextDay.visibleSteps, [], `회차 ${i + 1} 날이 바뀌었는데 걸음이 보인다`);
  }
});

/**
 * G9 — 상대 보기에 있는 동안 내 생일이 바뀌면(다른 탭처럼 `lumi:selfBirth` 를 바꾼다) 머리 「‹」 로 돌아와도
 * **옛 나로 계산한 잡은 면을 붙이지 않고 새로 연다**(열쇠 = 나 · 날 · `sceneKeyOf(person, when)` — 뮤테이션 Q4 `sceneKeyOf({},when)` 가 놓친 자리).
 * 걸음 ① 에서 링크 → 상대 보기 → 저장소의 내 생일을 바꿈 → 머리 뒤로. 표본 1회(결정론 · 시계 고정 · G6 의 3 회 동일과 별개).
 */
const OTHER_SELF = '1991-01-01';
async function g9Once(browser, base) {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, timezoneId: FIXED_TZ, locale: 'ko-KR' });
  await ctx.clock.setFixedTime(new Date(`${FIXED_DATE}T09:00:00+09:00`));
  const seed = { 'lumi:flagOverrides': JSON.stringify({ v2Category4: false, v2LoverTalk: false }), 'lumi:anonId': ANON, 'lumi:ageConfirmed': '1', 'lumi:selfBirth': SAMPLE.me.birth,
    'lumi:selfBirthHour': String(SAMPLE.me.hour) };
  await ctx.addInitScript(({ sd }) => {
    localStorage.clear();
    for (const [k, v] of Object.entries(sd)) localStorage.setItem(k, v);
  }, { sd: seed });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
  await openStepOne(page);
  const before = await page.evaluate(sceneInPage);
  await page.locator('[data-couple-step="attract"] .v2-couple__today-link').click();
  await page.locator('.v2-steps--curious').waitFor({ state: 'attached' });
  await page.evaluate((b) => localStorage.setItem('lumi:selfBirth', b), OTHER_SELF);
  const selfNow = await page.evaluate(() => localStorage.getItem('lumi:selfBirth'));
  await page.locator('.v2-steps--curious .v2-steps__head .v2-steps__back').click();
  await page.locator('.v2-steps--couple').waitFor({ state: 'attached' });
  await page.waitForTimeout(50);
  const back = await page.evaluate(sceneInPage);
  await ctx.close();
  return { before, selfNow, back, errors };
}

test('G9 범위 — 상대 보기에 있는 동안 내 생일이 바뀌면 돌아와도 새로 연다(옛 나의 면을 붙이지 않는다)', { skip: SKIP }, async (t) => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  let r;
  try { r = await g9Once(browser, base); } finally { await browser.close(); server.close(); }
  t.diagnostic(`RAW ${JSON.stringify({ selfNow: r.selfNow, errors: r.errors, before: { vis: r.before.visibleSteps, me: r.before.todayCards[0] }, back: { form: r.back.formVisible, vis: r.back.visibleSteps, me: r.back.todayCards[0] ?? null } })}`);
  assert.deepEqual(r.errors, [], 'pageerror');
  /* 대조군 — 출발은 걸음 ① 이고 저장소의 내 생일은 정말 바뀌었다(안 바뀌었으면 이 단언이 공허하다). */
  assert.deepEqual(r.before.visibleSteps, ['attract'], '전제 — 출발이 걸음 ① 이 아니다');
  assert.equal(r.selfNow, OTHER_SELF, '전제 — 내 생일이 안 바뀌었다');
  assert.equal(r.back.error, undefined, `돌아온 판에 궁합 면이 없다(${r.back.error})`);
  assert.equal(r.back.formVisible, true, '★내 생일이 바뀌었는데 옛 나의 잡은 면을 붙였다 — 상대 칸(새로 연 면)이 아니다');
  assert.deepEqual(r.back.visibleSteps, [], '★내 생일이 바뀌었는데 걸음이 보인다(옛 나로 계산한 장면)');
  assert.deepEqual(r.back.todayCards, [], '★옛 나의 오늘 카드가 남았다');
});

test('G6 ★원자료 3 회 동일(시계 · anonId · 생일 · 표본 고정)', { skip: SKIP }, async () => {
  const runs = await walk();
  assert.equal(runs.length, RUNS);
  for (let i = 1; i < runs.length; i += 1) assert.deepEqual(runs[i], runs[0], `회차 ${i + 1} 원자료 ≠ 회차 1`);
});
