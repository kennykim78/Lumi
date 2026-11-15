/**
 * DS-2b1 ⑤ B-5 설정 스위치(0432 §3-2 · 0431 §3-2 ⑤ · 정본 = 반입본 RC36-Z 4e) — 라벨 「매운맛 카드 보기」(켬 = 보임) · 부연 「끄면 장난스러운 매운맛 카드가 어디서도 나오지 않아요」.
 *
 * ★저장값 `lumi:spicyOptOut` 은 **그대로**다(`'1'` = 거부 · 키 없음 = 허용) — 표시만 반전한다: `checked = !spicyOptedOut` · 저장은 `setSpicyOptOut(!checked)`.
 *   기존 사용자 설정이 뒤집히면 안 된다(거부한 사람 `'1'` → 스위치 꺼짐 = 「안 보임」 · 허용한 사람 키 없음 → 스위치 켜짐 = 「보임」).
 *   ★최초 렌더 쓰기 0 — 화면을 여는 것만으로 `lumi:spicyOptOut` 에 setItem/removeItem 이 불리면 안 된다.
 *
 *   B0 글자 — 새 키 두 개(settings.spicyShow · settings.spicyShowHint)의 ko 글자 · vi 패리티 · 옛 두 키 소비 0(ko · vi 에서 함께 지움).
 *   B1 ★실렌더 — 허용(키 없음) → 켜짐 · 거부('1') → 꺼짐 · 두 경우 모두 최초 렌더 쓰기 0 · 저장값 그대로.
 *   B2 ★손 — 켜짐을 누르면 `'1'` 이 쓰이고(= 거부) 다시 누르면 키가 지워진다(= 허용) · 거부 상태에서 누르면 키가 지워진다(= 허용).
 *   B3 ★접근성 · 글자 — 라벨 = 「매운맛 카드 보기」 · 접근 이름 = 라벨 · `aria-describedby` 가 부연을 가리킨다 · 옛 글자 「매운맛 카드 끄기」 0.
 *   B4 3 회 원자료 동일(시계 · anonId · 생일 고정).
 *
 * 관측 범위(적는다): Chromium 1종 · 라이트 · ko · 설정 화면 하나. localStorage 쓰기는 `Storage.prototype.setItem/removeItem/clear` 를 감싸 **해당 키만** 센다.
 *   안 보는 것: 매운맛 카드가 실제로 숨는 곳(보드 · 방 — `web/spicyOptOut.test.js` 가 읽는 쪽을 잠근다) · 다크 · vi 렌더 · 스크린리더.
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다.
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
const VI = JSON.parse(readFileSync(join(ROOT, 'i18n/vi.json'), 'utf8'));
const KEY = 'lumi:spicyOptOut';
const RUNS = 3;
const ANON = 'anon_fixed_b5spicy';

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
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
    server.listen(0, '127.0.0.1', () => { server.off('error', reject); resolve({ server, base: `http://127.0.0.1:${server.address().port}` }); });
  });
}

/** 한 시나리오 — seed = 저장값('1' | null) · clicks = 누르는 횟수. 반환은 원자료(JSON 비교용). */
async function scenario(browser, base, seed, clicks) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 390, height: 900 } }));
  await fixClock(ctx);
  await ctx.addInitScript(({ seed, anon, key }) => {
    localStorage.clear();
    const base = { 'lumi:anonId': anon, 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-05-17', 'lumi:selfBirthHour': '10' };
    for (const [k, v] of Object.entries(base)) localStorage.setItem(k, v);
    if (seed != null) localStorage.setItem(key, seed);
    /* 시드를 심은 **뒤에** 감싼다 — 심기는 세지 않는다. 이 키의 쓰기만 센다. */
    window.__spicyWrites = [];
    const sp = Storage.prototype.setItem; const rp = Storage.prototype.removeItem; const cp = Storage.prototype.clear;
    Storage.prototype.setItem = function (k, v) { if (k === key) window.__spicyWrites.push(`set:${v}`); return sp.call(this, k, v); };
    Storage.prototype.removeItem = function (k) { if (k === key) window.__spicyWrites.push('remove'); return rp.call(this, k); };
    Storage.prototype.clear = function () { window.__spicyWrites.push('clear'); return cp.call(this); };
  }, { seed, anon: ANON, key: KEY });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  const out = { seed, errors };
  try {
    await page.goto(`${base}/public/index.html#/settings`, { waitUntil: 'domcontentloaded' });
    const sw = page.locator('[data-act="toggle-spicy"]');
    await sw.waitFor({ state: 'attached' });
    await page.waitForTimeout(150);
    const read = () => page.evaluate((key) => {
      const el = document.querySelector('[data-act="toggle-spicy"]');
      const row = el.closest('label');
      const hintId = el.getAttribute('aria-describedby');
      const hint = hintId ? document.getElementById(hintId) : null;
      return {
        checked: el.checked, stored: localStorage.getItem(key), writes: window.__spicyWrites.slice(),
        ariaLabel: el.getAttribute('aria-label'), role: el.getAttribute('role'),
        labelText: (row.querySelector('.settings-row__label') || {}).textContent || null,
        hintText: hint ? hint.textContent.trim() : null,
        bodyHasOld: document.body.textContent.includes('매운맛 카드 끄기'),
      };
    }, KEY);
    out.first = await read();
    out.afterClicks = [];
    for (let i = 0; i < clicks; i += 1) {
      await sw.click();
      await page.waitForTimeout(100);
      const s = await read();
      out.afterClicks.push({ checked: s.checked, stored: s.stored, writes: s.writes });
    }
  } finally { await ctx.close(); }
  return out;
}

