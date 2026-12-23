/**
 * 생년월일 피커 고침 넷 — 0360 §13 F (D1 · D2 · D3) 실렌더 잠금.
 *
 *   D1 양력 칸 글자가 **그 달에 없는 날**(1995.02.30 · 1997.04.31 · 2023.02.29)이면 자동으로 깎아 접지 않는다 —
 *      펼친 채 · 인라인 오류 1 · 날 강조 0 · 칸 글자 그대로. 실재하는 날(2000.02.29 · 1997.07.15)은 접힘(회귀).
 *      ⑪ 전환: 양력 1995.02.30 → 음력 → 양력으로 돌아오면 칸 오류 1.
 *   D2 윤달 줄 읽어 주기 — 늘 DOM 에 있는 시각 숨김 live 노드(aria-live=polite · `.sr-only`)에 윤달 물음 글자가 들어가고
 *      윤달 줄이 사라지면 비워진다. `.birth-picker__leap` 자신은 aria-live 0(두 번 읽기 방지).
 *   D3 고르기 트랙 = ARIA radio 꼴 — 로빙 tabindex(탭 정지 1) · 화살표 4 방향 · 끝에서 감쌈 · 화살표 = 고름.
 *
 * ⚠️ 안 보는 것: 실 낭독기 출력(AX 트리의 live 속성까지만) · 픽셀 · 다크 · vi · 터치. 피커를 호스트 화면이 아니라
 *   **정적 픽스처에 직접 마운트**한다(호스트별 배선은 `birthPickerFit.test.js` 가 본다). 시계 = asOf 옵션으로 고정.
 *   무겁다(브라우저) — playwright 없으면 건너뛴다.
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
const KO = JSON.parse(await readFile(join(ROOT, 'i18n', 'ko.json'), 'utf8')); // 0364 O2T

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
};

const FIXTURE = `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<link rel="stylesheet" href="/public/assets/tokens.css"><link rel="stylesheet" href="/public/assets/base.css"></head>
<body><div id="root"></div>
<script type="module">
import { BirthPicker } from '/web/ui/BirthPicker.js';
import * as L from '/web/lunarCalendar.js';
const labels = { year: 'Y', month: 'M', day: 'D', yearValue: '{y}', monthValue: '{m}', dayAria: '{y}-{m}-{d}',
  weekdays: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], openCta: 'OPEN', closeCta: 'CLOSE', panelAria: 'PANEL', invalid: 'INV',
  /* C199 — invalid 만 주면 피커가 생성 때 던진다(모르면 터진다) · 이 시험의 날(없는 날 · 실재하는 날)은 future · underMin 에 안 닿는다. */
  future: 'FUT', underMin: 'UND' };
const calLabels = { group: 'G', solar: 'SOLAR', lunar: 'LUNAR', leapQuestion: 'LEAPQ', leapCaption: 'LEAPCAP', leapNo: 'NO', leapYes: 'YES',
  leapUnknown: 'UNK', lunarInvalid: 'LI', lunarOutOfRange: 'LO' };
