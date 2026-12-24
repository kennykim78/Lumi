/**
 * 궁합 상대 칸 **자리표시** 잠금 — ★판정 `0329 §3` B7 · `0328 §5-B 2`(부품 「상대 칸 자리표시」) · `0328 §2` S6 · 컴프 `7e` ①.
 *
 *   C1 생년월일 칸의 자리표시 글자 = 컴프 7e ① 의 칸 안 글자(「빈 상자」였다 · S6) — 글자는 i18n `birth.hintFormat`(새 글자 0).
 *   C2 자리표시 **색** = 컴프 7e ① 의 자리 글자 색 — 생년월일 칸 · 부르는 이름 칸 둘 다 · 그 값이 해석된
 *      `--v2-ink-placeholder` 와 같다(토큰 경유 · 인라인 hex 0).
 *   C3 생년월일 자리표시의 크기·굵기·자간 = 컴프(대조군 — 칸 옷은 앞 회차에 이미 섰다 · 자리표시가 그 옷을 탄다).
 *   C4 부르는 이름 칸의 자리표시 글자 = 컴프(대조군 · 이미 섰다) · ★글자 크기 = 컴프(칸 · 자리표시 둘 다 —
 *      D6(a1e9be1)이 `--v2-text-input-size` 를 16 으로 올리고 배선이 칸에 걸었다 · 기록만이던 줄이 단언이 됐다).
 *   C0 글꼴 — `web/v2FontProbe.js` 로 적재 대기 + 그려진 글꼴(CDP) 확인 뒤에 잰다.
 *   G1(`0332 §2-10`) 「그 사람 보기」(curious) 부르는 이름 칸 자리표시 색도 같은 토큰(표 용도 = 입력 자리 글자 일반 ·
 *      생년월일 칸은 이 면에 자리표시 글자 자체가 없어 색 비교 대상이 아니다 — 기록만).
 *   G2 생년월일 자리표시 글자 출처 = `t('birth.hintFormat')` — i18n 값을 바꾼 응답을 먹여 화면이 따라가는지 본다
 *      (하드코딩 값이면 안 따라간다 · `0332 §3 B4` M4).
 *
 * ★대조군 = **컴프를 직접 렌더해 잰 값**(`_comp-import/live-Lumi-v2.dc.html` 7e 첫 판) — ⛔값을 이 파일에 베끼지 않는다.
 *   컴프 칸은 라벨 글자(`v2steps.birthLabel`·`v2steps.nameLabel`)로 집는다 — 못 찾으면 던진다.
 * ⚠️★**이 자가 안 보는 것**: 부르는 이름 칸 글자 **굵기·자간**(크기는 C4 가 문다 · 넷 전부는 web/v2NameInputSize.test.js) ·
 *   칸 라벨 크기(→ web/v2NameInputSize.test.js N2) · 컴프의 「0/6」 셈 · 「(선택)」 색 갈림 · 태어난 시 · 성별(K-002 C 4 몫) · 「그 사람 보기」 면의
 *   글자·크기·자간(G1 은 색만) · 보드 면 칸 · 360 뷰포트 · vi.
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
/* 0394 SS — 상대 칸 선택 칸(부르는 이름 · 태어난 시)이 접힌 두 행으로 선다(판 RC29-S 20a ⓐ) · 행을 눌러 편 뒤 채운다. */
const OPEN_FOLD = () => { for (const r of [...document.querySelectorAll('[data-act="optRow"]')]) r.click(); if (document.activeElement) document.activeElement.blur(); };   // 편 칸이 가져간 포커스를 놓는다(앞 판 = 처음 포커스 0)

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
/** G2(`0332 §2-10`) — i18n 값을 바꿔 화면이 따라가는지 보는 사본 값(새 글자 아님 · 비교용 센티넬). */
const G2_SENTINEL = '0332-G2-mut-sentinel';

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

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

