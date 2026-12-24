/**
 * 궁합 **면 축** 잠금 — ★판정 `0329 §2-4` · §3 B2 · 08장 §5(`FACE_AXES` · 고르는 순서 ①②③) · 09장 §1(정정 줄) · 10장 §2.
 *
 *   FA0 ★도달 집합(순수 · 브라우저 없음) — 면마다 `themeFor` × 22 × 정·역 을 ②③ 자리에 대고 **절대수**를 찍는다.
 *       대조군 = 08장 §5 규칙을 **여기서 다시 적은** 축 함수(엔진 `themeFor` 를 안 베낀다) · 22 × 5 면 전부 같아야 한다.
 *   FA1 ★실렌더 — `work` 면 ②③ 뜻 ≠ `none` 면 뜻(표본 = 두 자리 다 갈리는 판) · 각 뜻 = 팩[08장 규칙으로 다시 세운 키]
 *       (카드 = DOM 카드 이름을 팩에서 거꾸로 찾음 · 정역 = DOM 알약 — 화면·엔진 트레이스를 안 거친다).
 *   FA2 ★실렌더 — `friend` = `lover` = `none` 의 ②③④ DOM(outerHTML)이 **같다**(08장 §5 설계 잠금 · 걷기 2 전 대조군).
 *   FA3 ★`picks` 불변 — 네 면 모두 ②③ 카드 이름 같음 · 저장된 `picks` 같음(10장 §2 `setPicksOnce` · 면은 렌즈).
 *   FA4 ★뮤테이션 — 면을 `judgePair` 에 안 넘기는 사본(화면 모듈 한 줄)을 같은 하네스로 돌리면 FA1 이 운다.
 *   원자료 3 회 동일(요약 아님 · 전체 스냅숏).
 * ⚠️★**이 자가 안 보는 것**: 뜻 **글자의 참**(0330 글자 표) · 걸음 ① 질문(면마다 다른 것이 설계 · 비교 밖) ·
 *   면 선택 저장 — 면은 **저장되지 않는다**(아래 FA3 이 저장 레코드의 키를 원자료로 찍는다 · 판단 아님) · vi · 픽셀.
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { MAJORS } from '../engine/tarot2/ontology.js';
import { themeFor } from '../engine/tarot2/spread.js';
/* 0394 SS — 상대 칸 선택 칸(부르는 이름 · 태어난 시)이 접힌 두 행으로 선다(판 RC29-S 20a ⓐ) · 행을 눌러 편 뒤 채운다. */
const OPEN_FOLD = () => { for (const r of [...document.querySelectorAll('[data-act="optRow"]')]) r.click(); if (document.activeElement) document.activeElement.blur(); };   // 편 칸이 가져간 포커스를 놓는다(앞 판 = 처음 포커스 0)

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const TAROT = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/tarot.json'), 'utf8'));
const SCREEN_REL = '/web/screens/v2-couple-steps.js';
const SCREEN_SRC = readFileSync(join(ROOT, SCREEN_REL), 'utf8');

/* ── 08장 §5 를 여기서 다시 적는다(대조군 · 엔진 상수를 안 빌린다) ─────────────── */
/** 면 → theme 축(08장 §5 101 행) · `none` = 스프레드 기본 면 `couple`(0329 §2-4 규칙). */
const FACE_AXES_DEF = Object.freeze({
  none: ['love'], couple: ['love'], friend: ['love'], lover: ['love'], work: ['work'],
});
/** theme 축 → 뜻 키(08장 §5 표 · `flow` → `core` 접힘). */
const THEME_TO_MEANING_DEF = Object.freeze({ love: 'love', work: 'work', self: 'self', flow: 'core' });
/** 고르는 순서 ① primary · ② secondary · ③ `core` 폴백(08장 §5 112 행). */
export function axisByDef(card, face) {
  const axes = FACE_AXES_DEF[face];
  if (!axes) throw new Error(`모르는 면 ${face}`);
  if (axes.includes(card.theme.primary)) return THEME_TO_MEANING_DEF[card.theme.primary];
  if (axes.includes(card.theme.secondary)) return THEME_TO_MEANING_DEF[card.theme.secondary];
  return 'core';
}
const ENGINE_FACE = (face) => (face === 'none' ? 'couple' : face);
const FACES = Object.freeze(['none', 'friend', 'lover', 'work']);
const ORIENT = Object.freeze(['up', 'rev']);

