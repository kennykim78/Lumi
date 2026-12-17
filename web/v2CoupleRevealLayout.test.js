import { afterCoupleCopy } from '../tools/measure/0451-couple-copy-expectations.mjs';
/**
 * 궁합 면 걸음 ④ 이해 — **{story} 자리 · 배지 줄 8f** 잠금 — ★판정 `0332 §9-1` D4 · `§9` 네 자리 결정 2 · `§10-1` 기준 ①②
 *   · 컴프 RC21-I `13d` ⓒ(r2) · RC16-D `8f`(배지 줄).
 *
 *   R0 대조군·글꼴 — 컴프 13d ⓒ 이해 카드의 차례가 이해 → {understand} → {story} → 가름선 → 풀이 → {interp} 이다 ·
 *      배지 줄(`data-role="score"`)은 카드 **밖**(카드의 다음 형제) · 13d 배지 줄 옷 = 8f 배지 줄 옷(두 판이 같은 말을 한다) ·
 *      코드 글꼴 적재(`web/v2FontProbe.js` — 대기 + 잰 글자 커버리지) · pageerror 0.
 *   R1 ★{story} 자리 — 코드 이해 걸음 안 차례 = 걸음 라벨 → 본문({understand}) → {story} → 풀이 라벨 → {interp} (**붙어서**) ·
 *      {story} 하나 · 새 라벨 0(라벨 수 = 걸음 라벨 하나 + 풀이 라벨 하나) · 본문 → {story} 사이 = 컴프 {understand} → {story} 사이.
 *   R2 ★배지 줄 = 카드 밖 「나의 오늘」 + {score} — 줄의 바로 앞 형제 = 이해 걸음(카드) · 줄은 걸음 카드 안에 없다 ·
 *      「나의 오늘」 노드 문서 전체 1(★제외 하나 = 걸음 ① 카드 틀 라벨 · 0332 §9-1 D3 · 따로 셈) · 줄 글자 = 라벨 + 배지뿐 · 라벨 글자 = ko `v2steps.myToday` = 컴프 13d·8f 라벨 글자 ·
 *      카드 → 줄 사이 = 컴프 카드 → 줄 사이.
 *   R3 ★배지 줄 옷 = 컴프 13d ⓒ — 점(크기·색·반경) · 라벨(크기·굵기·색·글꼴) · 알약(크기·굵기·색·바탕·테두리·반경·안쪽) ·
 *      줄 정렬(가로 가운데 · 세로 가운데 · 사이) · 줄 너비 = 앞 카드 너비.
 *
 * ★대조군 = **컴프를 직접 렌더해 잰 값** — ⛔값을 이 파일에 베끼지 않는다. 판은 `id` 로 · 라벨은 `data-role="pairLabel"` ·
 *   배지 줄은 `data-role="score"`(13d) · 8f 는 「나의 오늘」 글자 잎의 부모로 집는다(못 찾거나 수가 다르면 던진다).
 * ⚠️★**이 자가 안 보는 것**: 13d ⓐⓑ(누르기 전·진행 중 — 0334 B2 의 드러내기 세 상태 잠금이 든다 · 이 자는 「구를 만지기」 뒤 ⓒ 만 잰다) · 구(수정구) ·
 *   흰 카드 틀 옷(0334 §3 B5 — web/v2CoupleWhiteCard.test.js · R1 차례는 그 틀 자식으로 잰다) · {story}·{understand} 글자 옷(본문 옷은 D2 밖이고 두 슬롯이 한 규칙) ·
 *   다른 걸음 · 360 뷰포트 · vi · 다크 · 면 고른 길(표본은 전부 「고르지 않음」) · 배지 **어느 밴드인가**(`v2CoupleSteps.test.js` P6).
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
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const LABEL = KO.v2steps.myToday;
const COMP_LABEL = '나의 오늘';   // 컴프(13d·8f) 글자 = 확정 문구(0451 W2) 이전 판. 코드 라벨과는 전후표로만 잇는다
const COUPLE_COMP = 'incoming/RC21-I-couple.dc.html';
const TODAY_COMP = 'incoming/RC16-D-today-steps.dc.html';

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

/* 표본 셋 — D2 와 같은 생일(선 걸음 넷 · 셋 · 둘 · 셋 다 이해 걸음이 선다 · 기대 걸음은 화면이 센다). */
const SAMPLES = Object.freeze({
  base: { me: { birth: '1990-05-17', hour: 10 }, target: '1985-02-12', face: 'none' },
  onlyB: { me: { birth: '1990-05-17', hour: 10 }, target: '1960-07-07', face: 'none' },
  onlyA: { me: { birth: '1960-01-06' }, target: '1985-02-12', face: 'none' },
});

