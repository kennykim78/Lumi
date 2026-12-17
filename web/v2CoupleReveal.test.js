import { afterCoupleCopy } from '../tools/measure/0451-couple-copy-expectations.mjs';
/**
 * 궁합 면 걸음 ④ 이해 — **드러내기 세 상태** 잠금 — ★판정 `0334 §2-6` · §3 B2 · 컴프 RC21-I `13d` ⓐⓑⓒ · 10장 §1 ⓑ · §3 · §5.
 *
 *   13d 판 글자: ⓐ 질문 · 구 · 「구를 만지기」(안내 글자 0) · ⓑ 「두 사람 운을 합치는 중이에요」 · ⓒ 지금 있는 것(D4 615534a).
 *
 *   V0 대조군·글꼴 — 컴프 13d 판 셋(ⓐⓑⓒ)을 직접 렌더해 잰다 · ⓐ 글자 잎 = 질문 + 버튼 둘(안내 글자 0) ·
 *      ⓑ 진행 글자 = ko `v2steps.mergeProgress` · ⓐⓑ 버튼 글자 = ko `v2steps.actCrystal` · 코드 글꼴 커버리지(`web/v2FontProbe.js`) · pageerror 0.
 *   V1 ★ⓐ 누르기 전 — 이해 걸음에 닿으면 `data-reveal="idle"` · 보이는 글자 = 질문 + 「구를 만지기」 둘 · 구 안 글자 0 ·
 *      라벨 · {understand} · {story} · 풀이 · {interp} · 배지 줄 · 진행 글자 숨음 · 구·받침·버튼 옷 = 컴프 ⓐ.
 *   V2 ★ⓑ 진행 중 — 누른 순간 `busy` · 진행 글자 보임(글자 = 컴프 ⓑ = ko 키) · 버튼은 그 자리에 **잠김**(disabled · 옷 = 컴프 ⓑ) ·
 *      구 = 고리 둘 · 빛 줄 0 · 결과 글자 아직 숨음 · 구·고리·받침·진행 글자 옷 = 컴프 ⓑ.
 *   V3 ★ⓒ 드러난 뒤 — 차례가 idle → busy → done(건너뛰기 0) · 버튼 0 · 진행 글자 0 · 멈춘 구(112) · 결과 글자 보임 ·
 *      ★ⓒ 글자 = 누르기 **전** DOM 에 이미 있던 글자(드러내기는 여는 방식 · 새 값 0 · 10장 §1 ⓑ) · 배지 줄 보임 · 질문 작게(컴프 ⓒ).
 *   V4 ★저장·복원 — 같은 키 안 `tool` 에 `revealed:true` 하나만 더함(굴린 장면 `rolled` 보존 · 새 키 0 · 다른 필드 불변) ·
 *      같은 날 다시 열면 이해 걸음이 **바로 ⓒ**(누르지 않음 · busy 를 안 지남) · ⓒ 글자 = 처음 ⓒ · 다음 날은 ⓐ ·
 *      다시 열기의 `lumi:action:` 쓰기 0(setItem 을 감싸 센다 · 대조군 = 다음 날 판 ≥ 1 · 0334 B1/B2 qa M5).
 *   V5 ★reduced-motion — `prefers-reduced-motion: reduce` 에서도 차례 idle → busy → done · ⓒ 글자 동일 · 움직임 0.
 *   V6 ★다른 표본(onlyA · 끌림 걸음 없음 · 이해 = 셋째 걸음) — 같은 세 상태 · 질문 크기 ⓐ 26 ↔ ⓒ 20(걸음 번호와 무관) ·
 *      저장 꼴 = `tool:{revealed:true}` 하나(`rolled` 필드 없음 · 0334 B2 qa).
 *   V8 ★15d 머묾 — ⓑ→ⓒ = 1200ms · reduced-motion 도 1200(정적 상수·분기 0 + 실렌더 실측 · RC23-K 15d).
 *   V7 원자료 3 회 동일(실행 규칙 5 · 상태 전부 고정: 시계 · anonId · 생일 · 표본).
 *
 * ★대조군 = **컴프를 직접 렌더해 잰 값** — ⛔값을 이 파일에 베끼지 않는다. 판은 `id="13d"` 아래 폭 430 틀 셋(차례 ⓐⓑⓒ) ·
 *   구 = 받침(`border-radius: 0 0 10px 10px`)의 앞 형제 · 진행 글자 = `data-role="progress"` (못 찾거나 수가 다르면 던진다).
 * ⚠️테두리 **굵기 1.5 ↔ 1** 은 못 가른다 — 이 브라우저는 1.5px 를 계산값 1px 로 내린다(배율 1 · 2 둘 다 실측 · 컴프 ⓑ 도 1px 로 그려진다).
 *   ⇒ 옷 비교의 테두리는 **색**까지만 본다(ⓐ compat-line ↔ ⓑ compat-line-active 는 색이 달라 갈린다).
 * ★정규화 1 — 그라데이션 계산값의 **0% · 100% 끝 멈춤**(`#FFF` ≡ `#FFF 0%`)만 지운다(토큰 표는 끝 멈춤을 적고 판은 생략한다 · 같은 그림).
 * ⚠️★**이 자가 안 보는 것**: ⓐⓑⓒ 화면 틀(흰 카드 틀 · 0334 §3 B5 — web/v2CoupleWhiteCard.test.js W1~W3 · ⓐ 틀 0 도 거기서) · 질문 → 구 세로 사이(판 틀 min-height 600 의 flex:1 가운데 맞춤이라
 *   판에서 잴 수 없다) · (ⓑ 머묾 ms 는 V8 이 든다 — 15d) · 360 뷰포트 · vi · 다크 · 면 고른 길 · ⓒ 차례·배지 줄 옷
 *   (`v2CoupleRevealLayout.test.js` R0~R3 이 든다).
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { FIXED_DATE } from '../tools/harness-clock.mjs';
import { pairDeckId } from '../engine/tarot2/spread.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const PROGRESS = KO.v2steps.mergeProgress;
const TOUCH = KO.v2steps.actCrystal;
const COMP = 'incoming/RC21-I-couple.dc.html';
const RUNS = 3;
const NEXT_TIME = '2026-08-06T09:00:00+09:00';
const ACTION_PREFIX = 'lumi:action:';
const ANON = 'anon_fixed_0334b2';

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const SAMPLES = Object.freeze({
  base: { me: { birth: '1990-05-17', hour: 10 }, target: '1985-02-12', badge: true },
  onlyA: { me: { birth: '1960-01-06' }, target: '1985-02-12', badge: false },
});
const keyOf = (s, date) => `lumi:action:couple:${pairDeckId(`p:${s.me.birth}`, `p:${s.target}`)}:${date}`;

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
 * 한 상태의 옷과 글자 — 컴프·코드 **같은 함수**(페이지 안 · 바깥 변수 0).
 * @param {{mode:'comp'|'code', frame?:number}} arg 컴프 = 13d 폭 430 틀 차례(0 ⓐ · 1 ⓑ · 2 ⓒ) · 코드 = 보이는 이해 걸음
 */
