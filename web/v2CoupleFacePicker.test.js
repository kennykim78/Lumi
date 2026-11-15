/**
 * 궁합 면 ③ 관계 고르기 — **판 꼴** 잠금 — ★판정 `0334 §2-7` (A) · §3 B3 · `0433 §3-2` 단계 3(F2R).
 *   ★비교 판 = **갈음된 반입본 RC36-Z 7e**(정본 갈래 ① 「판 단위 갈음」 · 반입 도구의 `canonSupersedes` 가 (live-Lumi-v2, 7e) 를 처분 — 파일은 선언을 **읽어서** 고른다).
 *   라이브 컴프 7e 는 갈음돼 정본이 아니다 — 이 시험은 더 안 읽는다. 판 프레임 폭 = 코드 뷰포트(390 · 판 프레임은 360 · 390 뿐 — 430 은 없다).
 *
 *   판 ③ = 질문(h1) · 설명 두 줄 · 줄 셋(라디오 점 + 이름 · 친구 · 연인 · 일) · 「걸음 시작」 · 글자 링크 「고르지 않고 볼게요」.
 *
 *   F0 대조군 — 판 7e 의 폭 390 프레임(couple-friend-390) 중 질문 글자(ko `v2steps.faceQuestion`)를 든 `.content` 를 찾았다 · 줄 3 · 링크 · 캡션 · 버튼이 다 있다 ·
 *      판 글자 = ko 키(새 글자 0 · 캡션은 판의 `<br>` 하나 때문에 **공백을 지우고** 비교 — 정규화 1).
 *   F1 ★차례 — 코드 고르는 자리의 보이는 자식 차례 = 판 차례(질문 → 설명 → 줄 묶음 → 버튼 → 링크).
 *   F2 ★값 — 질문 · 줄(고른 것 / 안 고른 것) · 라디오 점 · 링크 · 캡션 · 버튼 · 사이(질문→설명 · 설명→줄 · 줄↔줄 · 줄→버튼 · 버튼→링크)를
 *      판을 직접 렌더해 잰 값과 같다(⛔맞는 값은 이 파일에 베끼지 않는다 · 어긋난 칸만 예외 목록에 양쪽 값을 못박는다).
 *   F3 ★손 — 줄을 누르면 고르기만 한다(걸음 0 · aria-checked 하나) · 「걸음 시작」 = 고른 면으로 선다(머리 칩 = 고른 면) ·
 *      아무것도 안 고르고 「걸음 시작」 = 고르지 않는 길(머리 칩 0) · 링크 = 바로 고르지 않는 길.
 *   F4 ★저장 불변 — 다섯 길(친구 · 연인 · 일 · 링크 · 안 고르고 시작)의 궁합 액션 레코드(키 · 필드 · picks)가 **서로 같다** ·
 *      면이 든 저장 값 0(면은 저장하지 않는다 · FA 와 같은 규칙) — 시드·카드는 면을 안 본다.
 *   F5 원자료 3 회 동일(시계 · anonId · 생일 고정).
 *
 * ★정규화·제외(세고 적는다 — 실행 규칙 5):
 *   정규화 1 — 캡션 글자 공백 제거(판의 html 들여쓰기 공백 · 줄 구조·공백 0 은 F2y 가 따로 든다).
 *   예외 — 옛 8(CT-1 · DS-2a · DS-2b1 ④)은 비교 판 교체로 전부 판 = 코드가 됐고, 새로 드러난 칸은 F2 의 `EXCEPTIONS`(칸마다 양쪽 값 · 누구 쪽 결함 · 사유)다. 개수는 목록에서 센다.
 *   제외 1 — 판 틀의 머리 줄(‹ 궁합) · 코드 머리는 고르는 자리 밖(공용 머리 · v2CoupleBack 이 든다).
 *   제외 2 — 판의 빈 늘림(`flex:1`) 과 캡션→버튼 사이: 판 틀 min-height 600 에 매달린 값이라 판에서 잴 수 없다.
 *   제외 3 — 폭은 절대값이 아니라 「칸을 꽉 채운다」로 본다(판 `.content` 패딩과 코드 패딩이 달라도 칸 폭을 채우는지만).
 * ⚠️★**이 자가 안 보는 것**: 글꼴 이름(판 = 웹 글꼴 · 코드 = 시스템) · 테두리 굵기 1.5 ↔ 1(이 브라우저는 1.5 를 계산값 1 로
 *   내린다 — v2CoupleReveal 머리 주석 · 색으로만 가른다) · 판의 **네이티브 라디오가 그린 고리·점**(계산값이 말하지 않는다 — 고른 점 색만 accent-color 로 잰다) ·
 *   360 뷰포트(판 360 프레임은 있으나 안 잼) · 판의 다른 프레임(couple-direct · 친구 아닌 고름) · vi · 다크 · 포커스 링.
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8')).v2steps;
const RUNS = 3;
const ANON = 'anon_fixed_0334b3';
const SAMPLE = { me: { birth: '1990-05-17', hour: 10 }, target: '1985-02-12' };
const FACES = ['friend', 'lover', 'work'];

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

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

/**
 * 고르는 자리 한 판 — 컴프·코드 **같은 함수**(페이지 안 · 바깥 변수 0).
 * 컴프 = 7e 의 폭 430 틀 중 질문 글자를 든 틀 · 코드 = 보이는 `.v2-steps__picker`. 못 찾으면 `error`.
 */
