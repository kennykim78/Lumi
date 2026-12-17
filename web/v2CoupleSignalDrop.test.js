/**
 * 궁합 면 `{signal}` 내림 실렌더 잠금 — ★되살림(2026-10-01 · `0332 §3` B3 qa M3b).
 *
 *   `0d368f6`(B3)이 `{signal}` 값 계산·팩 키(`step.signal-interp.13~27`)·`COUPLE_SIGNAL` 지도를 걷으면서
 *   앞 판 이 파일(`0329 §3` B8 잠금)도 함께 지웠다 ⇒ **실렌더 잠금이 0** 이 됐다(qa M3b: 화면에
 *   `.v2-step__signal` 노드를 다시 그려도 아무것도 안 울었다).
 *   ⇒ 같은 판정을 다시 세운다. 다만 바늘은 이제 **팩이 아니라 보존 파일**에서 집는다
 *   (`.Lumi_doc/retired/0288-step-keys.json` · 걷힌 글자는 거기에만 산다 · ⛔리터럴 복사 0).
 *
 * P0   표본 8 페어가 네 걸음 전부 서고 · 엔진 재계산 밴드가 **15/15 칸**(②③④ × 밴드 5)을 덮는다(미만이면 던진다).
 * P0-b 보존 파일의 궁합 ②③④ `{signal}` 15 문장이 칸마다 하나씩 · 비지 않고 · 겹치지 않고 · 지금 팩 어디에도 없다
 *      · ②③④ `{interp}` 15 칸은 팩에 있고 그 안에 바늘이 없다(바늘이 공허하거나 거짓 빨강이 되지 않는다).
 * P1 ★★실렌더 × 3 × 8 페어 — ②③④ 에 `.v2-step__signal` 노드 0 · 문서 어디에도(숨은 노드 textContent ·
 *      **모든 요소의 모든 속성 값**) 보존 15 문장 0 · `{interp}` 는 서고 팩과 바이트 동일 · 덮은 칸 15/15 ·
 *      pageerror 0 · 원자료 3 회 동일.
 * P2 ①끌림은 그대로 — `{signal}`·`{interp}` 둘 다 없음(규약 5 꼬리).
 * P3 ★뮤테이션 셋(사본 · 서버가 대신 준다 · 디스크 무접촉) — M3b `.v2-step__signal` 노드 되살림 ·
 *      보존 문장을 **다른 클래스 숨은 노드**에 · **aria-label** 에 — 판정이 전부 **운다**.
 *
 * ★글꼴: 재기 전에 `web/v2FontProbe.js` `fontsInPage` 로 글꼴 적재를 기다린다(공유 몸 · 판정은 안 한다 —
 *   이 자는 글자 **유무**를 보지 글꼴을 재지 않는다). 탐침이 돌려준 「보이는 걸음」이 스냅숏 걸음과 같은지만 댄다.
 * ★대조군은 화면 값을 안 믿는다(상수 ⑩) — 밴드는 `judgePair` 로 **다시 계산**, 기대 `{interp}` 글자는
 *   `COUPLE_INTERP[step][band]` 로 **디스크 팩을 직접** 찾는다.
 * ⚠️안 보는 것: 픽셀·레이아웃 · `{story}`·`{score}` · vi · CSS `content:`/의사 요소 · 문장을 **쪼개** 그린 경우
 *   (통째 대조만) · 면을 고른 길(표본은 전부 「고르지 않음」 `data-face="none"`) · 글꼴 커버리지(다른 자).
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { judgePair } from '../engine/judge.js';
import { pairDeckId } from '../engine/tarot2/spread.js';
import { rotateLine } from './v2CoupleRotate.js';
import { COUPLE_INTERP, COUPLE_BANDS } from './v2CoupleKeys.js';
import { fontsInPage } from './v2FontProbe.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
/* 2026-12-14 (f) — {interp} 는 날마다 다른 표현이 선다. 기대 글자도 같은 날·같은 두 사람 값으로 고른다. */
const ALT = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/couplealt.json'), 'utf8'));
const RETIRED = JSON.parse(readFileSync(join(ROOT, '.Lumi_doc/retired/0288-step-keys.json'), 'utf8'));
const SCREEN_REL = '/web/screens/v2-couple-steps.js';
const SCREEN_SRC = readFileSync(join(ROOT, 'web/screens/v2-couple-steps.js'), 'utf8');

