/**
 * 궁합 면 `{signal}` 15 칸 내림 잠금 — ★판정 `0329 §3` B8 · `0328 §5-B 3`(`0288` 꼴) · 09장 §2 46행.
 *
 *   레이어표(`_workspace/0329/layer-table/layer-table.md`)가 3/3 걸음에서
 *   `{interp}` 와 `{signal}` 이 **같은 밴드 필드**를 읽는다는 전제를 확인했다 — 같은 뜻을 두 번 말하던 줄.
 *   ⇒ **`{signal}` 줄만 화면에서 내린다**(②긴장·③흐름·④이해 — 끌림엔 애초에 없다 · 규약 5 꼬리).
 *   `{interp}` 는 그대로 선다(값·밴드·팩 키 전부 무접촉).
 *
 * ★★개정(2026-10-01 · B8 qa 후속 · 원자료 `_workspace/0329/qa-signal/`) — 앞 판은 **공허했다**:
 *   · 판정이 `.v2-step__signal` **클래스 부재**만 봤다 → 다른 클래스로 그리면(M2) · `aria-label` 에 넣으면(M5) 초록.
 *   · 표본이 1 페어라 15 칸 중 3 칸만 봤다.
 *   ⇒ 이제 판정은 **글자**를 본다: 15 문장(팩 · `COUPLE_SIGNAL` 지도 경유 · ⛔리터럴 복사 0) 중 어느 것도
 *     **문서 어디에도** 없어야 한다 — 숨은 노드 포함 `textContent` · **모든 요소의 모든 속성 값**(`title`·`aria-*` 포함).
 *   ⇒ 표본은 **15/15 칸**(걸음 3 × 밴드 5)을 덮는다. 덮은 칸 수를 **엔진 재계산**으로 세고 15 미만이면 던진다
 *     (시드가 흘러 표본이 조용히 줄어드는 것을 막는다).
 *
 * P0   표본 7 페어가 네 걸음 전부 서고 · 엔진 재계산 밴드가 **15/15 칸**을 덮는다(미만이면 던진다).
 * P0-b 기대 글자(15 signal · 15 interp)가 팩에 있고 비어 있지 않으며 서로 겹치지 않는다(바늘이 공허하지 않다).
 * P1 ★★실렌더 × 3 — 7 페어 전부: 문서 어디에도 signal 15 문장 0 · ②③④ `{interp}` 는 디스크 팩과 바이트 동일
 *      · 덮은 칸 15/15 · 원자료 3 회 동일.
 * P2 ①끌림은 **그대로**(signal·interp 둘 다 없음 — 규약 5 꼬리 · 회귀 아님).
 * P3 ★뮤테이션 셋(사본 · 디스크 무접촉) — 줄 되살림 · **다른 클래스** · **aria-label** 전부 판정이 **운다**.
 *
 * ★대조군은 화면이 계산한 값을 안 믿는다(상수 ⑩) — 밴드는 `judgePair` 로 **다시 계산**하고,
 *   기대 글자는 `COUPLE_SIGNAL`/`COUPLE_INTERP[step][band]` 로 **디스크 팩을 직접** 찾아 댄다.
 * ⚠️★이 자가 안 보는 것: 픽셀·레이아웃(거터·모양은 `0329 §2-3·§2-6` 다른 축) · `{story}`·`{score}`(무접촉 축) · vi
 *   · CSS `content:`/의사 요소(DOM 밖 글자) · 부분 문자열로 쪼개 그린 signal(문장 통째 대조만 한다)
 *   · 면을 고른 길(표본은 전부 「고르지 않음」 `data-face="none"` — 면은 질문 슬롯만 가른다).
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
import { COUPLE_INTERP, COUPLE_SIGNAL, COUPLE_BANDS } from './v2CoupleKeys.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
const SCREEN_REL = '/web/screens/v2-couple-steps.js';
const SCREEN_SRC = readFileSync(join(ROOT, 'web/screens/v2-couple-steps.js'), 'utf8');

const SI_STEPS = Object.freeze(['tension', 'flow', 'understand']);
const CELLS_WANT = SI_STEPS.length * COUPLE_BANDS.length; // 15

/**
 * 표본 7 페어 — qa 가 찾은 시드(`_workspace/0329/qa-signal/02-seeds.json`·`03-seeds2.json`)에서
 * 15 칸을 덮는 최소 묶음을 골랐다. 첫 줄은 0328 §15-1 3 BASE 표본과 같은 `me`.
 * ★밴드는 여기 적지 않는다 — P0 이 `judgePair` 로 **다시 재서** 센다(적어 두면 썩어도 안 운다).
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
].map(Object.freeze));
const WHEN = '2026-08-05'; // 하네스 시계(tools/harness-clock FIXED_DATE)와 같다.

/** ②③④ 걸음 → 밴드 산식(09장 §1 · `v2-couple-steps.js` 와 같은 식 — ⛔화면 값을 베끼지 않고 다시 잰다). */
function expectedBands(relation) {
  const d = relation.directional;
  const understand = d.aToB && d.bToA
    ? (d.aToB.value <= d.bToA.value ? d.aToB.band : d.bToA.band)
    : (d.aToB ? d.aToB.band : d.bToA.band);
  return { tension: d.aToB.band, flow: d.bToA.band, understand };
}
const bandsOf = (s) => expectedBands(judgePair(s.me, { birth: s.target }, WHEN, null).relation);

