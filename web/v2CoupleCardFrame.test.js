/**
 * 궁합 걸음 ②③ **카드 틀** 잠금 — ★판정 `0328 §15-1` 3 · 컴프 `12a`(RC20-H r2 · 5b 이어 판) · 07장 §1-b.
 *
 *   F1 두 틀이 선다 — 왼쪽 = 나 · 오른쪽 = 상대(7e #3 순서 · DOM 차례와 화면 x 둘 다) · 라벨 = 「나」 · 부르는 이름.
 *   F2 ★카드가 **주는 쪽 틀**에 선다 — ② 긴장 = 상대 틀 · ③ 흐름 = 나 틀 · 받는 쪽 = 빈 틀(카드 이름 0).
 *   F3 ★화살표 = 카드 틀 → 받는 틀 — ② ← · ③ →(글자와 화면 x 둘 다).
 *   F4 ★뮤테이션 — ②③ 틀을 맞바꾼 사본(화면 모듈 한 줄)을 같은 하네스로 돌리면 **F2·F3 이 운다**.
 *
 * ★대조군은 코드를 안 거친다(상수 ⑩):
 *   · 주는 쪽 = **자리 글자**에서 읽는다 — 팩 `step.position-cardName.*` 가 「그 사람이 나에게」 / 「내가 그 사람에게」
 *     (07장 §1-b · `0248` 나 = A). 글자 머리가 둘 중 하나가 아니면 **던진다**(모르면 터진다).
 *   · 그리고 판정서 `0328 §15-1 3` 의 표(② = 상대 · ③ = 나)와 **둘이 같은지** 먼저 단언한다(두 출처가 어긋나면 대조군이 썩은 것).
 *   · 화살표 방향 = 두 틀의 **화면 x** 로 다시 계산한다(글자 ←/→ 와 둘 다).
 * ⚠️★**이 자가 안 보는 것**: 픽셀·색(캡처 `_workspace/0328/frame/` 을 사람이 본다) · 뜻 줄(`{cardMeaning}` = §15-1 4 ·
 *   이 파일 M*) · 진행 막대·두 짝 라벨(§5-B 2 몫) · 「받는 자리 · 카드 없음」 글자(컴프 글자인데 i18n 키가 없다 —
 *   새 글자 0 이라 **빈 틀만** 섰다 · 보고에 올림) · vi.
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { POSITION_KEYS } from './v2StepKeys.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const SCREEN_REL = '/web/screens/v2-couple-steps.js';
const SCREEN_SRC = readFileSync(join(ROOT, SCREEN_REL), 'utf8');

/** 표본 — 네 걸음이 다 서는 판(v2CoupleNull base 와 같은 판 · 하네스 시계 2026-08-05). */
const BASE = Object.freeze({ me: { birth: '1990-05-17', hour: 10 }, target: '1985-02-12', name: '민지' });
/** 걸음 → 카드 자리(08장 PAIR_POSITIONS) — 화면 상수를 안 빌린다. */
const POS_OF = Object.freeze({ tension: 'aToB', flow: 'bToA' });

/** ★주는 쪽 = 자리 글자 머리(07장 §1-b). 모르는 머리면 던진다. */
export function giverOfPosition(text) {
  if (/^그 사람이 /.test(text)) return 'them';
  if (/^내가 /.test(text)) return 'me';
  throw new Error(`자리 글자 머리를 모른다: 「${text}」`);
}
/** 판정서 `0328 §15-1 3` 표 — ② = 상대 틀 · ③ = 나 틀. */
const ORDER_TABLE = Object.freeze({ tension: 'them', flow: 'me' });

test('F0 ★대조군 두 출처가 같다 — 자리 글자(07장 §1-b) == 판정서 표(§15-1 3)', () => {
  for (const [step, pos] of Object.entries(POS_OF)) {
    const text = PACK[POSITION_KEYS[pos]];
    assert.equal(typeof text, 'string', `팩에 ${POSITION_KEYS[pos]} 가 없다`);
    assert.equal(giverOfPosition(text), ORDER_TABLE[step], `${step}: 자리 글자 「${text}」 ↔ 판정서 표`);
  }
  assert.throws(() => giverOfPosition('A→B'), /모른다/);
});

