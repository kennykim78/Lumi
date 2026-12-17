import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
import { afterCoupleCopy } from '../tools/measure/0451-couple-copy-expectations.mjs';
/**
 * 궁합 면 걸음 ②③④ **라벨 두 짝** 잠금 — ★판정 `0332 §9-1` D2 · `§2-1` ③(감독 글자) · 컴프 RC21-I `13a`(②) · `13c`(③) · `13d` ⓒ(④).
 *
 *   글자(감독 · `plain-words.md` §2 · 09장 §2-e 라벨 줄): 걸음 라벨 = 걸음 이름 하나(긴장 · 요즘 관계 · 이해) ·
 *   둘째 줄 라벨 = 「풀이」(기존 `v2steps.interpLabel`). ⛔「신호 ·」「발견 ·」「해석」 0.
 *
 *   L0 대조군·글꼴 — 컴프 세 판에서 두 짝 라벨(`data-role="pairLabel"`)을 판마다 **정확히 둘** 찾았다 · 둘째가 「풀이」와 같은 글자 ·
 *      코드 글꼴 적재(`web/v2FontProbe.js` — 대기 + 라벨 글자 커버리지) · pageerror 0.
 *   L1 ★글자·출처 — 선 ②③④ 걸음마다 걸음 라벨 **하나** = ko 키 값 = 그 걸음 컴프 판의 첫 라벨 · 풀이 라벨 **하나** = `v2steps.interpLabel` = 컴프 둘째 라벨 ·
 *      vi 에 같은 키가 `[VI-TODO]` 로 있다 · 궁합 면 화면 글자에 「신호 ·」「발견 ·」「해석」 0.
 *   L2 ★자리 — 걸음 라벨 바로 다음 형제 = 그 걸음 본문(`{tension}`·`{flow_couple}`·`{understand}` 자리) ·
 *      풀이 라벨 바로 다음 형제 = `{interp}` · 문서 차례 라벨 → 본문 → 풀이 → `{interp}` (컴프 판의 같은 자리: 라벨 줄 다음 = 그 슬롯).
 *   L3 ★옷 = 컴프 — 글자 크기·굵기·자간·색 · 점(크기·색·반경) · 점→글자 사이 · 라벨 줄 높이 · 라벨 줄 → 슬롯 사이 ·
 *      풀이 위 가름선(앞 슬롯 → 선 사이 · 선 두께·색 · 선 → 풀이 줄 사이).
 *   L4 ①끌림에는 풀이 라벨 0(09장 §2-a 규약 5 꼬리 · 13b) · 선 걸음 수가 다른 표본(3 · 2)에서도 라벨이 **걸음 이름**을 따른다(번호 아님).
 *
 * ★대조군 = **컴프를 직접 렌더해 잰 값**(`_comp-import/incoming/RC21-I-couple.dc.html`) — ⛔값을 이 파일에 베끼지 않는다.
 *   판은 `id` 로 · 라벨은 `data-role="pairLabel"` 로 집는다(못 찾거나 수가 다르면 던진다).
 * ★2026-10-07(0334 §3 B5): 라벨 · 슬롯이 **흰 카드 틀 안**으로 들어갔다 — L2 의 차례·형제는 카드(`.v2-couple__card`) 자식으로 잰다.
 * ⚠️★**이 자가 안 보는 것**: 흰 카드 틀 자체(옷 · 안쪽 18/20 · 걸음 안 자리 — web/v2CoupleWhiteCard.test.js 가 든다) ·
 *   `{story}` 자리(D4) · ①끌림 라벨(D3) · 가로 x 위치 ·
 *   360 뷰포트 · vi 글자 · 다크 · 면 고른 길(표본은 전부 「고르지 않음」).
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
const VI = beforeViFill('i18n/vi.json', JSON.parse(readFileSync(join(ROOT, 'i18n/vi.json'), 'utf8')));
const COMP_FILE = 'incoming/RC21-I-couple.dc.html';

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

/** ★명세 — 걸음 → 라벨 키 · 그 걸음의 컴프 판. ⛔글자는 여기 없다(키 값과 컴프가 따로 대조된다). */
export const WANT_KEY = Object.freeze({
  tension: 'v2steps.coupleStepLabel.tension',
  flow: 'v2steps.coupleStepLabel.flow',
  understand: 'v2steps.coupleStepLabel.understand',
});
export const INTERP_KEY = 'v2steps.interpLabel';
const BOARD_OF = Object.freeze({ tension: '13a', flow: '13c', understand: '13d' });
/** 화면에 남으면 안 되는 옛 라벨 앞말(감독 §10-1 글자 셈과 같은 셋). */
const RETIRED_GLYPHS = Object.freeze(['신호 ·', '발견 ·', '해석']);