/**
 * 배지 줄 옷 — 컴프·코드 **같은 함수**(페이지 안 · 바깥 변수 0). 점은 컴프 = 첫 span · 코드 = 줄 ::before.
 * @param {{sel?:string, mode:'comp13d'|'comp8f'|'code', label?:string}} arg 13d = 줄 선택자 · 8f = 판 id + 라벨 글자 · 코드 = 보이는 줄
 */
function badgeStyleInPage({ sel: rowSel, mode, label: lab }) {
  const round = (v) => Math.round(v * 100) / 100;
  let row; let dot; let label; let pill;
  if (mode === 'comp13d') {
    row = document.querySelector(rowSel);
    if (!row) return { error: `no ${rowSel}` };
    [dot, label, pill] = row.children;
  } else if (mode === 'comp8f') {
    const board = document.getElementById(rowSel);
    if (!board) return { error: `no board ${rowSel}` };
    const leaves = [...board.querySelectorAll('span')].filter((s) => s.children.length === 0 && s.textContent.trim() === lab);
    if (leaves.length !== 1) return { error: `8f label leaves ${leaves.length}` };
    label = leaves[0];
    row = label.parentElement;
    [dot, , pill] = row.children;
  } else {
    row = [...document.querySelectorAll('.v2-step__score-row')].find((e) => !!e.offsetParent);
    if (!row) return { error: 'no visible score row' };
    [label, pill] = row.children;
    dot = null;
  }
  if (!row || !label || !pill) return { error: 'badge row parts missing' };
  const rcs = getComputedStyle(row);
  const dcs = dot ? getComputedStyle(dot) : getComputedStyle(row, '::before');
  const lcs = getComputedStyle(label);
  const pcs = getComputedStyle(pill);
  const card = row.previousElementSibling;
  const rr = row.getBoundingClientRect();
  const cr = card ? card.getBoundingClientRect() : null;
  return {
    row: { display: rcs.display, justify: rcs.justifyContent, align: rcs.alignItems, gap: rcs.columnGap,
      widthEqCard: cr ? round(rr.width) === round(cr.width) : null, fromCard: cr ? round(rr.top - cr.bottom) : null },
    dot: { w: dcs.width, h: dcs.height, bg: dcs.backgroundColor, radius: dcs.borderRadius, content: dot ? 'element' : dcs.content },
    label: { text: label.textContent.trim(), size: lcs.fontSize, weight: lcs.fontWeight, color: lcs.color,
      family: lcs.fontFamily.split(',')[0].trim().replace(/["']/g, '') },
    pill: { size: pcs.fontSize, weight: pcs.fontWeight, color: pcs.color, bg: pcs.backgroundColor,
      border: `${pcs.borderTopWidth} ${pcs.borderTopStyle} ${pcs.borderTopColor}`, radius: pcs.borderRadius,
      pad: [pcs.paddingTop, pcs.paddingRight, pcs.paddingBottom, pcs.paddingLeft].join(' '),
      family: pcs.fontFamily.split(',')[0].trim().replace(/["']/g, '') },
  };
}

/** 컴프 13d ⓒ — 이해 카드 차례 · 배지 줄 자리. 페이지 안 · 바깥 변수 0. */
function compCardInPage() {
  const round = (v) => Math.round(v * 100) / 100;
  const board = document.getElementById('13d');
  if (!board) return { error: 'no board 13d' };
  const labels = [...board.querySelectorAll('[data-role="pairLabel"]')];
  if (labels.length !== 2) return { error: `13d pairLabel ${labels.length}` };
  const card = labels[0].parentElement.parentElement;
  const kind = (el) => {
    const pl = el.querySelector('[data-role="pairLabel"]');
    if (pl) return `label:${pl.textContent.trim()}`;
    const txt = el.textContent.trim();
    if (!txt && el.getBoundingClientRect().height <= 2) return 'rule';
    return `slot:${txt}`;
  };
  const kids = [...card.children];
  const understand = kids.find((k) => k.textContent.trim() === '{understand}');
  const story = kids.find((k) => k.textContent.trim() === '{story}');
  const scoreRows = [...board.querySelectorAll('[data-role="score"]')];
  const row = scoreRows[0] || null;
  return {
    order: kids.map(kind),
    understandToStory: understand && story ? round(story.getBoundingClientRect().top - understand.getBoundingClientRect().bottom) : null,
    scoreRows: scoreRows.length,
    rowAfterCard: !!row && row.previousElementSibling === card,
    rowInCard: !!row && card.contains(row),
    rowText: row ? row.textContent.replace(/\s+/g, '') : null,
  };
}

/** 코드 — 지금 보이는 이해 걸음의 차례 · 배지 줄 자리. 페이지 안 · 바깥 변수 0. */
function codeCardInPage(label) {
  const round = (v) => Math.round(v * 100) / 100;
  const step = [...document.querySelectorAll('[data-couple-step="understand"]')].find((e) => !!e.offsetParent);
  if (!step) return { step: null };
  /* ★이해 → {understand} → {story} → 풀이 → {interp} 는 흰 카드 틀 안이다(0334 §3 B5 · 13d ⓒ) — 차례는 틀 자식으로 잰다. */
  const card = step.querySelector(':scope > .v2-couple__card');
  const kids = card ? [...card.children] : [];
  const idx = (sel) => kids.findIndex((k) => k.matches(sel));
  const body = card ? card.querySelector(':scope > .v2-step__body') : null;
  const story = card ? card.querySelector(':scope > .v2-step__story') : null;
  const rows = [...document.querySelectorAll('.v2-step__score-row')].filter((e) => !!e.offsetParent);
  const row = rows[0] || null;
  /* ★제외 하나(실행 규칙 5): 걸음 ① 두 카드의 왼쪽 틀 라벨(.v2-couple__today-card · 정본 7e ④ · 13b · 0332 §9-1 D3)은
     같은 글자의 다른 요소({signal0} 카드 틀)라 배지 라벨 셈에서 뺀다 — 뺀 수는 cardLabelLeaves 로 따로 남긴다. */
  const allLeaves = [...document.body.querySelectorAll('*')].filter((el) => el.children.length === 0 && el.textContent.trim() === label);
  const cardLeaves = allLeaves.filter((el) => !!el.closest('.v2-couple__today-card'));
  const leaves = allLeaves.filter((el) => !cardLeaves.includes(el));
  return {
    cardLabelLeaves: cardLeaves.length,
    cardLabelVisible: cardLeaves.filter((el) => !!el.offsetParent).length,
    step: 'understand',
    order: {
      stepLabel: idx('.v2-step__step-label'), body: idx('.v2-step__body'), story: idx('.v2-step__story'),
      interpLabel: idx('.v2-step__interp-label'), interp: idx('.v2-step__interp'),
    },
    storyCount: step.querySelectorAll('.v2-step__story').length,
    labelCount: step.querySelectorAll('.v2-step__step-label, .v2-step__interp-label').length,
    bodyToStory: body && story ? round(story.getBoundingClientRect().top - body.getBoundingClientRect().bottom) : null,
    scoreRows: rows.length,
    rowAfterCard: !!row && row.previousElementSibling === step,
    rowInCard: !!row && !!row.closest('.v2-step'),
    rowText: row ? row.textContent.replace(/\s+/g, '') : null,
    scoreText: row && row.querySelector('.v2-step__score') ? row.querySelector('.v2-step__score').textContent.trim() : null,
    labelLeaves: leaves.length,
    labelVisible: leaves.filter((el) => !!el.offsetParent).length,
  };
}

let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
    const { fontsInPage } = await import('./v2FontProbe.js');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const cctx = await browser.newContext({ viewport: { width: 1600, height: 1200 } });
      const cpage = await cctx.newPage();
      await cpage.goto(`${base}/_comp-import/${COUPLE_COMP}`, { waitUntil: 'load' });
      await cpage.evaluate(() => document.fonts.ready);
      const comp = {
        card: await cpage.evaluate(compCardInPage),
        badge13d: await cpage.evaluate(badgeStyleInPage, { sel: '[id="13d"] [data-role="score"]', mode: 'comp13d' }),
      };
      await cpage.goto(`${base}/_comp-import/${TODAY_COMP}`, { waitUntil: 'load' });
      await cpage.evaluate(() => document.fonts.ready);
      comp.badge8f = await cpage.evaluate(badgeStyleInPage, { sel: '8f', mode: 'comp8f', label: COMP_LABEL });
      await cctx.close();

      const code = {};
      for (const [name, s] of Object.entries(SAMPLES)) {
        const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
        await fixClock(ctx);
        const seed = { 'lumi:anonId': 'anon_fixed_0332d4', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': s.me.birth };
        if (s.me.hour != null) seed['lumi:selfBirthHour'] = String(s.me.hour);
        seed['lumi:flagOverrides'] = JSON.stringify({ v2Art: false, v2Category4: false }); // 컴프 대조(옛 그림) — v2Art 끔 고정
        await ctx.addInitScript((sd) => {
          localStorage.clear();
          for (const [k, v] of Object.entries(sd)) localStorage.setItem(k, v);
        }, seed);
        const page = await ctx.newPage();
        page.setDefaultTimeout(15000);
        const errors = [];
        page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
        await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
        await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
        await page.locator('#v2c-target').click();
        await page.locator('#v2c-target').type(s.target.replace(/-/g, ''), { delay: 5 });
        await page.locator('.v2-skeleton__go').click();
        await page.locator(`.v2-steps__picker [data-face="${s.face}"]`).first().waitFor({ state: 'visible' });
        await page.locator(`.v2-steps__picker [data-face="${s.face}"]`).first().click();
        await page.locator('.v2-steps__steps > *').first().waitFor({ state: 'attached' });
        for (let i = 0; i < 4; i += 1) {
          if (await page.locator('[data-couple-step="understand"]:not([hidden])').count()) break;
          /* ★걸음 ① 은 굴린 뒤에 「다음」이 선다(0332 §9-1 D3 · 13b) — 사람처럼 굴린다. */
          const roll = page.locator('.v2-step:not([hidden]) .v2-step__act:visible');
          if (await roll.count()) await roll.first().click();
          const nx = page.locator('.v2-step:not([hidden]) .v2-step__next');
          if (!(await nx.count())) break;
          await nx.first().click();
        }
        /* ★★이해 걸음은 드러내기 세 상태다(0334 §3 B2 · 13d ⓐⓑⓒ) — 사람처럼 「구를 만지기」를 누르고 ⓒ 까지 기다린다(이 자는 ⓒ 를 잰다). */
        const touch = page.locator('[data-couple-step="understand"]:not([hidden]) .v2-step__act:visible');
        if (await touch.count()) await touch.first().click();
        await page.locator('[data-couple-step="understand"][data-reveal="done"]').waitFor({ state: 'attached', timeout: 15000 });
        const f = await page.evaluate(fontsInPage);          // ★글꼴 적재 대기(공유 몸)
        const card = await page.evaluate(codeCardInPage, LABEL);
        const badge = await page.evaluate(badgeStyleInPage, { mode: 'code' });
        const probes = badge.error ? [] : [
          { cls: 'v2-step__score-frame', text: badge.label.text, first: badge.label.family, style: 'normal', weight: badge.label.weight, size: badge.label.size },
        ];
        code[name] = { errors, card, badge, fonts: { family: f.family, faces: f.faces, probes } };
        await ctx.close();
      }
      return { comp, code };
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return walked;
}

/** 원자료 — 글꼴 면 목록은 빼고(길다) 나머지 전부. ⛔요약 줄이 아니라 이것을 3 회 비교한다. */
function raw(r) {
  const code = Object.fromEntries(Object.entries(r.code).map(([k, v]) => [k, { errors: v.errors, card: v.card, badge: v.badge }]));
  return { comp: r.comp, code };
}

const OPTS = { skip: SKIP, timeout: 240000 };
/** 컴프 13d ⓒ 이해 카드의 차례(대조군 전제 — 판이 바뀌면 여기서 운다). */
/**
 * 표본별 배지 유무 — ★선언값이다(화면이 정하지 않게). onlyA 는 나의 생시가 없어 A 의 오늘 favor 가 서지 않는다
 * ⇒ {score} 0(규약 8 은 favor 가 있을 때만). 배지 있는 표본이 둘 미만이면 R2·R3 은 공허하다 — R0 이 센다.
 */
const HAS_BADGE = Object.freeze({ base: true, onlyB: true, onlyA: false });
/** 표본별 걸음 ① 카드 유무 — onlyA 는 용신이 안 선다(밴드 uncertain · 0332 §9-1 D3 qa G3). */
const HAS_ATTRACT = Object.freeze({ base: true, onlyB: true, onlyA: false });
const COMP_ORDER = Object.freeze(['label:이해', 'slot:{understand}', 'slot:{story}', 'rule', 'label:풀이', 'slot:{interp}']);

test('R0 ★대조군·글꼴 — 컴프 13d ⓒ 차례 · 배지 줄 카드 밖 · 13d 줄 옷 = 8f 줄 옷 · 코드 글꼴 커버리지 · pageerror 0', OPTS, async (t) => {
  const r = await walk();
  t.diagnostic(`RAW ${JSON.stringify(raw(r))}`);
  const c = r.comp.card;
  assert.equal(c.error, undefined, `컴프 ${c.error}`);
  assert.deepEqual(c.order, COMP_ORDER, '컴프 13d ⓒ 카드 차례 — 대조군이 썩었다');
  assert.equal(c.scoreRows, 1, `컴프 13d 배지 줄 ${c.scoreRows}`);
  assert.equal(c.rowAfterCard, true, '컴프 13d 배지 줄이 카드 다음 형제가 아니다');
  assert.equal(c.rowInCard, false, '컴프 13d 배지 줄이 카드 안이다');
  assert.equal(c.rowText, `${COMP_LABEL}{score}`.replace(/\s+/g, ''), '컴프 13d 배지 줄 글자');
  assert.equal(r.comp.badge13d.error, undefined, `컴프 13d ${r.comp.badge13d.error}`);
  assert.equal(r.comp.badge8f.error, undefined, `컴프 8f ${r.comp.badge8f.error}`);
  const { row: r13, ...s13 } = r.comp.badge13d;
  const { row: r8, ...s8 } = r.comp.badge8f;
  assert.deepEqual(s13, s8, '컴프 13d 배지 줄 옷 ≠ 8f 배지 줄 옷 — 두 판이 갈렸다');
  assert.deepEqual({ ...r13, widthEqCard: null, fromCard: null }, { ...r8, widthEqCard: null, fromCard: null }, '컴프 13d·8f 줄 정렬');
  assert.ok(Object.values(HAS_BADGE).filter(Boolean).length >= 2, '배지 있는 표본 둘 미만 — R2·R3 공허');
  assert.deepEqual(Object.keys(HAS_BADGE).sort(), Object.keys(r.code).sort(), 'HAS_BADGE ≠ 표본 목록');
  const { fontCoverageProblems } = await import('./v2FontProbe.js');
  for (const [name, v] of Object.entries(r.code)) {
    assert.deepEqual(v.errors, [], `${name} pageerror`);
    assert.equal(v.card.step, 'understand', `${name} — 이해 걸음에 못 닿았다(표본 전제)`);
    if (!HAS_BADGE[name]) continue;
    assert.equal(v.badge.error, undefined, `${name} ${v.badge.error}`);
    assert.ok(v.fonts.probes.length > 0, `${name} 글꼴 탐침 0`);
    assert.deepEqual(fontCoverageProblems(v.fonts).problems, [], `${name} 배지 라벨 글꼴`);
  }
});

test('R1 ★{story} 자리 — 이해 → {understand} → {story} → 풀이 → {interp} 붙어서 · {story} 하나 · 새 라벨 0 · 사이 = 컴프', OPTS, async () => {
  const r = await walk();
  for (const [name, v] of Object.entries(r.code)) {
    const o = v.card.order;
    assert.equal(v.card.storyCount, 1, `${name} {story} ${v.card.storyCount}`);
    assert.equal(v.card.labelCount, 2, `${name} 이해 걸음 라벨 ${v.card.labelCount}(걸음 하나 + 풀이 하나 — 새 라벨 0)`);
    assert.ok(o.stepLabel >= 0, `${name} 걸음 라벨 없음`);
    assert.deepEqual(
      [o.body - o.stepLabel, o.story - o.body, o.interpLabel - o.story, o.interp - o.interpLabel], [1, 1, 1, 1],
      `${name} 차례 ${JSON.stringify(o)} — 이해 → {understand} → {story} → 풀이 → {interp} 아님`,
    );
    assert.equal(v.card.bodyToStory, r.comp.card.understandToStory, `${name} {understand} → {story} 사이`);
  }
});

test('R2 ★배지 줄 = 카드 밖 「나의 오늘」 + {score} — 앞 형제 = 이해 걸음 · 라벨 1 · 줄 글자 = 라벨 + 배지 · 카드 → 줄 사이 = 컴프', OPTS, async () => {
  const r = await walk();
  assert.equal(LABEL, afterCoupleCopy('v2steps.myToday', r.comp.badge13d.label.text), 'ko v2steps.myToday ≠ 컴프 13d 라벨');
  assert.equal(LABEL, afterCoupleCopy('v2steps.myToday', r.comp.badge8f.label.text), 'ko v2steps.myToday ≠ 컴프 8f 라벨');
  for (const [name, v] of Object.entries(r.code)) {
    const c = v.card;
    /* 제외 하나(셈 머리) — 걸음 ① 카드 틀 라벨: 문서에 0 또는 1 · 걸음 ④ 에선 안 보인다. */
    assert.equal(c.cardLabelLeaves, HAS_ATTRACT[name] ? 1 : 0, `${name} 걸음 ① 카드 「${LABEL}」 ${c.cardLabelLeaves}`);
    assert.equal(c.cardLabelVisible, 0, `${name} 걸음 ④ 에서 걸음 ① 카드 라벨이 보인다`);
    if (!HAS_BADGE[name]) {
      /* 내 오늘 favor 가 없는 판(나의 생시 없음) = 배지 0 · 라벨만 남지 않는다(맨몸 라벨 0). */
      assert.equal(c.scoreRows, 0, `${name} favor 없는 판에 배지 줄 ${c.scoreRows}`);
      assert.equal(c.labelLeaves, 0, `${name} favor 없는 판에 「${LABEL}」 ${c.labelLeaves}`);
      continue;
    }
    assert.equal(c.scoreRows, 1, `${name} 보이는 배지 줄 ${c.scoreRows}`);
    assert.equal(c.rowAfterCard, true, `${name} 배지 줄 바로 앞 형제가 이해 걸음(카드)이 아니다`);
    assert.equal(c.rowInCard, false, `${name} 배지 줄이 걸음 카드 안이다`);
    assert.equal(c.labelLeaves, 1, `${name} 「${LABEL}」 노드 ${c.labelLeaves}`);
    assert.equal(c.labelVisible, 1, `${name} 「${LABEL}」 보임 ${c.labelVisible}`);
    assert.ok(c.scoreText, `${name} {score} 없음`);
    assert.equal(c.rowText, `${LABEL}${c.scoreText}`.replace(/\s+/g, ''), `${name} 배지 줄 글자 '${c.rowText}'`);
    assert.equal(v.badge.label.text, LABEL, `${name} 배지 앞 라벨 글자`);
    assert.equal(v.badge.row.fromCard, r.comp.badge13d.row.fromCard, `${name} 카드 → 배지 줄 사이`);
  }
});

test('R3 ★배지 줄 옷 = 컴프 13d ⓒ — 점 · 라벨 · 알약 · 줄 정렬 · 줄 너비 = 카드 너비', OPTS, async () => {
  const r = await walk();
  const comp = r.comp.badge13d;
  assert.equal(comp.row.widthEqCard, true, '컴프 13d 줄 너비 ≠ 카드 너비 — 대조군 전제');
  for (const [name, v] of Object.entries(r.code)) {
    if (!HAS_BADGE[name]) continue;
    const b = v.badge;
    assert.deepEqual({ ...b.dot, content: null }, { ...comp.dot, content: null }, `${name} 점`);
    assert.deepEqual({ ...b.label, text: null }, { ...comp.label, text: null }, `${name} 라벨 옷`);
    assert.deepEqual(b.pill, comp.pill, `${name} 알약 옷`);
    assert.deepEqual(
      { justify: b.row.justify, align: b.row.align, gap: b.row.gap, widthEqCard: b.row.widthEqCard },
      { justify: comp.row.justify, align: comp.row.align, gap: comp.row.gap, widthEqCard: comp.row.widthEqCard },
      `${name} 줄 정렬`,
    );
  }
});