const SI_STEPS = Object.freeze(['tension', 'flow', 'understand']);
const STEP_OF_LABEL = Object.freeze({ '궁합 긴장': 'tension', '궁합 흐름': 'flow', '궁합 이해': 'understand' });
const CELLS_WANT = SI_STEPS.length * COUPLE_BANDS.length; // 15

/**
 * ★보존 파일에서 궁합 ②③④ `{signal}` 바늘을 집는다 — 갈래 이름 `{signal} · 궁합 긴장 · good` 을 **세 마디**로 가른다.
 * ⛔모르면 던진다: 마디가 셋이 아니거나 · 걸음/밴드를 모르거나 · 같은 칸이 두 번이면. 끌림(①)은 `0286` 몫이라 고르지 않는다.
 */
function retiredSignalNeedles(rows = RETIRED.행) {
  const out = [];
  for (const r of rows) {
    if (r.슬롯 !== '{signal}') continue;
    const parts = String(r.갈래).split(' · ');
    if (parts.length !== 3 || parts[0] !== '{signal}') throw new Error(`갈래 이름 꼴을 모른다 — 「${r.갈래}」`);
    if (parts[1] === '궁합 끌림') continue;
    const step = STEP_OF_LABEL[parts[1]];
    if (!step) throw new Error(`걸음을 모른다 — 「${r.갈래}」`);
    if (!COUPLE_BANDS.includes(parts[2])) throw new Error(`밴드를 모른다 — 「${r.갈래}」`);
    if (out.some((n) => n.step === step && n.band === parts[2])) throw new Error(`같은 칸이 두 번 — 「${r.갈래}」`);
    out.push(Object.freeze({ step, band: parts[2], key: `retired:${step}:${parts[2]}`, text: r.글자 }));
  }
  return Object.freeze(out);
}
const SIGNAL_NEEDLES = retiredSignalNeedles();

/**
 * 표본 8 페어 — qa 가 찾은 시드(`_workspace/0329/qa-signal/02-seeds.json`·`03-seeds2.json`)에서 15 칸을 덮는 묶음.
 * ★밴드는 여기 적지 않는다 — P0 이 `judgePair` 로 **다시 재서** 센다.
 */
const ME_A = Object.freeze({ birth: '1990-05-17', hour: 10 });
const ME_B = Object.freeze({ birth: '1970-01-14', hour: 10 });
const SAMPLES = Object.freeze([
  { me: ME_A, target: '1960-01-08' },
  { me: ME_A, target: '1960-01-15' },
  { me: ME_A, target: '1960-01-22' },
  { me: ME_A, target: '1960-03-18' },
  { me: ME_A, target: '1960-04-15' },
  { me: ME_B, target: '1960-03-07' },
  { me: ME_B, target: '1960-04-20' },
  /* ★flow:caution — 07장 §4-1-3(0334 C1ⓑ) 뒤 흐름이 오늘 합으로 옮겨 앞 표본 일곱이 caution 칸을 잃었다 ⇒ 여덟째. */
  { me: ME_B, target: '1960-01-07' },
].map(Object.freeze));
const WHEN = '2026-08-05'; // 하네스 시계(tools/harness-clock FIXED_DATE)와 같다.

/**
 * ★★흐름 밴드 = 07장 §4-1-3(2026-10-02 · `0334 §3` C1ⓑ) — bToA 밴드를 두 사람의 오늘 합으로 한 단 옮긴 값.
 * ⛔엔진 필드(`relation.flowStep`)를 베끼지 않는다 — 장 글자대로 **다시 잰다**(차례·단계·문턱을 여기 따로 적는다).
 */
const FLOW_ORDER = Object.freeze(['hard', 'caution', 'neutral', 'smooth', 'good']);
const FLOW_STAGE = Object.freeze({ hard: -2, caution: -1, neutral: 0, smooth: 1, good: 2 });
function flowTodayBand(relation) {
  const from = relation.directional.bToA.band;
  let s = 0;
  for (const side of [relation.current.a, relation.current.b]) if (side) s += FLOW_STAGE[side.band];
  const at = FLOW_ORDER.indexOf(from) + (s >= 2 ? 1 : (s <= -2 ? -1 : 0));
  return FLOW_ORDER[Math.max(0, Math.min(4, at))];
}
/** ②③④ 걸음 → 밴드 산식(09장 §1 · ⛔화면 값을 베끼지 않고 다시 잰다). */
function expectedBands(relation) {
  const d = relation.directional;
  const understand = d.aToB && d.bToA
    ? (d.aToB.value <= d.bToA.value ? d.aToB.band : d.bToA.band)
    : (d.aToB ? d.aToB.band : d.bToA.band);
  return { tension: d.aToB.band, flow: flowTodayBand(relation), understand };
}
const bandsOf = (s) => expectedBands(judgePair(s.me, { birth: s.target }, WHEN, null).relation);