/* ── 실렌더 ─────────────────────────────────────────────────────────── */
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
};
/** @param {Record<string,string>} overrides 경로 → 대신 줄 본문(뮤테이션 사본 · 디스크 무접촉) */
function serve(overrides = {}) {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent((req.url || '/').split('?')[0]);
    if (Object.hasOwn(overrides, path)) {
      res.writeHead(200, { 'content-type': MIME['.js'] });
      res.end(overrides[path]);
      return;
    }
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

/** 보이는 걸음 하나의 카드 틀 원자료(화면이 무엇을 그렸나 — 판정은 밖에서). */
function snapshotInPage() {
  const step = [...document.querySelectorAll('[data-couple-step]')].find((e) => !!e.offsetParent);
  if (!step) return null;
  const pair = step.querySelector('.v2-step__pair');
  const out = { step: step.getAttribute('data-couple-step'), pair: !!pair, sides: [], arrow: null,
    position: (step.querySelector('.v2-step__position') || {}).textContent || null };
  if (!pair) return out;
  for (const s of pair.querySelectorAll('.v2-step__pair-side')) {
    const r = s.getBoundingClientRect();
    const name = s.querySelector('.v2-step__card');
    out.sides.push({
      side: s.getAttribute('data-side'),
      label: (s.querySelector('.v2-step__pair-label') || {}).textContent || null,
      holds: !!s.querySelector('.v2-step__pair-frame'),
      empty: !!s.querySelector('.v2-step__pair-empty'),
      cardName: name ? name.textContent : null,
      x: r.left + r.width / 2,
    });
  }
  const a = pair.querySelector('.v2-step__pair-arrow');
  if (a) out.arrow = { text: getComputedStyle(a, '::before').content.replace(/^"|"$/g, ''), x: a.getBoundingClientRect().left };
  return out;
}

async function walk(browser, base, s) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await fixClock(ctx);
  await ctx.addInitScript((seed) => {
    if (sessionStorage.getItem('__0328f')) return;
    sessionStorage.setItem('__0328f', '1');
    localStorage.clear();
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
  }, {
    'lumi:anonId': 'anon_fixed_0328f', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': s.me.birth,
    ...(typeof s.me.hour === 'number' ? { 'lumi:selfBirthHour': String(s.me.hour) } : {}),
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  try {
    await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
    await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('#v2c-target').click();
    await page.locator('#v2c-target').type(s.target.replace(/-/g, ''), { delay: 5 });
    if (s.name) await page.locator('#v2c-target-name').fill(s.name);
    await page.locator('.v2-skeleton__go').click();
    await page.locator('[data-face="none"]').first().click({ timeout: 20000 });
    await page.waitForTimeout(300);
    const snaps = [];
    for (let i = 0; i < 4; i += 1) {
      snaps.push(await page.evaluate(snapshotInPage));
      const next = page.locator('.v2-step:not([hidden]) .v2-step__next');
      if (!(await next.count())) break;
      await next.first().click();
      await page.waitForTimeout(100);
    }
    return { snaps: snaps.filter((x) => x && POS_OF[x.step]), errors };
  } finally {
    await ctx.close();
  }
}

/**
 * ★판정 — 원자료만 받는다(화면 코드를 안 부른다). 문제 목록을 돌려준다(빈 목록 = 맞다).
 * @param {{snaps:object[], errors:string[]}} w
 */
export function frameProblems(w, name) {
  const p = [];
  if (w.errors.length) p.push(`pageerror ${w.errors.join(' | ')}`);
  const steps = w.snaps.map((x) => x.step);
  if (steps.join(',') !== 'tension,flow') p.push(`카드 걸음 ${steps.join(',') || '0'} — tension,flow 여야 한다`);
  for (const x of w.snaps) {
    if (!x.pair) { p.push(`${x.step}: 두 틀(.v2-step__pair) 0`); continue; }
    const order = x.sides.map((s) => s.side).join(',');
    if (order !== 'me,them') p.push(`${x.step}: 틀 차례 ${order} — me,them(왼쪽 = 나)`);
    if (x.sides.length === 2 && !(x.sides[0].x < x.sides[1].x)) p.push(`${x.step}: 화면에서 나 틀이 왼쪽이 아니다`);
    const me = x.sides.find((s) => s.side === 'me');
    const them = x.sides.find((s) => s.side === 'them');
    if (!me || me.label !== KO.me) p.push(`${x.step}: 나 틀 라벨 「${me && me.label}」 ≠ 「${KO.me}」`);
    if (!them || them.label !== name) p.push(`${x.step}: 상대 틀 라벨 「${them && them.label}」 ≠ 「${name}」`);
    const giver = giverOfPosition(PACK[POSITION_KEYS[POS_OF[x.step]]]);
    const holders = x.sides.filter((s) => s.holds).map((s) => s.side);
    if (holders.join(',') !== giver) p.push(`${x.step}: 카드 틀 = ${holders.join(',') || '0'} — ${giver} 여야 한다(07장 §1-b)`);
    const recv = x.sides.find((s) => s.side !== giver);
    if (recv && (!recv.empty || recv.cardName !== null)) p.push(`${x.step}: 받는 틀이 비어 있지 않다`);
    const giverSide = x.sides.find((s) => s.side === giver);
    if (giverSide && giverSide.cardName === null) p.push(`${x.step}: 카드 틀에 카드 이름이 없다`);
    const want = giver === 'them' ? '←' : '→';
    if (!x.arrow || x.arrow.text !== want) p.push(`${x.step}: 화살표 「${x.arrow && x.arrow.text}」 ≠ 「${want}」`);
    if (giverSide && recv && x.arrow) {
      const geo = giverSide.x > recv.x ? '←' : '→';
      if (geo !== x.arrow.text) p.push(`${x.step}: 화살표 글자 ${x.arrow.text} 가 화면 방향 ${geo}(카드 틀 → 받는 틀)와 다르다`);
    }
  }
  return p;
}

/** ★②③ 틀 맞바꾼 사본 — 화면 모듈의 주는 쪽 표 **한 줄**만 바꾼다(없거나 둘 이상이면 던진다 · 고착 방지). */
export function swapHolders(src) {
  const from = "export const CARD_HOLDER_OF = Object.freeze({ tension: 'them', flow: 'me' });";
  const to = "export const CARD_HOLDER_OF = Object.freeze({ tension: 'me', flow: 'them' });";
  const n = src.split(from).length - 1;
  if (n !== 1) throw new Error(`뮤테이션 자리 ${n} 곳 — 한 곳이어야 한다`);
  const out = src.replace(from, to);
  assert.notEqual(out, src, '고착 — 뮤테이션이 사본을 안 바꿨다');
  return out;
}

/** 서버 하나 · 브라우저 하나로 `n` 회 걷는다. ★사본은 **다른 서버(다른 오리진)** 로 돈다 — 모듈 캐시가 진짜를 되돌려 주지 않게. */
async function walkOn(overrides, samples) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const s = await serve(overrides);
  try {
    const out = [];
    for (const x of samples) out.push(await walk(browser, s.base, x));
    return out;
  } finally {
    s.server.close();
    await browser.close();
  }
}

let runs = null;
const realRuns = () => (runs ||= walkOn({}, [BASE, BASE, BASE]));

test('F1~F3 ★★실렌더 × 3 — 왼쪽 나 · 오른쪽 상대 · ② 상대 틀 ← · ③ 나 틀 → · 받는 틀 빈 칸 · pageerror 0', { skip: SKIP }, async () => {
  const real = await realRuns();
  for (const [i, w] of real.entries()) assert.deepEqual(frameProblems(w, BASE.name), [], `회차 ${i + 1}`);
  /* 원자료 3 회 동일(요약이 아니라 원자료 전체). */
  assert.deepEqual(real[1].snaps, real[0].snaps, '회차 2 원자료 ≠ 회차 1');
  assert.deepEqual(real[2].snaps, real[0].snaps, '회차 3 원자료 ≠ 회차 1');
});

test('F4 ★뮤테이션 — ②③ 틀 맞바꾼 사본은 두 걸음 다 운다(카드 틀 · 화살표)', { skip: SKIP }, async () => {
  const [mutant] = await walkOn({ [SCREEN_REL]: swapHolders(SCREEN_SRC) }, [BASE]);
  const p = frameProblems(mutant, BASE.name);
  for (const step of ['tension', 'flow']) {
    assert.ok(p.some((x) => x.startsWith(`${step}: 카드 틀`)), `${step}: 카드 틀 문제를 못 잡았다 — ${p.join(' / ')}`);
    assert.ok(p.some((x) => x.startsWith(`${step}: 화살표 「`)), `${step}: 화살표 문제를 못 잡았다 — ${p.join(' / ')}`);
  }
});