/** 점 표기 키 → 값(없으면 undefined). */
export function keyValue(dict, key) {
  return key.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), dict);
}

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

/* 세 표본 — 선 걸음 넷 · 셋 · 둘(같은 생일 표본 = `web/v2CoupleRail.test.js` · 기대 걸음 목록은 화면이 센다). */
const SAMPLES = Object.freeze({
  base: { me: { birth: '1990-05-17', hour: 10 }, target: '1985-02-12', face: 'none' },
  onlyB: { me: { birth: '1990-05-17', hour: 10 }, target: '1960-07-07', face: 'none' },
  onlyA: { me: { birth: '1960-01-06' }, target: '1985-02-12', face: 'none' },
});

/** 컴프 — 판 id 안의 두 짝 라벨을 잰다. 페이지 안 · 바깥 변수 0. */
function compLabelsInPage(boardId) {
  const board = document.getElementById(boardId);
  if (!board) return { error: `no board ${boardId}` };
  const round = (v) => Math.round(v * 100) / 100;
  const labels = [...board.querySelectorAll('[data-role="pairLabel"]')].map((span) => {
    const cs = getComputedStyle(span);
    const dot = span.previousElementSibling;
    const row = span.parentElement;
    const rr = row.getBoundingClientRect();
    const sr = span.getBoundingClientRect();
    const dr = dot ? dot.getBoundingClientRect() : null;
    const dcs = dot ? getComputedStyle(dot) : null;
    const next = row.nextElementSibling;
    const prev = row.previousElementSibling;
    const nr = next ? next.getBoundingClientRect() : null;
    /* 가름선 = 라벨 줄 바로 앞 형제가 1px 줄이면 그것 · 그 앞 형제가 앞 슬롯. */
    const isRule = !!(prev && prev.children.length === 0 && !prev.textContent.trim() && prev.getBoundingClientRect().height <= 2);
    const rule = isRule ? prev : null;
    const before = rule ? rule.previousElementSibling : null;
    return {
      text: span.textContent,
      font: { size: cs.fontSize, weight: cs.fontWeight, spacing: cs.letterSpacing, color: cs.color, family: cs.fontFamily.split(',')[0].trim().replace(/["']/g, '') },
      dot: dot ? { w: round(dr.width), h: round(dr.height), bg: dcs.backgroundColor, radius: dcs.borderRadius } : null,
      dotToText: dr ? round(sr.left - dr.right) : null,
      rowH: round(rr.height),
      next: next ? next.textContent.trim() : null,
      rowToNext: nr ? round(nr.top - rr.bottom) : null,
      rule: rule ? {
        h: round(rule.getBoundingClientRect().height), bg: getComputedStyle(rule).backgroundColor,
        fromPrev: before ? round(rule.getBoundingClientRect().top - before.getBoundingClientRect().bottom) : null,
        toRow: round(rr.top - rule.getBoundingClientRect().bottom),
      } : null,
    };
  });
  return { labels };
}

/** 코드 — 지금 보이는 걸음의 라벨 · 자리 · 옷. 페이지 안 · 바깥 변수 0. */
function codeLabelsInPage() {
  const root = document.querySelector('.v2-steps--couple');
  const round = (v) => Math.round(v * 100) / 100;
  const vis = (el) => !!el && el.getBoundingClientRect().height > 0;
  const step = [...root.querySelectorAll('[data-couple-step]')].find(vis);
  if (!step) return { step: null };
  /* ★라벨 · 슬롯은 흰 카드 틀 안이다(0334 §3 B5 · 컴프 13a·13c·13d 의 카드 안 차례) — 차례·형제는 카드 자식으로 잰다(없으면 [] — 단언이 운다). */
  const card = step.querySelector(':scope > .v2-couple__card');
  const kids = card ? [...card.children] : [];
  const measure = (el) => {
    const cs = getComputedStyle(el);
    const b = getComputedStyle(el, '::before');
    const r = el.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(el);
    const tr = range.getBoundingClientRect();
    const bTop = parseFloat(cs.borderTopWidth) || 0;
    const pTop = parseFloat(cs.paddingTop) || 0;
    const contentTop = r.top + bTop + pTop;
    const next = el.nextElementSibling;
    const prev = el.previousElementSibling;
    const dotW = parseFloat(b.width) || 0;
    return {
      cls: [...el.classList].join(' '),
      text: el.textContent,
      index: kids.indexOf(el),
      font: { size: cs.fontSize, weight: cs.fontWeight, spacing: cs.letterSpacing, color: cs.color, family: cs.fontFamily.split(',')[0].trim().replace(/["']/g, '') },
      dot: b.content && b.content !== 'none' ? { w: round(dotW), h: round(parseFloat(b.height) || 0), bg: b.backgroundColor, radius: b.borderRadius } : null,
      dotToText: round(tr.left - (r.left + (parseFloat(cs.paddingLeft) || 0) + dotW)),
      rowH: round(r.bottom - contentTop - (parseFloat(cs.paddingBottom) || 0) - (parseFloat(cs.borderBottomWidth) || 0)),
      next: next ? [...next.classList].join(' ') : null,
      rowToNext: next ? round(next.getBoundingClientRect().top - (r.bottom - (parseFloat(cs.paddingBottom) || 0) - (parseFloat(cs.borderBottomWidth) || 0))) : null,
      rule: bTop > 0 ? {
        h: round(bTop), bg: cs.borderTopColor,
        fromPrev: prev ? round(r.top - prev.getBoundingClientRect().bottom) : null,
        toRow: round(pTop),
      } : null,
      prev: prev ? [...prev.classList].join(' ') : null,
    };
  };
  const stepLabels = [...step.querySelectorAll('.v2-step__step-label')];
  const interpLabels = [...step.querySelectorAll('.v2-step__interp-label')];
  const body = card ? card.querySelector(':scope > .v2-step__body') : null;
  const interp = card ? card.querySelector(':scope > .v2-step__interp') : null;
  return {
    step: step.getAttribute('data-couple-step'),
    stepLabels: stepLabels.map(measure),
    interpLabels: interpLabels.map(measure),
    bodyIndex: body ? kids.indexOf(body) : null,
    interpIndex: interp ? kids.indexOf(interp) : null,
    text: root.innerText,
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
      const comp = {};
      const cctx = await browser.newContext({ viewport: { width: 1600, height: 1200 } });
      const cpage = await cctx.newPage();
      await cpage.goto(`${base}/_comp-import/${COMP_FILE}`, { waitUntil: 'load' });
      await cpage.evaluate(() => document.fonts.ready);
      for (const board of new Set(Object.values(BOARD_OF))) comp[board] = await cpage.evaluate(compLabelsInPage, board);
      await cctx.close();

      const code = {};
      for (const [name, s] of Object.entries(SAMPLES)) {
        const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
        await fixClock(ctx);
        const seed = { 'lumi:anonId': 'anon_fixed_0332d2', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': s.me.birth };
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
        const steps = [];
        const fonts = [];
        for (let i = 0; i < 4; i += 1) {
          /* ★걸음 ① 은 굴린 뒤에 라벨·「다음」이 선다(0332 §9-1 D3 · 13b) — 굴린 뒤를 잰다(①의 글자 옷 잠금은 web/v2CoupleRoll.test.js). */
          const roll = page.locator('.v2-step:not([hidden]) .v2-step__act:visible');
          if (await roll.count()) await roll.first().click();
          /* ★★걸음 ④ 「구를 만지기」도 같은 손이다(0334 §3 B2 · 13d) — ⓑ 진행 중이 끝나 ⓒ 가 선 뒤에 잰다. */
          await page.locator('[data-reveal="busy"]').waitFor({ state: 'detached', timeout: 15000 });
          const f = await page.evaluate(fontsInPage);            // ★글꼴 적재 대기(공유 몸) · 걸음마다
          const m = await page.evaluate(codeLabelsInPage);
          if (!m.step) break;
          fonts.push({ family: f.family, faces: f.faces, probes: [...m.stepLabels, ...m.interpLabels].map((x) => ({
            cls: x.cls, text: x.text, first: x.font.family, style: 'normal', weight: x.font.weight, size: x.font.size })) });
          steps.push(m);
          const nx = page.locator('.v2-step:not([hidden]) .v2-step__next');
          if (!(await nx.count())) break;
          await nx.first().click();
        }
        code[name] = { steps, errors, fonts };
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

/** 원자료 — 화면 innerText 는 빼고(길다) 나머지 전부. ⛔요약 줄이 아니라 이것을 3 회 비교한다. */
function raw(r) {
  const code = Object.fromEntries(Object.entries(r.code).map(([k, v]) => [k, {
    errors: v.errors,
    steps: v.steps.map(({ text, ...rest }) => rest),
  }]));
  return { comp: r.comp, code };
}

/** 컴프 판 하나의 라벨 둘(첫 = 걸음 라벨 · 둘째 = 풀이). 둘이 아니면 던진다. */
function compPair(r, step) {
  const board = BOARD_OF[step];
  const c = r.comp[board];
  assert.equal(c.error, undefined, `컴프 ${c.error}`);
  assert.equal(c.labels.length, 2, `컴프 ${board} 두 짝 라벨 ${c.labels.length} 개 — 대조군이 썩었다`);
  return { stepLabel: c.labels[0], interpLabel: c.labels[1] };
}
const standing = (r) => Object.entries(r.code).flatMap(([name, v]) => v.steps.map((m) => ({ name, m })));
const pairSteps = (r) => standing(r).filter((x) => WANT_KEY[x.m.step]);

test('L0 ★대조군·글꼴 — 컴프 세 판 라벨 둘 · 둘째 = 같은 글자 · 코드 글꼴 커버리지 · pageerror 0', { skip: SKIP }, async (t) => {
  const r = await walk();
  t.diagnostic(`RAW ${JSON.stringify(raw(r))}`);
  const seconds = new Set();
  for (const step of Object.keys(WANT_KEY)) {
    const p = compPair(r, step);
    seconds.add(p.interpLabel.text);
    assert.notEqual(p.stepLabel.text, p.interpLabel.text, `컴프 ${BOARD_OF[step]} 두 라벨이 같다 — 대조군 전제`);
    assert.ok(p.interpLabel.next.includes('{interp}'), `컴프 ${BOARD_OF[step]} 둘째 라벨 다음이 {interp} 가 아니다`);
  }
  assert.equal(seconds.size, 1, `컴프 세 판 둘째 라벨 글자가 하나가 아니다 ${[...seconds]}`);
  const { fontCoverageProblems } = await import('./v2FontProbe.js');
  for (const [name, v] of Object.entries(r.code)) {
    assert.deepEqual(v.errors, [], `${name} pageerror`);
    assert.ok(v.steps.length > 0, `${name} — 선 걸음 0(표본 전제)`);
    for (const f of v.fonts) {
      if (!f.probes.length) continue;
      const cov = fontCoverageProblems(f);
      assert.deepEqual(cov.problems, [], `${name} 라벨 글꼴`);
    }
  }
  assert.ok(pairSteps(r).length >= 6, `②③④ 걸음 표본 ${pairSteps(r).length}(셋 표본 합 6 이상이어야 한다)`);
});

test('L1 ★글자·출처 — 걸음 라벨 = ko 키 = 컴프 · 풀이 = interpLabel = 컴프 · vi [VI-TODO] · 옛 글자 0', { skip: SKIP }, async () => {
  const r = await walk();
  for (const step of Object.keys(WANT_KEY)) {
    const p = compPair(r, step);
    assert.equal(keyValue(KO, WANT_KEY[step]), afterCoupleCopy(WANT_KEY[step], p.stepLabel.text), `ko ${WANT_KEY[step]} ≠ 컴프 ${BOARD_OF[step]} 라벨`);
    assert.equal(keyValue(KO, INTERP_KEY), p.interpLabel.text, `ko ${INTERP_KEY} ≠ 컴프 ${BOARD_OF[step]} 둘째 라벨`);
    const vi = keyValue(VI, WANT_KEY[step]);
    assert.equal(typeof vi, 'string', `vi ${WANT_KEY[step]} 없음`);
    assert.ok(vi.startsWith('[VI-TODO]'), `vi ${WANT_KEY[step]} 가 [VI-TODO] 스텁이 아니다`);
  }
  for (const { name, m } of pairSteps(r)) {
    const at = `${name}/${m.step}`;
    assert.equal(m.stepLabels.length, 1, `${at} 걸음 라벨 ${m.stepLabels.length}`);
    assert.equal(m.interpLabels.length, 1, `${at} 풀이 라벨 ${m.interpLabels.length}`);
    assert.equal(m.stepLabels[0].text, keyValue(KO, WANT_KEY[m.step]), `${at} 걸음 라벨 글자 ≠ ko ${WANT_KEY[m.step]}`);
    assert.equal(m.interpLabels[0].text, keyValue(KO, INTERP_KEY), `${at} 풀이 라벨 글자`);
  }
  for (const { name, m } of standing(r)) {
    for (const g of RETIRED_GLYPHS) assert.ok(!m.text.includes(g), `${name}/${m.step} 화면에 「${g}」`);
  }
});

test('L2 ★자리 — 라벨 바로 다음 = 그 슬롯 · 차례 라벨 → 본문 → 풀이 → {interp}(컴프 판도 같은 꼴)', { skip: SKIP }, async () => {
  const r = await walk();
  const SLOT = { tension: '{tension}', flow: '{flow_couple}', understand: '{understand}' };
  for (const step of Object.keys(WANT_KEY)) {
    const p = compPair(r, step);
    assert.equal(p.stepLabel.next, SLOT[step], `컴프 ${BOARD_OF[step]} 걸음 라벨 다음 ${p.stepLabel.next} — 대조군 전제`);
    assert.equal(p.interpLabel.next, '{interp}', `컴프 ${BOARD_OF[step]} 풀이 다음 — 대조군 전제`);
  }
  for (const { name, m } of pairSteps(r)) {
    const at = `${name}/${m.step}`;
    const [sl] = m.stepLabels;
    const [il] = m.interpLabels;
    assert.ok(sl && il, `${at} 라벨 없음`);
    assert.ok(m.bodyIndex != null && m.interpIndex != null, `${at} 본문·{interp} 없음`);
    assert.equal(sl.index + 1, m.bodyIndex, `${at} 걸음 라벨 다음이 본문이 아니다(${sl.next})`);
    assert.equal(il.index + 1, m.interpIndex, `${at} 풀이 라벨 다음이 {interp} 가 아니다(${il.next})`);
    assert.ok(sl.index < m.bodyIndex && m.bodyIndex < il.index && il.index < m.interpIndex, `${at} 차례 라벨→본문→풀이→{interp} 아님`);
  }
});

test('L3 ★옷 = 컴프 — 글자 · 점 · 점→글자 · 줄 높이 · 줄→슬롯 · 풀이 위 가름선', { skip: SKIP }, async () => {
  const r = await walk();
  for (const { name, m } of pairSteps(r)) {
    const p = compPair(r, m.step);
    for (const [kind, c, x] of [['걸음', p.stepLabel, m.stepLabels[0]], ['풀이', p.interpLabel, m.interpLabels[0]]]) {
      const at = `${name}/${m.step}/${kind}`;
      assert.ok(x, `${at} 라벨 없음`);
      assert.deepEqual(x.font, c.font, `${at} 글자 옷`);
      assert.deepEqual(x.dot, c.dot, `${at} 점`);
      assert.equal(x.dotToText, c.dotToText, `${at} 점→글자`);
      assert.equal(x.rowH, c.rowH, `${at} 라벨 줄 높이`);
      assert.equal(x.rowToNext, c.rowToNext, `${at} 라벨 줄→슬롯`);
    }
    const at = `${name}/${m.step}/풀이 가름선`;
    assert.ok(p.interpLabel.rule, `컴프 ${BOARD_OF[m.step]} 풀이 위 가름선 없음 — 대조군 전제`);
    assert.equal(p.stepLabel.rule, null, `컴프 ${BOARD_OF[m.step]} 걸음 라벨 위에 가름선 — 대조군 전제`);
    assert.deepEqual(m.interpLabels[0].rule, p.interpLabel.rule, at);
    assert.equal(m.stepLabels[0].rule, null, `${name}/${m.step} 걸음 라벨 위 가름선`);
  }
});

test('L4 ①끌림에는 풀이 라벨 0 · 선 걸음 수가 달라도 라벨 = 걸음 이름', { skip: SKIP }, async () => {
  const r = await walk();
  const att = standing(r).filter((x) => x.m.step === 'attract');
  assert.ok(att.length > 0, '끌림 걸음 표본 0');
  for (const { name, m } of att) assert.equal(m.interpLabels.length, 0, `${name}/attract 풀이 라벨 ${m.interpLabels.length}`);
  const counts = Object.fromEntries(Object.entries(r.code).map(([k, v]) => [k, v.steps.length]));
  assert.ok(new Set(Object.values(counts)).size >= 2, `표본의 선 걸음 수가 하나뿐 ${JSON.stringify(counts)} — 번호/이름을 못 가른다`);
});
