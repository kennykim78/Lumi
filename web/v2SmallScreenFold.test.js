/**
 * 작은 화면 첫 화면 안 「다음」 · 「시작하기」 잠금 — ★판정 `0394 §2-1 · §2-3 · §3-3 SS` · 판 RC29-S `20a`(ⓐ collapsible) · `20b`.
 *
 *   F1 ★20a 접힘 — `#/v2/couple` 상대 칸: 부르는 이름 · 태어난 시가 **접힌 두 행**(한 카드 · aria-expanded=false) ·
 *      행 글자 = 기존 키 onboarding.nameRow / onboarding.hourRow + common.optional(새 글자 0) · 칸(이름 칸 · 시 고르기)은 숨음 ·
 *      행을 누르면 그 행 자리에 칸이 펴지고 포커스 · 다른 행은 접힌 채.
 *   F2 ★19i-2 · ⓐ(MU-SS2) — 양력 생일을 다 쳐도 두 행은 **접힌 채** · 두 사람 방 손잡이(플래그 켜짐)는 그대로 선다.
 *   F3 ★패널(MU-SS1) — 유효한 생일 8 자리가 되면 달력 패널이 접힌다(판 20a 생일 입력 뒤 = 「달력으로 고르기」 한 줄).
 *   F4 ★20a 수 — 360×800 · 390×844 · 430×932 양력 생일 뒤 「다음」 아래 끝 ≤ 첫 화면(창 − 탭바) · N=3 원자료 동일 ·
 *      ★판 렌더 값 B(678.98 · `.sp` display:none) ± 2(0395 §2-1 갈음) · D-20a(360×800 음력 + 윤달 줄) = B_L(803.98) ± 2 ·
 *      첫 화면 밖은 이름 붙은 차이 D-20a 「판 값 B_L 과 같음 · 첫 화면 밖 = 61.7」로 찍는다(게이트 아님).
 *   F5 ★20b — 온보딩 360×640 · 390×844 · 430×932 음력 + 윤달 「몰라요」: 「시작하기」 아래 끝 = 판 619 · 823 · 911(± 2) ·
 *      묶음 = 하단 고정(position fixed) · 판 값(여백 12/24/20 · 사이 14 · 위 hairline 1) · 접힌 「부르는 이름 (선택)」(MU-SS4) ·
 *      키보드 틀 대리(360×640 · 생일 칸 아래 끝 < 380) · N=3 원자료 동일.
 *
 * ⚠️★이 자가 안 보는 것:
 *   · 판 20a 의 717 · 761 · 849 는 **판 틀의 최소 높이 + 받침(.sp flex:1)** 이 만든 값이다(첫 화면 끝 − 27). 받침 · 최소 높이는
 *     0364 §17-4 ⑤ 가 「측정 판 산물 · 코드에 옮기지 않는다」로 막았고 0394 §2-1 ⓓ 가 걸음 ①~④ 「다음」 무늬를 못 바꾸게 했다 ⇒
 *     코드는 받침 없이 내용 높이대로 선다. ⇒ 기준을 판 렌더 값 B(받침 항목째 뺌)로 갈음했다(0395 §2-1 · 0396 §0) · B 는 이 시험이
 *     판을 열어 재지 않고 상수로 든다(자 = `_workspace/0394/SS/m-board.mjs` · 판이 바뀌면 그 자를 다시 돌려 고친다).
 *   · 실기기 키보드(헤드리스 0) — 360×640 의 생일 칸 아래 끝이 판의 키보드 위 선(380) 위인지만 본다.
 *     안드로이드 크롬처럼 키보드가 창을 줄이는 기기에서 고정 묶음이 키보드 위로 뜨는지는 안 본다.
 *   · 행을 편 뒤의 간격 판 값(판이 펼친 틀을 안 그렸다) · VN(달력 피커 0) · 다크 · 방 안 상대 칸.
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const J = (x) => JSON.stringify(x);
const TOL = 2;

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

const ko = JSON.parse(await readFile(join(ROOT, 'i18n/ko.json'), 'utf8'));
const key = (k) => k.split('.').reduce((o, p) => (o == null ? undefined : o[p]), ko);
const ROW_NAME = `${key('onboarding.nameRow')} ${key('common.optional')}`;
const ROW_HOUR = `${key('onboarding.hourRow')} ${key('common.optional')}`;

const SELF = { 'lumi:anonId': 'anon_fixed_0394ss', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-01-01', 'lumi:selfBirthHour': '9', 'lumi:flagOverrides': J({ v2CoupleDoor: true }) };
const FRESH = { 'lumi:anonId': 'anon_fixed_0394ss' };

/** 판 값(RC29-S · 판 틀 위 끝 기준). 20b = 판 머리 수(창 − 21).
 *  20a = ★판 렌더 값 B · B_L(판정 0395 §2-1 갈음 · 0396 §0 정정) — 같은 chromium 에서 판을 `.sp{display:none}`(받침 항목째 뺌)으로
 *  열어 잰 「다음」 아래 끝. 자 = `_workspace/0394/SS/m-board.mjs`(lib.mjs measureBoardFrames) N=3 원자료 동일 · 세 크기 B 같음(흐름 값).
 *  옛 판 머리 수 717 · 761 · 849 · 820 은 받침(.sp flex:1) 산물이라 기준에서 뺐다. */
