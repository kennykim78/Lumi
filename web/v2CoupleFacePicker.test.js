/**
 * 궁합 면 ③ 관계 고르기 — **판 꼴** 잠금 — ★판정 `0334 §2-7` (A) 판대로 · §3 B3 · 컴프 `7e` ③(정본 ① `live-Lumi-v2.dc.html`).
 *
 *   판 ③ = 질문(h1) · 줄 셋(라디오 점 + 이름 · 친구 · 연인 · 일) · 글자 링크 「고르지 않고 볼게요」 · 캡션 · (빈 늘림) · 「걸음 시작」.
 *
 *   F0 대조군 — 컴프 7e 의 폭 430 틀 중 질문 글자(ko `v2steps.faceQuestion`)를 든 틀을 찾았다 · 줄 3 · 링크 · 캡션 · 버튼이 다 있다 ·
 *      판 글자 = ko 키(새 글자 0 · 캡션은 판의 `<br>` 하나 때문에 **공백을 지우고** 비교 — 정규화 1).
 *   F1 ★차례 — 코드 고르는 자리의 보이는 자식 차례 = 판 차례(질문 → 줄 묶음 → 링크 → 캡션 → 버튼).
 *   F2 ★값 — 질문 · 줄(고른 것 / 안 고른 것) · 라디오 점 · 링크 · 캡션 · 버튼 · 사이(질문→줄 · 줄↔줄 · 줄→링크 · 링크→캡션)를
 *      컴프를 직접 렌더해 잰 값과 같다(⛔값을 이 파일에 베끼지 않는다).
 *   F3 ★손 — 줄을 누르면 고르기만 한다(걸음 0 · aria-checked 하나) · 「걸음 시작」 = 고른 면으로 선다(머리 칩 = 고른 면) ·
 *      아무것도 안 고르고 「걸음 시작」 = 고르지 않는 길(머리 칩 0) · 링크 = 바로 고르지 않는 길.
 *   F4 ★저장 불변 — 다섯 길(친구 · 연인 · 일 · 링크 · 안 고르고 시작)의 궁합 액션 레코드(키 · 필드 · picks)가 **서로 같다** ·
 *      면이 든 저장 값 0(면은 저장하지 않는다 · FA 와 같은 규칙) — 시드·카드는 면을 안 본다.
 *   F5 원자료 3 회 동일(시계 · anonId · 생일 고정).
 *
 * ★정규화·제외(세고 적는다 — 실행 규칙 5):
 *   정규화 1 — 캡션 글자 공백 제거(판의 html 들여쓰기 공백 · 줄 구조·공백 0 은 F2y 가 따로 든다).
 *   예외 0 — 옛 F2x(캡션 높이 1 줄 ↔ 2 줄)는 15f(키 둘 + `<br>`)로 지웠다.
 *   제외 1 — 판 틀의 머리 줄(‹ 궁합) · 코드 머리는 고르는 자리 밖(공용 머리 · v2CoupleBack 이 든다).
 *   제외 2 — 판의 빈 늘림(`flex:1`) 과 캡션→버튼 사이: 판 틀 min-height 600 에 매달린 값이라 판에서 잴 수 없다.
 *   제외 3 — 폭은 절대값이 아니라 「칸을 꽉 채운다」로 본다(판 틀 테두리 1 ×2 때문에 판 안쪽 380 ↔ 코드 382).
 * ⚠️★**이 자가 안 보는 것**: 글꼴 이름(판 = 웹 글꼴 · 코드 = 시스템) · 테두리 굵기 1.5 ↔ 1(이 브라우저는 1.5 를 계산값 1 로
 *   내린다 — v2CoupleReveal 머리 주석 · 색으로만 가른다) ·
 *   360 뷰포트 · vi · 다크 · 포커스 링.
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
    const board = document.getElementById('7e');
    if (!board) return { error: 'no 7e' };
    const frames = [...board.querySelectorAll('div')].filter((d) => d.style.width === '430px'
      && [...d.querySelectorAll('h1')].some((h) => h.textContent.trim() === k.q));
    if (frames.length !== 1) return { error: `7e ③ frames ${frames.length}` };
    frame = frames[0];
    q = [...frame.querySelectorAll('h1')].find((h) => h.textContent.trim() === k.q);
    group = q.nextElementSibling;
    rows = group ? [...group.children] : [];
    link = [...frame.children].find((c) => c.textContent.trim() === k.skip) || null;
    caption = link ? link.nextElementSibling : null;
    button = frame.querySelector('button');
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
    gaps: { qToRows: gap(q, group), rowsToLink: gap(group, link), linkToCaption: gap(link, caption) },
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

const K = { q: KO.faceQuestion, skip: KO.faceSkip, head: KO.coupleTitle };

async function codeContext(browser) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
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
  await cpage.goto(`${base}/_comp-import/live-Lumi-v2.dc.html`, { waitUntil: 'load' });
  await cpage.evaluate(() => document.fonts.ready);
  run.comp = await cpage.evaluate(pickerInPage, { mode: 'comp', k: K });
  await cctx.close();

  /* 코드 판 — 판이 「연인」을 고른 꼴이라 코드도 「연인」을 고른 뒤 잰다. */
  const ctx = await codeContext(browser);
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  await toPicker(page, base);
  await page.evaluate(() => document.fonts.ready);
  const lover = page.locator('.v2-steps__picker [data-face="lover"]').first();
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
  assert.equal(r.comp.error, null, `컴프 7e ③ 대조군이 썩었다: ${r.comp.error}`);
  assert.deepEqual(r.comp.texts, {
    q: KO.faceQuestion, rows: [KO.faceFriend, KO.faceLover, KO.faceWork], link: KO.faceSkip,
    caption: (KO.faceNote1 + KO.faceNote2).replace(/\s+/g, ''), start: KO.faceStart,
  });
  /* 판의 「고른 줄」 은 둘째(연인) 하나 — 코드도 연인을 고른 판과 잰다. */
  const bgs = r.comp.dress.rows.map((x) => x.bg);
  assert.ok(bgs[0] === bgs[2] && bgs[1] !== bgs[0], `판의 고른 줄이 둘째가 아니다: ${JSON.stringify(bgs)}`);
});