function cellsOf(bandsList) {
  const out = new Set();
  for (const b of bandsList) for (const step of SI_STEPS) out.add(`${step}:${b[step]}`);
  return out;
}
/** ★15 미만이면 **던진다** — 시드가 흘러 표본이 줄면 조용히 통과하지 않는다. */
function assertFullCoverage(cells, where) {
  if (cells.size < CELLS_WANT) {
    const all = SI_STEPS.flatMap((s) => COUPLE_BANDS.map((b) => `${s}:${b}`));
    throw new Error(`${where}: 덮은 칸 ${cells.size}/${CELLS_WANT} — 빠진 칸 ${all.filter((c) => !cells.has(c)).join(',')}`);
  }
}

test('P0 ★표본 8 페어가 네 걸음 전부 서고 · 엔진 재계산 밴드가 15/15 칸을 덮는다(미만이면 던진다)', () => {
  for (const s of SAMPLES) {
    const { relation } = judgePair(s.me, { birth: s.target }, WHEN, null);
    assert.ok(relation.natal.aToB, `${s.me.birth}×${s.target}: 끌림이 안 선다 — 표본을 바꿔라`);
    assert.ok(relation.directional.aToB, `${s.me.birth}×${s.target}: 긴장이 안 선다`);
    assert.ok(relation.directional.bToA, `${s.me.birth}×${s.target}: 흐름이 안 선다`);
  }
  const cells = cellsOf(SAMPLES.map(bandsOf));
  assertFullCoverage(cells, 'P0');
  assert.equal(cells.size, CELLS_WANT);
});

test('P0-b ★보존 바늘 15 가 칸마다 하나 · 비지 않고 · 겹치지 않고 · 지금 팩에 없다 · interp 15 는 바늘을 안 품는다', () => {
  assert.equal(SIGNAL_NEEDLES.length, CELLS_WANT, `보존 파일의 궁합 ②③④ signal 바늘 ${SIGNAL_NEEDLES.length}`);
  const texts = new Set(SIGNAL_NEEDLES.map((n) => n.text));
  assert.equal(texts.size, CELLS_WANT, 'signal 문장이 서로 겹친다 — 칸 구분이 안 된다');
  for (const n of SIGNAL_NEEDLES) assert.ok(typeof n.text === 'string' && n.text.trim().length > 5, `${n.key} 바늘이 비었다`);
  const packVals = Object.values(PACK);
  for (const n of SIGNAL_NEEDLES) assert.ok(!packVals.some((v) => v.includes(n.text)), `★걷힌 문장이 지금 팩에 있다 — 「${n.text}」`);
  for (const step of SI_STEPS) for (const band of COUPLE_BANDS) {
    const key = COUPLE_INTERP[step][band];
    assert.equal(typeof PACK[key], 'string', `팩에 ${key} 가 없다`);
    assert.ok(PACK[key].length > 0, `${key} interp 글자가 비어 있다`);
    /* interp 가 바늘을 품으면 「signal 0」 판정이 interp 때문에 거짓 빨강이 된다 — 미리 막는다. */
    const lines = [PACK[key], ...Object.entries(ALT).filter(([k]) => k.startsWith(`couplealt.${key}.`)).map(([, v]) => v)];
    assert.equal(lines.length, 7, `${key} 다른 표현 수`);
    for (const n of SIGNAL_NEEDLES) for (const t of lines) assert.ok(!t.includes(n.text), `${key} interp 가 ${n.key} 를 품는다`);
  }
  /* ★「모르면 던진다」 — 꼴이 다른 줄 · 모르는 걸음 · 같은 칸 두 번은 운다. */
  assert.throws(() => retiredSignalNeedles([{ 슬롯: '{signal}', 갈래: '{signal} 궁합 긴장 good', 글자: 'x' }]), /꼴을 모른다/);
  assert.throws(() => retiredSignalNeedles([{ 슬롯: '{signal}', 갈래: '{signal} · 궁합 딴것 · good', 글자: 'x' }]), /걸음을 모른다/);
  const one = { 슬롯: '{signal}', 갈래: '{signal} · 궁합 긴장 · good', 글자: 'x' };
  assert.throws(() => retiredSignalNeedles([one, one]), /두 번/);
});