function revealInPage({ mode, frame }) {
  const round = (v) => Math.round(v * 100) / 100;
  /* ★정규화 1(머리 주석): 그라데이션 끝 멈춤 0% · 100% 만 지운다. */
  const grad = (v) => v.replace(/ 0%(?=,)/g, '').replace(/ 100%(?=\))/g, '');
  const vis = (el) => !!el && !!el.offsetParent && getComputedStyle(el).display !== 'none';
  let root; let q; let orb; let stand; let progress; let btn; let rings; let glares; let film; let state = null;
  if (mode === 'comp') {
    const board = document.getElementById('13d');
    if (!board) return { error: 'no board 13d' };
    const frames = [...board.querySelectorAll('div')].filter((d) => d.style.width === '430px');
    if (frames.length !== 3) return { error: `13d frames ${frames.length}` };
    root = frames[frame];
    const stands = [...root.querySelectorAll('span')].filter((s) => s.style.borderRadius === '0px 0px 10px 10px');
    if (stands.length !== 1) return { error: `13d frame ${frame} stands ${stands.length}` };
    stand = stands[0];
    orb = stand.previousElementSibling;
    q = [...root.children].find((c) => c.textContent.trim() === '{q_couple4}') || null;
    progress = root.querySelector('[data-role="progress"]');
    btn = root.querySelector('button');
    const kids = orb ? [...orb.children] : [];
    rings = kids.filter((k) => k.style.borderRadius === '50%');
    glares = kids.filter((k) => k.style.borderRadius === '999px');
    film = kids.find((k) => k.style.inset === '0px') || null;
  } else {
    root = [...document.querySelectorAll('[data-couple-step="understand"]')].find((e) => !!e.offsetParent);
    if (!root) return { error: 'no visible understand step' };
    state = root.getAttribute('data-reveal');
    q = root.querySelector(':scope > .v2-step__q');
    orb = root.querySelector('.v2-shape__orb');
    stand = root.querySelector('.v2-shape__stand');
    progress = root.querySelector('.v2-step__progress');
    btn = root.querySelector('.v2-step__act');
    rings = orb ? [...orb.querySelectorAll('.v2-shape__ring')] : [];
    glares = orb ? [...orb.querySelectorAll('.v2-shape__glare')] : [];
    film = orb ? orb.querySelector('.v2-shape__film') : null;
  }
  if (!orb || !stand) return { error: `${mode} orb/stand missing` };
  const or = orb.getBoundingClientRect();
  const rel = (el) => { const r = el.getBoundingClientRect(); return [round(r.left - or.left), round(r.top - or.top), round(r.width), round(r.height)]; };
  const fam = (cs) => cs.fontFamily.split(',')[0].trim().replace(/["']/g, '');
  const border = (cs) => `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor}`;
  const ocs = getComputedStyle(orb);
  const scs = getComputedStyle(stand);
  const sr = stand.getBoundingClientRect();
  /* 글자 잎 — 컴프 틀은 레일 · 머리(‹ 궁합 · 렌즈 칩)를 같이 그린다 → 틀 자식 셋째부터(코드 머리는 걸음 밖이다 · 제외 2 · 세고 적는다). */
  const scope = mode === 'comp' ? [...root.children].slice(2) : [root];
  const leaves = scope.flatMap((sc) => [sc, ...sc.querySelectorAll('*')])
    .filter((el) => el.children.length === 0 && el.textContent.trim() && vis(el));
  const out = {
    state,
    q: q ? { visible: vis(q), size: getComputedStyle(q).fontSize } : null,
    orb: { w: round(or.width), h: round(or.height), border: border(ocs), shadow: ocs.boxShadow, bg: grad(ocs.backgroundImage),
      text: orb.textContent, kids: [...orb.children].filter(vis).length },
    film: film && vis(film) ? { rect: rel(film), bg: grad(getComputedStyle(film).backgroundImage) } : null,
    glares: glares.filter(vis).map((g) => ({ rect: rel(g), bg: getComputedStyle(g).backgroundColor, radius: getComputedStyle(g).borderRadius })),
    rings: rings.filter(vis).map((g) => ({ rect: rel(g), border: border(getComputedStyle(g)), radius: getComputedStyle(g).borderRadius })),
    stand: { w: round(sr.width), h: round(sr.height), bg: scs.backgroundColor, radius: scs.borderRadius, fromOrb: round(sr.top - or.bottom) },
    progress: progress && vis(progress) ? (() => {
      const pcs = getComputedStyle(progress);
      const pr = progress.getBoundingClientRect();
      return { text: progress.textContent.trim(), size: pcs.fontSize, weight: pcs.fontWeight, color: pcs.color, family: fam(pcs), fromStand: round(pr.top - sr.bottom) };
    })() : null,
    button: btn && vis(btn) ? (() => {
      const bcs = getComputedStyle(btn);
      return { text: btn.textContent.trim(), disabled: btn.disabled === true || bcs.cursor === 'default', bg: bcs.backgroundColor, color: bcs.color,
        cursor: bcs.cursor, size: bcs.fontSize, weight: bcs.fontWeight, radius: bcs.borderRadius, minH: bcs.minHeight, family: fam(bcs) };
    })() : null,
    leaves: leaves.map((el) => el.textContent.trim()),
  };
  if (mode === 'code') {
    const pick = (sel) => { const el = root.querySelector(sel); return el ? { text: el.textContent.trim(), visible: vis(el) } : null; };
    /* ★결과 글자는 흰 카드 틀 안이다(0334 §3 B5 · 13d ⓒ) — 틀 자식으로 집는다(틀이 없으면 null — 단언이 운다). */
    out.result = {
      stepLabel: pick(':scope > .v2-couple__card > .v2-step__step-label'), body: pick(':scope > .v2-couple__card > .v2-step__body'),
      story: pick(':scope > .v2-couple__card > .v2-step__story'),
      interpLabel: pick(':scope > .v2-couple__card > .v2-step__interp-label'), interp: pick(':scope > .v2-couple__card > .v2-step__interp'),
    };
    const row = root.nextElementSibling && root.nextElementSibling.classList.contains('v2-step__score-row') ? root.nextElementSibling : null;
    out.scoreRow = row ? { text: row.textContent.replace(/\s+/g, ''), visible: vis(row) } : null;
    out.animations = document.getAnimations().length;
    out.progressNodes = root.querySelectorAll('.v2-step__progress').length;
    out.buttonNodes = root.querySelectorAll('.v2-step__act').length;
  }
  return out;
}

/** 이해 걸음까지 걷는다 — 걸음 ① 은 굴리고 「다음」 · 이해 걸음이 보이면 멈춘다(⛔이해 걸음의 손은 안 누른다). */
async function walkToUnderstand(page, base, s, reload = false) {
  if (reload) await page.reload({ waitUntil: 'domcontentloaded' });
  else await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
  await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
  await page.locator('#v2c-target').click();
  await page.locator('#v2c-target').type(s.target.replace(/-/g, ''), { delay: 5 });
  await page.locator('.v2-skeleton__go').click();
  await page.locator('.v2-steps__picker [data-face="none"]').first().waitFor({ state: 'visible' });
  await page.locator('.v2-steps__picker [data-face="none"]').first().click();
  await page.locator('.v2-steps__steps > *').first().waitFor({ state: 'attached' });
  for (let i = 0; i < 5; i += 1) {
    if (await page.locator('[data-couple-step="understand"]:not([hidden])').count()) return true;
    const roll = page.locator('.v2-step:not([hidden]):not([data-couple-step="understand"]) .v2-step__act:visible');
    if (await roll.count()) await roll.first().click();
    const nx = page.locator('.v2-step:not([hidden]) .v2-step__next:visible');
    if (!(await nx.count())) break;
    await nx.first().click();
  }
  return (await page.locator('[data-couple-step="understand"]:not([hidden])').count()) > 0;
}

/** 이해 걸음의 손을 누르고 상태 차례를 받아 적는다 — busy 의 옷은 **그 상태가 선 순간**(관찰자 콜백) 잰다. */
async function touchAndRecord(page) {
  await page.evaluate(`window.__revealSnap = ${revealInPage.toString()};`);
  await page.evaluate(() => {
    const step = [...document.querySelectorAll('[data-couple-step="understand"]')].find((e) => !!e.offsetParent);
    window.__rv = [];
    /* 15d 머묾 — 벽시계로 재지 않는다(부하에서 흔들린다). 눌린 순간부터 busy 관찰까지(같은 동기 턴)에 핸들러가 setTimeout 에 넘긴 지연값을 받아 적는다. */
    window.__rvT = [];
    let inClick = false;
    const origSetTimeout = window.setTimeout;
    /* ★G1(0336 R5/R6 qa) — 지연값만으론 「타이머는 1200 인데 done 은 마이크로태스크로 일찍」(M1·M1b)을 못 가른다. 그 타이머의 콜백을 감싸
       **콜백이 불린 순간**의 상태(data-reveal)와 그때까지 관찰된 차례를 적는다 — 올바른 구현이면 콜백 진입 때 아직 busy(done 은 콜백이 세운다). */
    window.__rvF = [];
    window.setTimeout = function patched(fn, ms, ...rest) {
      if (inClick && typeof fn === 'function') {
        window.__rvT.push(ms);
        const wrapped = function dwellCb(...a) {
          window.__rvF.push({ ms, attrAtEntry: step.getAttribute('data-reveal'), seenAtEntry: window.__rv.map((x) => x.state) });
          return fn.apply(this, a);
        };
        return origSetTimeout.call(this, wrapped, ms, ...rest);
      }
      if (inClick) window.__rvT.push(ms);
      return origSetTimeout.call(this, fn, ms, ...rest);
    };
    document.addEventListener('click', () => { inClick = true; }, true);   // 캡처 단계 = 핸들러보다 앞
    new MutationObserver(() => {
      const st = step.getAttribute('data-reveal');
      const last = window.__rv[window.__rv.length - 1];
      if (!last || last.state !== st) {
        if (st === 'busy') inClick = false;                          // busy 관찰 = 핸들러 동기 구간 끝
        window.__rv.push({ state: st, snap: window.__revealSnap({ mode: 'code' }) });
      }
    }).observe(step, { attributes: true, attributeFilter: ['data-reveal'] });
  });
  /* ⚠️손이 없는(또는 안 보이는) 판(HEAD — 세 상태 이전 · ⓐ 를 건너뛴 판)은 던지지 않고 빈 차례를 돌려준다 — 그래야 단언이 「무엇이 없는가」로 운다. */
  const act = page.locator('[data-couple-step="understand"]:not([hidden]) .v2-step__act:visible');
  if (!(await act.count())) return [];
  await act.click();
  try {
    await page.locator('[data-couple-step="understand"][data-reveal="done"]').waitFor({ state: 'attached', timeout: 15000 });
  } catch { /* 끝 상태가 안 서면 차례 단언이 운다 */ }
  await page.waitForTimeout(50);
  return page.evaluate(() => window.__rv);
}

const storeOf = (page) => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));

