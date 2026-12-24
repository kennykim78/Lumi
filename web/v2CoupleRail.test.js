/**
 * 궁합 면 **걸음 레일** 잠금 — ★판정 `0332 §3` B2 · `0332 §2-1` ① · B7 ① · 컴프 `7e` ④(걸음 판 원본) · `12b`(칸 수) · RC21-I `13a`(간격 16 확인).
 *
 *   R0 대조군·글꼴 — 컴프 7e ④ 레일을 찾았다(레일 바로 다음 = 머리) · 12b 의 칸 수 판들을 찾았다 · 코드 글꼴 적재(`web/v2FontProbe.js`).
 *   R1 ★걸음 화면에 레일이 **하나** 선다 · 머리 **앞**(DOM) · 상대 칸·관계 고르기 화면엔 0(컴프 7e ①②③ 레일 0).
 *   R2 ★자리·크기 = 컴프 7e ④ — 틀 안쪽 기준 dx·dy · 폭 = 내용 폭 · 높이 · 칸 사이.
 *   R3 ★레일 → 머리 사이 = 컴프 7e ④ 의 같은 사이 = RC21-I 13a(그 사이를 16 하나로 정한 판 · 걸음 ② 레일).
 *   R4 ★색 = 컴프 7e ④ 의 찬 칸 · 빈 칸(해석된 값 · 토큰 경유).
 *   R5 ★칸 수 = **선 걸음 수**(다섯 판: 4 · 4(면 고름) · 3 · 2 · 0) · 찬 칸 = 지금 걸음까지(「다음」 마다) —
 *      컴프 12b 에 칸 2 · 칸 3 판과 레일 없는 판이 있다(그 규칙의 원본).
 *   R6 ★레일 없는 화면(상대 칸 · 고르기 · 뒤로 · 다시 고르기)의 머리 y = 컴프 7e ①②③ 의 머리 y —
 *      `0332 B2` qa 의 살아남은 변이 MB2(머리 위 16 을 늘 줌) · MC(뒤로에서 레일을 안 지움)를 잡는다(R1 의 뒤로 · 다시 고르기 0 과 함께).
 *      ⚠️뒤로 = 마지막 걸음에서 한 번 · 다시 걸어 걸음 ②(선 걸음 0 이면 ①)에서 한 번.
 *
 * ★대조군 = **컴프를 직접 렌더해 잰 값**(`_comp-import/live-Lumi-v2.dc.html` 7e · `_comp-import/incoming/RC20-H-couple.dc.html` 12b ·
 *   `_comp-import/incoming/RC21-I-couple.dc.html` 13a) — ⛔값을 이 파일에 베끼지 않는다. 판은 구조(430 틀 · 3px 칸 줄 ·
 *   다음 형제 = 뒤로 단추)로 집는다 — 못 찾으면 던진다.
 * ⚠️★**이 자가 안 보는 것**: 12b 의 레일→머리 14(13a 가 16 하나로 대신했다 · 12b 는 칸 수만 본다) · 칸 반경 · 오늘 면 레일 ·
 *   360 뷰포트 · vi · 다크.
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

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

/* 다섯 판 — 선 걸음 수 4 · 4(면 고름) · 3(나의 용신 있음 · 상대 흐름 없음) · 2(나의 용신 없음) · 0(둘 다 정해지지 않음).
   생일은 0329 B7 측정(`_workspace/0329/shape/measure.mjs`)과 같은 표본 — 칸 수 기대값은 이 파일이 안 정한다(아래 R5 가 화면의 선 걸음을 센다). */
const SAMPLES = Object.freeze({
  base: { me: { birth: '1990-05-17', hour: 10 }, target: '1985-02-12', face: 'none' },
  lover: { me: { birth: '1990-05-17', hour: 10 }, target: '1985-02-12', face: 'lover' },
  onlyB: { me: { birth: '1990-05-17', hour: 10 }, target: '1960-07-07', face: 'none' },
  onlyA: { me: { birth: '1960-01-06' }, target: '1985-02-12', face: 'none' },
  both: { me: { birth: '1960-01-06' }, target: '1960-07-07', face: 'none' },
});