/* ── 실렌더 ─────────────────────────────────────────────────────────── */
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2',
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

/** 네 걸음을 「다음」으로 걸으며 뜬다 — 걸음마다 노드 유무·interp 글자·문서 전체 바늘 자리(`hits`). */
async function walk(browser, base, s) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await fixClock(ctx);
  await ctx.addInitScript((seed) => {
    localStorage.clear();
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
  }, {
    'lumi:anonId': 'anon_fixed_0332b3', 'lumi:ageConfirmed': '1',
    'lumi:selfBirth': s.me.birth, 'lumi:selfBirthHour': String(s.me.hour),
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  const needles = SIGNAL_NEEDLES.map((n) => ({ key: n.key, text: n.text }));
  try {
    // 0449 §5-6: 동시 3 에서도 goto 시한 초과 — page.goto 만 30초(단언 시한 그대로)
    await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('#v2c-target').click();
    await page.locator('#v2c-target').type(s.target.replace(/-/g, ''), { delay: 5 });
    await page.locator('.v2-skeleton__go').click();
    await page.locator('[data-face="none"]').first().click({ timeout: 20000 });
    await page.locator('.v2-step:not([hidden])').first().waitFor({ state: 'attached' });
    const snaps = [];
    for (let i = 0; i < 4; i += 1) {
      const font = await page.evaluate(fontsInPage);           // ★글꼴 적재 대기(공유 몸) · 판정은 안 한다
      const snap = await page.evaluate((ns) => {
        const visible = document.querySelector('.v2-step:not([hidden])');
        if (!visible) return null;
        const step = visible.getAttribute('data-couple-step');
        const interp = visible.querySelector('.v2-step__interp');
        /* ★문서 전체 — textContent 는 hidden·display:none 노드의 글자도 포함한다(innerText 와 다르다). */
        const hits = [];
        const docText = document.documentElement.textContent || '';
        const attrVals = [];
        for (const el of document.querySelectorAll('*')) {
          for (const a of el.attributes) attrVals.push([el.tagName.toLowerCase(), a.name, a.value]);
        }
        for (const n of ns) {
          if (docText.includes(n.text)) hits.push(`text:${n.key}`);
          for (const [tag, name, val] of attrVals) if (val.includes(n.text)) hits.push(`attr:${tag}[${name}]:${n.key}`);
        }
        return {
          step,
          signalNodes: document.querySelectorAll('.v2-step__signal').length,
          hasInterp: !!interp,
          interpText: interp ? interp.textContent : null,
          attrCount: attrVals.length,
          hits,
        };
      }, needles);
      if (snap) snap.fontStep = font.step;
      snaps.push(snap);
      /* ★걸음 ① 은 굴린 뒤에 「다음」이 선다(0332 §9-1 D3 · 13b) — 사람처럼 굴린다. */
      const roll = page.locator('.v2-step:not([hidden]) .v2-step__act:visible');
      if (await roll.count()) await roll.first().click();
      const next = page.locator('.v2-step:not([hidden]) .v2-step__next');
      if (!(await next.count())) break;
      await next.first().click();
      await page.waitForTimeout(100);
    }
    return { sample: `${s.me.birth}×${s.target}`, snaps, errors };
  } finally {
    await ctx.close();
  }
}

/**
 * ★판정 — 원자료만 받는다(화면 코드를 안 부른다). 문제 목록(빈 목록 = 맞다).
 * @param {{snaps:object[], errors:string[]}} w
 * @param {{tension:string, flow:string, understand:string}} bands 독립 재계산한 밴드(engine)
 */
export function signalDropProblems(w, bands) {
  const p = [];
  if (w.errors.length) p.push(`pageerror ${w.errors.join(' | ')}`);
  const steps = w.snaps.filter(Boolean).map((x) => x.step);
  if (steps.join(',') !== 'attract,tension,flow,understand') {
    p.push(`걸음 차례 ${steps.join(',') || '0'} — attract,tension,flow,understand 여야 한다`);
    return p;
  }
  for (const x of w.snaps) {
    if (x.fontStep !== x.step) p.push(`${x.step}: 글꼴 탐침이 본 걸음 ${x.fontStep} ≠ 스냅숏 걸음`);
    /* ★노드 판정(M3b) — 클래스 노드가 하나라도 서면 운다(글자 무관). */
    if (x.signalNodes) p.push(`${x.step}: .v2-step__signal 노드 ${x.signalNodes} 개가 섰다`);
    /* ★글자 판정 — 클래스·자리 무관. 문서 어디에도 보존 signal 문장이 있으면 운다. */
    if (x.hits.length) p.push(`${x.step}: {signal} 문장이 문서에 있다 ${x.hits.join(' ')}`);
    if (!(x.attrCount > 0)) p.push(`${x.step}: 속성 0 개를 훑었다 — 속성 판정이 헛돈다`);
    if (x.step === 'attract') {
      if (x.hasInterp) p.push('attract: {interp} 가 섰다 — 규약 5 꼬리 위반(회귀)');
      continue;
    }
    if (!x.hasInterp) p.push(`${x.step}: {interp} 가 사라졌다(회귀) — 이 걸음은 내리는 축이 아니다`);
    else {
      const key = COUPLE_INTERP[x.step][bands[x.step]];
      const [meBirth, target] = w.sample.split('×');
      const want = rotateLine(PACK[key], key,
        { alt: ALT, pairId: pairDeckId(`p:${meBirth}`, `p:${target}`), date: WHEN });
      if (x.interpText !== want) p.push(`${x.step}: {interp} 글자 「${x.interpText}」 ≠ 팩 「${want}」`);
    }
  }
  return p;
}

/* ── 뮤테이션 사본(디스크 무접촉 · 서버가 대신 준다) ─────────────────── */
/* ★2026-10-07(0334 §3 B5) — {interp} 는 흰 카드 틀(card) 안에 붙는다 · 앵커·꽂는 줄도 card 로(같은 그릇 · 뮤턴트 뜻 그대로). */
const INTERP_ANCHOR = "    if (r.interp) card.appendChild(line('t-body v2-step__interp', r.interp));";
/** 앵커 앞에 한 줄을 꽂는다 — 앵커가 정확히 한 곳이 아니면 던진다(고착 방지). */
function insertBeforeInterp(src, added) {
  const n = src.split(INTERP_ANCHOR).length - 1;
  if (n !== 1) throw new Error(`뮤테이션 자리 ${n} 곳 — 한 곳이어야 한다`);
  if (src.includes(added.trim())) throw new Error('뮤테이션 대상 줄이 이미 있다 — 고착 방지 실패');
  const out = src.replace(INTERP_ANCHOR, `${added}\n${INTERP_ANCHOR}`);
  assert.notEqual(out, src, '고착 — 뮤테이션이 사본을 안 바꿨다');
  return out;
}
/** 걸음 → 보존 문장 지도(사본에 JSON 으로 박는다 — 화면 코드에 글자가 없으니 뮤턴트가 들고 간다). */
const NEEDLE_BY_STEP = JSON.stringify(Object.fromEntries(SI_STEPS.map((st) => [st, SIGNAL_NEEDLES.find((n) => n.step === st).text])));
/** M3b — `.v2-step__signal` 노드를 되살린다(qa 꼴 그대로 · 글자는 `r.interp` — 노드 판정만 운다). */
export function nodeSignalLine(src) {
  return insertBeforeInterp(src, "    if (r.interp) card.appendChild(line('t-body v2-step__signal', r.interp));");
}
/** M-text — 보존 문장을 **다른 클래스 숨은 노드**에 그린다(노드 판정은 못 보고 글자 판정만 본다). */
export function hiddenTextLine(src) {
  return insertBeforeInterp(src, `    { const _n = (${NEEDLE_BY_STEP})[r.step]; if (_n) { const _h = line('t-body v2-step__whisper', _n); _h.hidden = true; card.appendChild(_h); } }`);
}
/** M-aria — 보이는 글자 없이 `aria-label` 에만 넣는다. */
export function ariaLine(src) {
  return insertBeforeInterp(src, `    { const _n = (${NEEDLE_BY_STEP})[r.step]; if (_n) s.setAttribute('aria-label', _n); }`);
}

/**
 * 한 브라우저·한 서버로 표본 전부를 걷는다 — ★표본은 **나란히** 걷는다(컨텍스트가 표본마다 따로라 서로 안 섞인다 ·
 * 시계·저장소·anonId 를 컨텍스트마다 고정). 차례로 걸으면 부하 아래 이 파일 하나가 265 s 를 먹어 qa 게이트의
 * 600 s 상한(스위트 전체)을 넘겼다(2026-10-01 실측 `_workspace/0332/b3-fix/08-node-test-full-final.txt`).
 * 결과 차례는 표본 차례 그대로(`Promise.all`).
 */
async function walkAll(overrides, samples) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const s = await serve(overrides);
  try {
    /* ★동시 걸음은 **셋까지**(일곱 전부 나란히 걸으면 부하 아래 `page.goto` 15 s 를 넘겨 P2 가 흔들렸다 ·
       2026-10-02 실측 `_workspace/0332/b3-fix/14-qa-gate-final2.txt`). 결과는 표본 차례 그대로 자리에 꽂는다. */
    const out = new Array(samples.length);
    let next = 0;
    const lane = async () => {
      while (next < samples.length) {
        const i = next;
        next += 1;
        out[i] = await walk(browser, s.base, samples[i]);
      }
    };
    await Promise.all(Array.from({ length: Math.min(3, samples.length) }, lane));
    return out;
  } finally {
    s.server.close();
    await browser.close();
  }
}