async function oneRun(browser, base) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const { fontsInPage } = await import('./v2FontProbe.js');
  const run = { code: {}, dwell: {}, dwellFire: {} };

  const cctx = await browser.newContext({ viewport: { width: 1600, height: 1200 } });
  const cpage = await cctx.newPage();
  await cpage.goto(`${base}/_comp-import/${COMP}`, { waitUntil: 'load' });
  await cpage.evaluate(() => document.fonts.ready);
  run.comp = [];
  for (const frame of [0, 1, 2]) run.comp.push(await cpage.evaluate(revealInPage, { mode: 'comp', frame }));
  await cctx.close();

  for (const [name, s] of Object.entries(SAMPLES)) {
    for (const motion of name === 'base' ? ['no-preference', 'reduce'] : ['no-preference']) {
      const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 }, reducedMotion: motion }));
      await fixClock(ctx);
      const seed = { 'lumi:anonId': ANON, 'lumi:ageConfirmed': '1', 'lumi:selfBirth': s.me.birth };
      if (s.me.hour != null) seed['lumi:selfBirthHour'] = String(s.me.hour);
      seed['lumi:flagOverrides'] = JSON.stringify({ v2Art: false, v2Category4: false }); // 컴프 대조(옛 그림) — v2Art 끔 고정
      /* ★한 번만 심는다 — 다시 읽기(reload)마다 비우면 복원을 잴 수 없다(v2CoupleRollRestore 와 같은 꼴 · 표지는 따로 넘긴다). */
      await ctx.addInitScript(({ sd, anon }) => {
        if (localStorage.getItem('lumi:anonId') === anon) return;
        localStorage.clear();
        for (const [k, v] of Object.entries(sd)) localStorage.setItem(k, v);
      }, { sd: seed, anon: ANON });
      const page = await ctx.newPage();
      page.setDefaultTimeout(15000);
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
      const r = { errors };
      r.reached = await walkToUnderstand(page, base, s);
      const f = await page.evaluate(fontsInPage);
      r.idle = await page.evaluate(revealInPage, { mode: 'code' });
      r.storeBefore = await storeOf(page);
      r.seq = await touchAndRecord(page);
      run.dwell[`${name}:${motion}`] = await page.evaluate(() => window.__rvT || []);   // ⛔raw 밖(시각은 회차마다 다르다)
      run.dwellFire[`${name}:${motion}`] = await page.evaluate(() => window.__rvF || []);
      r.done = await page.evaluate(revealInPage, { mode: 'code' });
      r.storeAfter = await storeOf(page);
      /* 글꼴 탐침 — 진행 글자(busy 순간의 옷)와 버튼 글자(ⓐ). */
      const busySnap = (r.seq.find((x) => x.state === 'busy') || {}).snap;
      const probes = [];
      if (r.idle.button) probes.push({ cls: 'v2-step__act', text: r.idle.button.text, first: r.idle.button.family, style: 'normal', weight: r.idle.button.weight, size: r.idle.button.size });
      if (busySnap && busySnap.progress) probes.push({ cls: 'v2-step__progress', text: busySnap.progress.text, first: busySnap.progress.family, style: 'normal', weight: busySnap.progress.weight, size: busySnap.progress.size });
      r.fontsRaw = { family: f.family, faces: f.faces, busyProgress: busySnap && busySnap.progress ? busySnap.progress.text : null };
      if (name === 'base' && motion === 'no-preference') {
        /* 같은 날 다시 열기 — 이해 걸음까지 걸으면 바로 ⓒ 여야 한다(누르지 않는다). */
        /* ★다시 열기부터 `lumi:action:` 쓰기를 센다(0334 B1/B2 qa M5) — 복원이 손(클릭)을 거치면 같은 값으로 다시 쓰여
           「저장 값 불변」으로는 못 가른다. 문서마다 0 에서 센다. */
        await ctx.addInitScript((pre) => {
          window.__actionWrites = [];
          const orig = Storage.prototype.setItem;
          Storage.prototype.setItem = function (k, v) {
            if (String(k).startsWith(pre)) window.__actionWrites.push(String(k));
            return orig.call(this, k, v);
          };
        }, ACTION_PREFIX);
        const writesOf = () => page.evaluate(() => (window.__actionWrites ? window.__actionWrites.length : -1));
        r.reopenReached = await walkToUnderstand(page, base, s, true);
        r.reopened = await page.evaluate(revealInPage, { mode: 'code' });
        r.writesReopened = await writesOf();
        r.storeReopened = await storeOf(page);
        /* 다음 날 — ⓐ. */
        await ctx.clock.setFixedTime(new Date(NEXT_TIME));
        r.nextReached = await walkToUnderstand(page, base, s, true);
        r.nextDay = await page.evaluate(revealInPage, { mode: 'code' });
        r.writesNextDay = await writesOf();
      }
      /* 글꼴 커버리지 — 탐침 = ⓐ 버튼 글자 · ⓑ 진행 글자(그 상태가 선 순간 잰 계산 글꼴 · 굵기 · 크기). */
      r.fontProbe = { family: f.family, faces: f.faces, probes };
      run.code[`${name}:${motion}`] = r;
      await ctx.close();
    }
  }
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

