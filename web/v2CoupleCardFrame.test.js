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
import { judgePair } from '../engine/judge.js';
import { deckOrder, pairDeckId } from '../engine/tarot2/spread.js';
import { cardTexts } from './screens/v2-couple-steps.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const SCREEN_REL = '/web/screens/v2-couple-steps.js';
const SCREEN_SRC = readFileSync(join(ROOT, SCREEN_REL), 'utf8');
const TAROT = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/tarot.json'), 'utf8'));
const WHEN = '2026-08-05';                               // 하네스 시계(tools/harness-clock FIXED_DATE)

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

/**
 * ★글꼴 적재 대기 + 단언(판정 `0330 §2-7`·§3-3 · `0328 §15` r1 교훈 「글꼴 적재 확인 없음」).
 * 실측(`_workspace/0330/fonts/probe-before-*.txt`): woff2 를 막거나 1.5초 늦추면 이 시험의 원자료가
 * 뜻 폭 150→153 · x 232→234.7 · 134→135.4 로 바뀐다 = `0330` 전수에서 흔들린 값 그대로(폴백 글꼴로 잰 값).
 * 그래서 재기 전에 ① 레이아웃을 한 번 강제해 보이는 글자의 글꼴 적재를 걸고 ② `document.fonts.ready` 를 기다리고
 * ③ 잴 글자마다 계산된 글꼴(굵기·크기)과 **그 글자**로 `document.fonts.check` 를 단언한다.
 * ⚠️`check` 는 공허하게 참일 수 있다 — 실측(`probe-after-abort.txt`): woff2 를 막아 면이 전부 `error` 여도
 * `check` 는 7/7 참이었다(「적재 안 됨」 0). 그래서 굵기가 같은 `Noto Sans KR` 면이 실제로 `loaded` 인지도
 * 따로 센다(그 실측에서 7/7 이 이쪽으로 잡혔다). 하나라도 어긋나면 문제 목록을 돌려주고 밖에서 **던진다**(폴백 0).
 * ⛔고정 타임아웃을 늘려서 끄지 않는다.
 */