/** 면 하나가 ②③ 에서 닿는 뜻 키 집합 — 22 × 정·역(자리 둘은 같은 규칙이라 같은 집합 · 둘 다 센다). */
export function reachable(face, axisOf) {
  const out = new Set();
  for (const pos of ['aToB', 'bToA']) {
    for (const c of MAJORS) for (const o of ORIENT) out.add(`${pos}|tarot.${c.id}.${o}.${axisOf(c, face)}`);
  }
  return out;
}

test('FA0 ★도달 집합 절대수 — 면마다 themeFor × 22 × 정·역(②③) · work ≠ none 카드 수 · 08장 규칙 재계산 = themeFor', (tc) => {
  assert.equal(MAJORS.length, 22, '메이저 22 가 아니다');
  /* 대조군 먼저 — 08장 규칙 재계산이 엔진 themeFor 와 22 × 5 면 전부 같은가. */
  let compared = 0;
  for (const face of ['couple', 'friend', 'lover', 'work']) {
    for (const c of MAJORS) {
      assert.equal(themeFor(c, face).axis, axisByDef(c, face), `${c.id} × ${face}`);
      compared += 1;
    }
  }
  assert.equal(compared, 88);
  const engineAxis = (c, face) => themeFor(c, ENGINE_FACE(face)).axis;
  const sets = {};
  for (const face of FACES) {
    sets[face] = reachable(face, engineAxis);
    const keys = [...sets[face]].map((k) => k.split('|')[1]);
    const perPos = new Set(keys).size;
    const byAxis = {};
    for (const k of new Set(keys)) { const ax = k.split('.').pop(); byAxis[ax] = (byAxis[ax] || 0) + 1; }
    tc.diagnostic(`REACH ${face}: 자리×키 ${sets[face].size} · 뜻 키 ${perPos} · 축별 ${JSON.stringify(byAxis)}`);
    assert.equal(perPos, 44, `${face}: 면 하나 = 22 × 정·역 = 44`);
    for (const k of new Set(keys)) assert.equal(typeof TAROT[k], 'string', `팩에 ${k} 가 없다`);
  }
  const union = new Set([...sets.none, ...sets.work].map((k) => k.split('|')[1]));
  tc.diagnostic(`REACH none ∪ work 뜻 키 ${union.size}`);
  const diff = MAJORS.filter((c) => engineAxis(c, 'work') !== engineAxis(c, 'none'));
  const same = MAJORS.filter((c) => engineAxis(c, 'work') === engineAxis(c, 'none'));
  tc.diagnostic(`REACH work≠none 카드 ${diff.length}/22 = ${diff.map((c) => `${c.number}:${c.id}(${engineAxis(c, 'none')}→${engineAxis(c, 'work')})`).join(' ')}`);
  tc.diagnostic(`REACH work=none 카드 ${same.length}/22 = ${same.map((c) => `${c.number}:${c.id}(${engineAxis(c, 'none')})`).join(' ')}`);
  tc.diagnostic(`REACH work≠none 자리(카드 × 정·역) ${diff.length * 2}/44`);
  /* friend = lover = none 은 규칙상 같다(08장 §5). */
  for (const f of ['friend', 'lover']) assert.deepEqual([...sets[f]].sort(), [...sets.none].sort(), `${f} ≠ none 도달 집합`);
  /* ★값 잠금(0329 §6 감독 예상 9~10 · 12 이상이면 08장 §5 읽기가 틀렸다) — 실측 18 · 온톨로지 theme 표가 바뀌면 운다. */
  assert.equal(diff.length, 18, `work≠none 카드 ${diff.length} — 18 이 아니면 온톨로지 theme 표가 바뀌었다`);
  assert.ok(diff.length > 0, '고착 — work 가 none 과 한 장도 안 다르다');
});

/* ── 실렌더 ─────────────────────────────────────────────────────────── */
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