/** 원자료 — 글꼴 면 목록은 빼고(길다) 나머지 전부. ⛔요약 줄이 아니라 이것을 3 회 비교한다. */
function raw(run) {
  const code = Object.fromEntries(Object.entries(run.code).map(([k, v]) => {
    const { fontsRaw, fontProbe, ...rest } = v;
    return [k, { ...rest, busyProgress: fontsRaw.busyProgress }];
  }));
  return { comp: run.comp, code };
}

/** 옷만(상태·글자 잎·결과 제외) — 컴프와 같은 축으로 비교한다. */
function dress(snap) {
  const { orb, film, glares, rings, stand, progress, button } = snap;
  return { orb: { ...orb, text: undefined }, film, glares, rings, stand, progress, button };
}
const resultText = (snap) => Object.fromEntries(Object.entries(snap.result).map(([k, v]) => [k, v ? v.text : null]));
const OPTS = { skip: SKIP, timeout: 600000 };

test('V0 ★대조군·글꼴 — 컴프 13d ⓐⓑⓒ 판 · ⓐ 안내 글자 0 · ⓑ 진행 글자 = ko 키 · 버튼 글자 = ko 키 · pageerror 0', OPTS, async (t) => {
  const runs = await walk();
  const r = runs[0];
  t.diagnostic(`RAW ${JSON.stringify(raw(r))}`);
  const [a, b, c] = r.comp;
  for (const [i, x] of r.comp.entries()) assert.equal(x.error, undefined, `컴프 판 ${i} ${x.error}`);
  assert.deepEqual(a.leaves, ['{q_couple4}', TOUCH], `컴프 ⓐ 글자 잎 ${JSON.stringify(a.leaves)} — 질문 + 버튼 둘이어야(안내 글자 0)`);
  assert.equal(a.progress, null, '컴프 ⓐ 에 진행 글자가 있다');
  assert.ok(b.progress, '컴프 ⓑ 진행 글자 없음');
  assert.equal(afterCoupleCopy('v2steps.mergeProgress', b.progress.text), PROGRESS, `ko v2steps.mergeProgress ≠ 컴프 ⓑ 진행 글자 「${b.progress.text}」`);
  assert.equal(a.button.text, TOUCH, 'ko v2steps.actCrystal ≠ 컴프 ⓐ 버튼 글자');
  assert.equal(b.button.text, TOUCH, 'ko v2steps.actCrystal ≠ 컴프 ⓑ 버튼 글자');
  assert.equal(c.button, null, '컴프 ⓒ 에 버튼이 있다');
  assert.equal(b.rings.length, 2, `컴프 ⓑ 고리 ${b.rings.length}`);
  assert.equal(a.rings.length, 0, `컴프 ⓐ 고리 ${a.rings.length}`);
  assert.equal(a.glares.length, 2, `컴프 ⓐ 빛 줄 ${a.glares.length}`);
  /* 대조군 — ⓐ·ⓑ 구 테두리가 계산값에서 갈린다(색) · 같으면 ⓐ↔ⓑ 옷 비교가 테두리를 안 본다. */
  assert.notEqual(a.orb.border, b.orb.border, `컴프 ⓐ·ⓑ 구 테두리 계산값이 같다(${a.orb.border})`);
  for (const x of r.comp) assert.equal(x.orb.text.trim(), '', '컴프 구 안 글자');
  const { fontCoverageProblems } = await import('./v2FontProbe.js');
  for (const [name, v] of Object.entries(r.code)) {
    assert.deepEqual(v.errors, [], `${name} pageerror`);
    assert.equal(v.reached, true, `${name} — 이해 걸음에 못 닿았다(표본 전제)`);
    assert.equal(v.fontProbe.probes.length, 2, `${name} 글꼴 탐침 ${v.fontProbe.probes.length} — 버튼 + 진행 글자 둘이어야`);
    assert.deepEqual(fontCoverageProblems(v.fontProbe).problems, [], `${name} 버튼·진행 글자 글꼴`);
  }
});