let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const runs = [];
      for (let i = 0; i < RUNS; i += 1) {
        runs.push({
          allowed: await scenario(browser, base, null, 2),   // 허용(키 없음) → 켜짐 → 누르면 거부 → 다시 누르면 허용
          optedOut: await scenario(browser, base, '1', 1),   // 거부('1') → 꺼짐 → 누르면 허용
        });
      }
      return runs;
    } finally { await browser.close(); server.close(); }
  })();
  return walked;
}
const OPTS = { skip: SKIP, timeout: 300000 };

test('B0 글자 — 새 키 두 개 ko 글자 · vi 패리티 · 옛 두 키는 ko · vi 에서 함께 지웠다', () => {
  assert.equal(KO.settings.spicyShow, '매운맛 카드 보기');
  assert.equal(KO.settings.spicyShowHint, '끄면 장난스러운 매운맛 카드가 어디서도 나오지 않아요');
  assert.equal(typeof VI.settings.spicyShow, 'string');
  assert.equal(typeof VI.settings.spicyShowHint, 'string');
  assert.ok(!('spicyOptOut' in KO.settings) && !('spicyOptOutHint' in KO.settings), '옛 ko 키가 남았다');
  assert.ok(!('spicyOptOut' in VI.settings) && !('spicyOptOutHint' in VI.settings), '옛 vi 키가 남았다');
});

test('B1 ★실렌더 — 허용(키 없음) → 켜짐 · 거부(1) → 꺼짐 · 최초 렌더 쓰기 0 · 저장값 그대로', OPTS, async () => {
  const [r] = await walk();
  assert.deepEqual(r.allowed.errors, []);
  assert.deepEqual(r.optedOut.errors, []);
  assert.equal(r.allowed.first.checked, true, '허용인데 꺼져 보인다');
  assert.equal(r.allowed.first.stored, null, '허용인데 키가 생겼다');
  assert.deepEqual(r.allowed.first.writes, [], '허용: 최초 렌더가 저장소에 썼다');
  assert.equal(r.optedOut.first.checked, false, '거부인데 켜져 보인다(기존 사용자 설정이 뒤집혔다)');
  assert.equal(r.optedOut.first.stored, '1', '거부 저장값이 바뀌었다');
  assert.deepEqual(r.optedOut.first.writes, [], '거부: 최초 렌더가 저장소에 썼다');
});

test('B2 ★손 — 켜짐을 누르면 1(거부) · 다시 누르면 키 삭제(허용) · 거부에서 누르면 키 삭제(허용)', OPTS, async () => {
  const [r] = await walk();
  assert.deepEqual(r.allowed.afterClicks, [
    { checked: false, stored: '1', writes: ['set:1'] },
    { checked: true, stored: null, writes: ['set:1', 'remove'] },
  ]);
  assert.deepEqual(r.optedOut.afterClicks, [{ checked: true, stored: null, writes: ['remove'] }]);
});

test('B3 ★접근성 · 글자 — 라벨 · 접근 이름 · aria-describedby 부연 · 옛 글자 0', OPTS, async () => {
  const [r] = await walk();
  for (const s of [r.allowed.first, r.optedOut.first]) {
    assert.equal(s.labelText, KO.settings.spicyShow);
    assert.equal(s.ariaLabel, KO.settings.spicyShow);
    assert.equal(s.hintText, KO.settings.spicyShowHint, '부연이 aria-describedby 로 이어지지 않았다');
    assert.equal(s.role, 'switch');
    assert.equal(s.bodyHasOld, false, '옛 글자 「매운맛 카드 끄기」 가 화면에 있다');
  }
});

test('B4 3 회 원자료 동일', OPTS, async () => {
  const runs = await walk();
  assert.equal(runs.length, RUNS);
  assert.equal(new Set(runs.map((x) => JSON.stringify(x))).size, 1, '원자료가 회차마다 다르다');
});