/* ★의도된 예외(DS-2b1 ④ · 0432 §3-2 · 0431 §3-2 ④ — 정본 개정 = 반입본 RC36-Z 7e): **차례**. 라이브 컴프 7e ③(`live-Lumi-v2.dc.html`)은 질문 → 줄 → 링크 → 캡션 → 시작이고
   반입본 RC36-Z 7e 는 질문 → 설명 두 줄 → 선택지 → 시작 → 건너뛰기다. 코드는 반입본 차례를 따른다(감독 수락 `0432 §4` ③ B-5 ④).
   라이브 컴프는 안 고쳤다(디자인 도구로만 개정 · CLAUDE.md 정본 갈래 ① 「컴프가 마스터」) → 두 차례를 **둘 다 못박는다**(판 = 옛 차례 · 코드 = 새 차례) —
   라이브 컴프가 개정되면 판 못박음이 울어 이 예외를 해제할 때를 알린다. 이 차례 의존 값(gaps 3)은 F2 의 예외 목록에 같이 올렸다. 새 차례 자체는 `web/b5CoupleOrder.test.js` 가 반입본에서 다시 뽑아 잰다. */
const CODE_ORDER = Object.freeze(['q', 'caption', 'rows', 'start', 'link']);
test('F1 ★차례 — 판(라이브 컴프) = 질문 → 줄 묶음 → 링크 → 캡션 → 걸음 시작 · 코드 = 반입본 차례(의도된 예외 1) · 코드 글자 = 판 글자', OPTS, async (t) => {
  const [r] = await walk();
  t.diagnostic(`CODE ${JSON.stringify(r.code)}`);
  assert.deepEqual(r.comp.order, ['q', 'rows', 'link', 'caption', 'start'], '판 차례가 바뀌었다 — 판 읽기를 다시(라이브 컴프가 개정됐다면 DS-2b1 ④ 예외를 해제할 때)');
  assert.equal(r.code.error, null, `코드 고르는 자리를 못 쟀다: ${r.code.error}`);
  assert.deepEqual(r.code.order, CODE_ORDER, '코드 차례가 반입본 7e(질문 → 설명 → 선택지 → 시작 → 건너뛰기)가 아니다');
  assert.notDeepEqual(r.code.order, r.comp.order, '코드 차례가 판과 같아졌다 — 예외가 필요 없어졌다(예외를 지워라)');
  assert.deepEqual(r.code.texts, r.comp.texts);
  assert.deepEqual(r.codeErrors, []);
});

/* ★예외 0 — 옛 예외(caption.h: 판 2 줄 ↔ 코드 1 줄 · F2x)는 **RC23-K 15f**(`v2steps.faceNote` → faceNote1 · faceNote2 · `<br>`)로 사라졌다.
   캡션 높이도 다른 값과 똑같이 판과 같아야 한다(예외 목록은 비었고 빈 채로 둔다 — 다시 생기면 이유를 적고 넣어라). */
/* ★의도된 예외 1건(CT-1 · Kenny 2026-11-14 18:16 「안내·삭제 글자만」): caption.color — 판 7e ③ 은 rgb(140, 135, 127)(3.42:1) · 코드는 `--action-help-fg` rgb(110, 106, 99)(5.15:1).
   판(.dc.html)은 안 고쳤다 → 다음 재임포트가 되돌리지 못하게 **양쪽 값을 F2 끝에서 못박는다**(예외 이유 · 값 고정). */