test('V1 ★ⓐ 누르기 전 — idle · 질문 + 「구를 만지기」만 · 구 안 글자 0 · 결과·배지·진행 숨음 · 옷 = 컴프 ⓐ', OPTS, async () => {
  const runs = await walk();
  const r = runs[0];
  const comp = r.comp[0];
  for (const [name, v] of Object.entries(r.code)) {
    const a = v.idle;
    assert.equal(a.error, undefined, `${name} ${a.error}`);
    assert.equal(a.state, 'idle', `${name} 이해 걸음에 닿았는데 상태 ${a.state} — ⓐ 를 건너뛰었다`);
    assert.equal(a.leaves.length, 2, `${name} ⓐ 보이는 글자 ${JSON.stringify(a.leaves)} — 질문 + 버튼 둘이어야(안내 글자 0)`);
    assert.equal(a.leaves[1], TOUCH, `${name} ⓐ 버튼 글자`);
    assert.equal(a.orb.text, '', `${name} 구 안 글자 ${JSON.stringify(a.orb.text)}`);
    for (const [k, x] of Object.entries(a.result)) assert.equal(x && x.visible, false, `${name} ⓐ 에서 ${k} 가 보인다`);
    if (a.scoreRow) assert.equal(a.scoreRow.visible, false, `${name} ⓐ 에서 배지 줄이 보인다`);
    assert.equal(a.progress, null, `${name} ⓐ 에서 진행 글자가 보인다`);
    assert.equal(a.button.disabled, false, `${name} ⓐ 버튼이 잠겼다`);
    assert.deepEqual(dress(a), dress(comp), `${name} ⓐ 옷 ≠ 컴프 ⓐ`);
    assert.equal(a.q.size, comp.q.size, `${name} ⓐ 질문 크기 ≠ 컴프 ⓐ`);
  }
});

