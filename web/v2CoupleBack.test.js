import { afterCoupleCopy } from '../tools/measure/0451-couple-copy-expectations.mjs';
/**
 * 궁합 · 상대 보기 **걸음 흐름** 잠금 — ★판정 `0311 §5` 5 · §3 4-4 · 새 1 · 새 2 · 컴프 `7e`·`7f`.
 *
 *   K1 궁합 — 상대를 받은 뒤(관계 고르기 · 걸음)에는 **입력 칸이 안 보인다**(새 1 · 보드 `24ea57f` 꼴).
 *   K2 궁합 — 「오늘 고정」 글자 0(새 2) · 고른 면 칩은 **머리 안**(7e ④ 「오른쪽에 고른 렌즈 칩」).
 *   K3 궁합 — 뒤로 가는 손 = **누를 수 있는 단추**(4-4) · 걸음 → 상대 칸(입력 보존 · 칩 0 · 걸음 0) → 문(#/v2) ·
 *      다시 「다음」을 눌러도 고르는 자리 칩이 **쌓이지 않는다**(셋 + 안 고른 길 하나).
 *   Q1 상대 보기 — 결과가 서면 입력 칸 안 보임 · 「궁합 걸음으로」 = **단추**(7f 테두리 버튼 글자) → 궁합 면.
 *   Q2 상대 보기 — 머리 뒤로 = 단추 → 궁합 면(7f 「둘 다 연 자리로」).
 *
 * ★대조군: 「오늘 고정」·「궁합 걸음으로」 글자는 **컴프 파일**(7e · 7f 블록)에서 뜬다 — ⛔i18n 을 i18n 으로 확인하지 않는다.
 *   돌아갈 주소는 **문의 표**(`DOORS`)에서 뜬다.
 * ⚠️★**이 자가 안 보는 것**: 옷(→ `web/v2CoupleDress.test.js`) · 7e ④ 의 「나의 오늘 / {상대}의 오늘」 두 카드 ·
 *   도구(굴리기) · 「상대의 오늘 보기 ›」 입구(이 회차에 안 지었다 — 보고) · 걸음 ②~④ 의 값(→ `v2CoupleSteps`) · vi.
 * ⚠️무겁다(브라우저). playwright 가 없으면 **건너뛴다**. 서버는 `listen(0)` + error→reject(`232450c`).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { DOORS, DOOR_HASH } from './screens/v2-door.js';
/* 0394 SS — 상대 칸 선택 칸(부르는 이름 · 태어난 시)이 접힌 두 행으로 선다(판 RC29-S 20a ⓐ) · 행을 눌러 편 뒤 채운다. */
const OPEN_FOLD = () => { for (const r of [...document.querySelectorAll('[data-act="optRow"]')]) r.click(); if (document.activeElement) document.activeElement.blur(); };   // 편 칸이 가져간 포커스를 놓는다(앞 판 = 처음 포커스 0)

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

/** ★컴프 블록 — 파일에서 뜬다(`id` 머리부터 다음 `id` 머리 앞까지). */
function compBlock(id, nextId) {
  const src = readFileSync(join(ROOT, '_comp-import', 'live-Lumi-v2.dc.html'), 'utf8');
  const a = src.indexOf(`<div id="${id}"`);
  const b = src.indexOf(`<div id="${nextId}"`);
  assert.ok(a > 0 && b > a, `★컴프에 ${id}·${nextId} 가 없다`);
  return src.slice(a, b);
}
const FIXED = (() => {
  const m = compBlock('7e', '7f').match(/>(오늘 고정)</);
  assert.ok(m, '★컴프 7e 에 「오늘 고정」 노드가 없다 — 대조군이 비었다');
  return m[1];
})();
const TO_COUPLE = (() => {
  const all = [...compBlock('7f', '7f2').matchAll(/<button[^>]*>([^<]*)<\/button>/g)].map((m) => m[1]);
  assert.equal(all.length, 1, `★컴프 7f 버튼 ${all.length}`);
  return afterCoupleCopy('v2steps.curiousBack', all[0]);   // 컴프 글자 → 확정 문구(0451 W2)
})();
const COUPLE_HASH = DOORS.find((d) => d.id === 'couple').hash;

const SELF = Object.freeze({ birth: '1990-05-17', hour: 10, when: '2026-01-02' });
const TARGET = Object.freeze({ birth: '1985-12-24', name: '지원' });

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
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

