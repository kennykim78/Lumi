/**
 * 보드 면 **옷** 잠금 — ★판정 `0311 §5` 4 · §3 4-1(흐린 이름) · 4-2(줄 나눔) · 컴프 `7g`.
 *
 *   W1 줄 나눔 — **판정서 결정표**: n ≤ 3 한 줄 · n = 4 둘+둘 · n = 5 둘+셋(§3 4-2). DOM 줄 수와 **실제 자리(y)** 둘 다.
 *   W2 ★이름 대비 — 흐림은 **얼굴 원에만**. 이름 글자의 실효 불투명도 = 1 · 글자색 = 토큰 `--v2-ink-secondary` ·
 *      바탕(가장 가까운 칠한 조상)과의 WCAG 대비 **≥ 4.5 를 계산해** 단언(수를 찍는다).
 *   W3 흐림이 사라지지 않았다 — 강조 안 된 얼굴 원의 불투명도 0.5 · 강조된 얼굴 1(얼굴은 여전히 판을 가른다).
 *   W4 렌즈 버튼 — 터치 높이 ≥ 48 · 고른 버튼 바탕 ≠ 안 고른 버튼 바탕(색만이 아니라 aria-pressed 도 선다 — L1).
 *
 * ★대조군: 대비 공식은 WCAG 2.x 상대 휘도(여기서 다시 계산 · ⛔화면 코드 0) · 줄 결정표는 **판정서 §3 4-2 문장**을 표로 옮긴 것
 *   (⛔`faceRows` 를 부르지 않는다 — 같은 코드로 같은 답을 내면 0 을 잠근다).
 * ⚠️★**이 자가 안 보는 것**: 컴프와 픽셀이 같은지(캡처 `_workspace/0311/screens-45/board-n*.png` 를 사람이 본다) ·
 *   다크 모드 · vi · 강조된 이름(남색 · 굵게 — 흐림 대상이 아니다).
 * ⚠️★W1 은 HEAD 에서 이미 초록이다(`faceRows` 가 결정표와 같았다) — **값 잠금**이지 결함 수정이 아니다.
 * ⚠️무겁다(브라우저 네 판). playwright 가 없으면 **건너뛴다**. 서버는 `listen(0)` + error→reject(`232450c`).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const SHOTS = join(ROOT, '_workspace/0311/screens-45');

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const SELF = Object.freeze({ birth: '1990-05-17', hour: 10, when: '2026-01-02' });
const OTHERS = Object.freeze([
  { birth: '1985-12-24', name: '지원' }, { birth: '1993-11-02' },
  { birth: '1982-07-30' }, { birth: '1999-10-10', name: 'Mina' },
]);
/** ★판정서 §3 4-2 — 「n≤3 한 줄 · n=4 2+2 · n=5 2+3」(나 포함 n). */
const ROWS_BY_DECISION = Object.freeze({ 2: [2], 3: [3], 4: [2, 2], 5: [2, 3] });
const SIZES = Object.freeze([2, 3, 4, 5]);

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