test('V2 ★ⓑ 진행 중 — busy · 진행 글자 = ko 키 = 컴프 · 버튼 잠김 · 고리 둘 · 결과 아직 숨음 · 옷 = 컴프 ⓑ', OPTS, async () => {
  const runs = await walk();
  const r = runs[0];
  const comp = r.comp[1];
  for (const [name, v] of Object.entries(r.code)) {
    const busy = v.seq.find((x) => x.state === 'busy');
    assert.ok(busy, `${name} 진행 중 상태가 한 번도 안 섰다(차례 ${JSON.stringify(v.seq.map((x) => x.state))})`);
    const b = busy.snap;
    assert.ok(b.progress, `${name} ⓑ 진행 글자 안 보임`);
    assert.equal(b.progress.text, PROGRESS, `${name} ⓑ 진행 글자 「${b.progress.text}」 ≠ ko v2steps.mergeProgress`);
    assert.equal(b.progressNodes, 1, `${name} 진행 글자 노드 ${b.progressNodes}`);
    assert.ok(b.button, `${name} ⓑ 버튼이 사라졌다(컴프 ⓑ 는 그 자리에 잠긴 버튼)`);
    assert.equal(b.button.disabled, true, `${name} ⓑ 버튼이 안 잠겼다`);
    assert.equal(b.orb.text, '', `${name} ⓑ 구 안 글자`);
    for (const [k, x] of Object.entries(b.result)) assert.equal(x && x.visible, false, `${name} ⓑ 에서 ${k} 가 보인다`);
    if (b.scoreRow) assert.equal(b.scoreRow.visible, false, `${name} ⓑ 에서 배지 줄이 보인다`);
    assert.deepEqual(b.leaves, [b.leaves[0], PROGRESS, TOUCH], `${name} ⓑ 보이는 글자 ${JSON.stringify(b.leaves)}`);
    /* 컴프의 옛 진행 글자는 전후표를 거쳐 지금 글자로 바꿔 대조한다(옷 값은 컴프 그대로). */
    const compNow = { ...comp, progress: { ...comp.progress, text: afterCoupleCopy('v2steps.mergeProgress', comp.progress.text) } };
    assert.deepEqual(dress(b), dress(compNow), `${name} ⓑ 옷 ≠ 컴프 ⓑ`);
    assert.equal(b.q.size, comp.q.size, `${name} ⓑ 질문 크기`);
  }
});

test('V3 ★ⓒ 드러난 뒤 — 차례 idle→busy→done · 버튼·진행 0 · 멈춘 구 = 컴프 ⓒ · ⓒ 글자 = 누르기 전 DOM 글자 · 배지 줄', OPTS, async () => {
  const runs = await walk();
  const r = runs[0];
  const comp = r.comp[2];
  for (const [name, v] of Object.entries(r.code)) {
    const s = SAMPLES[name.split(':')[0]];
    assert.deepEqual([v.idle.state, ...v.seq.map((x) => x.state)], ['idle', 'busy', 'done'], `${name} 상태 차례`);
    const c = v.done;
    assert.equal(c.state, 'done', `${name} 끝 상태`);
    assert.equal(c.button, null, `${name} ⓒ 에 버튼이 보인다`);
    assert.equal(c.progress, null, `${name} ⓒ 에 진행 글자가 보인다`);
    assert.equal(c.orb.text, '', `${name} ⓒ 구 안 글자`);
    for (const [k, x] of Object.entries(c.result)) if (x) assert.equal(x.visible, true, `${name} ⓒ 에서 ${k} 가 안 보인다`);
    assert.deepEqual(resultText(c), resultText(v.idle), `${name} ★ⓒ 글자 ≠ 누르기 전 DOM 에 있던 글자 — 드러내기가 값을 바꿨다`);
    assert.ok(c.result.body && c.result.body.text, `${name} {understand} 없음`);
    if (s.badge) {
      assert.ok(c.scoreRow && c.scoreRow.visible, `${name} ⓒ 배지 줄 안 보임`);
      assert.equal(c.scoreRow.text, v.idle.scoreRow.text, `${name} ⓒ 배지 줄 글자 ≠ 누르기 전`);
    } else {
      assert.equal(c.scoreRow, null, `${name} favor 없는 판에 배지 줄`);
    }
    const { orb, stand } = dress(c);
    const { orb: corb, stand: cstand } = dress(comp);
    assert.deepEqual({ orb, stand }, { orb: corb, stand: cstand }, `${name} ⓒ 구·받침 ≠ 컴프 ⓒ`);
    assert.equal(c.q.size, comp.q.size, `${name} ⓒ 질문 크기 ≠ 컴프 ⓒ`);
  }
});