window.__L = L;
window.__mk = (withCal, cal) => {
  const root = document.getElementById('root');
  root.replaceChildren();
  const field = document.createElement('div');
  field.setAttribute('data-field', '');
  const input = document.createElement('input');
  input.className = 'input'; input.setAttribute('inputmode', 'numeric');
  field.appendChild(input);
  const host = document.createElement('div');
  field.appendChild(host);
  root.appendChild(field);
  const calendar = withCal ? { table: L.lunarTableFor('KR'),
    lunar: { readBirthEntry: L.readBirthEntry, lunarMonthView: L.lunarMonthView, LUNAR_YEARS: L.LUNAR_YEARS },
    cal: cal || 'solar', labels: calLabels } : null;
  const picker = BirthPicker({ input, open: 'collapsible', labels, asOf: '2026-08-05', calendar });
  host.appendChild(picker.el);
  window.__picker = picker; window.__input = input; window.__field = field;
  return true;
};
window.__ready = true;
</script></body></html>`;

function serve() {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent((req.url || '/').split('?')[0]);
    if (path === '/__fixture.html') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(FIXTURE); return; }
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT) || file.endsWith('.php')) { res.writeHead(404).end('not found'); return; }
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

let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    const out = { errors: [] };
    try {
      const ctx = await browser.newContext({ viewport: { width: 430, height: 900 }, reducedMotion: 'reduce' });
      await ctx.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); localStorage.setItem('lumi:flagOverrides', '{"ageOneTap":false}'); } catch { /* 저장 불가 시험 */ } }); // 첫 소개 3장은 introCards.test.js 가 본다
      const page = await ctx.newPage();
      page.setDefaultTimeout(15000);
      page.on('pageerror', (e) => out.errors.push(String(e.message).split('\n')[0]));
      await page.goto(`${base}/__fixture.html`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.__ready === true);

      // ── D1 ──────────────────────────────────────────────────────────
      const type = (text) => page.evaluate((v) => {
        window.__input.value = v;
        window.__input.dispatchEvent(new Event('input', { bubbles: true }));
        const panel = window.__field.querySelector('.birth-picker__panel');
        return {
          text: window.__input.value,
          expanded: !panel.hidden,
          errs: window.__field.querySelectorAll('.feedback-field-error').length,
          pressed: window.__field.querySelectorAll('.birth-picker__day[aria-pressed="true"]').length,
        };
      }, text);
      out.d1 = {};
      for (const text of ['1995.02.30', '1997.04.31', '2023.02.29', '2000.02.29', '1997.07.15']) {
        await page.evaluate(() => window.__mk(false));
        out.d1[text] = await type(text);
      }
      // ⑪ 전환: 양력 1995.02.30 → 음력 → 양력
      await page.evaluate(() => window.__mk(true, 'solar'));
      out.d1.switch = { first: await type('1995.02.30') };
      await page.locator('.birth-picker__calendar [data-value="lunar"]').click();
      out.d1.switch.lunar = await page.evaluate(() => ({ errs: window.__field.querySelectorAll('.feedback-field-error').length }));
      await page.locator('.birth-picker__calendar [data-value="solar"]').click();
      out.d1.switch.back = await page.evaluate(() => ({
        errs: window.__field.querySelectorAll('.feedback-field-error').length,
        text: window.__input.value,
      }));

      // 윤달 있는 달 / 없는 달 찾기(표 기준)
      const months = await page.evaluate(() => {
        const L = window.__L; const t = L.lunarTableFor('KR');
        let leap = null; let plain = null;
        for (let y = 1990; y <= 2020 && !(leap && plain); y += 1) {
          for (let m = 1; m <= 12; m += 1) {
            const v = L.lunarMonthView(t, y, m);
            if (!v) continue;
            if (v.hasLeap && !leap) leap = { y, m };
            if (!v.hasLeap && !plain) plain = { y, m };
          }
        }
        return { leap, plain };
      });
      out.months = months;
      const pick = (ym) => page.evaluate((p) => {
        const root = window.__field;
        const ys = root.querySelector('.birth-picker__year'); const ms = root.querySelector('.birth-picker__month');
        ys.value = String(p.y); ys.dispatchEvent(new Event('change', { bubbles: true }));
        ms.value = String(p.m); ms.dispatchEvent(new Event('change', { bubbles: true }));
      }, ym);
      const liveState = () => page.evaluate(() => {
        const root = window.__field;
        const live = root.querySelector('.birth-picker .sr-only[aria-live="polite"]');
        const wrap = root.querySelector('.birth-picker__leap');
        return {
          liveExists: !!live,
          liveText: live ? live.textContent : null,
          liveClass: live ? live.className : null,
          livePos: live ? getComputedStyle(live).position : null,
          liveW: live ? live.getBoundingClientRect().width : null,
          wrapAriaLive: wrap ? wrap.getAttribute('aria-live') : 'nowrap',
          wrapVisible: !!wrap && !wrap.hidden && wrap.childNodes.length > 0,
          qCount: root.querySelectorAll('.birth-picker__leap-q').length,
        };
      });

      // ── D2 ──────────────────────────────────────────────────────────
      await page.evaluate(() => window.__mk(true, 'lunar'));
      out.d2 = { before: await liveState() };
      await pick(months.leap);
      out.d2.after = await liveState();
      await pick(months.plain);
      out.d2.gone = await liveState();
      await pick(months.leap);
      out.d2.again = await liveState();
      // AX 트리 — live 노드가 트리에 있고(바꾸기 전 빈 글자 · 뒤 글자)
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Accessibility.enable');
      const axLive = async () => {
        const { nodes } = await cdp.send('Accessibility.getFullAXTree');
        const byId = new Map(nodes.map((n) => [n.nodeId, n]));
        const lives = nodes.filter((n) => !n.ignored && (n.properties || []).some((p) => p.name === 'live' && p.value && p.value.value === 'polite'));
        const text = (n) => (n.childIds || []).map((id) => byId.get(id)).filter(Boolean).map((c) => (c.name && c.name.value) || '').join('');
        return lives.map((n) => ({ text: text(n) }));
      };
      await page.evaluate(() => window.__mk(true, 'lunar'));
      out.d2.axBefore = await axLive();
      await pick(months.leap);
      out.d2.axAfter = await axLive();

      // ── D3 ──────────────────────────────────────────────────────────
      const tabs = (sel) => page.evaluate((s) => [...window.__field.querySelectorAll(`${s} [role="radio"]`)].map((b) => ({
        v: b.dataset.value, tab: b.tabIndex, checked: b.getAttribute('aria-checked'),
      })), sel);
      await page.evaluate(() => window.__mk(true, 'solar'));
      out.d3 = { calStart: await tabs('.birth-picker__calendar') };
      await page.locator('.birth-picker__calendar [data-value="solar"]').focus();
      await page.keyboard.press('ArrowRight');
      out.d3.calRight = { tabs: await tabs('.birth-picker__calendar'), active: await page.evaluate(() => document.activeElement.dataset.value) };
      await page.keyboard.press('ArrowRight'); // 끝 → 감쌈
      out.d3.calWrap = { tabs: await tabs('.birth-picker__calendar'), active: await page.evaluate(() => document.activeElement.dataset.value) };
      await page.keyboard.press('ArrowLeft');
      out.d3.calLeft = { tabs: await tabs('.birth-picker__calendar'), active: await page.evaluate(() => document.activeElement.dataset.value) };
      await page.keyboard.press('ArrowUp');
      out.d3.calUp = { active: await page.evaluate(() => document.activeElement.dataset.value) };
      await page.keyboard.press('ArrowDown');
      out.d3.calDown = { active: await page.evaluate(() => document.activeElement.dataset.value) };

      await page.evaluate(() => window.__mk(true, 'lunar'));
      await pick(months.leap);
      const leapSel = '.birth-picker__leap .birth-picker__track';
      out.d3.leapStart = await tabs(leapSel);
      await page.locator(`${leapSel} [data-value="no"]`).focus();
      await page.keyboard.press('ArrowDown');
      out.d3.leapDown = { tabs: await tabs(leapSel), active: await page.evaluate(() => document.activeElement.dataset.value), entry: await page.evaluate(() => window.__picker.entry().leap) };
      await page.keyboard.press('ArrowRight');
      out.d3.leapRight = { active: await page.evaluate(() => document.activeElement.dataset.value), entry: await page.evaluate(() => window.__picker.entry().leap) };
      await page.keyboard.press('ArrowRight'); // unknown → no 감쌈
      out.d3.leapWrap = { active: await page.evaluate(() => document.activeElement.dataset.value), entry: await page.evaluate(() => window.__picker.entry().leap) };
      await ctx.close();
    } finally {
      await browser.close();
      server.close();
    }
    return out;
  })();
  return walked;
}

test('F0 픽스처가 섰다 · pageerror 0 · 윤달 있는/없는 달 둘 다 찾음', { skip: SKIP }, async () => {
  const o = await walk();
  assert.deepEqual(o.errors, []);
  assert.ok(o.months.leap && o.months.plain, JSON.stringify(o.months));
});

test('D1 양력에 없는 날은 깎아 접지 않는다 — 펼친 채 · 인라인 1 · 날 강조 0 · 칸 글자 그대로', { skip: SKIP }, async () => {
  const o = await walk();
  for (const text of ['1995.02.30', '1997.04.31', '2023.02.29']) {
    const r = o.d1[text];
    assert.equal(r.text, text, `${text} 칸 글자를 고쳤다: ${r.text}`);
    assert.equal(r.expanded, true, `${text} 접혔다`);
    assert.equal(r.errs, 1, `${text} 인라인 오류 ${r.errs}`);
    assert.equal(r.pressed, 0, `${text} 날 강조 ${r.pressed}`);
  }
});

test('D1 회귀 — 실재하는 날은 접힘 · 오류 0', { skip: SKIP }, async () => {
  const o = await walk();
  for (const text of ['2000.02.29', '1997.07.15']) {
    const r = o.d1[text];
    assert.equal(r.expanded, false, `${text} 안 접혔다`);
    assert.equal(r.errs, 0, `${text} 오류 ${r.errs}`);
    assert.equal(r.text, text);
  }
});

test('D1 ⑪ 전환 — 양력 1995.02.30 → 음력 → 양력으로 돌아오면 칸 오류 1 · 칸 글자 그대로', { skip: SKIP }, async () => {
  const o = await walk();
  assert.equal(o.d1.switch.first.errs, 1);
  assert.equal(o.d1.switch.back.errs, 1);
  assert.equal(o.d1.switch.back.text, '1995.02.30');
});

test('D2 윤달 줄 — 늘 있는 시각 숨김 live 노드에 질문 글자 · 사라지면 비움 · 윤달 줄 자신은 aria-live 0', { skip: SKIP }, async () => {
  const o = await walk();
  const d = o.d2;
  assert.equal(d.before.liveExists, true, '바꾸기 전에 live 노드가 없다');
  assert.equal(d.before.liveText, '', `바꾸기 전 live 글자 ${JSON.stringify(d.before.liveText)}`);
  assert.equal(d.before.wrapAriaLive, null, '윤달 줄에 aria-live 가 남았다');
  assert.equal(d.after.wrapVisible, true);
  assert.equal(d.after.liveText, 'LEAPQ', `윤달 줄이 선 뒤 live 글자 ${JSON.stringify(d.after.liveText)}`);
  assert.equal(d.after.wrapAriaLive, null);
  assert.match(d.after.liveClass, /sr-only/);
  assert.equal(d.after.livePos, 'absolute', '시각 숨김이 레이아웃에 들어 있다');
  assert.equal(d.gone.wrapVisible, false);
  assert.equal(d.gone.liveText, '', '윤달 줄이 사라졌는데 live 글자가 남았다');
  assert.equal(d.again.liveText, 'LEAPQ', '다시 서면 다시 읽는다');
});

test('D2 접근성 트리 — live(polite) 노드가 바꾸기 전에 트리에 있고 비었음 · 뒤에 질문 글자', { skip: SKIP }, async () => {
  const o = await walk();
  assert.ok(o.d2.axBefore.length >= 1, `바꾸기 전 live 노드 ${o.d2.axBefore.length}`);
  assert.ok(o.d2.axBefore.every((n) => n.text === ''), JSON.stringify(o.d2.axBefore));
  assert.ok(o.d2.axAfter.some((n) => n.text === 'LEAPQ'), JSON.stringify(o.d2.axAfter));
});

test('D3 로빙 tabindex — 고른 칸 0 · 없으면 첫 칸 0 · 나머지 -1 (탭 정지 1)', { skip: SKIP }, async () => {
  const o = await walk();
  const stops = (tr) => tr.filter((b) => b.tab === 0).length;
  assert.equal(stops(o.d3.calStart), 1);
  assert.deepEqual(o.d3.calStart.map((b) => b.tab), [0, -1]);
  assert.equal(stops(o.d3.leapStart), 1, JSON.stringify(o.d3.leapStart));
  assert.deepEqual(o.d3.leapStart.map((b) => b.tab), [0, -1, -1]);
  assert.ok(o.d3.leapStart.every((b) => b.checked === 'false'), '안 고름인데 checked 가 있다');
});

test('D3 화살표 = 이동 + 고름 + 초점 (4 방향 · 감쌈)', { skip: SKIP }, async () => {
  const o = await walk();
  assert.equal(o.d3.calRight.active, 'lunar');
  assert.deepEqual(o.d3.calRight.tabs.map((b) => [b.checked, b.tab]), [['false', -1], ['true', 0]]);
  assert.equal(o.d3.calWrap.active, 'solar', '끝에서 감싸지 않는다');
  assert.deepEqual(o.d3.calWrap.tabs.map((b) => [b.checked, b.tab]), [['true', 0], ['false', -1]]);
  assert.equal(o.d3.calLeft.active, 'lunar', '←(첫 칸에서)가 끝으로 감싸지 않는다');
  assert.equal(o.d3.calUp.active, 'solar');
  assert.equal(o.d3.calDown.active, 'lunar');
  assert.equal(o.d3.leapDown.active, 'yes');
  assert.equal(o.d3.leapDown.entry, true, '화살표가 고름(onPick)까지 가지 않았다');
  assert.equal(o.d3.leapRight.active, 'unknown');
  assert.equal(o.d3.leapRight.entry, null);
  assert.equal(o.d3.leapWrap.active, 'no');
  assert.equal(o.d3.leapWrap.entry, false);
});

// ── D5 온보딩 — 한 화면 한 문장 ────────────────────────────────────────
//   「시작하기」를 눌러 보이는 오류 문장 수(보이는 `.feedback-field-error` + 보이는 `.form-note`) = 1.
//   인라인이 서는 갈래(양력 없는 날 · 미래 · 음력 오류)는 노트 0 · 빈칸/덜 적음은 노트만.
let walkedD5 = null;
function walkOnboarding() {
  walkedD5 ||= (async () => {
    const { chromium } = await import('playwright');
    const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    const out = { errors: [], cases: {} };
    try {
      const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 900 }, reducedMotion: 'reduce' }));
      await fixClock(ctx);
      await ctx.addInitScript(() => {
        if (sessionStorage.getItem('d5seeded')) return;
        sessionStorage.setItem('d5seeded', '1');
        localStorage.clear();
        localStorage.setItem('lumi:anonId', 'anon_fixed_d5');
      });
      await ctx.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); localStorage.setItem('lumi:flagOverrides', '{"ageOneTap":false}'); } catch { /* 저장 불가 시험 */ } }); // 첫 소개 3장은 introCards.test.js 가 본다
      const page = await ctx.newPage();
      page.setDefaultTimeout(15000);
      page.on('pageerror', (e) => out.errors.push(String(e.message).split('\n')[0]));
      await page.goto(`${base}/public/index.html#/`, { waitUntil: 'domcontentloaded' });
      const birth = page.locator('[data-role="birth"]');
      await birth.waitFor({ state: 'visible', timeout: 20000 });
      const count = () => page.evaluate(() => {
        const vis = (e) => !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length);
        const inline = [...document.querySelectorAll('.feedback-field-error')].filter(vis).map((e) => (e.querySelector('.feedback-field-error__msg') || e).textContent.trim()); // 0443 — 글 칸만(앞 아이콘 ! 제외)
        const notes = [...document.querySelectorAll('.onboarding-profile > .form-note')].filter((e) => !e.hidden && vis(e)).map((e) => e.textContent.trim());
        return { inline, notes, total: inline.length + notes.length };
      });
      const start = page.locator('[data-act="start"]');
      const attempt = async (name, text, lunar) => {
        const sel = page.locator('.birth-picker__calendar [data-value="' + (lunar ? 'lunar' : 'solar') + '"]');
        if (await sel.count()) await sel.click();
        await birth.fill('');
        if (text) await birth.pressSequentially(text);
        await start.click();
        out.cases[name] = await count();
      };
      await attempt('empty', '', false);
      // 빈칸 노트가 선 상태에서 글자가 오면 노트가 걷힌다
      await birth.pressSequentially('1');
      out.noteHiddenOnInput = await count();
      await attempt('incomplete', '19950', false);
      await attempt('solarNoDay', '19950230', false);
      await attempt('future', '20300101', false);
      await attempt('lunarInvalid', '19951301', true);
      await attempt('lunarRange', '19300101', true);
    } finally {
      await browser.close();
      server.close();
    }
    return out;
  })();
  return walkedD5;
}