async function onboard(page, base) {
  await page.clock.setFixedTime(new Date(`${SELF.when}T09:00:00`));
  await page.goto(`${base}/public/index.html#/`, { waitUntil: 'domcontentloaded' });
  await page.locator('#onb-birth').waitFor({ state: 'visible', timeout: 20000 });
  await page.locator('#onb-birth').click();
  await page.locator('#onb-birth').type(SELF.birth.replace(/-/g, ''), { delay: 10 });
  await page.locator('[data-act="optRow"][data-row="hour"]').click();   // 0394 SS — 접힌 「태어난 시 (선택)」 행을 편다(판 RC29-S 20b)
  await page.locator('#onb-hour').selectOption(String(SELF.hour));
  await page.locator('[data-act="start"]').click();
  await page.getByRole('button', { name: '다음', exact: true }).click(); // 0451③ 환영 안내는 눌러야 넘어간다
  await page.waitForTimeout(400);
}

const vis = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => !!e.offsetParent).length, sel);

async function walkCouple(browser, base) {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, locale: 'ko-KR' });
  await ctx.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false, v2LoverTalk: false, ageOneTap: false })); } catch { /* 저장 불가 시험 */ } }); // 첫 소개 3장은 introCards.test.js 가 본다
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  try {
    await onboard(page, base);
    await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
    await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
    await page.evaluate(OPEN_FOLD);
    await page.locator('#v2c-target').click();
    await page.locator('#v2c-target').type(TARGET.birth.replace(/-/g, ''), { delay: 5 });
    await page.locator('#v2c-target-name').fill(TARGET.name);
    await page.locator('.v2-skeleton__go').click();
    await page.locator('.v2-steps__face').first().waitFor({ state: 'visible', timeout: 20000 });
    const atPicker = { form: await vis(page, '.v2-steps--couple .v2-skeleton__target') };
    await page.locator('.v2-steps__face[data-face="lover"]').click();
    await page.locator('.v2-steps__picker .v2-steps__face-start').click();   // 7e ③ — 줄은 고르기만 · 걸음 시작이 선다(0334 B3)
    await page.locator('.v2-step--1').waitFor({ state: 'visible', timeout: 20000 });
    const atStep1 = await page.evaluate(() => {
      const root = document.querySelector('.v2-steps--couple');
      const chip = root.querySelector('.v2-step__face-chip');
      const back = root.querySelector('.v2-steps__head .v2-steps__back');
      return {
        form: !!root.querySelector('.v2-skeleton__target')?.offsetParent,
        text: root.innerText,
        chipInHead: !!chip && !!chip.closest('.v2-steps__head'),
        chipCount: root.querySelectorAll('.v2-step__face-chip').length,
        backTag: back ? back.tagName : null,
      };
    });
    /* The browser's own Back does what the head button does: from a step to the form, still on this route. */
    await page.goBack();
    await page.waitForTimeout(200);
    const browserBack = await page.evaluate(() => ({
      hash: location.hash,
      form: !!document.querySelector('.v2-steps--couple .v2-skeleton__target')?.offsetParent,
      kept: document.querySelector('#v2c-target')?.value,
      steps: document.querySelectorAll('.v2-steps--couple [data-couple-step]').length,
    }));
    if (browserBack.hash !== COUPLE_HASH || !browserBack.form) return { atPicker, atStep1, browserBack };
    await page.locator('.v2-skeleton__go').click();
    await page.locator('.v2-steps__face[data-face="lover"]').click();
    await page.locator('.v2-steps__picker .v2-steps__face-start').click();
    await page.locator('.v2-step--1').waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('.v2-steps--couple .v2-steps__back').click();
    const back1 = await page.evaluate(() => {
      const root = document.querySelector('.v2-steps--couple');
      return {
        form: !!root.querySelector('.v2-skeleton__target')?.offsetParent,
        kept: root.querySelector('#v2c-target').value,
        chips: root.querySelectorAll('.v2-step__face-chip').length,
        steps: root.querySelectorAll('[data-couple-step]').length,
        picker: !!root.querySelector('.v2-steps__picker')?.offsetParent,
      };
    });
    await page.locator('.v2-skeleton__go').click();
    await page.locator('.v2-steps__face').first().waitFor({ state: 'visible', timeout: 20000 });
    const again = {
      faces: await page.locator('.v2-steps__face').count(),
      skips: await page.locator('[data-face="none"]').count(),   // ★0366 OF — 뜻으로 집는다(건너뛰기 단추 · data-face=none). 클래스는 방 입구 링크(roomEntryEl)와 공유한다
    };
    await page.locator('.v2-steps--couple .v2-steps__back').click();
    await page.locator('.v2-steps--couple .v2-steps__back').click();
    await page.waitForTimeout(200);
    const back2 = await page.evaluate(() => location.hash);
    return { atPicker, atStep1, browserBack, back1, again, back2 };
  } finally {
    await ctx.close();
  }
}