function pickerInPage({ mode, k }) {
  const round = (v) => Math.round(v * 100) / 100;
  const vis = (el) => !!el && !!el.offsetParent && getComputedStyle(el).display !== 'none';
  const txt = (el) => (el ? el.textContent.trim() : null);
  let frame; let q; let group; let rows; let link; let caption; let button; let order;
  if (mode === 'comp') {
    const board = document.getElementById(k.board);
    if (!board) return { error: `no ${k.board}` };
    /* 반입본 판 = 프레임(`.screen[data-width]`) 하나당 `.content` 하나 — 폭이 코드 뷰포트와 같고 「친구를 고른」 프레임(`couple-friend-<폭>`). */
    const screens = [...board.querySelectorAll('.screen')].filter((d) => d.getAttribute('data-width') === String(k.width)
      && d.getAttribute('data-capture') === `couple-friend-${k.width}`);
    if (screens.length !== 1) return { error: `${k.board} 폭 ${k.width} 프레임 ${screens.length}` };
    const frames = [...screens[0].querySelectorAll('.content')].filter((d) => [...d.querySelectorAll('h1')].some((h) => h.textContent.trim() === k.q));
    if (frames.length !== 1) return { error: `${k.board} ③ frames ${frames.length}` };
    frame = frames[0];
    q = [...frame.querySelectorAll('h1')].find((h) => h.textContent.trim() === k.q);
    caption = frame.querySelector('.face-note');
    group = frame.querySelector('fieldset.choices');
    rows = group ? [...group.children] : [];
    link = [...frame.children].find((c) => c.tagName === 'BUTTON' && c.textContent.trim() === k.skip) || null;
    button = frame.querySelector('button[data-start]');
    /* 차례 — 틀 자식 중 머리 줄(제외 1) · 빈 늘림(제외 2)을 뺀 것. */
    order = [...frame.children].map((c) => {
      if (c === q) return 'q';
      if (c === group) return 'rows';
      if (c === link) return 'link';
      if (c === caption) return 'caption';
      if (c === button) return 'start';
      if (c.style.flex === '1 1 0%' || c.style.flex === '1') return null;   // 제외 2
      if (c.textContent.includes(k.head)) return null;                          // 제외 1
      return `?${c.tagName}`;
    }).filter(Boolean);
  } else {
    frame = [...document.querySelectorAll('.v2-steps__picker')].find(vis);
    if (!frame) return { error: 'no visible picker' };
    q = frame.querySelector('.v2-steps__face-q');
    group = frame.querySelector('.v2-steps__faces');
    rows = [...frame.querySelectorAll('.v2-steps__face')];
    link = frame.querySelector('.v2-steps__face-skip');
    caption = frame.querySelector('.v2-steps__face-note');
    button = frame.querySelector('.v2-steps__face-start');
    order = [...frame.children].filter(vis).map((c) => {
      if (c === q) return 'q';
      if (c === group) return 'rows';
      if (c === link) return 'link';
      if (c === caption) return 'caption';
      if (c === button) return 'start';
      if (c.classList.contains('v2-steps__face')) return 'row';   // 줄이 묶음 없이 바로 서면(HEAD 칩 꼴)
      return `?${c.className}`;
    });
  }
  const fcs = getComputedStyle(frame);
  const colW = frame.clientWidth - parseFloat(fcs.paddingLeft) - parseFloat(fcs.paddingRight);
  const R = (el) => el.getBoundingClientRect();
  const fills = (el) => Math.abs(R(el).width - colW) < 0.6;
  const font = (el) => {
    const cs = getComputedStyle(el);
    return { size: cs.fontSize, weight: cs.fontWeight, line: cs.lineHeight, track: cs.letterSpacing, color: cs.color };
  };
  const out = { order, texts: {}, error: null };
  if (mode === 'comp') {
    /* 판의 점 = 네이티브 라디오인가 · 그 UA 기본 마진 · accent-color(칠한 점 색) — F2 예외의 근거(계산값 비교가 못 보는 자리). */
    const inp = rows[0] && rows[0].querySelector('input[type="radio"]');
    const ics = inp ? getComputedStyle(inp) : null;
    out.native = inp ? { margin: ics.margin, accent: ics.accentColor, appearance: ics.appearance, checked: rows.map((r) => !!r.querySelector('input:checked')) } : null;
  }
  if (!q || !group || rows.length !== 3 || !link || !caption || !button) {
    out.error = `${mode}: q ${!!q} group ${!!group} rows ${rows.length} link ${!!link} caption ${!!caption} button ${!!button}`;
    return out;
  }
  out.texts = {
    q: txt(q), rows: rows.map((r) => txt(r)), link: txt(link),
    caption: caption.textContent.replace(/\s+/g, ''),     // 정규화 1
    start: txt(button),
  };
  /* 15f — 캡션의 줄 구조: `<br>` 수 · 글자 마디(줄) · 이은 원문(공백이 끼었는지). */
  out.captionLines = {
    br: caption.querySelectorAll('br').length,
    lines: [...caption.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).filter(Boolean),
    raw: caption.textContent,
  };
  const gap = (a, b) => round(R(b).top - R(a).bottom);
  /* 줄 하나 — 점 = 줄 안 첫 요소 · 이름 = 글자 든 요소. */
  const row = (r) => {
    const cs = getComputedStyle(r);
    const dot = r.firstElementChild;
    const label = [...r.querySelectorAll('*')].find((e) => e.children.length === 0 && e.textContent.trim()) || r;
    const dcs = dot ? getComputedStyle(dot) : null;
    const rr = R(r);
    return {
      h: round(rr.height), minH: cs.minHeight, fills: fills(r), bg: cs.backgroundColor, borderColor: cs.borderTopColor,
      radius: cs.borderTopLeftRadius, padL: round(R(dot || label).left - rr.left - parseFloat(cs.borderLeftWidth)),
      label: font(label),
      dot: dot ? { w: round(R(dot).width), h: round(R(dot).height), border: dcs.borderTopWidth, borderColor: dcs.borderTopColor,
        bg: dcs.backgroundColor, radius: dcs.borderTopLeftRadius, toLabel: round(R(label).left - R(dot).right),
        midY: round((R(dot).top + R(dot).bottom) / 2 - (rr.top + rr.bottom) / 2) } : null,
    };
  };
  const center = (el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const tr = range.getBoundingClientRect();
    return round((tr.left + tr.right) / 2 - (R(el).left + R(el).right) / 2);
  };
  const qcs = getComputedStyle(q);
  const lcs = getComputedStyle(link);
  const bcs = getComputedStyle(button);
  out.dress = {
    q: { ...font(q), marginTop: qcs.marginTop, fills: fills(q) },
    rowsGap: [gap(rows[0], rows[1]), gap(rows[1], rows[2])],
    rows: rows.map(row),
    link: { ...font(link), h: round(R(link).height), center: center(link), fills: fills(link) },
    caption: { ...font(caption), h: round(R(caption).height), fills: fills(caption) },
    start: { size: bcs.fontSize, weight: bcs.fontWeight, color: bcs.color, bg: bcs.backgroundColor, radius: bcs.borderTopLeftRadius,
      h: round(R(button).height), minH: bcs.minHeight, padTop: bcs.paddingTop, fills: fills(button), borderStyle: bcs.borderTopStyle },
    /* 차례 이름(질문 → 설명 → 선택지 → 시작 → 건너뛰기) — 판·코드 같은 쌍을 잰다. */
    gaps: { qToNote: gap(q, caption), noteToRows: gap(caption, group), rowsToStart: gap(group, button), startToLink: gap(button, link) },
  };
  return out;
}

