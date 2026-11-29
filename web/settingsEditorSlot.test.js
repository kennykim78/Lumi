/**
 * 설정 4e 편집 슬롯 바탕 — 판 RC25-N 18a/18b(후보 ㄱ · `0360` §14-4 N-web).
 *
 *   E1 슬롯(.settings-editor) 계산 배경 = --color-surface(흰) · 이름/태어난 시/생일 슬롯 셋 다 같은 바탕.
 *   E2 슬롯 위 테두리 = 1px · 색 = --color-border (판의 hairline).
 *   E3 슬롯 안 트랙 판(.birth-picker__track) = --color-surface-alt (흰 슬롯 위에서 톤차로 보이게 — 슬롯이 surface-alt 면 트랙이 묻힌다).
 *   E4 슬롯 안쪽 패딩 12/18/18(위/좌우/아래) 불변.
 * ⚠️안 보는 것: 픽셀 · (다크·360·vi·언어/삭제 슬롯·윤달 3 열은 아래 F1~F5, 0362 S) · vi 글자 · 행 값 글자(별도 시험) · 시계 고정 2026-08-05.
 * ⚠️무겁다(브라우저). playwright 없으면 건너뛴다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { walkSettingsDelete } from '../tools/harness-settings-delete.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2',
};
function serve() {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent((req.url || '/').split('?')[0]);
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
    const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 390, height: 844 } }));
      await fixClock(ctx);
      await ctx.addInitScript(() => {
        if (sessionStorage.getItem('sesSeeded')) return;
        sessionStorage.setItem('sesSeeded', '1');
        localStorage.clear();
        localStorage.setItem('lumi:anonId', 'anon_fixed_0361nweb');
        localStorage.setItem('lumi:ageConfirmed', '1');
        localStorage.setItem('lumi:selfBirth', '1997-07-15');
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(15000);
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
      await page.goto(`${base}/public/index.html#/settings`, { waitUntil: 'domcontentloaded' });
      await page.locator('[data-row="birth"]').waitFor({ state: 'visible', timeout: 20000 });
      const out = { slots: {}, errors };
      for (const key of ['birth', 'name', 'hour']) {
        await page.locator(`[data-row="${key}"]`).click();
        await page.locator(`[data-slot="${key}"]`).waitFor({ state: 'visible' });
        out.slots[key] = await page.evaluate((k) => {
          const slot = document.querySelector(`[data-slot="${k}"]`);
          const cs = getComputedStyle(slot);
          const probe = (v) => { const e = document.createElement('i'); e.style.backgroundColor = `var(${v})`; e.style.borderTopColor = `var(${v})`; document.body.appendChild(e); const c = getComputedStyle(e); const r = { bg: c.backgroundColor, bd: c.borderTopColor }; e.remove(); return r; };
          const track = slot.querySelector('.birth-picker__track');
          return {
            bg: cs.backgroundColor,
            bt: cs.borderTopWidth, bts: cs.borderTopStyle, btc: cs.borderTopColor,
            pad: [cs.paddingTop, cs.paddingLeft, cs.paddingRight, cs.paddingBottom],
            trackBg: track ? getComputedStyle(track).backgroundColor : null,
            surface: probe('--color-surface').bg, alt: probe('--color-surface-alt').bg, border: probe('--color-border').bg,
          };
        }, key);
      }
      await ctx.close();
      return out;
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return walked;
}

test('E1 slot background = surface for birth / name / hour', { skip: SKIP }, async () => {
  const r = await walk();
  assert.deepEqual(r.errors, []);
  for (const k of ['birth', 'name', 'hour']) {
    assert.equal(r.slots[k].bg, r.slots[k].surface, `${k} 슬롯 바탕 ≠ surface`);
  }
});

test('E2 slot top border = 1px solid --color-border', { skip: SKIP }, async () => {
  const r = await walk();
  for (const k of ['birth', 'name', 'hour']) {
    const s = r.slots[k];
    assert.equal(s.bt, '1px', `${k} 위 테두리 두께`);
    assert.equal(s.bts, 'solid');
    assert.equal(s.btc, s.border, `${k} 위 테두리 색`);
  }
});

test('E3 track plate stays surface-alt inside the white slot', { skip: SKIP }, async () => {
  const r = await walk();
  const s = r.slots.birth;
  assert.ok(s.trackBg, '생일 슬롯에 트랙 판이 있어야 한다');
  assert.equal(s.trackBg, s.alt);
  assert.notEqual(s.trackBg, s.bg, '트랙이 슬롯 바탕에 묻힌다');
});

test('E4 slot padding 12/18/18 unchanged', { skip: SKIP }, async () => {
  const r = await walk();
  for (const k of ['birth', 'name', 'hour']) assert.deepEqual(r.slots[k].pad, ['12px', '18px', '18px', '18px'], k);
});

/* ───────────────────────── 0362 S — 잠금 넓힘 ─────────────────────────
 *   F1 360 폭 · F2 다크(prefers-color-scheme) · F3 언어(vi) · F4 언어 슬롯/삭제 바로 확인 · F5 윤달 3 열 트랙.
 *   RC40 DELETE: 삭제 자리의 빈 숨김/행 탭 후 비표시/확인창/취소를 각 변형에서 잠근다. 남은 슬롯의 모양 단언은 그대로.
 *   ⚠️여전히 안 보는 것: 픽셀 · 삭제 확인 다이얼로그 본문 · 윤달 3 열의 글자 · 시계 고정 2026-08-05 밖. */