/* 0451③ 설명체 — 이름 붙은 차이(실측 12/02 · 360×800 · 초대 안내 openHint 를 「다음」 아래로 옮긴 뒤 남는 것 = 설명체 intro 문단이 판보다 길어진 만큼).
 *  판 값 B·B_L 은 그대로 두고, 비교 때만 이 차이를 더한다(차이 0 이면 옛 판정 그대로). 첫 화면 안 단언(btnBottom ≤ 첫 화면)은 그대로다. */
export const COPY_DELTA = Object.freeze({ a: 8.91, D20a: 44.91 });
export const BOARD = Object.freeze({
  a: Object.freeze({ '360x800': 678.98, '390x844': 678.98, '430x932': 678.98, D20a: 803.98 }),
  b: Object.freeze({ '360x640': 619, '390x844': 823, '430x932': 911 }),
  dock: Object.freeze({ position: 'fixed', padding: '12px 24px 20px', gap: '14px', borderTopWidth: '1px' }),
  /* 판 최악 판의 생일 = 음력 1995.08.15(그해 8월에 윤달 · 유효한 날). ⚠️F0 M10 의 2023.02.10 은 만 나이 하한에 걸려 오류 줄이 같이 선 판이다. */
  leapBirth: '1995.08.15',
  keyboardTop: 380,
});