/* ★의도된 예외 3건 더(DS-2a · 0431 §3-3 · 0432 §3-2 · 정본 = 반입본 RC36-Z 7e): start.size · start.weight · start.h — 판(옛 7e ③)은 17/600 · 높이 59(로즈 위 흰 글자 4.38:1 이지만 「큰 글자」 규칙 이전 값) ·
   코드는 큰 글자 토큰 19/700(`--action-label-on-pastel-*`) · 높이는 줄높이만큼 늘어난다. 판(.dc.html)은 안 고쳤다(재임포트는 반입 행 몫 — 0431 ⓗ 와 같은 처분 · 예외는 정본 개정 판 도착 뒤 해제) →
   **양쪽 값을 F2 끝에서 못박는다**(되돌리는 재임포트 · 코드 복귀 둘 다 잡는다). */
/* ★의도된 예외 3건 더(DS-2b1 ④ · 정본 = 반입본 RC36-Z 7e): gaps.qToRows · gaps.rowsToLink · gaps.linkToCaption — 이 셋은 **차례에 매달린 값**(질문→줄 · 줄→링크 · 링크→캡션 사이)이다.
   코드 차례가 바뀌어(F1 의 예외 · 질문 → 설명 → 선택지 → 시작 → 건너뛰기) 같은 이름의 틈이 다른 요소 쌍을 잰다 → 판과 값을 비교할 수 없다. 새 차례의 틈은 반입본 `gap:16` 과
   코드 `.v2-steps__picker` 의 행 간격을 `web/b5CoupleOrder.test.js` O1 이 따로 잰다(16px). 판(.dc.html)은 안 고쳤다 → 라이브 컴프 개정 뒤 해제. */
const EXCEPTIONS = Object.freeze([
  { part: 'caption', field: 'color', reason: 'CT-1 행동 안내 글자 대비' },
  { part: 'start', field: 'size', reason: 'DS-2a 큰 글자 19 (RC36-Z 7e)' },
  { part: 'start', field: 'weight', reason: 'DS-2a 큰 글자 700 (RC36-Z 7e)' },
  { part: 'start', field: 'h', reason: 'DS-2a 큰 글자 줄높이' },
  { part: 'gaps', field: 'qToRows', reason: 'DS-2b1 ④ 차례 의존(RC36-Z 7e 차례)' },
  { part: 'gaps', field: 'rowsToLink', reason: 'DS-2b1 ④ 차례 의존(RC36-Z 7e 차례)' },
  { part: 'gaps', field: 'linkToCaption', reason: 'DS-2b1 ④ 차례 의존(RC36-Z 7e 차례)' },
]);
const without = (o, field) => { const { [field]: _drop, ...rest } = o; return rest; };

test('F2 ★값 — 질문 · 줄 · 라디오 점 · 링크 · 캡션(높이 포함) · 버튼 · 사이 = 컴프 7e ③ 을 렌더해 잰 값(예외 0)', OPTS, async (t) => {
  const [r] = await walk();
  assert.equal(r.code.error, null, `코드 고르는 자리를 못 쟀다: ${r.code.error}`);
  const c = r.comp.dress;
  const d = r.code.dress;
  const parts = ['q', 'rowsGap', 'link', 'caption', 'start', 'gaps'];
  let compared = 0;
  for (const p of parts) {
    const ex = EXCEPTIONS.filter((e) => e.part === p);
    const cc = ex.reduce((o, e) => without(o, e.field), c[p]);
    const dd = ex.reduce((o, e) => without(o, e.field), d[p]);
    assert.deepEqual(dd, cc, `${p} 가 판과 다르다`);
    compared += Array.isArray(cc) ? cc.length : Object.keys(cc).length;
  }
  for (const i of [0, 1, 2]) {
    assert.deepEqual(d.rows[i], c.rows[i], `줄 ${i + 1} 이 판과 다르다`);
    compared += Object.keys(c.rows[i]).length - 2 + Object.keys(c.rows[i].label).length + Object.keys(c.rows[i].dot).length;
  }
  assert.equal(c.caption.color, 'rgb(140, 135, 127)', '판 캡션 색이 바뀌었다(판 재임포트) — CT-1 예외를 다시 판단');
  assert.equal(d.caption.color, 'rgb(110, 106, 99)', '코드 캡션 색이 --action-help-fg 가 아니다');
  assert.equal(c.start.size, '17px', '판 7e 버튼 크기가 바뀌었다(판 재임포트) — DS-2a 예외를 다시 판단');
  assert.equal(c.start.weight, '600', '판 7e 버튼 굵기가 바뀌었다(판 재임포트) — DS-2a 예외를 다시 판단');
  assert.equal(d.start.size, '19px', '코드 「걸음 시작」 크기가 큰 글자 토큰(19px)이 아니다');
  assert.equal(d.start.weight, '700', '코드 「걸음 시작」 굵기가 큰 글자 토큰(700)이 아니다');
  assert.ok(d.start.h >= c.start.h, `코드 버튼이 판보다 낮다 ${d.start.h} < ${c.start.h}`);
  t.diagnostic(`VALUES compared ${compared} · exceptions ${EXCEPTIONS.length} (${EXCEPTIONS.map((e) => `${e.part}.${e.field}`).join(', ')})`);
});