let runs = null;
const realRuns = () => (runs ||= (async () => {
  const out = [];
  for (let i = 0; i < 3; i += 1) out.push(await walkAll({}, SAMPLES));
  return out;
})());

test('P1 ★★실렌더 × 3 × 8 페어 — ②③④ signal 노드 0 · 문서 어디에도 보존 15 문장 0 · {interp} 팩과 바이트 동일 · 15/15 · pageerror 0', { skip: SKIP }, async (tc) => {
  const bandsList = SAMPLES.map(bandsOf);
  const real = await realRuns();
  for (const [i, run] of real.entries()) {
    for (const w of run) tc.diagnostic(`RAW 회차 ${i + 1} ${w.sample} ${JSON.stringify(w.snaps)}`);
  }
  for (const [i, run] of real.entries()) {
    assert.equal(run.length, SAMPLES.length, `회차 ${i + 1} 걸은 표본 수`);
    const walked = [];
    for (const [j, w] of run.entries()) {
      assert.deepEqual(signalDropProblems(w, bandsList[j]), [], `회차 ${i + 1} ${w.sample}`);
      walked.push(bandsList[j]);
    }
    const cells = cellsOf(walked);
    tc.diagnostic(`COVERAGE 회차 ${i + 1} ${cells.size}/${CELLS_WANT}`);
    assertFullCoverage(cells, `P1 회차 ${i + 1}`);
  }
  /* 원자료 3 회 동일(요약이 아니라 원자료 전체). */
  assert.deepEqual(real[1], real[0], '회차 2 원자료 ≠ 회차 1');
  assert.deepEqual(real[2], real[0], '회차 3 원자료 ≠ 회차 1');
});