/** 저장소 원자료 — 궁합 액션 레코드 + 면이 든 값(FA 와 같은 꼴). */
function storeInPage() {
  const recs = [];
  const faceHits = [];
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    const v = localStorage.getItem(key);
    if (key.startsWith('lumi:action:couple:')) {
      const o = JSON.parse(v);
      recs.push({ key, fields: Object.keys(o).sort(), picks: o.picks });
    }
    if (/"face"|lover|friend|"work"/.test(v) || /face/.test(key)) faceHits.push(key);
  }
  return { recs: recs.sort((a, b) => (a.key < b.key ? -1 : 1)), faceHits: faceHits.sort() };
}

/* ★비교 판 = 갈음 선언이 읽어 준다(경로·판 하드코딩 0) — `INCOMING_KNOWN` 중 `canonSupersedes` 에 (live-Lumi-v2, 7e) 쌍을 든 항목의 파일.
   판 프레임 폭 = 코드 뷰포트(VIEWPORT) · 같은 폭 프레임이 판에 없으면 시험이 던진다(만들어 맞추지 않는다 — 감독). */
const VIEWPORT = 390;
const BOARD_ID = '7e';
const CANON_V2 = 'live-Lumi-v2.dc.html';
const { INCOMING_KNOWN, INCOMING_REL } = await import('../tools/_comp-incoming.mjs');
const DECLARED = INCOMING_KNOWN.filter((k) => (k.canonSupersedes || []).some((x) => x.id === BOARD_ID && x.canon === CANON_V2));
if (DECLARED.length !== 1) throw new Error(`갈음 선언이 (${CANON_V2}, ${BOARD_ID}) 를 처분한 반입 항목이 ${DECLARED.length} 개 — 정확히 1 개여야 한다(감독)`);
const COMP_FILE = DECLARED[0].file;
const COMP_URL = `/${INCOMING_REL}/${COMP_FILE}`;
const K = { q: KO.faceQuestion, skip: KO.faceSkip, head: KO.coupleTitle, board: BOARD_ID, width: VIEWPORT };

async function codeContext(browser) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: VIEWPORT, height: 932 } }));
  await fixClock(ctx);
  await ctx.addInitScript((seed) => {
    localStorage.clear();
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
  }, { 'lumi:anonId': ANON, 'lumi:ageConfirmed': '1', 'lumi:selfBirth': SAMPLE.me.birth, 'lumi:selfBirthHour': String(SAMPLE.me.hour) });
  return ctx;
}