/** 표본 — ②(달 · love↔core) · ③(전차 · core↔work) **두 자리 다** 면에 따라 갈리는 판(하네스 시계 2026-08-05 · 엔진 읽기로 찾음). */
const SAMPLE = Object.freeze({ me: { birth: '1992-11-03', hour: 10 }, target: '1994-07-21', name: '민지' });
const CARD_STEPS = Object.freeze(['tension', 'flow']);
const COMPARE_STEPS = Object.freeze(['tension', 'flow', 'understand']);

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
};
/** @param {Record<string,string>} overrides 경로 → 대신 줄 본문(뮤테이션 사본 · 디스크 무접촉) */
function serve(overrides = {}) {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent((req.url || '/').split('?')[0]);
    if (Object.hasOwn(overrides, path)) {
      res.writeHead(200, { 'content-type': MIME['.js'] });
      res.end(overrides[path]);
      return;
    }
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

/** 화면이 그린 걸음 전부(숨은 걸음 포함) — 판정은 밖에서. */
function stepsInPage() {
  const out = {};
  for (const s of document.querySelectorAll('[data-couple-step]')) {
    const frame = s.querySelector('.v2-step__pair-frame');
    const pill = frame && frame.querySelector('.v2-step__upright, .v2-step__reversed');
    out[s.getAttribute('data-couple-step')] = {
      html: s.outerHTML,
      cardName: frame ? (frame.querySelector('.v2-step__card') || {}).textContent || null : null,
      reversed: pill ? pill.classList.contains('v2-step__reversed') : null,
      mean: frame ? (frame.querySelector('.v2-step__mean') || {}).textContent || null : null,
    };
  }
  const score = document.querySelector('.v2-step__score-row');
  out._score = score ? score.outerHTML : null;
  return out;
}

/** 저장소 원자료 — 궁합 액션 레코드(키 · 필드 이름 · picks) + `face` 가 든 값이 어디 있나. */
function storeInPage() {
  const recs = [];
  const faceHits = [];
  for (let i = 0; i < localStorage.length; i += 1) {
    const k = localStorage.key(i);
    const v = localStorage.getItem(k);
    if (k.startsWith('lumi:action:couple:')) {
      const o = JSON.parse(v);
      recs.push({ key: k, fields: Object.keys(o).sort(), picks: o.picks });
    }
    if (/"face"|lover|friend|"work"/.test(v) || /face/.test(k)) faceHits.push(k);
  }
  for (let i = 0; i < sessionStorage.length; i += 1) {
    const k = sessionStorage.key(i);
    if (/"face"|lover|friend|"work"/.test(sessionStorage.getItem(k)) || /face/.test(k)) faceHits.push(`session:${k}`);
  }
  return { recs: recs.sort((a, b) => (a.key < b.key ? -1 : 1)), faceHits: faceHits.sort() };
}

/** 한 컨텍스트에서 네 면을 차례로 고른다(고르기 → 뒤로 → 다음 → 다른 면 · 같은 날 같은 상대 = picks 한 번). */
async function walk(browser, base, s) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await fixClock(ctx);
  await ctx.addInitScript((seed) => {
    if (sessionStorage.getItem('__0329f')) return;
    sessionStorage.setItem('__0329f', '1');
    localStorage.clear();
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false, v2FriendTalk: false, v2CoworkerTalk: false, v2LoverTalk: false }));
  }, {
    'lumi:anonId': 'anon_fixed_0329f', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': s.me.birth,
    'lumi:selfBirthHour': String(s.me.hour),
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  try {
    // 0449 §5-6: 동시 3 에서도 goto 시한 초과 — page.goto 만 30초(단언 시한 그대로)
    await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
    await page.evaluate(OPEN_FOLD);
    await page.locator('#v2c-target').click();
    await page.locator('#v2c-target').type(s.target.replace(/-/g, ''), { delay: 5 });
    await page.locator('#v2c-target-name').fill(s.name);
    const byFace = {};
    const stores = {};
    for (const [i, face] of FACES.entries()) {
      if (i > 0) {
        await page.locator('.v2-steps__back').first().click();
        await page.locator('.v2-skeleton__go').waitFor({ state: 'visible' });
      }
      await page.locator('.v2-skeleton__go').click();
      await page.locator(`.v2-steps__picker [data-face="${face}"]`).click({ timeout: 20000 });
      if (face !== 'none') await page.locator('.v2-steps__picker .v2-steps__face-start').click();   // 7e ③(0334 B3)
      await page.locator('[data-couple-step]').first().waitFor({ state: 'attached' });
      byFace[face] = await page.evaluate(stepsInPage);
      stores[face] = await page.evaluate(storeInPage);
    }
    return { byFace, stores, errors };
  } finally {
    await ctx.close();
  }
}