async function walkCurious(browser, base) {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, locale: 'ko-KR' });
  await ctx.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false, v2LoverTalk: false, ageOneTap: false })); } catch { /* 저장 불가 시험 */ } }); // 첫 소개 3장은 introCards.test.js 가 본다
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  try {
    await onboard(page, base);
    const open = async () => {
      await page.goto(`${base}/public/index.html#/v2/curious`, { waitUntil: 'domcontentloaded' });
      await page.locator('#v2cur-target').waitFor({ state: 'visible', timeout: 20000 });
    };
    await open();
    const headBack = await page.evaluate(() => {
      const b = document.querySelector('.v2-steps--curious .v2-steps__head .v2-steps__back');
      return b ? b.tagName : null;
    });
    await page.locator('#v2cur-target').click();
    await page.locator('#v2cur-target').type(TARGET.birth.replace(/-/g, ''), { delay: 5 });
    await page.locator('#v2cur-target-name').fill(TARGET.name);
    await page.locator('.v2-skeleton__go').click();
    await page.locator('.v2-step--1').waitFor({ state: 'visible', timeout: 20000 });
    const result = await page.evaluate(() => {
      const root = document.querySelector('.v2-steps--curious');
      const to = root.querySelector('.v2-curious__to-couple');
      return {
        form: !!root.querySelector('.v2-skeleton__target')?.offsetParent,
        toTag: to ? to.tagName : null,
        toText: to ? to.textContent : null,
        toVisible: !!to?.offsetParent,
      };
    });
    await page.locator('.v2-curious__to-couple').click();
    await page.waitForTimeout(200);
    const toHash = await page.evaluate(() => location.hash);
    await open();
    await page.locator('.v2-steps--curious .v2-steps__back').click();
    await page.waitForTimeout(200);
    const backHash = await page.evaluate(() => location.hash);
    return { headBack, result, toHash, backHash };
  } finally {
    await ctx.close();
  }
}

let walked = null;
function walkAll() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      return { couple: await walkCouple(browser, base), curious: await walkCurious(browser, base) };
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return walked;
}

const OPTS = { skip: SKIP, timeout: 240000 };

test('K0 ★대조군 — 컴프 7e 「오늘 고정」 · 7f 버튼 글자 · 궁합 문 주소가 뜬다', () => {
  assert.equal(FIXED, '오늘 고정'.normalize());
  assert.ok(TO_COUPLE.length > 0);
  assert.ok(COUPLE_HASH.startsWith('#/v2/'), `★궁합 문 주소 ${COUPLE_HASH}`);
});

test('K1 ★★궁합 — 관계 고르기 · 걸음 ① 에서 상대 입력 칸이 안 보인다(새 1)', OPTS, async () => {
  const { couple } = await walkAll();
  assert.equal(couple.atPicker.form, 0, '★관계 고르기 화면에 상대 칸이 같이 서 있다');
  assert.equal(couple.atStep1.form, false, '★걸음 ① 에 상대 칸이 같이 서 있다');
});

test('K2 ★★궁합 — 「오늘 고정」 0 · 고른 면 칩은 머리 안 하나(7e ④)', OPTS, async () => {
  const { couple } = await walkAll();
  assert.equal(couple.atStep1.text.includes(FIXED), false, `★화면에 「${FIXED}」가 남았다`);
  assert.equal(couple.atStep1.chipCount, 1, `★면 칩 ${couple.atStep1.chipCount}`);
  assert.equal(couple.atStep1.chipInHead, true, '★면 칩이 머리 밖(걸음 카드 안)에 있다');
});

