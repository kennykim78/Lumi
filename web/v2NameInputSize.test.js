/**
 * 부르는 이름 칸 글자 · 칸 라벨 크기 잠금 — ★`0332 §9-1` D6 배선(qa `_workspace/0332/qa-d6/` 권고 1·2).
 *
 *   N1 부르는 이름 **입력 칸** 글자 크기·굵기 = 컴프 `7e` ① 이름 칸 글자(라이브 정본) = 컴프 `13e` ⓞ 같은 칸 —
 *      궁합 · 그 사람 보기 · 보드(둘) = **넷**. 보드 칸은 `13f` 표 「쓰는 자리」에 「보드 부르는 이름 칸」으로 들어 있어
 *      같은 값을 문다(⚠️보드 컴프 `7g` ① 는 아직 옛 값 15 를 그린다 — `13f` 가 그 값을 16 으로 덮었다 · 이 자는 `7g` 를 안 잰다).
 *   N2 칸 **라벨**(「생년월일」·「부르는 이름 (선택)」) 글자 크기 = 컴프 `7e` ① · `13e` ⓞ 라벨 — 궁합 · 그 사람 보기.
 *      보드 면에는 이 라벨이 없다(행 머리 `v2-board__person` 은 다른 자리 — 이 자가 안 본다).
 *   N0 대조군 — 컴프 두 판에서 칸·라벨을 라벨 글자(i18n `v2steps.*`)로 찾았다 · 두 판 값이 서로 같다 ·
 *      코드 쪽 글꼴은 `web/v2FontProbe.js` 로 적재를 기다린 뒤 잰다.
 *
 * ★대조군 = **컴프를 직접 렌더해 잰 값**(`_comp-import/live-Lumi-v2.dc.html` 7e 첫 판 · `_comp-import/incoming/RC21-I-couple.dc.html`
 *   13e 첫 판) — ⛔값을 이 파일에 베끼지 않는다.
 * ⚠️★**이 자가 안 보는 것**: 자간 · 색 · 자리표시(→ `web/v2CouplePartnerCell.test.js`) · 생년월일 칸(30/18 — 날짜 토큰) ·
 *   궁합 관계 칩(`.v2-steps__face` — 같은 토큰을 읽지만 컴프 꼴이 달라 감독 몫) · 태어난 시 칸(`13e` · D5 미구현) ·
 *   360 뷰포트 · vi.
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

/** 컴프 판(아트보드 id) 첫 430 틀 안에서 라벨 글자로 라벨·칸 글자를 잰다(페이지 안 · 바깥 변수 0). */
function compInPage({ art, birth, name }) {
  const board = document.getElementById(art);
  if (!board) return { error: `no ${art}` };
  const frame = [...board.querySelectorAll('div')].find((d) => d.style.width === '430px');
  if (!frame) return { error: `no 430 frame in ${art}` };
  const pick = (label) => {
    const lab = [...frame.querySelectorAll('div')].find((d) => d.textContent.trim() === label && d.children.length <= 1);
    if (!lab) return null;
    const span = lab.nextElementSibling && lab.nextElementSibling.querySelector('span');
    if (!span) return null;
    const ls = getComputedStyle(lab);
    const cs = getComputedStyle(span);
    return { labelSize: ls.fontSize, text: span.textContent, size: cs.fontSize, weight: cs.fontWeight };
  };
  return { art, frameWidth: frame.getBoundingClientRect().width, birth: pick(birth), name: pick(name) };
}

/** 코드 면 — 이름 칸(보이는 것만)과 칸 라벨의 계산 크기·굵기. */
function codeInPage(rootSelector) {
  const root = document.querySelector(rootSelector);
  if (!root) return { error: `no ${rootSelector}` };
  const vis = (e) => !!e.offsetParent;
  const names = [...root.querySelectorAll('.v2-skeleton__name-input')].filter(vis).map((e) => {
    const cs = getComputedStyle(e);
    return { id: e.id, size: cs.fontSize, weight: cs.fontWeight };
  });
  const labels = [...root.querySelectorAll('.v2-skeleton__target-label, .v2-skeleton__name-label')].filter(vis).map((e) => ({
    cls: [...e.classList].find((k) => k.startsWith('v2-skeleton__')), size: getComputedStyle(e).fontSize,
  }));
  return { names, labels };
}

const FACES = [
  { face: 'couple', hash: '#/v2/couple', root: '.v2-steps--couple', wait: '#v2c-target', names: 1, labels: 2 },
  { face: 'curious', hash: '#/v2/curious', root: '.v2-steps--curious', wait: '#v2cur-target', names: 1, labels: 2 },
  { face: 'board', hash: '#/v2/board', root: '.v2-steps--board', wait: '#v2b-member1', names: 2, labels: 0 },
];