const NAME_TO_ID = (() => {
  const m = new Map();
  for (const c of MAJORS) {
    const n = TAROT[`tarot.${c.id}.display.name`];
    if (typeof n !== 'string') throw new Error(`팩에 ${c.id} 이름이 없다`);
    if (m.has(n)) throw new Error(`카드 이름 겹침 「${n}」`);
    m.set(n, c);
  }
  return m;
})();

/**
 * ★판정 — 원자료만(화면·엔진 트레이스를 안 부른다). 문제 목록(빈 목록 = 맞다).
 */
export function faceProblems(w) {
  const p = [];
  if (w.errors.length) p.push(`pageerror ${w.errors.join(' | ')}`);
  for (const face of FACES) {
    const got = w.byFace[face];
    if (!got) { p.push(`${face}: 원자료 0`); continue; }
    for (const step of COMPARE_STEPS) if (!got[step]) p.push(`${face}: 걸음 ${step} 이 안 섰다`);
    /* 각 뜻 = 팩[08장 규칙 키] — 카드는 DOM 이름에서 · 정역은 DOM 알약에서. */
    for (const step of CARD_STEPS) {
      const x = got[step];
      if (!x) continue;
      const card = NAME_TO_ID.get(x.cardName);
      if (!card) { p.push(`${face} ${step}: 카드 이름 「${x.cardName}」 을 팩에서 못 찾는다`); continue; }
      const key = `tarot.${card.id}.${x.reversed ? 'rev' : 'up'}.${axisByDef(card, face)}`;
      if (x.mean !== TAROT[key]) p.push(`${face} ${step}: 뜻 「${x.mean}」 ≠ 팩[${key}]`);
    }
  }
  const none = w.byFace.none;
  const work = w.byFace.work;
  if (none && work) {
    /* FA1 — 두 카드 자리 다 갈려야 한다(표본이 그렇게 골라졌다). */
    for (const step of CARD_STEPS) {
      if (!none[step] || !work[step]) continue;
      if (none[step].mean === work[step].mean) p.push(`FA1 ${step}: work 뜻 = none 뜻 「${none[step].mean}」 — 면이 뜻 축에 안 닿았다`);
    }
  }
  if (none) {
    /* FA2 — friend = lover = none ②③④ DOM. */
    for (const f of ['friend', 'lover']) {
      const got = w.byFace[f];
      if (!got) continue;
      for (const step of COMPARE_STEPS) {
        if (!got[step] || !none[step]) continue;
        /* 3137b0d0(Kenny 12/23): friend · blind-date results draw the zodiac art in the two circles.
           Exactly those two circles are read back as the name before comparing. */
        let drawn = 0;
        const html = got[step].html.replace(
          /<div class="v2-relationship-result__zodiac" role="img" aria-label="([^"]*)"><img class="v2-art-image v2-art-face-circle"[^>]*><\/div>/g,
          (_, name) => { drawn += 1; return `<p class="v2-relationship-result__zodiac">${name}</p>`; });
        if (drawn !== (step === 'understand' ? 2 : 0)) p.push(`FA2 ${f} ${step}: zodiac art ${drawn}`);
        if (html !== none[step].html) p.push(`FA2 ${f} ${step}: DOM ≠ none`);
      }
      if (got._score !== none._score) p.push(`FA2 ${f}: 배지 줄 ≠ none`);
    }
    /* FA3 — picks 불변: 네 면 ②③ 카드 이름·정역 같음 · 저장 picks 같음. */
    for (const f of FACES) {
      const got = w.byFace[f];
      if (!got) continue;
      for (const step of CARD_STEPS) {
        if (got[step] && none[step] && (got[step].cardName !== none[step].cardName || got[step].reversed !== none[step].reversed)) {
          p.push(`FA3 ${f} ${step}: 카드 ${got[step].cardName} ≠ none ${none[step].cardName}`);
        }
      }
      const recs = w.stores[f].recs;
      if (recs.length !== 1) p.push(`FA3 ${f}: 궁합 액션 레코드 ${recs.length} — 1 이어야 한다`);
      else if (JSON.stringify(recs[0].picks) !== JSON.stringify(w.stores.none.recs[0] && w.stores.none.recs[0].picks)) p.push(`FA3 ${f}: 저장 picks ≠ none`);
    }
  }
  return p;
}