/** 라벨 글자 → 그 칸의 자리표시 노드를 잰다(페이지 안 · 바깥 변수 0). */
function compCellsInPage(labels) {
  const board = document.getElementById('7e');
  if (!board) return { error: 'no 7e' };
  const frame = [...board.querySelectorAll('div')].find((d) => d.style.width === '430px');
  if (!frame) return { error: 'no 430 frame' };
  const cell = (label) => {
    const lab = [...frame.querySelectorAll('div')].find((d) => d.textContent.trim() === label && d.children.length <= 1);
    if (!lab) return null;
    const box = lab.nextElementSibling;
    const span = box && box.querySelector('span');
    if (!span) return null;
    const cs = getComputedStyle(span);
    return { text: span.textContent, color: cs.color, fontSize: cs.fontSize, fontWeight: cs.fontWeight, letterSpacing: cs.letterSpacing };
  };
  return { frameWidth: frame.getBoundingClientRect().width, birth: cell(labels.birth), name: cell(labels.name) };
}

function codeCellsInPage({ rootSelector = '.v2-steps--couple', birthId = 'v2c-target', nameId = 'v2c-target-name' } = {}) {
  const ph = (id) => {
    const el = document.getElementById(id);
    if (!el) return null;
    const p = getComputedStyle(el, '::placeholder');
    return { placeholder: el.placeholder, color: p.color, fontSize: p.fontSize, fontWeight: p.fontWeight, letterSpacing: p.letterSpacing,
      inputFontSize: getComputedStyle(el).fontSize };
  };
  const root = document.querySelector(rootSelector);
  const probe = document.createElement('div');
  probe.style.color = 'var(--v2-ink-placeholder)';
  root.appendChild(probe);
  const token = getComputedStyle(probe).color;
  probe.remove();
  const labels = [...root.querySelectorAll('.v2-skeleton__target-title, .v2-skeleton__target-label, .v2-skeleton__name-label')].map((e) => e.textContent);
  return { token, birth: ph(birthId), name: ph(nameId), labels };
}