test('P2 ①끌림은 그대로 — {signal}·{interp} 둘 다 없음(규약 5 꼬리 · 회귀 아님)', { skip: SKIP }, async () => {
  const real = await realRuns();
  for (const run of real) for (const w of run) {
    const attract = w.snaps.find((x) => x && x.step === 'attract');
    assert.ok(attract, `${w.sample}: 끌림 걸음이 안 섰다`);
    assert.equal(attract.signalNodes, 0);
    assert.equal(attract.hasInterp, false);
  }
});

test('P3 ★뮤테이션 셋(M3b 노드 · 숨은 다른 클래스 · aria-label) — 판정이 전부 운다', { skip: SKIP }, async () => {
  const sample = SAMPLES[0];
  const bands = bandsOf(sample);
  const mutants = {
    M3b: [nodeSignalLine(SCREEN_SRC), '.v2-step__signal 노드'],
    Mtext: [hiddenTextLine(SCREEN_SRC), '{signal} 문장이 문서에 있다'],
    Maria: [ariaLine(SCREEN_SRC), '{signal} 문장이 문서에 있다'],
  };
  for (const [name, [src, cry]] of Object.entries(mutants)) {
    const [w] = await walkAll({ [SCREEN_REL]: src }, [sample]);
    const p = signalDropProblems(w, bands);
    for (const step of SI_STEPS) {
      assert.ok(p.some((x) => x.startsWith(`${step}:`) && x.includes(cry)), `${name} ${step}: 뮤턴트가 안 울었다 — ${JSON.stringify(p)}`);
    }
  }
});