/** ★면을 `judgePair` 에 안 넘기는 사본 — 화면 모듈 **한 줄**만 바꾼다(없거나 둘 이상이면 던진다 · 고착 방지). */
export function dropFace(src) {
  const from = '{ tarot: { spread: drawn.picks.spread, picks: drawn.picks.cards, face } });';
  const to = '{ tarot: { spread: drawn.picks.spread, picks: drawn.picks.cards } });';
  const n = src.split(from).length - 1;
  if (n !== 1) throw new Error(`뮤테이션 자리 ${n} 곳 — 한 곳이어야 한다`);
  const out = src.replace(from, to);
  assert.notEqual(out, src, '고착 — 뮤테이션이 사본을 안 바꿨다');
  return out;
}

async function walkOn(overrides, n) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const s = await serve(overrides);
  try {
    const out = [];
    for (let i = 0; i < n; i += 1) out.push(await walk(browser, s.base, SAMPLE));
    return out;
  } finally {
    s.server.close();
    await browser.close();
  }
}

test('FA1~FA3 ★★실렌더 × 3 — work ②③ 뜻 ≠ none · friend = lover = none ②③④ DOM · picks 불변 · pageerror 0', { skip: SKIP }, async (tc) => {
  const real = await walkOn({}, 3);
  for (const [i, w] of real.entries()) {
    const brief = {};
    for (const f of FACES) {
      brief[f] = Object.fromEntries(CARD_STEPS.map((st) => [st, w.byFace[f][st]
        && { card: w.byFace[f][st].cardName, rev: w.byFace[f][st].reversed, mean: w.byFace[f][st].mean }]));
    }
    tc.diagnostic(`RAW 회차 ${i + 1} 뜻 ${JSON.stringify(brief)}`);
    tc.diagnostic(`RAW 회차 ${i + 1} 저장 ${JSON.stringify(w.stores)}`);
    tc.diagnostic(`RAW 회차 ${i + 1} DOM ${JSON.stringify(w.byFace)}`);
  }
  for (const [i, w] of real.entries()) assert.deepEqual(faceProblems(w), [], `회차 ${i + 1}`);
  /* 원자료 3 회 동일(요약이 아니라 원자료 전체). */
  assert.deepEqual(real[1], real[0], '회차 2 원자료 ≠ 회차 1');
  assert.deepEqual(real[2], real[0], '회차 3 원자료 ≠ 회차 1');
});

test('FA4 ★뮤테이션 — 면을 안 넘기는 사본은 FA1 이 두 자리 다 운다(FA2 는 그대로 초록 = 대조군)', { skip: SKIP }, async () => {
  const [mutant] = await walkOn({ [SCREEN_REL]: dropFace(SCREEN_SRC) }, 1);
  const p = faceProblems(mutant);
  for (const step of CARD_STEPS) {
    assert.ok(p.some((x) => x.startsWith(`FA1 ${step}:`)), `${step}: FA1 을 못 잡았다 — ${p.join(' / ')}`);
    assert.ok(p.some((x) => x.startsWith(`work ${step}: 뜻`)), `${step}: 규칙 키 대조를 못 잡았다 — ${p.join(' / ')}`);
  }
  assert.ok(!p.some((x) => x.startsWith('FA2') || x.startsWith('FA3')), `사본에서 FA2/FA3 이 울었다 — ${p.join(' / ')}`);
});