test('D5 시작하기 — 보이는 오류 문장 1 (0443 UX #14 — 빈칸/덜 적음도 칸 바로 아래 인라인 · 노트 0)', { skip: SKIP }, async () => {
  const o = await walkOnboarding();
  assert.deepEqual(o.errors, []);
  for (const [name, c] of Object.entries(o.cases)) {
    assert.equal(c.total, 1, `${name} 보이는 오류 문장 ${c.total} ${JSON.stringify(c)}`);
  }
  /* 0443 UX #14 — 빈칸 · 덜 적음도 다른 생일 오류와 같은 자리(칸 바로 아래 · fieldError)·같은 꼴. 화면 맨 아래 회색 노트는 더 이상 서지 않는다. */
  assert.equal(o.cases.empty.notes.length, 0, '빈칸 오류는 인라인(노트 0)');
  assert.deepEqual(o.cases.empty.inline, [KO.onboarding.birthRequired], '빈칸 인라인 글 = onboarding.birthRequired');
  assert.equal(o.cases.incomplete.notes.length, 0, '덜 적음 오류는 인라인(노트 0)');
  // 0364 O2T — 노트 글 잠금(app 7659 onboarding): 덜 적음 = birth.fillAll (옛 birth.invalid 로 되돌리면 빨강)
  assert.deepEqual(o.cases.incomplete.inline, [KO.birth.fillAll], '덜 적음 인라인 글 = birth.fillAll');
  /* 0443 UX #15 — 1995.02.30 = 「그해 2월은 28일까지만 있어요」(틀린 곳을 말한다 · 월별 일수·윤년은 daysInMonth 재사용) */
  assert.deepEqual(o.cases.solarNoDay.inline, [KO.birth.invalidDay.replace('{year}', '1995').replace('{month}', '2').replace('{days}', '28')], '없는 날 인라인 글');
  for (const k of ['solarNoDay', 'future', 'lunarInvalid', 'lunarRange']) {
    assert.equal(o.cases[k].notes.length, 0, `${k} 인라인 갈래인데 노트가 섰다`);
    assert.equal(o.cases[k].inline.length, 1, `${k} 인라인 ${o.cases[k].inline.length}`);
  }
});

test('D5 생일 칸에 글자가 오면 아래 노트는 걷힌다', { skip: SKIP }, async () => {
  const o = await walkOnboarding();
  assert.equal(o.noteHiddenOnInput.notes.length, 0, JSON.stringify(o.noteHiddenOnInput));
  assert.equal(o.noteHiddenOnInput.inline.length, 0, '0443 #14 — 글자가 오면 빈칸 인라인도 걷힌다: ' + JSON.stringify(o.noteHiddenOnInput));
});