/** WCAG 2.x 상대 휘도 · 대비(⛔화면 코드 0 — 여기서 다시 센다). */
function parseRgb(s) {
  const m = String(s).match(/rgba?\(([^)]+)\)/);
  assert.ok(m, `★색을 못 읽었다: ${s}`);
  const [r, g, b, a = 1] = m[1].split(',').map((v) => Number(v.trim()));
  return { r, g, b, a };
}
function luminance({ r, g, b }) {
  const lin = (c) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
function contrast(fg, bg) {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
/** 불투명도 α 로 바탕 위에 얹은 실효 색. */
const blend = (fg, bg, a) => ({ r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a) });

async function walkOne(browser, base, n) {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, locale: 'ko-KR' });
  await ctx.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); localStorage.setItem('lumi:flagOverrides', '{"ageOneTap":false}'); } catch { /* 저장 불가 시험 */ } }); // 첫 소개 3장은 introCards.test.js 가 본다
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const url = (hash) => `${base}/public/index.html${hash}`;
  const others = OTHERS.slice(0, n - 1);
  try {
    await page.clock.setFixedTime(new Date(`${SELF.when}T09:00:00`));
    await page.goto(url('#/'), { waitUntil: 'domcontentloaded' });
    await page.locator('#onb-birth').waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('#onb-birth').click();
    await page.locator('#onb-birth').type(SELF.birth.replace(/-/g, ''), { delay: 10 });
    await page.locator('[data-act="optRow"][data-row="hour"]').click();   // 0394 SS — 접힌 「태어난 시 (선택)」 행을 편다(판 RC29-S 20b)
    await page.locator('#onb-hour').selectOption(String(SELF.hour));
    await page.locator('[data-act="start"]').click();
    /* 0451③ 환영 안내는 「다음」을 눌러야 홈으로 넘어간다. */
    await page.getByRole('button', { name: '다음', exact: true }).click();
    await page.waitForTimeout(400);

    await page.goto(url('#/v2/board'), { waitUntil: 'domcontentloaded' });
    await page.locator('#v2b-member1').waitFor({ state: 'visible', timeout: 20000 });
    const start = await page.locator('[id^="v2b-member"]').count();
    for (let k = start; k > others.length; k -= 1) await page.locator('.v2-board__remove').last().click();
    for (let k = start; k < others.length; k += 1) await page.locator('.v2-board__add').click();
    for (let k = 0; k < others.length; k += 1) {
      await page.locator(`#v2b-member${k + 1}`).click();
      await page.locator(`#v2b-member${k + 1}`).type(others[k].birth.replace(/-/g, ''), { delay: 5 });
      if (others[k].name) await page.locator(`#v2b-name${k + 1}`).fill(others[k].name);
    }
    await page.locator('.v2-skeleton__go').click();
    await page.locator('.v2-board__faces').waitFor({ state: 'visible', timeout: 20000 });
    /* ★옷이 붙었나 — 보드 옷 파일이 안 내려오면 아래 수가 **v1 기본값**을 잰다(조용한 공허). */
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.v2-board__lens')).minHeight !== '0px');

    const read = await page.evaluate(() => {
      const opacityChain = (el) => { let a = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) a *= Number(getComputedStyle(e).opacity); return a; };
      const paintedBg = (el) => {
        for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
          const c = getComputedStyle(e).backgroundColor;
          if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c;
        }
        return 'rgb(255, 255, 255)';
      };
      const token = getComputedStyle(document.documentElement).getPropertyValue('--v2-ink-secondary').trim();
      const probe = document.createElement('span');
      probe.style.color = token;
      document.body.appendChild(probe);
      const tokenRgb = getComputedStyle(probe).color;
      probe.remove();
      const rows = [...document.querySelectorAll('.v2-board__faces .v2-board__face-row')].map((r) => r.children.length);
      const ys = [...new Set([...document.querySelectorAll('.v2-board__faces .v2-board__member')]
        .map((m) => Math.round(m.getBoundingClientRect().top)))].length;
      const members = [...document.querySelectorAll('.v2-board__faces .v2-board__member')].map((m) => {
        const name = m.querySelector('.v2-board__name');
        const face = m.querySelector('.v2-board__face');
        return {
          picked: m.hasAttribute('data-picked'),
          text: name.textContent,
          color: getComputedStyle(name).color,
          nameOpacity: opacityChain(name),
          bg: paintedBg(name.parentElement),
          faceOpacity: Number(getComputedStyle(face).opacity),
        };
      });
      const lenses = [...document.querySelectorAll('.v2-board__lens')].map((b) => ({
        h: b.getBoundingClientRect().height, bg: getComputedStyle(b).backgroundColor, pressed: b.getAttribute('aria-pressed'),
      }));
      return { rows, ys, members, lenses, tokenRgb };
    });
    mkdirSync(SHOTS, { recursive: true });
    await page.screenshot({ path: join(SHOTS, `board-n${n}.png`), fullPage: true });
    return read;
  } finally {
    await ctx.close();
  }
}

let walked = null;
function walkAll() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const out = {};
      for (const n of SIZES) out[n] = await walkOne(browser, base, n);
      return out;
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return walked;
}