async function toPicker(page, base) {
  await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
  await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
  await page.locator('#v2c-target').click();
  await page.locator('#v2c-target').type(SAMPLE.target.replace(/-/g, ''), { delay: 5 });
  await page.locator('.v2-skeleton__go').click();
  await page.locator('.v2-steps__picker [data-face="none"]').first().waitFor({ state: 'visible', timeout: 20000 });
}

const stepsCount = (page) => page.evaluate(() => document.querySelectorAll('.v2-steps__steps > *').length);
const headChip = (page) => page.evaluate(() => {
  const c = document.querySelector('.v2-steps__head .v2-step__face-chip');
  return c ? c.getAttribute('data-face') : null;
});
const checked = (page) => page.evaluate(() => [...document.querySelectorAll('.v2-steps__picker [data-face]')]
  .filter((e) => e.getAttribute('aria-checked') === 'true').map((e) => e.getAttribute('data-face')));

/** 한 길 — `how` = 면 이름(줄 → 걸음 시작) · 'skip'(링크) · 'bare'(안 고르고 걸음 시작). */
async function onePath(browser, base, how) {
  const ctx = await codeContext(browser);
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  const r = { how, errors };
  try {
    await toPicker(page, base);
    if (how === 'skip') {
      await page.locator('.v2-steps__picker [data-face="none"]').first().click();
    } else {
      if (how !== 'bare') {
        await page.locator(`.v2-steps__picker [data-face="${how}"]`).first().click();
        await page.waitForTimeout(80);
        r.afterRowClick = { steps: await stepsCount(page), checked: await checked(page),
          pickerVisible: await page.locator('.v2-steps__picker').isVisible() };
      }
      const start = page.locator('.v2-steps__picker .v2-steps__face-start');
      r.hasStart = (await start.count()) === 1;
      if (r.hasStart) await start.click();
    }
    try { await page.locator('[data-couple-step]').first().waitFor({ state: 'attached', timeout: 8000 }); } catch { /* 안 서면 단언이 운다 */ }
    r.stepsAfter = await stepsCount(page);
    r.headChip = await headChip(page);
    r.store = await page.evaluate(storeInPage);
  } finally {
    await ctx.close();
  }
  return r;
}

