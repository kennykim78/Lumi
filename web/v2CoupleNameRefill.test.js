/**
 * 궁합 상대 **부르는 이름 다시 채우기** 잠금 — ★`0334 §3` A3(2-12) · partnerHour 선례(`web/v2CoupleHourRefill.test.js`).
 *
 *   N1 ★★저장 → 새로 고침 → 같은 생일 = 이름 칸에 저장된 이름 · 다른 생일 = 빈 칸 · 같은 생일 다시 = 이름.
 *   N2 ★빈 저장소 = 그대로 — 생일을 넣어도 이름 칸 · 저장소가 넣기 전과 같다(HEAD 와 바이트 동일).
 *   N3 ★사람 손은 안 덮는다 — 먼저 친 이름은 저장된 생일을 넣어도 그대로 · 다시 채운 뒤 사람이 고친 이름은 생일이 바뀌어도 안 지운다.
 *   N4 ★읽기만 한다 — 다시 채우기 동안 저장소가 바뀌지 않는다(N1 의 저장소 == 시작 저장소).
 *
 * ⚠️★**이 자가 안 보는 것**: 붙여넣기·자동 완성(input 사건이 안 나면 안 채운다) · vi · 다크 · 그 사람 보기 면 · 보드 이름 칸.
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 listen(0) + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { callNameKey } from './callName.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const ME = { birth: '1990-05-12', hour: 10 };
const TARGET = '1993-08-21';
const OTHER = '1988-02-03';
const NAME = '하늘';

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
      resolve({ server, base: 'http://127.0.0.1:' + server.address().port });
    });
  });
}

/** 이름 칸 원자료(페이지 안 · 바깥 변수 0). */
function cellInPage() {
  const store = {};
  for (let i = 0; i < localStorage.length; i += 1) {
    const k = localStorage.key(i);
    store[k] = localStorage.getItem(k);
  }
  return { name: document.querySelector('#v2c-target-name').value, store };
}

const SEED = { 'lumi:anonId': 'anon_fixed_0334a3', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': ME.birth, 'lumi:selfBirthHour': String(ME.hour) };

async function openCouple(browser, base, seed) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await fixClock(ctx);
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem('__0334a3')) return;
    sessionStorage.setItem('__0334a3', '1');
    localStorage.clear();
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, seed);
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  await page.goto(base + '/public/index.html#/v2/couple', { waitUntil: 'domcontentloaded' });
  await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
  return { ctx, page, errors };
}

async function typeBirth(page, birth) {
  const input = page.locator('#v2c-target');
  await input.fill('');
  await input.click();
  await input.type(birth.replace(/-/g, ''), { delay: 5 });
}

let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const out = {};
      /* N1 — 저장 → 새로 고침 → 같은 생일 · 다른 생일 · 같은 생일 다시. */
      {
        const stored = { ...SEED, [callNameKey(TARGET)]: NAME };
        const { ctx, page, errors } = await openCouple(browser, base, stored);
        try {
          out.start = await page.evaluate(cellInPage);
          await page.reload({ waitUntil: 'domcontentloaded' });
          await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
          out.fresh = await page.evaluate(cellInPage);
          await typeBirth(page, TARGET);
          out.same = await page.evaluate(cellInPage);
          await typeBirth(page, OTHER);
          out.other = await page.evaluate(cellInPage);
          await typeBirth(page, TARGET);
          out.again = await page.evaluate(cellInPage);
          out.n1Errors = errors;
        } finally { await ctx.close(); }
      }
      /* N2 — 빈 저장소에서 생일만 넣는다. */
      {
        const { ctx, page, errors } = await openCouple(browser, base, SEED);
        try {
          out.emptyBefore = await page.evaluate(cellInPage);
          await typeBirth(page, TARGET);
          out.emptyAfter = await page.evaluate(cellInPage);
          out.n2Errors = errors;
        } finally { await ctx.close(); }
      }
      /* N3 — 먼저 친 이름 · 다시 채운 뒤 사람이 고친 이름. */
      {
        const stored = { ...SEED, [callNameKey(TARGET)]: NAME };
        const { ctx, page, errors } = await openCouple(browser, base, stored);
        try {
          await page.locator('#v2c-target-name').fill('직접');
          await typeBirth(page, TARGET);
          out.typed = await page.evaluate(cellInPage);
          await page.locator('#v2c-target-name').fill('');
          await typeBirth(page, TARGET);                       // 비운 뒤엔 다시 채운다
          out.refilledAfterClear = await page.evaluate(cellInPage);
          await page.locator('#v2c-target-name').fill('고침');   // 사람이 고침 → 더는 다시 채운 값 아님
          await typeBirth(page, OTHER);
          out.editedThenOther = await page.evaluate(cellInPage);
          out.n3Errors = errors;
        } finally { await ctx.close(); }
      }
      return out;
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return walked;
}

test('N1 ★★저장 → 새로 고침 → 같은 생일 = 저장된 이름 · 다른 생일 = 빈 칸 · 같은 생일 다시 = 이름', { skip: SKIP }, async () => {
  const o = await walk();
  assert.deepEqual(o.n1Errors, [], 'pageerror');
  assert.equal(o.start.store[callNameKey(TARGET)], NAME, '대조군 — 저장이 안 심겼다(이 시험의 전제)');
  assert.equal(o.fresh.name, '', '새로 고친 직후(생일 전)는 빈 칸');
  assert.equal(o.same.name, NAME, '★같은 생일인데 이름 칸이 안 채워졌다');
  assert.equal(o.other.name, '', '★다른 생일에 이름이 남았다');
  assert.equal(o.again.name, NAME);
  /* ★N4 읽기만 — 이름 키만 비교한다(`lumi:visits` 는 새로 고침마다 앱이 올린다 · 이 시험의 대상이 아니다 · 좁힌 범위를 여기 적는다). */
  const names = (s) => Object.fromEntries(Object.entries(s).filter(([k]) => k.startsWith('lumi:v2name')));
  assert.deepEqual(names(o.again.store), names(o.start.store), '★N4 다시 채우기가 이름 저장소를 건드렸다(읽기만 해야 한다)');
});

test('N2 ★빈 저장소 = 그대로 — 생일을 넣어도 이름 칸 · 저장소가 넣기 전과 같다', { skip: SKIP }, async () => {
  const o = await walk();
  assert.deepEqual(o.n2Errors, [], 'pageerror');
  assert.deepEqual(o.emptyAfter, o.emptyBefore, '★저장 값이 없는데 이름 칸이나 저장소가 움직였다');
  assert.equal(o.emptyAfter.name, '');
});

test('N3 ★사람 손은 안 덮는다 — 먼저 친 이름 · 사람이 고친 이름은 그대로', { skip: SKIP }, async () => {
  const o = await walk();
  assert.deepEqual(o.n3Errors, [], 'pageerror');
  assert.equal(o.typed.name, '직접', '★사람이 친 이름을 저장 값이 덮었다');
  assert.equal(o.refilledAfterClear.name, NAME, '대조군 — 비운 칸은 다시 채운다(채우기가 죽지 않았다)');
  assert.equal(o.editedThenOther.name, '고침', '★사람이 고친 이름을 생일 변경이 지웠다');
});
