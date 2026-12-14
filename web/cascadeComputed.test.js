/**
 * LK(0433 웨이브 F 행 7) — **실렌더 계산값**으로 CSS 잠금을 보강한다(qa-E 생존 뮤턴트 R5 · F4).
 *
 * ★왜 — `actionLabelLarge` D4 의 `cascade()` · `boardFixedSurface` FE1 의 `colorDecls()` 는 **셀렉터 문자열이 정확히 같은 규칙만** 본다.
 *   자손 셀렉터(`.board-replay__actions > .board-replay__later { order: 2 }` ·
 *   `.board-seal__face .board-seal__title { color: var(--color-text) }`)로 쓴 덮어쓰기는 **관측 대상 밖**이라 시험이 초록이었다
 *   (qa-E 뮤턴트 R5 · F4 생존). 이 파일은 **브라우저가 실제로 요소에 적용한 값**(getComputedStyle)을 잰다 —
 *   어떤 셀렉터로 썼든 요소에 걸린 규칙은 전부 접힌 값이 나온다.
 *
 * ⚠️ 안 보는 것(적어 둔다): ① 요소 뼈대는 `web/boardEvent.js`·`boardReplay.js`·`boardSeal.js` 의 클래스 구조를 **손으로 옮긴 정적 HTML**이다 —
 *   앱 DOM 이 바뀌어도 이 뼈대는 안 따라간다(자손 셀렉터가 새 구조에 걸리는 것은 못 본다). ② 이 파일이 보는 요소는 아래 `SCOPE_EL` 의 표뿐이다
 *   (표에 없는 요소의 덮어쓰기는 못 본다 · 개수를 절대수로 찍는다). ③ 다크 = `prefers-color-scheme: dark` 한 경로(`[data-theme="dark"]` 속성 경로는 안 본다 — 정적 FE1 이 다크 블록 두 곳을 다 읽는다).
 *   ④ 폭 360 한 점. 실기기 폰트 · 줄바꿈은 못 본다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const CSS = `${read('public/assets/tokens.css')}\n${read('public/assets/base.css')}`;

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }
const OPTS = { skip: SKIP, timeout: 120000 };

/** 앱 DOM 의 클래스 구조를 옮긴 뼈대(boardReplay.js:62~90 · boardEvent.js:41~70 · boardSeal.js:28~36). 글자는 시험용 중립 글자다(앱 문자열 아님). */
const SKELETON = `
<main class="screen">
  <section class="board-replay" id="rp">
    <div class="board-replay__tiles">
      <div class="board-replay__tile"><span class="board-replay__tile-label">L</span><span class="board-replay__tile-text">T</span></div>
      <div class="board-replay__tile"><span class="board-replay__tile-label">L</span><span class="board-replay__tile-text">T</span></div>
    </div>
    <div class="board-replay__actions"><button class="board-replay__later tap" type="button">aaaa</button><button class="board-replay__save tap" type="button">bbbb</button></div>
  </section>
  <section class="board-event" id="ev">
    <div class="board-event__head"><span class="board-event__badge">B</span><span class="board-event__count">C</span></div>
    <div class="board-event__body"><div class="board-event__title">T</div><div class="board-event__caption">C</div></div>
    <div class="board-event__actions"><button class="board-event__save tap" type="button">aaaa</button><button class="board-event__continue tap" type="button">bbbb</button></div>
  </section>
  <div class="board-seal__face" id="sf"><span class="board-seal__thumb"></span><div class="board-seal__body"><div class="board-seal__title">T</div><div class="board-seal__caption">C</div></div></div>
  <button class="board-event__save tap" id="evs-off" type="button" disabled>aaaa</button>
  <button class="board-seal__done tap" id="sd" type="button">done</button>
</main>`;

/** 다크에서 안 뒤집혀야 하는 요소(FE1 SCOPE 의 요소 판) — [이름, 셀렉터]. */
const SCOPE_EL = Object.freeze([
  ['board-event', '#ev'], ['board-event__badge', '#ev .board-event__badge'], ['board-event__count', '#ev .board-event__count'],
  ['board-event__title', '#ev .board-event__title'], ['board-event__caption', '#ev .board-event__caption'],
  ['board-event__save', '#ev .board-event__save'], ['board-event__save:disabled', '#evs-off'], ['board-event__continue', '#ev .board-event__continue'],
  ['board-replay__tile', '#rp .board-replay__tile:first-child'], ['board-replay__tile:last-child', '#rp .board-replay__tile:last-child'],
  ['board-replay__tile-label', '#rp .board-replay__tile:first-child .board-replay__tile-label'],
  ['board-replay__tile:last-child label', '#rp .board-replay__tile:last-child .board-replay__tile-label'],
  ['board-replay__tile-text', '#rp .board-replay__tile:first-child .board-replay__tile-text'],
  ['board-replay__save', '#rp .board-replay__save'],
  ['board-seal__face', '#sf'], ['board-seal__thumb', '#sf .board-seal__thumb'], ['board-seal__title', '#sf .board-seal__title'], ['board-seal__caption', '#sf .board-seal__caption'],
]);
/** 대조군 — 바탕이 테마를 따르는 면(다크에서 **뒤집혀야** 한다. 안 뒤집히면 이 시험의 다크가 안 켜진 것이다). */
const CONTROL_EL = Object.freeze([['board-replay(--color-bg)', '#rp'], ['board-seal__done(--color-surface)', '#sd']]);