/** 컴프 — 보드 id 안의 430 틀마다 레일(자식이 전부 3px 인 줄)을 잰다. 페이지 안 · 바깥 변수 0. */
function compRailsInPage(boardId) {
  const board = document.getElementById(boardId);
  if (!board) return { error: `no board ${boardId}` };
  const frames = [...board.querySelectorAll('div')].filter((d) => d.style.width === '430px');
  return {
    frames: frames.map((f) => {
      const label = f.previousElementSibling ? f.previousElementSibling.textContent.trim() : '';
      const bar = [...f.children].find((k) => k.children.length && [...k.children].every((c) => c.style.height === '3px'));
      const fr = f.getBoundingClientRect();
      /* 머리 = 틀의 **바로 아래 자식** 중 뒤로 표시(‹)를 든 첫 줄 · dy = 틀 안쪽(테두리 안) 기준 — 코드 headDy 와 같은 자. */
      const headEl = [...f.children].find((k) => k.textContent.includes('‹'));
      const headDy = headEl ? headEl.getBoundingClientRect().y - fr.y - f.clientTop : null;
      if (!bar) return { label, headDy, bar: null };
      const cs = getComputedStyle(f);
      const padL = parseFloat(cs.paddingLeft);
      const padR = parseFloat(cs.paddingRight);
      const r = bar.getBoundingClientRect();
      const next = bar.nextElementSibling;
      const nr = next ? next.getBoundingClientRect() : null;
      const cells = [...bar.children].map((c) => {
        const q = c.getBoundingClientRect();
        return { x: q.x, w: q.width, h: q.height, bg: getComputedStyle(c).backgroundColor };
      });
      return {
        label,
        headDy,
        bar: {
          dx: r.x - fr.x - f.clientLeft, dy: r.y - fr.y - f.clientTop, w: r.width, h: r.height,
          contentW: f.clientWidth - padL - padR,
          cells: cells.length, bgs: cells.map((c) => c.bg), hs: cells.map((c) => c.h),
          gaps: cells.slice(1).map((c, i) => Math.round((c.x - (cells[i].x + cells[i].w)) * 100) / 100),
          gapToNext: nr ? nr.top - r.bottom : null,
          nextIsHead: !!(next && next.textContent.includes('‹')),
        },
      };
    }),
  };
}