const VARIANTS = {
  narrow: { width: 360, scheme: 'light', lang: 'ko' },
  dark: { width: 390, scheme: 'dark', lang: 'ko' },
  vi: { width: 390, scheme: 'light', lang: 'vi' },
};
const SLOT_KEYS = ['birth', 'name', 'hour', 'language'];
const variantCache = {};
function walkVariant(name) {
  variantCache[name] ||= (async () => {
    const v = VARIANTS[name];
    const { chromium } = await import('playwright');
    const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const ctx = await browser.newContext({ ...fixedContextOptions({ viewport: { width: v.width, height: 844 } }), colorScheme: v.scheme });
      await fixClock(ctx);
      await ctx.addInitScript((lang) => {
        if (sessionStorage.getItem('sesSeeded')) return;
        sessionStorage.setItem('sesSeeded', '1');
        localStorage.clear();
        localStorage.setItem('lumi:anonId', 'anon_fixed_0362S');
        localStorage.setItem('lumi:ageConfirmed', '1');
        localStorage.setItem('lumi:selfBirth', '1997-07-15');
        localStorage.setItem('lumi:lang', lang);
      }, v.lang);
      const page = await ctx.newPage();
      page.setDefaultTimeout(15000);
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
      await page.goto(`${base}/public/index.html#/settings`, { waitUntil: 'domcontentloaded' });
      await page.locator('[data-row="birth"]').waitFor({ state: 'visible', timeout: 20000 });
      const out = { slots: {}, errors, leap: null, width: v.width };
      for (const key of SLOT_KEYS) {
        await page.locator(`[data-row="${key}"]`).click();
        await page.locator(`[data-slot="${key}"]`).waitFor({ state: 'visible' });
        out.slots[key] = await page.evaluate((k) => {
          const slot = document.querySelector(`[data-slot="${k}"]`);
          const cs = getComputedStyle(slot);
          const probe = (vv) => { const e = document.createElement('i'); e.style.backgroundColor = `var(${vv})`; e.style.borderTopColor = `var(${vv})`; document.body.appendChild(e); const c = getComputedStyle(e); const r = { bg: c.backgroundColor, bd: c.borderTopColor }; e.remove(); return r; };
          const track = slot.querySelector('.birth-picker__track');
          return {
            cls: slot.className,
            bg: cs.backgroundColor, bt: cs.borderTopWidth, bts: cs.borderTopStyle, btc: cs.borderTopColor,
            pad: [cs.paddingTop, cs.paddingLeft, cs.paddingRight, cs.paddingBottom],
            trackBg: track ? getComputedStyle(track).backgroundColor : null,
            fits: slot.scrollWidth <= slot.clientWidth,
            surface: probe('--color-surface').bg, alt: probe('--color-surface-alt').bg, border: probe('--color-border').bg,
          };
        }, key);
      }
      out.deleteSlot = await walkSettingsDelete(page);
      // 윤달 3 열 — 생일 슬롯을 다시 열어 음력 1995 · 8월(윤8월 있는 달)로 맞춘다.
      if (!(await page.locator('[data-slot="birth"]').isVisible())) await page.locator('[data-row="birth"]').click(); // 행은 토글 — 이미 열려 있으면 누르지 않는다
      await page.locator('[data-slot="birth"]').waitFor({ state: 'visible' });
      // 음력 표가 없는 나라(vi → VN)는 양력·음력 고르기 칸이 안 선다 → 윤달 줄도 없다(lunarCalendar.js calendarChoice).
      if ((await page.locator('[data-slot="birth"] .birth-picker__calendar button').count()) < 2) {
        out.leap = { shown: false, noCalendar: true };
        await ctx.close();
        return out;
      }
      await page.locator('[data-slot="birth"] .birth-picker__calendar button').nth(1).click();
      await page.evaluate(() => {
        const s = document.querySelector('[data-slot="birth"]');
        for (const [c, val] of [['year', '1995'], ['month', '8']]) { const e = s.querySelector(`.birth-picker__${c}`); e.value = val; e.dispatchEvent(new Event('change', { bubbles: true })); }
      });
      await page.waitForTimeout(120);
      out.leap = await page.evaluate(() => {
        const slot = document.querySelector('[data-slot="birth"]');
        const wrap = slot.querySelector('.birth-picker__leap');
        const t = wrap && wrap.querySelector('.birth-picker__track');
        if (!t || wrap.hidden) return { shown: false };
        const cols = getComputedStyle(t).gridTemplateColumns.split(' ').map((x) => parseFloat(x));
        const alt = (() => { const e = document.createElement('i'); e.style.backgroundColor = 'var(--color-surface-alt)'; document.body.appendChild(e); const c = getComputedStyle(e).backgroundColor; e.remove(); return c; })();
        return {
          shown: true, cls: t.className, cols, trackW: t.getBoundingClientRect().width, slotW: slot.getBoundingClientRect().width,
          btns: t.querySelectorAll('button').length, bg: getComputedStyle(t).backgroundColor, alt, slotBg: getComputedStyle(slot).backgroundColor,
          fits: slot.scrollWidth <= slot.clientWidth,
        };
      });
      await ctx.close();
      return out;
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return variantCache[name];
}

function assertSlotLook(r, label, expectTrack = true) {
  assert.deepEqual(r.errors, [], `${label} pageerror`);
  assert.equal(r.deleteSlot, '<div data-slot="delete" class="settings-editor" hidden=""></div>', `${label} 삭제 자리 빈 숨김`);
  for (const k of SLOT_KEYS) {
    const s = r.slots[k];
    assert.equal(s.cls.includes('settings-editor'), true, `${label} ${k} 클래스`);
    assert.equal(s.bg, s.surface, `${label} ${k} 슬롯 바탕 ≠ surface`);
    assert.equal(s.bg === s.alt, false, `${label} ${k} 슬롯 바탕이 surface-alt 와 같다(변별 불가)`);
    assert.equal(s.bt, '1px', `${label} ${k} 위 테두리 두께`);
    assert.equal(s.bts, 'solid', `${label} ${k}`);
    assert.equal(s.btc, s.border, `${label} ${k} 위 테두리 색`);
    assert.deepEqual(s.pad, ['12px', '18px', '18px', '18px'], `${label} ${k} 패딩`);
    assert.equal(s.fits, true, `${label} ${k} 가로 넘침`);
  }
  if (expectTrack) {
    assert.equal(r.slots.birth.trackBg, r.slots.birth.alt, `${label} 트랙 판 = surface-alt`);
    assert.notEqual(r.slots.birth.trackBg, r.slots.birth.bg, `${label} 트랙이 슬롯에 묻힌다`);
  } else {
    assert.equal(r.slots.birth.trackBg, null, `${label} 음력 표 없는 나라는 트랙 판이 없다`);
  }
}

test('F1 360 폭: 남은 슬롯 4종 바탕/테두리/패딩/넘침 없음 · 삭제 빈 숨김/바로 확인', { skip: SKIP }, async () => {
  assertSlotLook(await walkVariant('narrow'), '360');
});

test('F2 다크: 슬롯 4종 바탕 = 다크 surface · 라이트 값과 다름 · 삭제 빈 숨김/바로 확인', { skip: SKIP }, async () => {
  const d = await walkVariant('dark');
  assertSlotLook(d, 'dark');
  const l = await walkVariant('narrow');
  assert.notEqual(d.slots.birth.surface, l.slots.birth.surface, '다크가 라이트와 같은 surface — prefers-color-scheme 무작동');
});

test('F3 언어 vi: 슬롯 4종 같은 바탕·패딩/넘침 없음 · 삭제 빈 숨김/바로 확인', { skip: SKIP }, async () => {
  assertSlotLook(await walkVariant("vi"), "vi", false);
});

test('F4 언어 슬롯은 생일과 같은 바탕·위 선 · 삭제는 빈 숨김/행 한 번으로 확인창', { skip: SKIP }, async () => {
  const r = await walkVariant('narrow');
  assert.equal(r.deleteSlot, '<div data-slot="delete" class="settings-editor" hidden=""></div>');
  for (const k of ['language']) {
    assert.equal(r.slots[k].bg, r.slots.birth.bg, k);
    assert.equal(r.slots[k].btc, r.slots.birth.btc, k);
    assert.equal(r.slots[k].trackBg, null, `${k} 슬롯엔 트랙 판이 없다`);
  }
});

test('F5 윤달 3 열 트랙: 360 · 다크 3 열·합이 트랙 안·surface-alt 판 · vi 는 양력·음력 칸 자체가 없다', { skip: SKIP }, async () => {
  const vi = await walkVariant('vi');
  assert.deepEqual(vi.leap, { shown: false, noCalendar: true }, 'vi(VN) 는 음력 표가 없어 윤달 줄이 안 선다 — 이 사실이 바뀌면 vi 3 열도 잠가라');
  for (const name of ['narrow', 'dark']) {
    const { leap, errors } = await walkVariant(name);
    assert.deepEqual(errors, [], name);
    assert.equal(leap && leap.shown, true, `${name} 윤달 줄이 안 섰다(음력 1995 · 8월)`);
    assert.equal(leap.cls.includes('birth-picker__track--3'), true, name);
    assert.equal(leap.cols.length, 3, `${name} 열 수`);
    assert.equal(leap.btns, 3, `${name} 버튼 수`);
    assert.equal(leap.cols.every((c) => c > 0), true, `${name} 열 폭 > 0`);
    assert.equal(leap.cols.reduce((a, b) => a + b, 0) <= leap.trackW + 0.5, true, `${name} 열 합이 트랙 밖`);
    assert.equal(leap.trackW <= leap.slotW, true, `${name} 트랙이 슬롯 밖`);
    assert.equal(leap.bg, leap.alt, `${name} 3 열 트랙 판 색`);
    assert.notEqual(leap.bg, leap.slotBg, `${name} 3 열 트랙이 슬롯 바탕에 묻힌다`);
    assert.equal(leap.fits, true, `${name} 가로 넘침`);
  }
});