/** 덮은 칸 집합 — `step:band`. */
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

/** signal 15 문장 — 팩을 `COUPLE_SIGNAL` 지도(화면과 같은 지도)로 찾는다. ⛔리터럴 복사 0. */
const SIGNAL_NEEDLES = Object.freeze(SI_STEPS.flatMap((step) => COUPLE_BANDS.map((band) => {
  const key = COUPLE_SIGNAL[step][band];
  return Object.freeze({ step, band, key, text: PACK[key] });
})));

test('P0 ★표본 7 페어가 네 걸음 전부 서고 · 엔진 재계산 밴드가 15/15 칸을 덮는다(미만이면 던진다)', () => {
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

test('P0-b ★기대 글자 30 개가 팩에 있고 비어 있지 않으며 겹치지 않는다 — 바늘이 공허하지 않다', () => {
  assert.equal(SIGNAL_NEEDLES.length, CELLS_WANT, 'signal 바늘 수');
  const seen = new Set();
  for (const n of SIGNAL_NEEDLES) {
    assert.equal(typeof n.text, 'string', `팩에 ${n.key} 가 없다`);
    assert.ok(n.text.trim().length > 0, `${n.key} signal 글자가 비어 있다`);
    seen.add(n.text);
  }
  assert.equal(seen.size, CELLS_WANT, 'signal 문장이 서로 겹친다 — 칸 구분이 안 된다');
  for (const step of SI_STEPS) for (const band of COUPLE_BANDS) {
    const key = COUPLE_INTERP[step][band];
    assert.equal(typeof PACK[key], 'string', `팩에 ${key} 가 없다`);
    assert.ok(PACK[key].length > 0, `${key} interp 글자가 비어 있다`);
    /* interp 가 signal 문장을 품으면 「signal 0」 판정이 interp 때문에 거짓 빨강이 된다 — 미리 막는다. */
    for (const n of SIGNAL_NEEDLES) assert.ok(!PACK[key].includes(n.text), `${key} interp 가 signal ${n.key} 를 품는다`);
  }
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
 * 네 걸음을 「다음」으로 차례로 걸으며 뜬다 — 걸음마다
 *   · 보이는 걸음의 `.v2-step__signal`·`.v2-step__interp` 유무·글자(앞 판과 같은 필드)
 *   · ★문서 전체에서 signal 15 문장이 나온 자리(`hits`) — 숨은 노드 포함 textContent + 모든 요소의 모든 속성 값.
 */
async function walk(browser, base, s) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await fixClock(ctx);
  await ctx.addInitScript((seed) => {
    localStorage.clear();
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
  }, {
    'lumi:anonId': 'anon_fixed_0329b8', 'lumi:ageConfirmed': '1',
    'lumi:selfBirth': s.me.birth, 'lumi:selfBirthHour': String(s.me.hour),
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  const needles = SIGNAL_NEEDLES.map((n) => ({ key: n.key, text: n.text }));
  try {
    await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
    await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('#v2c-target').click();
    await page.locator('#v2c-target').type(s.target.replace(/-/g, ''), { delay: 5 });
    await page.locator('.v2-skeleton__go').click();
    await page.locator('[data-face="none"]').first().click({ timeout: 20000 });
    await page.waitForTimeout(300);
    const snaps = [];
    for (let i = 0; i < 4; i += 1) {
      const snap = await page.evaluate((ns) => {
        const visible = document.querySelector('.v2-step:not([hidden])');
        if (!visible) return null;
        const step = visible.getAttribute('data-couple-step');
        const sig = visible.querySelector('.v2-step__signal');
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
          hasSignal: !!sig,
          hasInterp: !!interp,
          interpText: interp ? interp.textContent : null,
          attrCount: attrVals.length,
          hits,
        };
      }, needles);
      snaps.push(snap);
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
 * ★판정 — 원자료만 받는다(화면 코드를 안 부른다). 문제 목록을 돌려준다(빈 목록 = 맞다).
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
    /* ★글자 판정 — 클래스·자리 무관. 어느 걸음을 보든 문서 어디에도 signal 문장이 있으면 운다. */
    if (x.hits.length) p.push(`${x.step}: {signal} 문장이 문서에 있다 ${x.hits.join(' ')}`);
    if (!(x.attrCount > 0)) p.push(`${x.step}: 속성 0 개를 훑었다 — 속성 판정이 헛돈다`);
    if (x.step === 'attract') {
      if (x.hasSignal) p.push('attract: {signal} 이 섰다 — 규약 5 꼬리 위반(회귀)');
      if (x.hasInterp) p.push('attract: {interp} 가 섰다 — 규약 5 꼬리 위반(회귀)');
      continue;
    }
    if (x.hasSignal) p.push(`${x.step}: {signal} 이 아직 선다 — 0329 B8 이 내려야 한다`);
    if (!x.hasInterp) p.push(`${x.step}: {interp} 가 사라졌다(회귀) — 이 걸음은 내리는 축이 아니다`);
    else {
      const want = PACK[COUPLE_INTERP[x.step][bands[x.step]]];
      if (x.interpText !== want) p.push(`${x.step}: {interp} 글자 「${x.interpText}」 ≠ 팩 「${want}」`);
    }
  }
  return p;
}

/* ── 뮤테이션 사본(디스크 무접촉 · 서버가 대신 준다) ─────────────────── */
const INTERP_ANCHOR = "    if (r.interp) s.appendChild(line('t-body v2-step__interp', r.interp));";
/** 앵커 앞에 한 줄을 꽂는다 — 앵커가 정확히 한 곳이 아니면 던진다(고착 방지). */
function insertBeforeInterp(src, added) {
  const n = src.split(INTERP_ANCHOR).length - 1;
  if (n !== 1) throw new Error(`뮤테이션 자리 ${n} 곳 — 한 곳이어야 한다`);
  if (src.includes(added.trim())) throw new Error('뮤테이션 대상 줄이 이미 있다 — 고착 방지 실패');
  const out = src.replace(INTERP_ANCHOR, `${added}\n${INTERP_ANCHOR}`);
  assert.notEqual(out, src, '고착 — 뮤테이션이 사본을 안 바꿨다');
  return out;
}
/** M1 — 내린 줄을 그대로 되살린다. */
export function reinsertSignalLine(src) {
  return insertBeforeInterp(src, "    if (r.signal) s.appendChild(line('t-body v2-step__signal', r.signal));");
}
/** M2 — 다른 클래스로 그린다(앞 판이 놓친 꼴). */
export function altClassSignalLine(src) {
  return insertBeforeInterp(src, "    if (r.signal) s.appendChild(line('t-body v2-step__whisper', r.signal));");
}
/** M5 — 보이는 글자 없이 `aria-label` 에만 넣는다(앞 판이 놓친 꼴). */
export function ariaSignalLine(src) {
  return insertBeforeInterp(src, "    if (r.signal) s.setAttribute('aria-label', r.signal);");
}

/** 한 브라우저·한 서버로 표본 전부를 걷는다. */
async function walkAll(overrides, samples) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const s = await serve(overrides);
  try {
    const out = [];
    for (const sample of samples) out.push(await walk(browser, s.base, sample));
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

test('P1 ★★실렌더 × 3 × 7 페어 — 문서 어디에도 signal 15 문장 0 · {interp} 팩과 바이트 동일 · 덮은 칸 15/15 · pageerror 0', { skip: SKIP }, async (tc) => {
  const bandsList = SAMPLES.map(bandsOf);
  const real = await realRuns();
  for (const [i, run] of real.entries()) {
    for (const w of run) tc.diagnostic(`RAW 회차 ${i + 1} ${w.sample} ${JSON.stringify(w.snaps)}`);
  }
  for (const [i, run] of real.entries()) {
    assert.equal(run.length, SAMPLES.length, `회차 ${i + 1} 걸은 표본 수`);
    /* ★덮은 칸 — 실제로 네 걸음이 다 서고 판정을 통과한 표본의 엔진 밴드로만 센다. */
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
    assert.equal(attract.hasSignal, false);
    assert.equal(attract.hasInterp, false);
  }
});

test('P3 ★뮤테이션 셋(되살림 · 다른 클래스 · aria-label) — 판정이 전부 운다(잠금이 실제로 운다)', { skip: SKIP }, async () => {
  const sample = SAMPLES[0];
  const bands = bandsOf(sample);
  const mutants = {
    M1: reinsertSignalLine(SCREEN_SRC),
    M2: altClassSignalLine(SCREEN_SRC),
    M5: ariaSignalLine(SCREEN_SRC),
  };
  for (const [name, src] of Object.entries(mutants)) {
    const [w] = await walkAll({ [SCREEN_REL]: src }, [sample]);
    const p = signalDropProblems(w, bands);
    assert.ok(p.some((x) => x.includes('{signal} 문장이 문서에 있다')), `${name}: 뮤턴트가 안 울었다 — ${JSON.stringify(p)}`);
    for (const step of SI_STEPS) {
      const x = w.snaps.find((y) => y && y.step === step);
      assert.ok(x && x.hits.length > 0, `${name} ${step}: 뮤턴트에서도 signal 문장이 안 잡힌다 — 잠금이 헛돈다`);
    }
    if (name === 'M1') {
      for (const step of SI_STEPS) {
        assert.equal(w.snaps.find((y) => y && y.step === step).hasSignal, true, `M1 ${step}: .v2-step__signal 이 안 섰다`);
      }
    }
  }
});
