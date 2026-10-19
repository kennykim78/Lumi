/**
 * 설정 4e 편집 슬롯 바탕 — 판 RC25-N 18a/18b(후보 ㄱ · `0360` §14-4 N-web).
 *
 *   E1 슬롯(.settings-editor) 계산 배경 = --color-surface(흰) · 이름/태어난 시/생일 슬롯 셋 다 같은 바탕.
 *   E2 슬롯 위 테두리 = 1px · 색 = --color-border (판의 hairline).
 *   E3 슬롯 안 트랙 판(.birth-picker__track) = --color-surface-alt (흰 슬롯 위에서 톤차로 보이게 — 슬롯이 surface-alt 면 트랙이 묻힌다).
 *   E4 슬롯 안쪽 패딩 12/18/18(위/좌우/아래) 불변.
 * ⚠️안 보는 것: 다크(캡처 `_workspace/0361/N-web/`) · 픽셀 · vi · 행 값 글자(별도 시험) · 시계 고정 2026-08-05.
 * ⚠️무겁다(브라우저). playwright 없으면 건너뛴다.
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