/** 코드 — 지금 화면의 레일(보이는 것) · 머리 · 보이는 걸음. 페이지 안 · 바깥 변수 0. */
function codeRailInPage() {
  const root = document.querySelector('.v2-steps--couple');
  const vis = (el) => !!el && el.getBoundingClientRect().height > 0;
  const bars = [...root.querySelectorAll('.v2-step__bar')].filter(vis);
  const head = root.querySelector('.v2-steps__head');
  const hr = head.getBoundingClientRect();
  const rr = root.getBoundingClientRect();
  const cs = getComputedStyle(root);
  const shownSteps = [...root.querySelectorAll('[data-couple-step]')];
  const visible = shownSteps.find(vis);
  const out = {
    bars: bars.length,
    stood: shownSteps.length,
    at: visible ? Number(visible.getAttribute('data-step')) || (shownSteps.indexOf(visible) + 1) : null,
    contentW: root.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight),
    /* 머리 y — 틀 안쪽 기준(컴프 headDy 와 같은 자) · 레일 유무가 머리를 미는지 보는 축. */
    headDy: hr.y - rr.y - root.clientTop,
  };
  const bar = bars[0];
  if (bar) {
    const r = bar.getBoundingClientRect();
    const cells = [...bar.children].map((c) => {
      const q = c.getBoundingClientRect();
      return { x: q.x, w: q.width, h: q.height, bg: getComputedStyle(c).backgroundColor, filled: c.getAttribute('data-filled') === '1' };
    });
    out.bar = {
      dx: r.x - rr.x - root.clientLeft, dy: r.y - rr.y - root.clientTop, w: r.width, h: r.height,
      beforeHead: !!(bar.compareDocumentPosition(head) & Node.DOCUMENT_POSITION_FOLLOWING),
      cells: cells.length, filled: cells.filter((c) => c.filled).length,
      bgs: cells.map((c) => c.bg), hs: cells.map((c) => c.h),
      gaps: cells.slice(1).map((c, i) => Math.round((c.x - (cells[i].x + cells[i].w)) * 100) / 100),
      gapToHead: hr.top - r.bottom,
    };
  }
  return out;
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
      /* 컴프 7e(④ 레일) · 12b(칸 수) · 13a(레일→머리 16 · 걸음 ②) */
      const comp = {};
      for (const [board, file] of [['7e', 'live-Lumi-v2.dc.html'], ['12b', 'incoming/RC20-H-couple.dc.html'], ['13a', 'incoming/RC21-I-couple.dc.html']]) {
        const cctx = await browser.newContext({ viewport: { width: 1600, height: 1200 } });
        const cpage = await cctx.newPage();
        // 0449 §5-6: 동시 3 에서도 goto 시한 초과 — page.goto 만 30초(단언 시한 그대로)
        await cpage.goto(`${base}/_comp-import/${file}`, { waitUntil: 'load', timeout: 30000 });
        await cpage.evaluate(() => document.fonts.ready);
        comp[board] = await cpage.evaluate(compRailsInPage, board);
        await cctx.close();
      }

      /* 코드 — 다섯 판 · 상태마다 */
      const code = {};
      for (const [name, s] of Object.entries(SAMPLES)) {
        const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
        await fixClock(ctx);
        const seed = { 'lumi:anonId': 'anon_fixed_0332b2', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': s.me.birth };
        if (s.me.hour != null) seed['lumi:selfBirthHour'] = String(s.me.hour);
        seed['lumi:flagOverrides'] = JSON.stringify({ v2Art: false, v2Category4: false, v2LoverTalk: false }); // 컴프 대조(옛 그림) — v2Art 끔 고정
        await ctx.addInitScript((sd) => {
          localStorage.clear();
          for (const [k, v] of Object.entries(sd)) localStorage.setItem(k, v);
        }, seed);
        const page = await ctx.newPage();
        page.setDefaultTimeout(15000);
        const errors = [];
        page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
        await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
        const fonts = await page.evaluate(fontsInPage);    // ★글꼴 적재 대기(공유 몸)
        const states = [];
        states.push({ state: 'form', ...(await page.evaluate(codeRailInPage)) });
        await page.locator('#v2c-target').click();
        await page.locator('#v2c-target').type(s.target.replace(/-/g, ''), { delay: 5 });
        await page.locator('.v2-skeleton__go').click();
        await page.locator(`[data-face="${s.face}"]`).first().waitFor({ state: 'visible' });
        states.push({ state: 'picker', ...(await page.evaluate(codeRailInPage)) });
        await page.locator(`.v2-steps__picker [data-face="${s.face}"]`).first().click();
        if (s.face !== 'none') await page.locator('.v2-steps__picker .v2-steps__face-start').click();   // 7e ③(0334 B3)
        await page.locator('.v2-steps__steps > *').first().waitFor({ state: 'attached' });
        await page.evaluate(fontsInPage);
        states.push({ state: 'step1', ...(await page.evaluate(codeRailInPage)) });
        /* ★걸음 ① 은 굴린 뒤에 「다음」이 선다(0332 §9-1 D3 · 13b) — 사람처럼 굴린다(레일은 굴려도 그대로). */
        const rollIfAny = async () => {
          const roll = page.locator('.v2-step:not([hidden]) .v2-step__act:visible');
          if (await roll.count()) await roll.first().click();
        };
        for (let i = 2; i <= 4; i += 1) {
          await rollIfAny();
          const nx = page.locator('.v2-step:not([hidden]) .v2-step__next');
          if (!(await nx.count())) break;
          await nx.first().click();
          states.push({ state: `step${i}`, ...(await page.evaluate(codeRailInPage)) });
        }
        /* ★뒤로 → 다시 고르기(0332 B2 qa MC) — 마지막 걸음에서 한 번 · 다시 걸어 **걸음 ②** 에서 한 번.
           뒤로는 상대 칸(입력 그대로)으로 · 「다음」은 고르기로 — 두 화면 다 레일 0 · 머리 = 컴프 7e ①②③ 자리(R6). */
        const backAndRepick = async (tag) => {
          await page.locator('.v2-steps--couple .v2-steps__back').click();
          await page.locator('#v2c-target').waitFor({ state: 'visible' });
          states.push({ state: `back@${tag}`, ...(await page.evaluate(codeRailInPage)) });
          await page.locator('.v2-skeleton__go').click();
          await page.locator(`.v2-steps__picker [data-face="${s.face}"]`).first().waitFor({ state: 'visible' });
          states.push({ state: `repick@${tag}`, ...(await page.evaluate(codeRailInPage)) });
        };
        await backAndRepick('last');
        await page.locator(`.v2-steps__picker [data-face="${s.face}"]`).first().click();
        if (s.face !== 'none') await page.locator('.v2-steps__picker .v2-steps__face-start').click();   // 7e ③(0334 B3)
        await page.locator('.v2-steps__steps > *').first().waitFor({ state: 'attached' });
        await rollIfAny();
        const nx2 = page.locator('.v2-step:not([hidden]) .v2-step__next');
        let reTag = '1';
        if (await nx2.count()) { await nx2.first().click(); reTag = '2'; }
        states.push({ state: `restep${reTag}`, ...(await page.evaluate(codeRailInPage)) });
        await backAndRepick(reTag);
        code[name] = { states, errors, faces: fonts.faces.length };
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

/** 7e ④ — 레일이 있고 그 다음 형제가 머리인 판 **하나**. */
function comp7e4(r) {
  assert.equal(r.comp['7e'].error, undefined, `컴프 ${r.comp['7e'].error}`);
  const hit = r.comp['7e'].frames.filter((f) => f.bar && f.bar.nextIsHead);
  assert.equal(hit.length, 1, `컴프 7e 에서 「레일 → 머리」 판이 ${hit.length} 개 — 대조군이 썩었다`);
  return hit[0].bar;
}
/** 7e ①②③ — 레일 없는 입력·고르기 판. 이름 첫 글자로 **하나씩** 집는다(못 찾거나 둘이면 던진다). */
function comp7eInputs(r) {
  assert.equal(r.comp['7e'].error, undefined, `컴프 ${r.comp['7e'].error}`);
  return ['①', '②', '③'].map((g) => {
    const hit = r.comp['7e'].frames.filter((f) => f.label.startsWith(g));
    assert.equal(hit.length, 1, `컴프 7e ${g} 판이 ${hit.length} 개 — 대조군이 썩었다`);
    return hit[0];
  });
}
/** 레일이 서면 안 되는 상태 — 상대 칸 · 고르기 · 뒤로(상대 칸) · 다시 고르기. */
const inputState = (st) => st === 'form' || st === 'picker' || st.startsWith('back@') || st.startsWith('repick@');
const stepStates = (c) => c.states.filter((s) => s.state.startsWith('step'));
/** 레일을 잰 걸음 화면 — ⛔0 이면 아래 R2~R4 가 공허하게 초록이 된다 ⇒ 0 이면 던진다. */
function railed(v, at) {
  const xs = stepStates(v).filter((x) => x.bar);
  if (v.states.some((x) => x.stood > 0)) assert.ok(xs.length > 0, `${at} — 레일을 잰 걸음 화면 0(레일이 없다)`);
  return xs;
}

test('R0 ★대조군·글꼴 — 컴프 7e ④ 레일 · 12b 칸 수 판 · 코드 글꼴 적재 · pageerror 0', { skip: SKIP }, async (t) => {
  const r = await walk();
  t.diagnostic(`RAW ${JSON.stringify(r)}`);
  const c = comp7e4(r);
  assert.ok(c.cells >= 2, '컴프 7e ④ 레일 칸이 없다');
  assert.equal(r.comp['12b'].error, undefined, `컴프 ${r.comp['12b'].error}`);
  assert.ok(r.comp['12b'].frames.length >= 3, '컴프 12b 판이 셋 미만 — 대조군이 썩었다');
  for (const [name, v] of Object.entries(r.code)) {
    assert.deepEqual(v.errors, [], `${name} pageerror`);
    assert.ok(v.faces > 0, `${name} Noto Sans KR 면 0`);
  }
});

test('R1 ★걸음 화면에 레일 하나 · 머리 앞 · 상대 칸 · 관계 고르기 화면엔 0(컴프 7e ①②③) · 뒤로 · 다시 고르기도 0', { skip: SKIP }, async () => {
  const r = await walk();
  /* ⛔「레일 없는 판 ≥1」은 7e ④ 안의 테두리 없는 겹틀 하나로도 참이었다(0332 B2 qa) ⇒ ①②③ 을 이름으로 집어 각각 0 을 단언. */
  const noRail = comp7eInputs(r);
  for (const f of noRail) assert.equal(f.bar, null, `컴프 7e ${f.label.slice(0, 12)} 에 레일이 있다 — 대조군 전제`);
  for (const [name, v] of Object.entries(r.code)) {
    for (const s of v.states.filter((x) => inputState(x.state))) {
      assert.equal(s.bars, 0, `${name}/${s.state} — 입력·고르기 화면에 레일이 섰다`);
    }
    const stood = stepStates(v)[0].stood;
    for (const s of v.states.filter((x) => x.state.startsWith('restep'))) {
      assert.equal(s.bars, stood > 0 ? 1 : 0, `${name}/${s.state} — 다시 걸은 화면 레일 ${s.bars}`);
    }
    assert.equal(v.states.filter((x) => x.state.startsWith('back@')).length, 2, `${name} — 뒤로 상태 둘(마지막 · 다시 걸은 걸음)을 못 쟀다`);
    assert.equal(v.states.filter((x) => x.state.startsWith('repick@')).length, 2, `${name} — 다시 고르기 상태 둘을 못 쟀다`);
    if (stood >= 2) assert.ok(v.states.some((x) => x.state === 'back@2'), `${name} — 걸음 ② → 뒤로 상태를 못 쟀다`);
    for (const s of stepStates(v).filter((x) => x.stood > 0)) {
      assert.equal(s.bars, 1, `${name}/${s.state} — 걸음 화면 레일 ${s.bars}(컴프 1)`);
      assert.equal(s.bar.beforeHead, true, `${name}/${s.state} — 레일이 머리 앞에 없다`);
    }
  }
});

test('R2 ★자리·크기 = 컴프 7e ④ — dx · dy(틀 안쪽) · 폭 = 내용 폭 · 높이 · 칸 사이', { skip: SKIP }, async () => {
  const r = await walk();
  const c = comp7e4(r);
  assert.equal(c.w, c.contentW, '컴프 전제: 레일 폭 = 틀 내용 폭');
  for (const [name, v] of Object.entries(r.code)) {
    for (const s of railed(v, name)) {
      const at = `${name}/${s.state}`;
      assert.equal(s.bar.dx, c.dx, `${at} dx`);
      assert.equal(s.bar.dy, c.dy, `${at} dy`);
      assert.equal(s.bar.w, s.contentW, `${at} 폭 ≠ 내용 폭`);
      assert.equal(s.bar.h, c.h, `${at} 높이`);
      assert.deepEqual([...new Set(s.bar.hs)], [...new Set(c.hs)], `${at} 칸 높이`);
      assert.deepEqual([...new Set(s.bar.gaps)], [...new Set(c.gaps)], `${at} 칸 사이`);
    }
  }
});

test('R3 ★레일 → 머리 사이 = 컴프 7e ④ = RC21-I 13a(걸음 ② · 찬 칸 둘)', { skip: SKIP }, async () => {
  const r = await walk();
  const c = comp7e4(r);
  assert.equal(r.comp['13a'].error, undefined, `컴프 ${r.comp['13a'].error}`);
  const a = r.comp['13a'].frames.filter((f) => f.bar && f.bar.nextIsHead);
  assert.equal(a.length, 1, `컴프 13a 에서 「레일 → 머리」 판이 ${a.length} 개 — 대조군이 썩었다`);
  const c13 = a[0].bar;
  assert.equal(c13.gapToNext, c.gapToNext, '컴프 13a 와 7e ④ 의 레일→머리 사이가 다르다 — 대조군 전제');
  for (const [name, v] of Object.entries(r.code)) {
    for (const s of railed(v, name)) {
      assert.equal(s.bar.gapToHead, c.gapToNext, `${name}/${s.state} 레일→머리`);
    }
    /* 13a = 걸음 ② 판 — 같은 칸 수의 코드 걸음 ② 와 칸·찬 칸·색까지 같다. */
    const s2 = stepStates(v).find((x) => x.state === 'step2' && x.bar && x.bar.cells === c13.cells);
    if (s2) assert.deepEqual(s2.bar.bgs, c13.bgs, `${name}/step2 칸 색 줄 ≠ 컴프 13a`);
  }
});

test('R4 ★색 = 컴프 7e ④ 찬 칸 · 빈 칸', { skip: SKIP }, async () => {
  const r = await walk();
  const c = comp7e4(r);
  /* 7e ④ = 걸음 ① — 첫 칸이 찬 칸 · 나머지가 빈 칸(컴프 판 자체가 이 꼴인지 먼저 단언). */
  const filledBg = c.bgs[0];
  const emptyBg = c.bgs[c.bgs.length - 1];
  assert.notEqual(filledBg, emptyBg, '컴프 7e ④ 찬 칸 · 빈 칸 색이 같다 — 대조군 전제');
  for (const [name, v] of Object.entries(r.code)) {
    for (const s of railed(v, name)) {
      s.bar.bgs.forEach((bg, i) => {
        assert.equal(bg, i < s.bar.filled ? filledBg : emptyBg, `${name}/${s.state} 칸 ${i + 1} 색`);
      });
    }
  }
});

test('R5 ★칸 수 = 선 걸음 수 · 찬 칸 = 지금 걸음까지 · 선 걸음 0 이면 레일 0 — 컴프 12b(칸 2 · 칸 3 · 레일 없음)', { skip: SKIP }, async () => {
  const r = await walk();
  const comp = r.comp['12b'].frames;
  const counts = new Set(comp.filter((f) => f.bar).map((f) => f.bar.cells));
  assert.ok(comp.some((f) => !f.bar), '컴프 12b 에 레일 없는 판(ⓑ)이 없다 — 대조군');
  const want = { base: 4, lover: 4, onlyB: 3, onlyA: 2, both: 0 };
  for (const [name, v] of Object.entries(r.code)) {
    const steps = stepStates(v);
    const stood = steps[0].stood;
    assert.equal(stood, want[name], `${name} 표본 전제 — 선 걸음 ${stood}(표본이 바뀌었다)`);
    if (stood === 0) {
      assert.ok(steps.every((s) => s.bars === 0), `${name} — 선 걸음 0 인데 레일이 섰다`);
      continue;
    }
    if (stood < 4) assert.ok(counts.has(stood), `${name} — 칸 ${stood} 판이 컴프 12b 에 없다 · 컴프 칸 수 ${[...counts]}`);
    assert.equal(steps.length, stood, `${name} — 「다음」으로 연 걸음 수 ${steps.length}`);
    steps.forEach((s, i) => {
      assert.ok(s.bar, `${name}/${s.state} — 레일 0`);
      assert.equal(s.bar.cells, stood, `${name}/${s.state} 칸 수 ${s.bar.cells} ≠ 선 걸음 ${stood}`);
      assert.equal(s.bar.filled, i + 1, `${name}/${s.state} 찬 칸 ${s.bar.filled} ≠ 지금 걸음 ${i + 1}`);
    });
  }
  const c = comp7e4(r);
  assert.equal(c.cells, 4, '컴프 7e ④ 칸 4(걸음 넷 판) — 대조군');
});

test('R6 ★레일 없는 화면의 머리 y = 컴프 7e ①②③ 의 머리 y(상대 칸 · 고르기 · 뒤로 · 다시 고르기) — 0332 B2 qa MB2 · MC', { skip: SKIP }, async () => {
  const r = await walk();
  /* 대조군 — ①②③ 머리 y 가 셋 다 있고 같다(입력 판의 머리 자리 하나). ⛔값은 컴프에서 잰다 · 이 파일에 안 베낀다. */
  const ys = comp7eInputs(r).map((f) => f.headDy);
  for (const y of ys) assert.equal(typeof y, 'number', `컴프 7e ①②③ 머리를 못 찾았다 — 대조군이 썩었다(${ys})`);
  assert.equal(new Set(ys).size, 1, `컴프 7e ①②③ 머리 y 가 서로 다르다 ${ys} — 대조군 전제`);
  const want = ys[0];
  /* ⛔「레일이 없을 때도 머리 위 16」(MB2) · 「뒤로 뒤 레일이 남아 머리를 민다」(MC) 둘 다 여기서 빨개진다. */
  const c = comp7e4(r);
  assert.notEqual(c.dy + c.h + c.gapToNext, want, '컴프 전제: 레일이 서면 머리가 내려간다(같으면 이 자가 MB2 를 못 가른다)');
  for (const [name, v] of Object.entries(r.code)) {
    const xs = v.states.filter((x) => inputState(x.state));
    assert.ok(xs.length >= 6, `${name} — 레일 없는 상태 ${xs.length}(상대 칸 · 고르기 · 뒤로 둘 · 다시 고르기 둘)`);
    for (const s of xs) assert.equal(s.headDy, want, `${name}/${s.state} 머리 y ${s.headDy} ≠ 컴프 7e ①②③ ${want}`);
  }
});