test('K3 ★★궁합 — 뒤로 = 단추 · 걸음 → 상대 칸(입력 보존) → 문 · 다시 「다음」 해도 칩이 안 쌓인다', OPTS, async () => {
  const { couple } = await walkAll();
  assert.equal(couple.atStep1.backTag, 'BUTTON', `★뒤로 가는 손이 단추가 아니다(${couple.atStep1.backTag})`);
  assert.deepEqual({ form: couple.back1.form, picker: couple.back1.picker, chips: couple.back1.chips, steps: couple.back1.steps },
    { form: true, picker: false, chips: 0, steps: 0 }, '★첫 뒤로가 상대 칸으로 안 돌아간다');
  /* 0401 Q1-204 — 칸이 친 숫자에 점을 넣는다(온보딩과 같은 손 · formatBirthDigits) ⇒ 보존된 칸 글자 = 점 든 꼴(앞 판 = 친 숫자 그대로). 단언은 여전히 정확한 값 하나. */
  assert.equal(couple.back1.kept, TARGET.birth.replace(/-/g, '.'), '★돌아온 칸의 입력이 지워졌다');
  assert.deepEqual(couple.again, { faces: 3, skips: 1 }, '★다시 「다음」을 누르자 고르는 자리가 쌓였다');
  assert.equal(couple.back2, DOOR_HASH, `★칸에서 뒤로가 문으로 안 간다(${couple.back2})`);
});

test('K4 browser Back from a couple step returns to the form with the input kept', OPTS, async () => {
  const { couple } = await walkAll();
  assert.deepEqual(couple.browserBack,
    { hash: COUPLE_HASH, form: true, kept: TARGET.birth.replace(/-/g, '.'), steps: 0 });
});

test('K5 friend chat: browser Back brings the head and birth form back, and the chat back button keeps keyboard focus', OPTS, async () => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, locale: 'ko-KR', reducedMotion: 'reduce', serviceWorkers: 'block' });
    await ctx.addInitScript(() => {
      for (const [k, v] of Object.entries({ introSeen: '1', ageConfirmed: '1', lang: 'ko', selfBirth: '1990-05-17' })) localStorage.setItem('lumi:' + k, v);
      localStorage.setItem('lumi:flagOverrides', JSON.stringify({ v2FriendTalk: true, v2Category4: true, v2EntryScreens: true }));
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    await page.goto(`${base}/public/index.html#/couple`);
    const head = '.v2-steps--couple .v2-steps__head .v2-steps__back';
    const chatBack = '.v2-friend-talk__bar .v2-steps__back';
    await page.click('.entry-couple__choice[data-face="friend"]');
    await page.fill('.v2-skeleton__target-input', '19950321');
    await page.click('.v2-skeleton__go');
    await page.waitForSelector(chatBack);
    assert.equal(await vis(page, head), 0);
    await page.goBack();
    await page.waitForSelector(chatBack, { state: 'detached' });
    assert.equal(await vis(page, head), 1, 'head row after browser Back');
    assert.equal(await vis(page, '.v2-steps--couple .v2-skeleton__target'), 1, 'birth form after browser Back');
    await page.click('.v2-skeleton__go');
    await page.waitForSelector(chatBack);
    await page.focus(chatBack);
    await page.keyboard.press('Enter');
    await page.waitForSelector(chatBack, { state: 'detached' });
    assert.equal(await page.evaluate((s) => document.activeElement?.matches(s), head), true, 'focus after the chat back button');
    await ctx.close();
  } finally {
    await browser.close();
    server.close();
  }
});

test('Q1 ★★상대 보기 — 결과에서 입력 칸 안 보임 · 「궁합 걸음으로」 = 단추(7f 글자) → 궁합 면', OPTS, async () => {
  const { curious } = await walkAll();
  assert.equal(curious.result.form, false, '★결과 화면에 입력 칸이 같이 서 있다');
  assert.equal(curious.result.toTag, 'BUTTON', `★「궁합 걸음으로」가 단추가 아니다(${curious.result.toTag})`);
  assert.equal(curious.result.toText, TO_COUPLE, '★돌아가는 단추 글자가 7f 와 다르다');
  assert.equal(curious.result.toVisible, true);
  assert.equal(curious.toHash, COUPLE_HASH, `★「궁합 걸음으로」가 궁합 면으로 안 간다(${curious.toHash})`);
});

test('Q2 ★상대 보기 — 머리 뒤로 = 단추 → 궁합 면(7f)', OPTS, async () => {
  const { curious } = await walkAll();
  assert.equal(curious.headBack, 'BUTTON', `★머리 뒤로가 단추가 아니다(${curious.headBack})`);
  assert.equal(curious.backHash, COUPLE_HASH, `★머리 뒤로가 궁합 면으로 안 간다(${curious.backHash})`);
});