async function oneRun(browser, base) {
  const run = {};
  const cctx = await browser.newContext({ viewport: { width: 1600, height: 1200 } });
  const cpage = await cctx.newPage();
  await cpage.goto(`${base}${COMP_URL}`, { waitUntil: 'load' });
  await cpage.evaluate(() => document.fonts.ready);
  run.comp = await cpage.evaluate(pickerInPage, { mode: 'comp', k: K });
  await cctx.close();

  /* 코드 판 — 판 프레임이 「친구」를 고른 꼴(couple-friend)이라 코드도 「친구」를 고른 뒤 잰다. */
  const ctx = await codeContext(browser);
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  await toPicker(page, base);
  await page.evaluate(() => document.fonts.ready);
  const lover = page.locator('.v2-steps__picker [data-face="friend"]').first();
  const stillPicker = async () => page.locator('.v2-steps__picker').isVisible();
  await lover.click();
  await page.waitForTimeout(80);
  run.code = (await stillPicker()) ? await page.evaluate(pickerInPage, { mode: 'code', k: K }) : { error: 'row click left the picker' };
  run.codeErrors = errors;
  await ctx.close();

  run.paths = {};
  for (const how of [...FACES, 'skip', 'bare']) run.paths[how] = await onePath(browser, base, how);
  return run;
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

const OPTS = { skip: SKIP, timeout: 600000 };

test('F0 대조군 — 컴프 7e ③ 틀을 찾았다 · 판 글자 = ko 키(새 글자 0)', OPTS, async (t) => {
  const [r] = await walk();
  t.diagnostic(`COMP ${JSON.stringify(r.comp)}`);
  t.diagnostic(`NATIVE ${JSON.stringify(r.comp.native)}`);
  assert.equal(r.comp.error, null, `컴프 7e ③ 대조군이 썩었다: ${r.comp.error}`);
  assert.deepEqual(r.comp.texts, {
    q: KO.faceQuestion, rows: [KO.faceFriend, KO.faceLover, KO.faceWork], link: KO.faceSkip,
    caption: (KO.faceNote1 + KO.faceNote2).replace(/\s+/g, ''), start: KO.faceStart,
  });
  /* 판 프레임(couple-friend)의 「고른 줄」 은 첫째(친구) 하나 — 코드도 친구를 고른 판과 잰다. */
  const bgs = r.comp.dress.rows.map((x) => x.bg);
  assert.ok(bgs[1] === bgs[2] && bgs[0] !== bgs[1], `판의 고른 줄이 첫째가 아니다: ${JSON.stringify(bgs)}`);
});

/* ★F1 차례 — 비교 판은 갈음 선언이 처분한 반입본 RC36-Z 7e(코드 상단 · `canonSupersedes`)다. 판 = 코드 = 질문 → 설명 두 줄 → 선택지 → 시작 → 건너뛰기.
   (옛 판 = 라이브 컴프 7e ③ 의 차례 q → rows → link → caption → start 는 갈음돼 정본이 아니다 — 0433 §3-2 단계 3 · 차례 예외 1 은 해제.)
   차례 자체를 다른 시험이 따로 잰다: `web/b5CoupleOrder.test.js`(반입본 텍스트에서 다시 뽑아 360 · 390 실렌더). */
const WANT_ORDER = Object.freeze(['q', 'caption', 'rows', 'start', 'link']);
test('F1 ★차례 — 판(갈음 선언이 고른 RC36-Z 7e) = 코드 = 질문 → 설명 → 선택지 → 시작 → 건너뛰기 · 코드 글자 = 판 글자', OPTS, async (t) => {
  const [r] = await walk();
  t.diagnostic(`CODE ${JSON.stringify(r.code)}`);
  assert.equal(r.comp.error, null, `판을 못 쟀다: ${r.comp.error}`);
  assert.equal(r.code.error, null, `코드 고르는 자리를 못 쟀다: ${r.code.error}`);
  assert.deepEqual(r.comp.order, WANT_ORDER, '판 차례가 바뀌었다 — 판 읽기를 다시(감독)');
  assert.deepEqual(r.code.order, r.comp.order, '코드 차례 ≠ 판 차례');
  assert.deepEqual(r.code.texts, r.comp.texts);
  assert.deepEqual(r.codeErrors, []);
});

/* ★F2 예외 목록 — 「다시 잰 판 값 ≠ 코드 값」 인 칸만 오른다(경로 = `부분.칸`). 칸마다 **양쪽 값을 못박고**(판 재임포트 · 코드 수선 둘 다 울린다) 사유를 **누구 쪽 결함인지**로 적는다
   (0433 §3-2 단계 3 — 코드↔판이 어긋나면 지어서 맞추지 않는다 · 판정은 감독 몫). `side` = 'code'(코드가 갈음 판을 안 따른다) · 'comp'(판 쪽 결함 후보) · 'unmeasurable'(계산값으로 못 잰다).
   ★옛 8(CT-1 caption.color · DS-2a start.size/weight/h · DS-2b1 ④ gaps 셋 · 차례 1)은 비교 판이 **라이브 7e** 였던 때의 것이다 — 판이 갈음된 RC36-Z 7e 로 바뀌자 **그 8 이 전부 판 = 코드**로 사라졌다(F1 · F2 로 증명).
   대신 **라이브 7e 를 따르던 코드 값 28 칸**이 새로 드러났다(옛 판과 같아서 안 보이던 칸 — 비교 판 교체의 값). 아래가 그 28 이다. */
const WHY = Object.freeze({
  q: '코드 결함(갈음 판 값 미반영): 코드 .v2-steps__face-q 는 옛 라이브 7e 의 comp-literal(margin-top 6 · question-l 줄높이 · 자간 -0.02em)을 그대로 쓴다 — 갈음 판 h1 은 26/34/600 · 자간 0 · 마진 0. ⚠️단 판 h1 은 10 판 공용 h1 규칙이라 「7e 를 그렇게 고친 것」 인지 「공용 규칙이 새어든 것」 인지는 감독이 정한다',
  line: '코드 결함 후보(그림 차 0): 코드 line-height: normal 은 RC23-K 15b(옛 라이브 판 「줄높이 미기재 = normal」)가 근거 — 갈음 판은 본문 줄높이 1.6 을 상속한다. 높이는 min-height(56 · 44)가 정해 보이는 그림은 같다',
  ua: '판 결함 후보: 판은 네이티브 라디오의 UA 기본 마진(3px 3px 0 5px)을 안 지웠다 — 판 CSS 는 gap 12 · padding 0 18 인데 잰 값은 23(=18+5) · 15(=12+3) · midY 1.5(=(3-0)/2). 코드는 적힌 값(18 · 12 · 0)대로다. F2 가 이 산수를 따로 단언한다',
  native: '측정 불가(결함 아님): 판의 점은 네이티브 라디오(accent-color) — 계산값(테두리 0 · 투명 · 모서리 0)이 그려진 고리·점을 말하지 않는다. 고른 줄의 점 색은 F2 가 「판 accent-color = 코드 점 색」 으로 따로 잰다 · 안 고른 줄의 UA 고리는 못 본다',
});
const EXCEPTIONS = Object.freeze([
  { path: 'q.line', comp: '34px', code: '36.4px', side: 'code', why: WHY.q },
  { path: 'q.track', comp: 'normal', code: '-0.52px', side: 'code', why: WHY.q },
  { path: 'q.marginTop', comp: '0px', code: '6px', side: 'code', why: WHY.q },
  { path: 'link.line', comp: '22.4px', code: 'normal', side: 'code', why: WHY.line },
  ...[0, 1, 2].flatMap((i) => {
    const chosen = i === 0;
    return [
      { path: `rows.${i}.label.line`, comp: '27.2px', code: 'normal', side: 'code', why: WHY.line },
      { path: `rows.${i}.padL`, comp: 23, code: 18, side: 'comp', why: WHY.ua },
      { path: `rows.${i}.dot.toLabel`, comp: 15, code: 12, side: 'comp', why: WHY.ua },
      { path: `rows.${i}.dot.midY`, comp: 1.5, code: 0, side: 'comp', why: WHY.ua },
      { path: `rows.${i}.dot.border`, comp: '0px', code: chosen ? '6px' : '1px', side: 'unmeasurable', why: WHY.native },
      { path: `rows.${i}.dot.borderColor`, comp: 'rgb(0, 0, 0)', code: chosen ? 'rgb(169, 100, 122)' : 'rgb(196, 191, 182)', side: 'unmeasurable', why: WHY.native },
      { path: `rows.${i}.dot.bg`, comp: 'rgba(0, 0, 0, 0)', code: 'rgb(255, 255, 255)', side: 'unmeasurable', why: WHY.native },
      { path: `rows.${i}.dot.radius`, comp: '0px', code: '50%', side: 'unmeasurable', why: WHY.native },
    ];
  }),
]);
const flat = (o, p = '') => ((o && typeof o === 'object')
  ? Object.entries(o).flatMap(([k, v]) => flat(v, p ? `${p}.${k}` : k)) : [[p, o]]);

test('F2 ★값 — 질문 · 줄 · 라디오 점 · 링크 · 캡션(높이 포함) · 버튼 · 사이 = 갈음된 RC36-Z 7e 를 렌더해 잰 값(예외는 목록으로 · 양쪽 값 고정)', OPTS, async (t) => {
  const [r] = await walk();
  assert.equal(r.code.error, null, `코드 고르는 자리를 못 쟀다: ${r.code.error}`);
  assert.equal(r.comp.error, null, `판을 못 쟀다: ${r.comp.error}`);
  const c = new Map(flat(r.comp.dress));
  const d = new Map(flat(r.code.dress));
  assert.deepEqual([...d.keys()], [...c.keys()], '판·코드 칸 목록이 다르다(구조가 달라졌다)');
  assert.equal(new Set(EXCEPTIONS.map((e) => e.path)).size, EXCEPTIONS.length, '예외 경로가 겹친다');
  for (const e of EXCEPTIONS) assert.ok(c.has(e.path), `예외 경로가 칸에 없다: ${e.path}`);
  const exSet = new Set(EXCEPTIONS.map((e) => e.path));
  const diffs = [...c.keys()].filter((k) => !exSet.has(k) && c.get(k) !== d.get(k)).map((k) => `${k}: 판 ${c.get(k)} ↔ 코드 ${d.get(k)}`);
  assert.deepEqual(diffs, [], '목록에 없는 칸이 판과 다르다 — 코드 결함인지 판 결함인지 적어 예외로 올리거나 코드를 고쳐라(감독)');
  /* 예외 칸 = 양쪽 값 고정 — 판 재임포트 · 코드 수선(또는 다른 값으로 이동) 둘 다 여기서 운다. 같아졌으면 「예외를 지워라」. */
  for (const e of EXCEPTIONS) {
    assert.notEqual(c.get(e.path), d.get(e.path), `${e.path}: 판 = 코드가 됐다 — 예외를 지워라`);
    assert.equal(c.get(e.path), e.comp, `${e.path}: 판 값이 바뀌었다(재임포트) — 예외를 다시 판단`);
    assert.equal(d.get(e.path), e.code, `${e.path}: 코드 값이 바뀌었다 — 예외를 다시 판단`);
  }
  /* 판 점 = 네이티브 라디오 → UA 마진 산수가 예외 ua 셋의 근거다(판이 커스텀 점으로 바뀌면 여기서 운다). */
  const n = r.comp.native;
  assert.ok(n && n.appearance === 'auto', '판의 점이 네이티브 라디오가 아니다 — native · ua 예외를 다시 판단');
  assert.deepEqual(n.checked, [true, false, false], '판 프레임의 고른 줄이 첫째(친구)가 아니다');
  const [mt, mr, mb, ml] = n.margin.split(' ').map(parseFloat);
  for (const i of [0, 1, 2]) {
    const cr = r.comp.dress.rows[i]; const dr = r.code.dress.rows[i];
    assert.equal(cr.padL - dr.padL, ml, `줄 ${i + 1} padL 차 ≠ 판 UA 왼쪽 마진 ${ml}`);
    assert.equal(cr.dot.toLabel - dr.dot.toLabel, mr, `줄 ${i + 1} 점→이름 차 ≠ 판 UA 오른쪽 마진 ${mr}`);
    assert.equal(cr.dot.midY - dr.dot.midY, (mt - mb) / 2, `줄 ${i + 1} 점 세로 어긋남 ≠ (위-아래 마진)/2`);
  }
  /* 고른 줄의 점 색 — 계산값 비교가 못 보는 칸의 대용(판 accent-color = 코드 6px 고리 색). */
  assert.equal(n.accent, r.code.dress.rows[0].dot.borderColor, '판 accent-color ≠ 코드 고른 점 색');
  t.diagnostic(`VALUES compared ${c.size - exSet.size} (+ 예외 칸 양쪽 값 고정 ${EXCEPTIONS.length}) · exceptions ${EXCEPTIONS.length} (code ${EXCEPTIONS.filter((e) => e.side === 'code').length} · comp ${EXCEPTIONS.filter((e) => e.side === 'comp').length} · unmeasurable ${EXCEPTIONS.filter((e) => e.side === 'unmeasurable').length}) · 칸 ${c.size}`);
});

/* ★F2z — 갈음 선언이 7e 를 처분했다(0433 §3-2 단계 2 CN → 3 F2R). 옛 F2z(DS-2b1 ⑥ 해제 보류)는 「반입 선언이 7e 를 처분하지 않았다 · 예외 7(+1)」 을 잠갔다 —
   ⚠️CN(`92ca3fc`)이 선언을 넣었는데도 **초록이었다**: 옛 단언은 `supersedes`(RC32-V 의 22 계열 갈음)만 봐서 새 필드 `canonSupersedes` 를 **못 봤다**(관측 대상 < 재려는 것).
   이제 ① 갈음 선언이 (live-Lumi-v2, 7e) 쌍을 `replaced` 로 처분했고(`canonDisposition` · 처분 문제 0) ② 이 파일이 읽는 판 파일이 **그 선언이 가리킨 파일**이고
   ③ 예외 개수는 **목록에서 센다**(못박는 숫자 0 — 옛 `assert.equal(EXCEPTIONS.length, 7)` 이 DS-2a 때 빨강이 된 전례 a6e1c9f) · 예외마다 양쪽 값 · 누구 쪽 결함인지 · 사유가 있다. */
test('F2z ★갈음 선언이 7e 를 처분했다 · 비교 판 = 선언이 고른 반입본 · 예외는 목록에서 센다(칸마다 사유)', async (t) => {
  const { canonIdOverlap, canonDisposition, knownOf } = await import('../tools/_comp-incoming.mjs');
  const k = knownOf(COMP_FILE);
  assert.ok(k && k.boards.includes(BOARD_ID), `반입본 ${COMP_FILE} 에 ${BOARD_ID} 판이 없다(등재 변경)`);
  const disp = canonDisposition([{ req: k.req, boards: k.boards }], [k], ROOT, {}, []);
  assert.deepEqual(disp.problems, [], '갈음 선언 처분에 문제가 있다');
  const rep = disp.replaced.filter((x) => x.id === BOARD_ID);
  assert.deepEqual(rep.map((x) => `${x.req}:${x.id}@${x.tag}`), [`${k.req}:${BOARD_ID}@v2`], '선언이 (live-Lumi-v2, 7e) 쌍을 갈음으로 처분하지 않았다');
  assert.match(rep[0].sha256, /^[0-9a-f]{64}$/, '갈음 선언에 판 구간 sha256 이 없다');
  /* 같은 id 의 v1 7e 는 **다른 판**(로딩 스켈레톤)이다 — 갈음이 아니라 동명이판으로 처분됐다. */
  assert.deepEqual(disp.sameName.filter((x) => x.id === BOARD_ID).map((x) => x.tag), ['v1'], 'v1 7e 가 동명이판으로 처분되지 않았다');
  /* 라이브 v2 에 7e 는 아직 있다(갈음돼 정본이 아닐 뿐) — 이 시험은 그 판을 더 읽지 않는다(COMP_URL 은 반입 경로). */
  assert.ok(canonIdOverlap([BOARD_ID])[0].in.includes('v2'), '라이브 v2 7e 가 사라졌다 — 갈음 선언이 낡았다(감독)');
  assert.ok(COMP_URL.startsWith(`/${INCOMING_REL}/`) && !COMP_URL.includes('live-'), '비교 판 경로가 반입본이 아니다');
  const sides = Object.fromEntries(['code', 'comp', 'unmeasurable'].map((sd) => [sd, EXCEPTIONS.filter((e) => e.side === sd).length]));
  assert.equal(Object.values(sides).reduce((a, b) => a + b, 0), EXCEPTIONS.length, '예외 side 가 code · comp · unmeasurable 이 아닌 것이 있다');
  for (const e of EXCEPTIONS) assert.ok(e.why && e.why.length > 20 && 'comp' in e && 'code' in e, `${e.path}: 사유·양쪽 값이 없다`);
  t.diagnostic(`갈음 선언이 7e 를 처분했다(${k.req} · sha ${rep[0].sha256.slice(0, 12)}…) · 비교 판 ${COMP_FILE} 폭 ${VIEWPORT} · 예외 ${EXCEPTIONS.length} (${JSON.stringify(sides)}) — 옛 8 → 0(전부 판 = 코드) + 새로 드러난 칸 ${EXCEPTIONS.length}`);
});

test('F2y ★15f 캡션 두 줄 — 판·코드 모두 2 줄(줄높이 × 2) · `<br>` 1 · 줄 = 키 둘 · 줄 사이 공백 0 · 캡션 칸 예외 0', OPTS, async () => {
  assert.deepEqual(EXCEPTIONS.filter((e) => e.path.startsWith('caption.')).map((e) => e.path), [], 'F2x 캡션 예외가 되살아났다 — 15f 는 판과 같은 2 줄이다(캡션 칸은 판 = 코드 — 옛 CT-1 caption.color 예외는 갈음 판에서 사라졌다)');
  const [r] = await walk();
  const line = parseFloat(r.comp.dress.caption.line);
  assert.equal(parseFloat(r.code.dress.caption.line), line);
  assert.ok(Math.abs(r.comp.dress.caption.h - 2 * line) < 0.6, `판 캡션이 2 줄이 아니다: ${r.comp.dress.caption.h}`);
  assert.ok(Math.abs(r.code.dress.caption.h - 2 * line) < 0.6, `코드 캡션이 2 줄이 아니다: ${r.code.dress.caption.h}`);
  assert.equal(r.code.captionLines.br, 1, '코드 캡션 `<br>` 수');
  assert.equal(r.comp.captionLines.br, 1, '판 캡션 `<br>` 수');
  assert.deepEqual(r.code.captionLines.lines, [KO.faceNote1, KO.faceNote2], '코드 캡션 줄 ≠ 키 둘');
  assert.deepEqual(r.comp.captionLines.lines, [KO.faceNote1, KO.faceNote2], '판 캡션 줄 ≠ 키 둘(판이 바뀌었다)');
  assert.equal(r.code.captionLines.raw, KO.faceNote1 + KO.faceNote2, '두 줄 사이에 공백이 끼었다');
});

test('F6 ★15f 글자 변경 0 — faceNote1 + 「 」 + faceNote2 = 옛 faceNote 바이트 동일(ko · vi) · 옛 키 0', () => {
  const OLD_KO = '고른 관계에 따라 첫 질문이 달라져요. 오늘 하루는 그대로예요.';
  const OLD_VI = '[VI-TODO] Câu hỏi đầu đổi theo quan hệ đã chọn. Cả ngày vẫn giữ nguyên.';
  const VI = JSON.parse(readFileSync(join(ROOT, 'i18n/vi.json'), 'utf8')).v2steps;
  assert.equal(`${KO.faceNote1} ${KO.faceNote2}`, OLD_KO);
  /* ★G3 — 두 줄 모두 [VI-TODO] 표지가 붙는다(번역 대기). 표지를 벗겨 합친 글자 = 옛 값(표지 벗김) 바이트 동일. */
  const strip = (s) => s.replace(/\[VI-TODO\] ?/g, '');
  assert.ok(VI.faceNote1.startsWith('[VI-TODO]') && VI.faceNote2.startsWith('[VI-TODO]'), 'vi 두 줄 모두 [VI-TODO] 표지');
  assert.equal(`${strip(VI.faceNote1)} ${strip(VI.faceNote2)}`, strip(OLD_VI));
  assert.ok(KO.faceNote1.endsWith('달라져요.') && !KO.faceNote2.startsWith(' ') && !KO.faceNote1.endsWith(' '), '줄바꿈 자리 = 「달라져요.」 뒤');
  assert.ok(!('faceNote' in KO) && !('faceNote' in VI), '옛 키 faceNote 가 남아 있다');
});

test('F3 ★손 — 줄 = 고르기만 · 걸음 시작 = 고른 면 · 안 고르고 시작 = 고르지 않는 길 · 링크 = 바로', OPTS, async () => {
  const [r] = await walk();
  for (const face of FACES) {
    const p = r.paths[face];
    assert.deepEqual(p.errors, [], `${face}: pageerror`);
    assert.deepEqual(p.afterRowClick, { steps: 0, checked: [face], pickerVisible: true }, `${face}: 줄을 누르면 고르기만 해야 한다`);
    assert.ok(p.hasStart, `${face}: 「걸음 시작」 버튼이 없다`);
    assert.ok(p.stepsAfter > 0, `${face}: 걸음 시작 뒤 걸음이 안 섰다`);
    assert.equal(p.headChip, face, `${face}: 머리 칩이 고른 면이 아니다`);
  }
  assert.ok(r.paths.bare.hasStart && r.paths.bare.stepsAfter > 0, '안 고르고 걸음 시작 — 걸음이 안 섰다(막다른 길)');
  assert.equal(r.paths.bare.headChip, null, '안 고르고 시작 = 고르지 않는 길(칩 0)');
  assert.ok(r.paths.skip.stepsAfter > 0, '링크 — 걸음이 안 섰다');
  assert.equal(r.paths.skip.headChip, null, '링크 = 고르지 않는 길(칩 0)');
});

test('F4 ★저장 불변 — 다섯 길의 궁합 액션 레코드가 같다 · 면이 든 저장 값 0', OPTS, async (t) => {
  const [r] = await walk();
  const ref = r.paths.skip.store;
  t.diagnostic(`STORE skip ${JSON.stringify(ref)}`);
  assert.equal(ref.recs.length, 1, '링크 길에 궁합 액션 레코드가 하나가 아니다');
  assert.ok(Array.isArray(ref.recs[0].picks?.cards) && ref.recs[0].picks.cards.length === 2, 'picks 두 장이 아니다');
  for (const how of [...FACES, 'bare']) assert.deepEqual(r.paths[how].store, ref, `${how}: 저장이 링크 길과 다르다`);
  for (const how of [...FACES, 'skip', 'bare']) assert.deepEqual(r.paths[how].store.faceHits, [], `${how}: 면이 저장됐다`);
});

test('F5 원자료 3 회 동일', OPTS, async () => {
  const runs = await walk();
  assert.equal(runs.length, RUNS);
  for (let i = 1; i < runs.length; i += 1) assert.deepEqual(runs[i], runs[0], `회차 ${i + 1} 원자료가 1 회차와 다르다`);
});