async function fontsInPage() {
  const FAMILY = 'Noto Sans KR';
  const step = [...document.querySelectorAll('[data-couple-step]')].find((e) => !!e.offsetParent);
  if (!step) return { family: FAMILY, checked: 0, problems: [] };
  document.body.getBoundingClientRect();                  // 레이아웃 강제 → 보이는 글자의 글꼴 적재가 걸린다
  await document.fonts.ready;
  const loaded = [...document.fonts].filter((f) => f.family.replace(/["']/g, '') === FAMILY && f.status === 'loaded');
  const problems = [];
  let checked = 0;
  const probe = (el, text) => {
    if (!text || !text.trim()) return;
    const cs = getComputedStyle(el);
    const first = cs.fontFamily.split(',')[0].trim().replace(/["']/g, '');
    if (first !== FAMILY) { problems.push(`글꼴 ${first} ≠ ${FAMILY} 「${text}」`); return; }
    const spec = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} "${FAMILY}"`;
    checked += 1;
    if (!document.fonts.check(spec, text)) problems.push(`적재 안 됨 ${spec} 「${text}」`);
    if (!loaded.some((f) => String(f.weight) === String(cs.fontWeight))) problems.push(`loaded 면 0 — ${spec}`);
  };
  const sel = '.v2-step__position, .v2-step__pair-label, .v2-step__card, .v2-step__upright, .v2-step__reversed, .v2-step__mean';
  for (const el of step.querySelectorAll(sel)) probe(el, el.textContent);
  const a = step.querySelector('.v2-step__pair-arrow');
  if (a) probe(a, getComputedStyle(a, '::before').content.replace(/^"|"$/g, ''));
  return { family: FAMILY, checked, loadedFaces: loaded.length, problems };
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
  /* ★뜻 줄(§15-1 4) — 든 틀 안 자식 차례 · 뜻 글자 · 접힘 규칙 · 줄 수(글자 상자 줄 머리 수). */
  const frame = pair.querySelector('.v2-step__pair-frame');
  if (frame) {
    out.frameKids = [...frame.children].map((c) => [...c.classList].find((k) => k.startsWith('v2-step__')) || c.className);
    out.pill = (frame.querySelector('.v2-step__upright, .v2-step__reversed') || {}).className || null;
    const m = frame.querySelector('.v2-step__mean');
    if (m) {
      const cs = getComputedStyle(m);
      const r = document.createRange();
      r.selectNodeContents(m);
      out.mean = {
        text: m.textContent, wordBreak: cs.wordBreak, textOverflow: cs.textOverflow, whiteSpace: cs.whiteSpace,
        overflow: cs.overflow, lineClamp: cs.webkitLineClamp, overflowing: m.scrollWidth > m.clientWidth || m.scrollHeight > m.clientHeight + 1,
        lines: new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size, width: m.clientWidth,
      };
    } else out.mean = null;
  }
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
      const fonts = await page.evaluate(fontsInPage);
      if (fonts.problems.length) throw new Error(`글꼴 적재 실패(재기 전) — ${fonts.problems.join(' / ')}`);
      const snap = await page.evaluate(snapshotInPage);
      /* 적재 여부를 원자료에 같이 찍는다(3 회 비교에 들어간다). */
      snaps.push(snap && { ...snap, fonts: { family: fonts.family, checked: fonts.checked, loadedFaces: fonts.loadedFaces } });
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

test('F1~F3 ★★실렌더 × 3 — 왼쪽 나 · 오른쪽 상대 · ② 상대 틀 ← · ③ 나 틀 → · 받는 틀 빈 칸 · pageerror 0', { skip: SKIP }, async (tc) => {
  const real = await realRuns();
  /* ★원자료를 판정 전에 찍는다(0330 §3-3 · 요약 줄이 아니라 원자료 전체) — 흔들리면 어느 필드인지 보인다. */
  for (const [i, w] of real.entries()) tc.diagnostic(`RAW 회차 ${i + 1} ${JSON.stringify(w.snaps)}`);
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

/* ══ M — `{cardMeaning}` 이식 (판정 `0328 §15-1` 4 · 09장 §2-e · 컴프 12a 틀 안 뜻 한 줄) ══════════════════
 *   M1 뜻 = 트레이스 `positions[].meaningKey` 의 팩 글자 — 대조군 = **엔진을 직접 불러** 다시 뽑은 트레이스(화면 안 거침).
 *   M2 ★뮤테이션 — meaningKey 를 **지운 사본** · 팩에 없는 키 사본 → 던진다(폴백 문장 0 · 「모르면 터진다」).
 *   M3 실렌더 — 든 틀 안 차례 = 자리 → 이름 → 정역 알약 → 뜻 · keep-all · 말줄임 0 · 넘침 0 · 줄 ≤ 3(기준 2).
 *   M4 실렌더 — **같은 카드**가 같은 자리(② aToB)에서 정 한 판 · 역 한 판 → 뜻 글자가 다르다(카드가 말을 한다 · 0328 M4).
 * ★표본 PAIR(엔진 읽기로 찾음 · `_workspace/0328/frame/find-pair.raw.txt`): 상대 1985-02-12 · 날 2026-08-05 ·
 *   나 1970-01-07 h10 = 전차 정 · 나 1970-01-04 h10 = 전차 역(정역은 카드·자리·날·사람으로 정해진다 — 나를 바꿨다).
 * ⚠️안 보는 것: 뜻 **글자의 참**(0329 글자 표 몫) · 면(친구·연인·일)이 뜻 축을 바꾸는가 — 궁합 트레이스의 face 는
 *   지금 'couple' 하나다(고른 면이 judgePair 에 안 간다 · 보고에 올림) · vi. */
const traceOf = (me, target) => judgePair(me, { birth: target }, WHEN, null,
  { tarot: { spread: 'pair-2', picks: deckOrder(pairDeckId(`p:${me.birth}`, `p:${target}`), WHEN).slice(0, 2) } }).tarot;
const PAIR_UP = Object.freeze({ me: { birth: '1970-01-07', hour: 10 }, target: '1985-02-12', name: '민지' });
const PAIR_REV = Object.freeze({ me: { birth: '1970-01-04', hour: 10 }, target: '1985-02-12', name: '민지' });

test('M1 ★뜻 = 트레이스 meaningKey 의 팩 글자(엔진을 직접 불러 댄다)', () => {
  const tr = traceOf(BASE.me, BASE.target);
  const out = cardTexts(PACK, TAROT, tr);
  for (const p of tr.positions) {
    assert.equal(typeof TAROT[p.meaningKey], 'string', `팩에 ${p.meaningKey} 가 없다`);
    assert.equal(out[p.id].meaning, TAROT[p.meaningKey], `${p.id}: 뜻 ≠ 팩[${p.meaningKey}]`);
  }
});

test('M2 ★뮤테이션 — meaningKey 를 지운 사본 · 팩에 없는 키 사본은 던진다(폴백 0)', () => {
  const tr = traceOf(BASE.me, BASE.target);
  const noKey = structuredClone(tr);
  delete noKey.positions[0].meaningKey;
  assert.notDeepEqual(noKey, tr, '고착 — 사본이 안 바뀌었다');
  assert.throws(() => cardTexts(PACK, TAROT, noKey), /meaning/);
  const badKey = structuredClone(tr);
  badKey.positions[1].meaningKey = 'tarot.nope.up.love';
  assert.throws(() => cardTexts(PACK, TAROT, badKey), /tarot\.nope\.up\.love/);
});

/**
 * 뜻 줄 판정 — 원자료만.
 * @param {{enforceLineCap?:boolean}} [opts] `enforceLineCap=false` 면 줄 수 상한(≤3)은 **안 재고 안 세운다**
 *   — M4 는 「정 ≠ 역 글자」만 대는 시험이라 내용 길이는 이 시험의 주장이 아니다(아래 실측 각주).
 */
export function meaningProblems(w, sample, { enforceLineCap = true } = {}) {
  const p = [];
  if (w.errors.length) p.push(`pageerror ${w.errors.join(' | ')}`);
  const tr = traceOf(sample.me, sample.target);
  for (const x of w.snaps) {
    const pos = tr.positions.find((q) => q.id === POS_OF[x.step]);
    const want = TAROT[pos.meaningKey];
    const kids = (x.frameKids || []).join(',');
    const pill = pos.reversed ? 'v2-step__reversed' : 'v2-step__upright';
    if (kids !== `v2-step__position,v2-step__card,${pill},v2-step__mean`) p.push(`${x.step}: 틀 안 차례 ${kids}`);
    if (!x.mean) { p.push(`${x.step}: 뜻 줄 0`); continue; }
    if (x.mean.text !== want) p.push(`${x.step}: 뜻 「${x.mean.text}」 ≠ 팩[${pos.meaningKey}]`);
    if (x.mean.wordBreak !== 'keep-all') p.push(`${x.step}: word-break ${x.mean.wordBreak}`);
    if (x.mean.textOverflow === 'ellipsis' || x.mean.whiteSpace === 'nowrap' || x.mean.overflowing) p.push(`${x.step}: 말줄임·넘침`);
    if (x.mean.lineClamp && x.mean.lineClamp !== 'none') p.push(`${x.step}: line-clamp ${x.mean.lineClamp}`);
    if (enforceLineCap && !(x.mean.lines >= 1 && x.mean.lines <= 3)) p.push(`${x.step}: 줄 ${x.mean.lines}(기준 2 ≤ 3)`);
  }
  return p;
}

test('M3 ★실렌더 — 든 틀 안 뜻 한 줄 · 차례 · keep-all · 말줄임 0 · 줄 ≤ 3', { skip: SKIP }, async () => {
  const real = await realRuns();
  for (const [i, w] of real.entries()) assert.deepEqual(meaningProblems(w, BASE), [], `회차 ${i + 1}`);
});

/*
 * ★실측(2026-09-30 · 코드 DOM · `.v2-step__pair-frame` 실 폭): **150px**(0329 후보를 잰 「오늘」
 * 면 폭 196px 와 **다른 틀**이다 — 두 사람 틀이 한 줄에 나란한 궁합 화면이라 한쪽이 더 좁다).
 * 이 폭으로 **couple 면이 실제로 닿는 44 셀**(메이저 22 x 정/역 · `couple` 축 = `love` 아니면
 * 폴백 `core`)을 전수 재서 보니 **3 줄 29/44**(기존 3 줄 후보 3 개와 다른 표 — 폭이 다르면 후보도 다르다)
 * · **4 줄(기준 위반) 1 개** — `tarot.chariot.rev.core`(44자 「애쓰고는 있는데 어디로 가는지가
 * 분명하지 않아요. 속도를 줄이면 방향이 보여요.」). 0329 글자 표 정정 몫으로 **새로 보고**(이 시험은
 * 고치지 않는다 — 「모르면 터진다」의 반대쪽, 「글자 값은 여기서 안 짓는다」). 스크립트는
 * `_workspace/0328/frame/tmp-measure-mean-lines.mjs`(일회성 · 커밋 안 함).
 * ⇒ M4 표본(전차)의 **역방향 칸이 바로 그 4 줄 셀**이라 `enforceLineCap:false` 로 재고, 실측 줄 수는
 * 진단으로만 남긴다(§14 「고치지 않는다」와 같은 자리 — 정 · 역 다름을 대는 시험이 내용 길이로 안 운다).
 */
test('M4 ★실렌더 — 같은 카드(② 전차) 정 · 역 두 판의 뜻 글자가 다르다', { skip: SKIP }, async (tc) => {
  const up = traceOf(PAIR_UP.me, PAIR_UP.target).positions[0];
  const rev = traceOf(PAIR_REV.me, PAIR_REV.target).positions[0];
  assert.equal(up.card.id, rev.card.id, '표본이 썩었다 — 같은 카드가 아니다');
  assert.deepEqual([up.reversed, rev.reversed], [false, true], '표본이 썩었다 — 정 · 역이 아니다');
  const [wu, wr] = await walkOn({}, [PAIR_UP, PAIR_REV]);
  assert.deepEqual(meaningProblems(wu, PAIR_UP, { enforceLineCap: false }), []);
  assert.deepEqual(meaningProblems(wr, PAIR_REV, { enforceLineCap: false }), []);
  const t2 = (w) => w.snaps.find((x) => x.step === 'tension');
  assert.equal(t2(wu).sides.find((s) => s.holds).cardName, t2(wr).sides.find((s) => s.holds).cardName, 'DOM 카드 이름이 같아야 한다');
  assert.notEqual(t2(wu).mean.text, t2(wr).mean.text, '★정 · 역 뜻이 DOM 에서 같다');
  tc.diagnostic(`M4 — ${up.card.id} 정 「${t2(wu).mean.text}」(${t2(wu).mean.lines}줄) / 역 「${t2(wr).mean.text}」(${t2(wr).mean.lines}줄 — 0329 후보)`);
});