async function open(browser, base, { w, h, seed, hash }) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: w, height: h } }));
  await fixClock(ctx);
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem('__seeded')) return;
    localStorage.clear();
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false, ageOneTap: false }));
    sessionStorage.setItem('__seeded', '1');
  }, seed);
  await ctx.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); } catch { /* 저장 불가 시험 */ } }); // 첫 소개 3장은 introCards.test.js 가 본다
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  // 0449 §5-6: 동시 3 에서도 goto 시한 초과 — page.goto 만 30초(단언 시한 그대로)
  await page.goto(`${base}/public/index.html${hash}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  return { ctx, page, errors };
}

/** 첫 화면 대기. 시한을 넘기면 부팅 상태를 실패 글에 붙인다(12/18 전수에서 한 번 넘겼고 단독은 통과 — 원인 미확인). */
async function appears(page, errors, sel, state) {
  try {
    await page.locator(sel).waitFor({ state, timeout: 20000 });
  } catch (error) {
    const seen = await page.evaluate(() => ({
      ready: document.readyState, hash: location.hash, loaded: performance.getEntriesByType('resource').length,
      app: (document.querySelector('#app')?.innerText || '').slice(0, 120),
    })).catch((e) => String(e.message));
    // 새 Error 로 던진다 — 고친 message 는 이미 만들어진 stack 에 안 찍힌다.
    throw new Error(`${error.message}\nboot state: ${JSON.stringify({ seen, errors })}`, { cause: error });
  }
}

/** 페이지 안 — 접힘 상태 · 「다음」/「시작하기」 아래 끝 · 탭바 · 패널. 바깥 변수 0. */
function snapInPage(btnSel) {
  const r = (x) => Math.round(x * 100) / 100;
  const vis = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const fold = document.querySelector('[data-role="optFold"]');
  const rows = fold ? [...fold.querySelectorAll('[data-act="optRow"]')] : [];
  const btn = document.querySelector(btnSel);
  const tab = document.querySelector('nav.tabbar');
  const panel = document.querySelector('.birth-picker__panel');
  const leap = document.querySelector('.birth-picker__leap');
  const dock = document.querySelector('[data-role="dock"]');
  const dcs = dock ? getComputedStyle(dock) : null;
  return {
    innerH: innerHeight, scrollY,
    tabTop: vis(tab) ? r(tab.getBoundingClientRect().top) : null,
    btnBottom: btn ? r(btn.getBoundingClientRect().bottom) : null,
    rows: rows.map((b) => ({ row: b.getAttribute('data-row'), text: b.textContent.replace('›', '').trim(), expanded: b.getAttribute('aria-expanded'), visible: vis(b) })),
    rowCards: fold ? fold.querySelectorAll(':scope > .settings-card').length : 0,
    nameVisible: vis(document.querySelector('.v2-skeleton__name-input, #onb-name')),
    hourVisible: vis(document.querySelector('.v2-couple__hour-select, #onb-hour')),
    panelHidden: panel ? panel.hidden : null,
    leapShown: !!leap && !leap.hidden && leap.childNodes.length > 0,
    entryVisible: vis(document.querySelector('[data-role="roomEntry"]')),
    dock: dcs ? { position: dcs.position, padding: dcs.padding, gap: dcs.rowGap, borderTopWidth: dcs.borderTopWidth } : null,
    birthBottom: (() => { const b = document.querySelector('#onb-birth'); return b ? r(b.getBoundingClientRect().bottom) : null; })(),
  };
}

/** 안정 신호(고정 대기 대체) — 웹폰트가 다 올라온 뒤(`document.fonts.ready`) 측정 대상 · 탭바 · 접힘 묶음 · 생일 칸의 getBoundingClientRect 가
 *  연속 3 프레임 같을 때까지 기다린다. ⚠️폰트 로딩 중에 4px(676.69→680.69) 레이아웃 이동이 한 번 일어나고(탐침 `_workspace/0433/Fold/probe-*.json`),
 *  그 이동은 부하에서 40~240ms 늦게 온다 ⇒ 「프레임 3개 같음」만으론 이동 전 평평한 구간에서 통과하므로 fonts.ready 가 먼저다.
 *  15000ms 는 못 가라앉을 때 던지는 상한일 뿐(성공 경로 대기 아님). */
async function settle(page, btnSel) {
  await page.evaluate((sel) => new Promise((resolve, reject) => {
    const give = setTimeout(() => reject(new Error(`settle 상한 초과 ${sel}`)), 15000);
    const shot = () => JSON.stringify([sel, 'nav.tabbar', '[data-role="optFold"]', '#onb-birth, #v2c-target'].map((q) => {
      const el = document.querySelector(q);
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return [b.top, b.bottom, b.left, b.right];
    }));
    document.fonts.ready.then(() => {
      let prev = null; let same = 0;
      const tick = () => {
        const now = shot();
        same = now === prev ? same + 1 : 0;
        prev = now;
        if (same >= 3) { clearTimeout(give); resolve(); } else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }), btnSel);
}

async function typeBirth(page, sel, text, btnSel) {
  await page.click(sel);
  await page.locator(sel).pressSequentially(text, { delay: 10 });
  await settle(page, btnSel);
}

test('BOARD — 판 값 표는 판 글자에서 온다(머리 수 · 판이 바뀌면 같이 운다)', async () => {
  const src = await readFile(join(ROOT, '_comp-import/incoming/RC29-S-small-screen.dc.html'), 'utf8');
  /* 판 틀의 첫 화면 선(data-fold) — 20a 744 · 788 · 876 · 20b 640 · 844 · 932 · 키보드 380. 판 머리 수 = 선 − 27(20a) · 선 − 21(20b). */
  for (const [vp, fold] of [['0-360', 744], ['0-390', 788], ['0-430', 876], ['A-360-L', 744], ['O-360', 640], ['O-390', 844], ['O-430', 932], ['O-360-K', 380]]) {
    assert.ok(src.includes(`data-vp="${vp}" data-fold="${fold}"`), `판 틀 ${vp} 선 ${fold}`);
  }
  assert.ok(src.includes('.ft{position:absolute;left:0;right:0;bottom:0;padding:12px 24px 20px;background:var(--color-bg);border-top:1px solid var(--color-border);display:flex;flex-direction:column;gap:14px;'), '판 20b .ft 값');
  assert.ok(src.includes('<span class="rl">부르는 이름 <span class="fa">(선택)</span></span>'), '판 20b 「부르는 이름 (선택)」(r1)');
  assert.equal(`${key('onboarding.nameRow')} ${key('common.optional')}`, '부르는 이름 (선택)', '기존 키 둘 = 판 글자(새 글자 0)');
  assert.equal(`${key('onboarding.hourRow')} ${key('common.optional')}`, '태어난 시 (선택)', '기존 키 둘 = 판 글자(새 글자 0)');
});

test('F1~F5 ★20a 접힘 · 19i-2 · 패널 · 첫 화면 안 / 20b 하단 고정 · N=3', { skip: SKIP }, async (t) => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const raw = [];
  try {
    for (let round = 0; round < 3; round += 1) {
      const one = { a: {}, b: {}, f1: null };
      /* F1 · F2 · F3 · F4 — 20a */
      for (const [w, h] of [[360, 800], [390, 844], [430, 932]]) {
        const vp = `${w}x${h}`;
        const { ctx, page, errors } = await open(browser, base, { w, h, seed: SELF, hash: '#/v2/couple' });
        await appears(page, errors, '#v2c-target', 'visible');
        await settle(page, '.v2-skeleton__go');
        const before = await page.evaluate(snapInPage, '.v2-skeleton__go');
        await typeBirth(page, '#v2c-target', '1997.07.15', '.v2-skeleton__go');
        await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
        await settle(page, '.v2-skeleton__go');
        const after = await page.evaluate(snapInPage, '.v2-skeleton__go');
        one.a[vp] = { before, after, errors };
        if (w === 360) {
          /* F1 — 이름 행을 누르면 그 자리에 칸이 펴지고 포커스 · 시 행은 접힌 채 */
          /* 행이 없으면(ⓑ auto 처럼 저절로 편 판) 누르지 않고 그 사실을 원자료로 남긴다 — 시간 초과가 아니라 어긋난 자리로 운다. */
          const hasRow = await page.locator('[data-act="optRow"][data-row="name"]').count();
          if (hasRow) await page.click('[data-act="optRow"][data-row="name"]');
          await settle(page, '.v2-skeleton__go');
          const opened = await page.evaluate(snapInPage, '.v2-skeleton__go');
          const focused = await page.evaluate(() => document.activeElement && document.activeElement.className);
          one.f1 = { rows: opened.rows, nameVisible: opened.nameVisible, hourVisible: opened.hourVisible, focused };
        }
        await ctx.close();
      }
      /* D-20a — 360×800 음력 판 생일(윤달 줄이 서는 판 · 유효) · 윤달 「몰라요」 */
      {
        const { ctx, page, errors } = await open(browser, base, { w: 360, h: 800, seed: SELF, hash: '#/v2/couple' });
        await appears(page, errors, '#v2c-target', 'visible');
        await settle(page, '.v2-skeleton__go');
        await page.click('.birth-picker__opt[data-value="lunar"]');
        await typeBirth(page, '#v2c-target', BOARD.leapBirth, '.v2-skeleton__go');
        await page.click('.birth-picker__leap [data-value="unknown"]');
        await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
        await settle(page, '.v2-skeleton__go');
        one.d20a = { ...(await page.evaluate(snapInPage, '.v2-skeleton__go')), errors };
        await ctx.close();
      }
      /* F5 — 20b 온보딩 음력 + 윤달 몰라요 */
      for (const [w, h] of [[360, 640], [390, 844], [430, 932]]) {
        const vp = `${w}x${h}`;
        const { ctx, page, errors } = await open(browser, base, { w, h, seed: FRESH, hash: '#/' });
        await appears(page, errors, '[data-act="start"]', 'attached');
        await settle(page, '[data-act="start"]');
        const keyboard = w === 360 ? await page.evaluate(snapInPage, '[data-act="start"]') : null;
        await page.click('.birth-picker__opt[data-value="lunar"]');
        await typeBirth(page, '[data-role="birth"]', BOARD.leapBirth, '[data-act="start"]');
        await page.click('.birth-picker__leap [data-value="unknown"]');
        await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
        await settle(page, '[data-act="start"]');
        one.b[vp] = { ...(await page.evaluate(snapInPage, '[data-act="start"]')), keyboardBirthBottom: keyboard ? keyboard.birthBottom : null, errors };
        await ctx.close();
      }
      raw.push(one);
    }
  } finally {
    await browser.close();
    server.close();
  }

  /* 원자료 N=3 동일(요약 줄이 아니라 전체) */
  assert.equal(J(raw[1]), J(raw[0]), '★N=3 원자료 동일(1↔0)');
  assert.equal(J(raw[2]), J(raw[0]), '★N=3 원자료 동일(2↔0)');
  const d = raw[0];
  t.diagnostic(`원자료 ${J(d)}`);

  const bad = [];
  /* F1 */
  for (const [vp, v] of Object.entries(d.a)) {
    if (v.errors.length) bad.push(`${vp} pageerror ${J(v.errors)}`);
    for (const [when, s] of [['before', v.before], ['after', v.after]]) {
      if (J(s.rows.map((x) => [x.row, x.text, x.expanded, x.visible])) !== J([['name', ROW_NAME, 'false', true], ['hour', ROW_HOUR, 'false', true]])) bad.push(`F1/F2 ${vp} ${when} 접힌 두 행 ${J(s.rows)}`);
      if (s.rowCards !== 1) bad.push(`F1 ${vp} ${when} 카드 ${s.rowCards}≠1`);
      if (s.nameVisible || s.hourVisible) bad.push(`F1/F2 ${vp} ${when} 칸이 보인다(이름 ${s.nameVisible} · 시 ${s.hourVisible})`);
      if (!s.entryVisible) bad.push(`F2 ${vp} ${when} 손잡이가 없다(19i-2)`);
    }
    if (v.after.panelHidden !== true) bad.push(`F3 ${vp} 생일 입력 뒤 패널이 펼친 채(${v.after.panelHidden})`);
    const fold = v.after.tabTop ?? v.after.innerH;
    if (!(v.after.btnBottom <= fold)) bad.push(`F4 ${vp} 「다음」 ${v.after.btnBottom} > 첫 화면 ${fold}`);
    if (Math.abs(v.after.btnBottom - (BOARD.a[vp] + COPY_DELTA.a)) > TOL) bad.push(`F4 ${vp} 「다음」 ${v.after.btnBottom} ≠ 판 렌더 값 B ${BOARD.a[vp]} + 설명체 차이 ${COPY_DELTA.a} ± ${TOL}(0395 §2-1)`);
    t.diagnostic(`F4 ${vp} 「다음」 아래 끝 ${v.after.btnBottom} / 첫 화면 ${fold} (여유 ${Math.round((fold - v.after.btnBottom) * 100) / 100}) · 판 렌더 값 B ${BOARD.a[vp]} 대비 ${Math.round((v.after.btnBottom - BOARD.a[vp]) * 100) / 100}`);
  }
  if (!d.f1 || J(d.f1.rows.map((x) => [x.row, x.expanded])) !== J([['hour', 'false']]) || !d.f1.nameVisible || d.f1.hourVisible || !/v2-skeleton__name-input/.test(d.f1.focused || '')) bad.push(`F1 이름 행 펼침 ${J(d.f1)}`);
  /* D-20a — 이름 붙은 차이 「판 값 B_L 과 같음 · 첫 화면 밖 = 61.7」(0395 §2-1 · 0396 §0) · 첫 화면 밖은 게이트 아님 · B_L ± 2 는 게이트 */
  if (Math.abs(d.d20a.btnBottom - (BOARD.a.D20a + COPY_DELTA.D20a)) > TOL) bad.push(`D-20a 「다음」 ${d.d20a.btnBottom} ≠ 판 렌더 값 B_L ${BOARD.a.D20a} + 설명체 차이 ${COPY_DELTA.D20a} ± ${TOL}`);
  t.diagnostic(`D-20a 판 값 B_L 과 같음 · 360x800 음력+윤달 「다음」 아래 끝 ${d.d20a.btnBottom} / 첫 화면 ${d.d20a.tabTop} (밖 ${Math.round((d.d20a.btnBottom - d.d20a.tabTop) * 100) / 100}) · B_L ${BOARD.a.D20a} 대비 ${Math.round((d.d20a.btnBottom - BOARD.a.D20a) * 100) / 100}`);
  if (!d.d20a.leapShown) bad.push('D-20a 윤달 줄이 안 섰다(판 상태가 아니다)');
  if (d.d20a.panelHidden !== true) bad.push('D-20a 패널이 펼친 채');
  if (d.d20a.rows.length !== 2 || d.d20a.rows.some((x) => x.expanded !== 'false')) bad.push(`D-20a 접힘 ${J(d.d20a.rows)}`);
  /* F5 — 20b */
  for (const [vp, s] of Object.entries(d.b)) {
    if (s.errors.length) bad.push(`${vp} pageerror ${J(s.errors)}`);
    if (!s.leapShown) bad.push(`F5 ${vp} 윤달 줄이 안 섰다`);
    if (J(s.rows.map((x) => [x.row, x.text, x.expanded])) !== J([['name', ROW_NAME, 'false'], ['hour', ROW_HOUR, 'false']])) bad.push(`F5 ${vp} 접힌 두 행(MU-SS4) ${J(s.rows)}`);
    if (Math.abs(s.btnBottom - BOARD.b[vp]) > TOL) bad.push(`F5 ${vp} 「시작하기」 ${s.btnBottom} ≠ 판 ${BOARD.b[vp]} ± ${TOL}`);
    if (!(s.btnBottom <= s.innerH)) bad.push(`F5 ${vp} 「시작하기」 ${s.btnBottom} > 창 ${s.innerH}`);
    if (J(s.dock) !== J(BOARD.dock)) bad.push(`F5 ${vp} 묶음 ${J(s.dock)} ≠ 판 ${J(BOARD.dock)}`);
    t.diagnostic(`F5 ${vp} 「시작하기」 아래 끝 ${s.btnBottom} / 창 ${s.innerH} · 판 ${BOARD.b[vp]}`);
  }
  const kb = d.b['360x640'].keyboardBirthBottom;
  if (!(kb < BOARD.keyboardTop)) bad.push(`F5 키보드 틀 대리 생일 칸 아래 끝 ${kb} ≥ ${BOARD.keyboardTop}`);
  t.diagnostic(`F5 키보드 틀 대리 360x640 생일 칸 아래 끝 ${kb} / 키보드 위 ${BOARD.keyboardTop}`);
  t.diagnostic(`어긋난 자리 ${bad.length}`);
  assert.deepEqual(bad, []);
});