let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
    const { fontsInPage, openPlatformFontProbe, platformFontsFor, platformFontProblems } = await import('./v2FontProbe.js');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      /* 컴프 7e ① */
      const cctx = await browser.newContext({ viewport: { width: 1600, height: 1200 } });
      const cpage = await cctx.newPage();
      await cpage.goto(`${base}/_comp-import/live-Lumi-v2.dc.html`, { waitUntil: 'load' });
      await cpage.evaluate(() => document.fonts.ready);
      const comp = await cpage.evaluate(compCellsInPage, { birth: KO.v2steps.birthLabel, name: KO.v2steps.nameLabel });
      await cctx.close();

      /* 코드 — 궁합 면 상대 칸(430) */
      const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
      await fixClock(ctx);
      await ctx.addInitScript((seed) => {
        localStorage.clear();
        for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
        localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
      }, { 'lumi:anonId': 'anon_fixed_0329b7', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-05-17', 'lumi:selfBirthHour': '10' });
      const page = await ctx.newPage();
      page.setDefaultTimeout(15000);
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
      await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
      await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
      await page.evaluate(OPEN_FOLD);
      const fonts = await page.evaluate(fontsInPage);    // ★글꼴 적재 대기(공유 몸)
      const code = await page.evaluate(codeCellsInPage);
      const cdp = await openPlatformFontProbe(page);
      const sel = '.v2-steps--couple .v2-skeleton__target-title, .v2-steps--couple .v2-skeleton__target-label, .v2-steps--couple .v2-skeleton__name-label';
      const nodes = await platformFontsFor(cdp, sel);
      const platform = platformFontProblems(code.labels, nodes, code.labels);

      /* G1(`0332 §2-10`) — 「그 사람 보기」(curious) 같은 칸 색. */
      const page2 = await ctx.newPage();
      await page2.goto(`${base}/public/index.html#/v2/curious`, { waitUntil: 'domcontentloaded' });
      await page2.locator('#v2cur-target').waitFor({ state: 'visible', timeout: 20000 });
      const curious = await page2.evaluate(codeCellsInPage, { rootSelector: '.v2-steps--curious', birthId: 'v2cur-target', nameId: 'v2cur-target-name' });

      /* G2 — 자리표시 글자 출처 = t('birth.hintFormat')(i18n 값을 바꾸면 화면도 따라가야 한다 · 하드코딩이면 안 따라간다). */
      const page3 = await ctx.newPage();
      await page3.route('**/i18n/ko.json', async (route) => {
        const res = await route.fetch();
        const json = await res.json();
        json.birth = { ...json.birth, hintFormat: G2_SENTINEL };
        await route.fulfill({ response: res, json });
      });
      await page3.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
      await page3.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
      await page3.evaluate(OPEN_FOLD);
      const mutPlaceholder = await page3.locator('#v2c-target').getAttribute('placeholder');

      await ctx.close();

      /* C5 — the approved start (stage5 mock: choices above the partner form). */
      const sctx = await browser.newContext(fixedContextOptions({ viewport: { width: 390, height: 844 } }));
      await fixClock(sctx);
      await sctx.addInitScript(() => {
        localStorage.setItem('lumi:anonId', 'anon_fixed_0329b7');
        localStorage.setItem('lumi:ageConfirmed', '1');
        localStorage.setItem('lumi:selfBirth', '1990-05-17');
        localStorage.setItem('lumi:flagOverrides', JSON.stringify({ v2Category4: true, v2EntryScreens: true, v2CoupleStart: true }));
      });
      const spage = await sctx.newPage();
      await spage.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
      await spage.locator('.entry-couple__choice[data-face="friend"]').click({ timeout: 20000 });
      await spage.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
      const start = await spage.evaluate(() => {
        const look = (el) => { if (!el) return null; const cs = getComputedStyle(el); return [cs.fontSize, cs.fontWeight, cs.color]; };
        const set = document.querySelector('.v2-steps--couple fieldset.v2c-cal');
        const cards = set ? [...set.querySelectorAll('[role="radiogroup"] [role="radio"]')].map((b) => {
          const cs = getComputedStyle(b), mark = getComputedStyle(b, '::before');
          return { text: b.textContent, checked: b.getAttribute('aria-checked'), height: b.getBoundingClientRect().height,
            radius: cs.borderTopLeftRadius, border: cs.borderTopWidth, mark: mark.content !== 'none' && mark.width };
        }) : [];
        const toggle = document.querySelector('.birth-picker__toggle');
        return { placeholder: document.getElementById('v2c-target').placeholder,
          captions: set ? [...set.querySelectorAll('legend, p')].map((e) => e.textContent) : [],
          legend: look(set && set.querySelector('legend')), label: look(document.querySelector('.v2-skeleton__target-label')),
          cards, pickerToggle: !!toggle && !toggle.hidden };
      });
      await sctx.close();
      return { comp, code, start, errors, fonts, platform, curious, mutPlaceholder };
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return walked;
}

test('C0 ★대조군·글꼴 — 컴프 7e ① 두 칸을 라벨로 찾았다 · 코드 쪽 글꼴이 실제로 그려졌다(CDP)', { skip: SKIP }, async () => {
  const r = await walk();
  assert.equal(r.comp.error, undefined, `컴프 판 ${r.comp.error}`);
  assert.equal(r.comp.frameWidth, 430, '컴프 7e ① 틀 폭이 430 이 아니다');
  assert.ok(r.comp.birth && r.comp.birth.text, '컴프 7e ① 생년월일 칸 자리 글자를 못 찾았다 — 대조군이 썩었다');
  assert.ok(r.comp.name && r.comp.name.text, '컴프 7e ① 부르는 이름 칸 자리 글자를 못 찾았다 — 대조군이 썩었다');
  assert.deepEqual(r.errors, [], 'pageerror');
  assert.ok(r.fonts.faces.length > 0, 'Noto Sans KR 면 0');
  assert.equal(r.code.labels.length, 3, `잰 라벨 ${r.code.labels.length}`);
  assert.deepEqual(r.platform.problems, [], '그려진 글꼴이 Noto Sans KR 가 아니다');
});

test('C1 ★★생년월일 칸 자리표시 글자 = 컴프 7e ① · 출처 = i18n `birth.hintFormat`(새 글자 0)', { skip: SKIP }, async () => {
  const r = await walk();
  assert.equal(KO.birth.hintFormat, r.comp.birth.text, '★i18n 키 값이 컴프 글자와 다르다 — 키를 잘못 골랐다');
  assert.equal(r.code.birth.placeholder, r.comp.birth.text, '생년월일 칸 자리표시가 컴프와 다르다(빈 상자)');
});

test('C2 ★★자리표시 색 = 컴프 7e ① · 생년월일 · 부르는 이름 둘 다 · 해석된 `--v2-ink-placeholder`', { skip: SKIP }, async () => {
  const r = await walk();
  assert.equal(r.comp.birth.color, r.comp.name.color, '컴프 두 칸 자리 글자 색이 다르다 — 대조군 전제가 깨졌다');
  assert.equal(r.code.token, r.comp.birth.color, '--v2-ink-placeholder 해석값이 컴프 자리 글자 색과 다르다 — 토큰이 아니다');
  assert.equal(r.code.birth.color, r.comp.birth.color, '생년월일 자리표시 색이 컴프와 다르다');
  assert.equal(r.code.name.color, r.comp.name.color, '부르는 이름 자리표시 색이 컴프와 다르다');
});

test('C3 생년월일 자리표시 크기·굵기·자간 = 컴프(대조군 · 칸 옷을 탄다)', { skip: SKIP }, async () => {
  const r = await walk();
  const pick = (o) => ({ fontSize: o.fontSize, fontWeight: o.fontWeight, letterSpacing: o.letterSpacing });
  assert.deepEqual(pick(r.code.birth), pick(r.comp.birth));
});

test('C4 부르는 이름 자리표시 글자 = 컴프(대조군) · ★글자 크기 = 컴프 7e ①(칸 · 자리표시 — D6 배선)', { skip: SKIP }, async (t) => {
  const r = await walk();
  assert.equal(r.code.name.placeholder, r.comp.name.text);
  t.diagnostic(`부르는 이름 글자 크기 — 컴프 ${r.comp.name.fontSize} · 코드 칸 ${r.code.name.inputFontSize} · 자리표시 ${r.code.name.fontSize}`);
  assert.equal(r.code.name.inputFontSize, r.comp.name.fontSize, '부르는 이름 칸 글자 크기가 컴프와 다르다');
  assert.equal(r.code.name.fontSize, r.comp.name.fontSize, '부르는 이름 자리표시 크기가 컴프와 다르다');
});

test('G1 ★★「그 사람 보기」(curious) 부르는 이름 칸 자리표시 색도 같은 토큰 `--v2-ink-placeholder`(`0332 §2-10` · `0331 §5-10`)', { skip: SKIP }, async (t) => {
  const r = await walk();
  assert.equal(r.curious.name.color, r.code.token, '그 사람 보기 부르는 이름 자리표시 색이 토큰과 다르다');
  /* ★생년월일 칸은 이 면에 자리표시 글자가 아예 없다(placeholder 속성 0) — 색을 물을 대상 자체가 없다(기록만). */
  t.diagnostic(`그 사람 보기 생년월일 칸 placeholder="${r.curious.birth.placeholder}"(비었으면 색 비교 대상 아님)`);
});

test("G2 ★★생년월일 자리표시 글자 출처 = t('birth.hintFormat')(i18n 값을 바꾸면 화면도 따라간다 — 하드코딩이면 여기서 빨개진다)", { skip: SKIP }, async () => {
  const r = await walk();
  assert.equal(r.mutPlaceholder, G2_SENTINEL, '자리표시가 바뀐 i18n 값을 안 따라간다 — 하드코딩 의심(`0332 §3 B4` M4)');
});

test('C5 approved start: example date, calendar legend, two radio cards, picker line kept', { skip: SKIP }, async () => {
  const { start } = await walk();
  assert.equal(start.placeholder, '1974.03.15');
  assert.deepEqual(start.captions, ['달력의 종류']);
  assert.deepEqual(start.legend, start.label);
  assert.deepEqual(start.cards.map((c) => [c.text, c.checked, c.radius, c.border, c.mark]),
    [['양력', 'true', '14px', '1px', '18px'], ['음력', 'false', '14px', '1px', '18px']]);
  for (const c of start.cards) assert.ok(c.height >= 48, `card height ${c.height}`);
  assert.equal(start.pickerToggle, true);
});