const OPTS = { skip: SKIP, timeout: 240000 };

test('W0 ★대비 계산기가 공허하지 않다 — 알려진 쌍(검정/흰 21 · 같은 색 1)', () => {
  const white = { r: 255, g: 255, b: 255 };
  assert.equal(Math.round(contrast({ r: 0, g: 0, b: 0 }, white)), 21);
  assert.equal(contrast(white, white), 1);
});

test('W1 ★줄 나눔 = 판정서 결정표(n≤3 한 줄 · 4 = 2+2 · 5 = 2+3) — DOM 과 실제 자리 둘 다', OPTS, async (tc) => {
  const got = await walkAll();
  for (const n of SIZES) {
    tc.diagnostic(`[n=${n}] 줄 ${JSON.stringify(got[n].rows)} · 서로 다른 y ${got[n].ys}`);
    assert.deepEqual(got[n].rows, ROWS_BY_DECISION[n], `★n=${n}: 줄 ${JSON.stringify(got[n].rows)}`);
    assert.equal(got[n].ys, ROWS_BY_DECISION[n].length, `★n=${n}: 화면에 선 줄 ${got[n].ys}`);
  }
});

test('W2 ★★이름 대비 ≥ 4.5 — 흐림은 얼굴 원에만 · 이름은 뮤트 글자 토큰(계산해 찍는다)', OPTS, async (tc) => {
  const got = await walkAll();
  let seen = 0;
  let worst = Infinity;
  for (const n of SIZES) {
    for (const m of got[n].members.filter((x) => !x.picked)) {
      seen += 1;
      assert.equal(m.nameOpacity, 1, `★n=${n} 「${m.text}」: 이름에 흐림이 남았다(실효 불투명도 ${m.nameOpacity})`);
      assert.equal(m.color, got[n].tokenRgb, `★n=${n} 「${m.text}」: 이름 색 ${m.color} 가 --v2-ink-secondary(${got[n].tokenRgb}) 가 아니다`);
      const bg = parseRgb(m.bg);
      const ratio = contrast(blend(parseRgb(m.color), bg, m.nameOpacity), bg);
      worst = Math.min(worst, ratio);
      assert.ok(ratio >= 4.5, `★n=${n} 「${m.text}」: 대비 ${ratio.toFixed(2)} < 4.5`);
    }
  }
  assert.ok(seen >= 6, `★강조 안 된 이름을 ${seen} 개만 봤다 — 위가 공허하다`);
  tc.diagnostic(`강조 안 된 이름 ${seen} 개 · 가장 낮은 대비 ${worst.toFixed(2)}:1`);
});

test('W3 흐림은 남았다 — 강조 안 된 얼굴 원 0.5 · 강조된 얼굴 1', OPTS, async () => {
  const got = await walkAll();
  let dim = 0;
  let lit = 0;
  for (const n of SIZES) {
    for (const m of got[n].members) {
      if (m.picked) { lit += 1; assert.equal(m.faceOpacity, 1, `★n=${n}: 강조된 얼굴이 흐리다`); }
      else { dim += 1; assert.equal(m.faceOpacity, 0.5, `★n=${n}: 강조 안 된 얼굴이 안 흐리다(${m.faceOpacity})`); }
    }
  }
  assert.ok(dim > 0 && lit > 0, '★강조·비강조가 둘 다 있어야 뜻이 있다');
});

test('W4 렌즈 버튼 — 터치 ≥ 48 · 고른 바탕 ≠ 안 고른 바탕', OPTS, async () => {
  const got = await walkAll();
  for (const n of SIZES) {
    const ls = got[n].lenses;
    assert.equal(ls.length, 3);
    for (const l of ls) assert.ok(l.h >= 48, `★n=${n}: 렌즈 버튼 높이 ${l.h}`);
    const on = ls.filter((l) => l.pressed === 'true');
    const off = ls.filter((l) => l.pressed !== 'true');
    assert.equal(on.length, 1);
    for (const o of off) assert.notEqual(o.bg, on[0].bg, `★n=${n}: 고른 버튼과 안 고른 버튼 바탕이 같다`);
  }
});