let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
    const { fontsInPage } = await import('./v2FontProbe.js');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const labels = { birth: KO.v2steps.birthLabel, name: KO.v2steps.nameLabel };
      const cctx = await browser.newContext({ viewport: { width: 1600, height: 1200 } });
      const comps = [];
      for (const [file, art] of [['_comp-import/live-Lumi-v2.dc.html', '7e'], ['_comp-import/incoming/RC21-I-couple.dc.html', '13e']]) {
        const cpage = await cctx.newPage();
        await cpage.goto(`${base}/${file}`, { waitUntil: 'load' });
        await cpage.evaluate(() => document.fonts.ready);
        comps.push(await cpage.evaluate(compInPage, { art, ...labels }));
        await cpage.close();
      }
      await cctx.close();

      const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
      await fixClock(ctx);
      await ctx.addInitScript((seed) => {
        localStorage.clear();
        for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
        localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
      }, { 'lumi:anonId': 'anon_fixed_0332d6', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-05-17', 'lumi:selfBirthHour': '10' });
      const codes = {};
      const errors = [];
      for (const f of FACES) {
        const page = await ctx.newPage();
        page.setDefaultTimeout(15000);
        page.on('pageerror', (e) => errors.push(`${f.face}: ${String(e.message).split('\n')[0]}`));
        await page.goto(`${base}/public/index.html${f.hash}`, { waitUntil: 'domcontentloaded' });
        await page.locator(f.wait).waitFor({ state: 'visible', timeout: 20000 });
        await page.evaluate(OPEN_FOLD);   // 궁합 면만 행이 있다(다른 면 = 누를 행 0)
        const fonts = await page.evaluate(fontsInPage);   // ★글꼴 적재 대기(공유 몸)
        codes[f.face] = { ...(await page.evaluate(codeInPage, f.root)), faces: fonts.faces.length };
        await page.close();
      }
      await ctx.close();
      return { comps, codes, errors };
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return walked;
}

test('N0 ★대조군 — 컴프 7e ① · 13e ⓞ 의 칸·라벨을 라벨 글자로 찾았다 · 두 판이 같은 값 · 코드 면 셋이 섰다', { skip: SKIP }, async (t) => {
  const r = await walk();
  for (const c of r.comps) {
    assert.equal(c.error, undefined, `컴프 ${c.art} ${c.error}`);
    assert.equal(c.frameWidth, 430, `컴프 ${c.art} 틀 폭`);
    assert.ok(c.birth && c.name, `컴프 ${c.art} 칸을 라벨로 못 찾았다 — 대조군이 썩었다`);
    t.diagnostic(`컴프 ${c.art} — 이름 칸 ${c.name.size}/${c.name.weight} · 라벨 ${c.birth.labelSize}·${c.name.labelSize}`);
  }
  const [a, b] = r.comps;
  assert.deepEqual([b.name.size, b.name.weight, b.birth.labelSize, b.name.labelSize], [a.name.size, a.name.weight, a.birth.labelSize, a.name.labelSize],
    '컴프 7e ① 과 13e ⓞ 가 서로 다르다 — 어느 판을 물지 감독 판단이 먼저다');
  assert.equal(a.birth.labelSize, a.name.labelSize, '컴프 두 라벨 크기가 다르다 — 한 규칙 전제가 깨졌다');
  assert.notEqual(a.name.size, a.birth.labelSize, '이름 칸 글자와 라벨 크기가 같다 — 두 단언이 서로를 구별 못 한다');
  assert.deepEqual(r.errors, [], 'pageerror');
  for (const f of FACES) {
    const c = r.codes[f.face];
    assert.equal(c.error, undefined, `${f.face} ${c.error}`);
    assert.equal(c.names.length, f.names, `${f.face} 이름 칸 수`);
    assert.equal(c.labels.length, f.labels, `${f.face} 라벨 수`);
    assert.ok(c.faces > 0, `${f.face} Noto Sans KR 면 0`);
  }
  assert.equal(FACES.reduce((n, f) => n + r.codes[f.face].names.length, 0), 4, '이름 칸 넷');
});

test('N1 ★★부르는 이름 칸 글자 = 컴프(7e ① · 13f 「쓰는 자리」) — 궁합 · 그 사람 보기 · 보드 둘', { skip: SKIP }, async () => {
  const r = await walk();
  const want = { size: r.comps[0].name.size, weight: r.comps[0].name.weight };
  for (const f of FACES) {
    for (const n of r.codes[f.face].names) {
      assert.deepEqual({ size: n.size, weight: n.weight }, want, `${f.face} #${n.id} 이름 칸 글자가 컴프와 다르다`);
    }
  }
});

test('N2 ★★칸 라벨(생년월일 · 부르는 이름) 크기 = 컴프 7e ① 라벨 — 궁합 · 그 사람 보기', { skip: SKIP }, async () => {
  const r = await walk();
  const want = r.comps[0].birth.labelSize;
  for (const f of FACES) {
    for (const l of r.codes[f.face].labels) {
      assert.equal(l.size, want, `${f.face} ${l.cls} 라벨 크기가 컴프와 다르다`);
    }
  }
});