/* ★F2 예외 해제 보류(DS-2b1 ⑥ · 0432 §3-2) — 사실 두 개를 값으로 못박는다.
   ① 반입본 RC36-Z 의 7e 와 같은 id 의 7e 가 **라이브 정본에도 있다**(`canonIdOverlap` — 세기만 한다 · 도구가 처분하지 않는다).
      ★G1(0433 §4-4): 같은 id 가 v1(로딩 스켈레톤 · 다른 판)과 v2(이 시험이 기대는 판)에 **둘 다** 있다 — 옛 바늘은 v2 를 0 으로 세서 v1 의 7e 에 기대고 있었다.
      이제 근거는 (정본 파일, 판 id) = (live-Lumi-v2, 7e) 쌍으로 못박는다. 갈음 선언 · 예외 해제는 F2R 몫(이 줄은 건드리지 않는다).
   ② 반입 선언(`INCOMING_KNOWN`)은 RC36-Z 의 7e 를 **갈음으로 선언하지 않았다**(`supersedes` 에 22c·22d·22f·22h·22i 만 — 7e 없음 · 정본 갈래 ① 「컴프가 마스터」는 라이브 컴프 몫 ·
   반입 판은 Codex 로컬 사본이라 다음 재임포트가 라이브 7e 를 되돌릴 수 있다).
   ⇒ F2 의 비교 대상을 반입본으로 바꾸면 **정본 갈래 ① 과 부딪친다** → 예외를 안 지운다(개수 7 + 차례 1). 라이브 컴프가 개정되거나 반입 선언이 7e 를 처분하면 이 시험이 울어 **해제할 때**를 알린다. */
test('F2z ★F2 예외 해제 보류 — 라이브 정본에 같은 id 7e 가 있고 반입 선언은 7e 를 처분하지 않았다 · 예외 개수 7(+차례 1)', async (t) => {
  const { canonIdOverlap, knownOf } = await import('../tools/_comp-incoming.mjs');
  const ov = canonIdOverlap(['7e']);
  assert.equal(ov.length, 1, '반입 7e 가 라이브 정본에 없다 — 해제 가능한지 다시 읽어라');
  assert.ok(ov[0].in.includes('v2'), `라이브 v2 정본에 7e 판이 없다(in ${JSON.stringify(ov[0].in)}) — v1 의 7e 는 다른 판이다 · 근거를 다시 읽어라`);
  const k = knownOf('RC36-Z-codex-r3.dc.html');
  assert.ok(k && k.boards.includes('7e'), '반입본 RC36-Z 에 7e 판이 없다(등재 변경)');
  assert.deepEqual(Object.keys(k.supersedes || {}).sort(), ['22c', '22d', '22f', '22h', '22i'], '반입 선언이 7e 를 처분했다(또는 선언이 바뀌었다) — F2 예외 해제를 다시 판단');
  assert.equal(EXCEPTIONS.length, 7);
  t.diagnostic(`F2 예외 ${EXCEPTIONS.length} + F1 차례 1 = 8 (DS-2a 4 → DS-2b1 ④ +4) · 해제 보류 · canonIdOverlap 7e in ${JSON.stringify(ov[0].in)}`);
});

test('F2y ★15f 캡션 두 줄 — 판·코드 모두 2 줄(줄높이 × 2) · `<br>` 1 · 줄 = 키 둘 · 줄 사이 공백 0 · 예외 목록 0', OPTS, async () => {
  assert.deepEqual(EXCEPTIONS.map((e) => `${e.part}.${e.field}`), ['caption.color', 'start.size', 'start.weight', 'start.h', 'gaps.qToRows', 'gaps.rowsToLink', 'gaps.linkToCaption'], 'F2x 캡션 높이 예외가 되살아났다 — 15f 는 판과 같은 2 줄이다(허용 예외 = CT-1 caption.color 하나 + DS-2a start 셋 + DS-2b1 ④ gaps 셋 · 차례 예외 1 은 F1)');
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