test('V4 ★저장·복원 — 같은 키 안 tool.revealed 하나 · 새 키 0 · 다시 열면 바로 ⓒ(같은 글자) · 다음 날 ⓐ', OPTS, async () => {
  const runs = await walk();
  const v = runs[0].code['base:no-preference'];
  const s = SAMPLES.base;
  const key = keyOf(s, FIXED_DATE);
  assert.deepEqual(Object.keys(v.storeAfter), Object.keys(v.storeBefore), '누르기 전·뒤 키 집합이 다르다 — 새 키를 지었다');
  assert.deepEqual(Object.keys(v.storeAfter).filter((k) => k.startsWith(ACTION_PREFIX)), [key], '액션 키 ≠ 궁합 키 하나');
  const b = JSON.parse(v.storeBefore[key]);
  const a = JSON.parse(v.storeAfter[key]);
  assert.deepEqual(b.tool, { rolled: true }, `누르기 전 장면 ${JSON.stringify(b.tool)} ≠ {rolled:true}(B1 굴린 장면)`);
  assert.deepEqual(a.tool, { rolled: true, revealed: true }, `누른 뒤 장면 ${JSON.stringify(a.tool)} ≠ {rolled:true, revealed:true}`);
  const { tool: _a, ...aRest } = a;
  const { tool: _b, ...bRest } = b;
  assert.deepEqual(aRest, bRest, '드러냈더니 tool 밖 필드가 바뀌었다(picks · 도장 · 진행도)');
  for (const k of Object.keys(v.storeBefore)) {
    if (k === key || k === 'lumi:visits' || k === 'lumi:lastVisitDate') continue;
    assert.equal(v.storeAfter[k], v.storeBefore[k], `${k} 값이 바뀌었다`);
  }
  assert.equal(v.reopenReached, true, '다시 열어 이해 걸음에 못 닿았다');
  const m = v.reopened;
  assert.equal(m.state, 'done', `같은 날 다시 열었더니 상태 ${m.state} — 드러낸 장면이 복원되지 않았다(10장 §1 ⓑ · §5)`);
  assert.equal(m.button, null, '다시 연 ⓒ 에 버튼');
  assert.equal(m.progress, null, '다시 연 ⓒ 에 진행 글자');
  assert.deepEqual(resultText(m), resultText(v.done), '다시 연 ⓒ 글자 ≠ 처음 ⓒ');
  assert.equal(m.scoreRow && m.scoreRow.visible, true, '다시 연 ⓒ 배지 줄 안 보임');
  assert.deepEqual(dress(m), dress(v.done), '다시 연 ⓒ 옷 ≠ 처음 ⓒ');
  assert.deepEqual(JSON.parse(v.storeReopened[key]), a, '다시 열었더니 저장 값이 바뀌었다');
  /* ★다시 열기는 액션 키에 안 쓴다(0334 B1/B2 qa M5) · 대조군 = 다음 날 판(새 키 picks + 굴리기 = 쓰기 ≥ 1 · 세는 자가 죽어 있으면 운다). */
  assert.ok(v.writesNextDay >= 1, `대조군 — 다음 날 판의 쓰기 ${v.writesNextDay} — 세는 자가 안 돈다(0 이 공허하다)`);
  assert.equal(v.writesReopened, 0, `같은 날 다시 열었더니 액션 키 쓰기 ${v.writesReopened} — 복원이 저장을 다시 썼다(손으로 복원했다)`);
  assert.equal(v.nextReached, true, '다음 날 이해 걸음에 못 닿았다');
  assert.equal(v.nextDay.state, 'idle', `다음 날인데 상태 ${v.nextDay.state} — 날을 넘어 복원했다(10장 §3 수명 = 그날)`);
});

test('V5 ★reduced-motion — 차례 idle→busy→done · ⓒ 글자 = 움직임 있는 판 · 움직임 0', OPTS, async () => {
  const runs = await walk();
  const r = runs[0];
  const rm = r.code['base:reduce'];
  const nm = r.code['base:no-preference'];
  assert.deepEqual([rm.idle.state, ...rm.seq.map((x) => x.state)], ['idle', 'busy', 'done'], 'reduced-motion 상태 차례');
  assert.deepEqual(resultText(rm.done), resultText(nm.done), 'reduced-motion ⓒ 글자 ≠ 기본 판');
  assert.deepEqual(dress(rm.done), dress(nm.done), 'reduced-motion ⓒ 옷 ≠ 기본 판');
  for (const x of [rm.idle, ...rm.seq.map((y) => y.snap), rm.done]) assert.equal(x.animations, 0, `reduced-motion 움직임 ${x.animations}`);
});

test('V6 ★onlyA(이해 = 셋째 걸음) — 같은 세 상태 · 질문 ⓐ = 컴프 ⓐ 크기 · ⓒ = 컴프 ⓒ 크기', OPTS, async () => {
  const runs = await walk();
  const r = runs[0];
  const v = r.code['onlyA:no-preference'];
  assert.deepEqual([v.idle.state, ...v.seq.map((x) => x.state)], ['idle', 'busy', 'done'], 'onlyA 상태 차례');
  /* ★굴리지 않고 드러낸 판의 저장 꼴(0334 B2 qa) — 끌림 걸음이 없으니 `rolled` 는 **없다**(false 도 아니다) · 같은 키 하나 · tool 밖 불변. */
  const key = keyOf(SAMPLES.onlyA, FIXED_DATE);
  assert.deepEqual(Object.keys(v.storeAfter).filter((k) => k.startsWith(ACTION_PREFIX)), [key], 'onlyA 액션 키 ≠ 궁합 키 하나');
  const b = JSON.parse(v.storeBefore[key]);
  const a = JSON.parse(v.storeAfter[key]);
  assert.equal(b.tool, null, `onlyA 누르기 전부터 장면이 있다 ${JSON.stringify(b.tool)}`);
  assert.deepEqual(a.tool, { revealed: true }, `onlyA 누른 뒤 장면 ${JSON.stringify(a.tool)} ≠ {revealed:true}(rolled 없음)`);
  assert.equal(Object.prototype.hasOwnProperty.call(a.tool, 'rolled'), false, 'onlyA 장면에 rolled 필드가 있다');
  const { tool: _a, ...aRest } = a;
  const { tool: _b, ...bRest } = b;
  assert.deepEqual(aRest, bRest, 'onlyA 드러냈더니 tool 밖 필드가 바뀌었다');
  assert.equal(v.idle.q.size, r.comp[0].q.size, 'onlyA ⓐ 질문 크기 ≠ 컴프 ⓐ');
  assert.equal(v.done.q.size, r.comp[2].q.size, 'onlyA ⓒ 질문 크기 ≠ 컴프 ⓒ');
  assert.notEqual(r.comp[0].q.size, r.comp[2].q.size, '대조군 — 컴프 ⓐ·ⓒ 질문 크기가 같다(이 단언이 공허)');
});