/** 면 · 테두리는 모든 요소에서 본다. 글자색(color · outlineColor=currentcolor)은 **자기 글자를 가진 요소만** 본다 — 글자 없는 컨테이너의 color 는 body 에서 상속된 값이라 FE1 도 선언이 없으면 안 본다(상속 색 = 테마 추종이 정상). */
const BOX_PROPS = ['backgroundColor', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor'];
const TEXT_PROPS = ['color', 'outlineColor'];

async function measure(scheme, width) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ colorScheme: scheme, viewport: { width, height: 800 } });
    const page = await ctx.newPage();
    await page.setContent(`<!doctype html><html lang="x"><head><meta charset="utf-8"><style>${CSS}</style></head><body>${SKELETON}</body></html>`);
    return await page.evaluate(({ scope, control, props }) => {
      const colors = (sel) => {
        const els = document.querySelectorAll(sel);
        if (els.length !== 1) throw new Error(`셀렉터 ${sel} 매치 ${els.length}`);
        const cs = getComputedStyle(els[0]);
        const own = [...els[0].childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim() !== '');
        return { own, ...Object.fromEntries(props.map((p) => [p, cs[p]])) };
      };
      const rowOf = (sel) => {
        const row = document.querySelector(sel);
        return [...row.children].map((b) => {
          const cs = getComputedStyle(b); const r = b.getBoundingClientRect();
          return { cls: b.className, order: cs.order, top: Math.round(r.top), left: Math.round(r.left) };
        });
      };
      return {
        prefersDark: matchMedia('(prefers-color-scheme: dark)').matches,
        scope: scope.map(([n, s]) => [n, colors(s)]),
        control: control.map(([n, s]) => [n, colors(s)]),
        rows: { replay: rowOf('#rp .board-replay__actions'), event: rowOf('#ev .board-event__actions') },
        dir: { replay: getComputedStyle(document.querySelector('#rp .board-replay__actions')).flexDirection, event: getComputedStyle(document.querySelector('#ev .board-event__actions')).flexDirection },
      };
    }, { scope: SCOPE_EL, control: CONTROL_EL, props: [...BOX_PROPS, ...TEXT_PROPS] });
  } finally { await browser.close(); }
}

let cached = null;
const all = () => (cached ||= (async () => ({ light: await measure('light', 360), dark: await measure('dark', 360) }))());

test('CC0 ★관측 범위 — 요소 18 · 대조군 2 · 면/테두리 5 속성 · 글자 요소의 글자 2 속성(절대수) · 요소는 셀렉터마다 정확히 한 개', OPTS, async () => {
  const { light, dark } = await all();
  assert.equal(SCOPE_EL.length, 18);
  assert.equal(CONTROL_EL.length, 2);
  assert.equal(BOX_PROPS.length, 5);
  assert.equal(TEXT_PROPS.length, 2);
  assert.equal(light.scope.filter(([, c]) => c.own).length, 13, '자기 글자를 가진 범위 요소 수(뼈대가 바뀌면 여기서 알린다)');
  assert.equal(light.scope.length, 18);
  assert.equal(dark.scope.length, 18);
});

test('CC1 ★F4 — 범위 요소 18 개의 계산된 색(면 · 테두리 5 · 글자 요소는 글자 2)이 라이트 = 다크(어떤 셀렉터로 덮어써도 잡힌다)', OPTS, async () => {
  const { light, dark } = await all();
  const bad = [];
  let compared = 0;
  for (let i = 0; i < SCOPE_EL.length; i++) {
    for (const p of [...BOX_PROPS, ...(light.scope[i][1].own ? TEXT_PROPS : [])]) {
      compared += 1;
      if (light.scope[i][1][p] !== dark.scope[i][1][p]) bad.push(`${SCOPE_EL[i][0]}.${p}: 라이트 ${light.scope[i][1][p]} ≠ 다크 ${dark.scope[i][1][p]}`);
    }
  }
  assert.equal(compared, 18 * 5 + 13 * 2, '비교 칸 수 = 면/테두리 90 + 글자 26');
  assert.deepEqual(bad, [], `다크에서 달라지는 계산값:\n${bad.join('\n')}`);
});

test('CC1b ★2026-12-14 늘 밝게 — 다크 흉내는 켜져 있는데(matchMedia) 테마를 따르던 면 둘도 **밝음과 같다**', OPTS, async () => {
  const { light, dark } = await all();
  assert.equal(dark.prefersDark, true, '다크 흉내가 안 켜졌다 = 이 비교는 공허');
  assert.equal(light.prefersDark, false);
  for (let i = 0; i < CONTROL_EL.length; i++) {
    assert.equal(dark.control[i][1].backgroundColor, light.control[i][1].backgroundColor, `${CONTROL_EL[i][0]} 바탕이 다크에서 달라졌다`);
  }
});

test('CC2 ★R5 — 22d · 22f 버튼 행의 계산된 order 0 · 역순 0 · 눈에 보이는 순서(top → left) = DOM 순서(자손 셀렉터 order 도 잡힌다)', OPTS, async () => {
  const { light, dark } = await all();
  for (const [scheme, m] of [['light', light], ['dark', dark]]) {
    for (const key of ['replay', 'event']) {
      const row = m.rows[key];
      assert.equal(row.length, 2, `${scheme} ${key} 행 버튼 수`);
      for (const b of row) assert.equal(b.order, '0', `${scheme} ${key} ${b.cls} 계산된 order = ${b.order}`);
      assert.ok(!/reverse/.test(m.dir[key]), `${scheme} ${key} flex-direction ${m.dir[key]}`);
      const visual = [...row].sort((a, b) => a.top - b.top || a.left - b.left).map((b) => b.cls);
      assert.deepEqual(visual, row.map((b) => b.cls), `${scheme} ${key} 눈에 보이는 순서가 DOM 순서와 다르다`);
    }
  }
});