/* ★RC23-K 15d — ⓑ 머묾 = 1200ms · reduced-motion 도 1200ms. 정적(상수·분기 없음) + 실렌더(busy→done 실측 · 두 motion · 3 회). */
const DWELL_SRC = readFileSync(join(ROOT, 'web/screens/v2-couple-steps.js'), 'utf8');
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/.*$/gm, '');

test('V8 ★15d 머묾 1200ms — 정적(상수 1200 · reduced-motion 분기 0 · 출처 주석) + 실렌더(두 motion 모두 핸들러 setTimeout 지연 = 1200 · 벽시계 아님)', OPTS, async (t) => {
  assert.match(DWELL_SRC, /^export const REVEAL_DWELL_MS = 1200;$/m, 'REVEAL_DWELL_MS ≠ 1200(15d 판 값)');
  assert.ok(DWELL_SRC.includes('RC23-K 15d'), '출처 주석 「RC23-K 15d」 없음');
  // 플래그 v2Art 의 수정구 밝기 연출이 같은 1200 을 길이로 빌린다(design_1215b) — 그 한 줄만 빼고 센다. 결과를 여는 문은 그대로 하나다.
  const ART = "if (flag('v2Art')) v2ArtRun(orb,orb,'crystal',()=>{},{duration:REVEAL_DWELL_MS});";
  assert.equal(DWELL_SRC.split(ART).length, 2, 'v2Art 수정구 줄이 정확히 하나가 아니다');
  const code = stripComments(DWELL_SRC.replace(ART, ''));
  assert.equal((code.match(/REVEAL_DWELL_MS/g) || []).length, 2, '머묾 상수 사용처가 정의 + setTimeout 하나가 아니다');
  assert.ok(/setTimeout\(applyRevealed, REVEAL_DWELL_MS\)/.test(code), 'setTimeout 이 상수 그대로가 아니다');
  assert.ok(!/matchMedia|prefers-reduced-motion/.test(code), '이 파일 코드에 reduced-motion 분기가 있다 — 15d 는 reduced-motion 도 1200 이다');
  const runs = await walk();
  const seen = [];
  for (const [i, run] of runs.entries()) {
    for (const motion of ['no-preference', 'reduce']) {
      const d = run.dwell[`base:${motion}`];          // 눌린 동기 턴에 핸들러가 setTimeout 에 넘긴 지연값들(결정적 · 벽시계 아님)
      seen.push(`${motion}#${i + 1}=${JSON.stringify(d)}`);
      assert.deepEqual(d, [1200], `회차 ${i + 1} ${motion} 눌린 턴의 setTimeout 지연 ${JSON.stringify(d)} ≠ [1200](15d · reduced-motion 도 1200)`);
      /* ★G1 — ⓑ 가 실제로 그 타이머 끝까지 선다: 1200 타이머 콜백이 불린 순간 아직 busy(done 아님 · 차례에 done 없음) → 콜백 뒤에야 done. 벽시계 아님. */
      const f = run.dwellFire[`base:${motion}`];
      assert.equal(f.length, 1, `회차 ${i + 1} ${motion} 머묾 타이머 콜백이 ${f.length} 번 불렸다(≠1)`);
      assert.equal(f[0].ms, 1200, `회차 ${i + 1} ${motion} 콜백의 지연 ${f[0].ms} ≠ 1200`);
      assert.equal(f[0].attrAtEntry, 'busy', `회차 ${i + 1} ${motion} 1200 타이머 콜백 진입 때 상태 ${f[0].attrAtEntry} ≠ busy(done 이 타이머보다 먼저 섰다 — 머묾 0)`);
      assert.deepEqual(f[0].seenAtEntry, ['busy'], `회차 ${i + 1} ${motion} 콜백 진입 전 관찰된 차례 ${JSON.stringify(f[0].seenAtEntry)} ≠ ["busy"]`);
      const seq = run.code[`base:${motion}`].seq.map((x) => x.state);
      assert.deepEqual(seq, ['busy', 'done'], `회차 ${i + 1} ${motion} 차례 ${JSON.stringify(seq)}`);
    }
  }
  t.diagnostic(`DWELL ${seen.join(' ')}`);
});

test('V7 ★원자료 3 회 동일(시계 · anonId · 생일 · 표본 고정)', OPTS, async () => {
  const runs = await walk();
  assert.equal(runs.length, RUNS);
  const base = JSON.stringify(raw(runs[0]));
  for (let i = 1; i < runs.length; i += 1) assert.equal(JSON.stringify(raw(runs[i])), base, `회차 ${i + 1} 원자료 ≠ 회차 1`);
});
