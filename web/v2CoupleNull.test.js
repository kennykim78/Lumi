import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
import { afterCoupleCopy } from '../tools/measure/0451-couple-copy-expectations.mjs';
/**
 * 궁합 면 **널 걸음** 잠금 — ★판정 `0328 §4-1` · 09장 §2-a 규약 7 「널이 슬롯을 지우면 걸음이 안 선다」.
 *
 *   N1 여는 층이 null 인 걸음은 **서지 않는다** — 남은 걸음만 차례로(n = 1..k) · 던짐 0.
 *      기대값은 화면 코드를 안 거치고 **엔진 필드에서 다시 계산**한다(상수 ⑩):
 *      ① natal.aToB · ② directional.aToB · ③ directional.bToA · ④ 둘 중 하나라도.
 *   N2 빠진 까닭 한 줄은 **누구의 strength.band 가 uncertain 인가**로 고른다(걸음 이름으로 고르지 않는다) ·
 *      상대 쪽이 걸리면 상대 시각 미지의 precisionNote 가 붙는다.
 *   N3 글자 셋 = 판정서 §4-1 글자 그대로(대조군 = 판정서 파일) · vi 패리티([VI-TODO]).
 *   N4 실렌더 — 표본 셋(A 만 · B 만 · 둘 다) pageerror 0 · 선 걸음 수 = 걸음 번호 칸 수 ·
 *      안내 한 줄 + comp-pending 표지 · 「둘 다」는 걸음 0 + 뒤로 가기가 상대 칸으로 돌아간다(막다른 길 0).
 *
 * ★표본(엔진 읽기로 찾음 · 원자료 `_workspace/0328/null/table.md` · 날 2026-08-05 = 하네스 시계):
 *   A 만 = 나 1960-01-06(시 없음) × 상대 1985-02-12 · B 만 = 나 1990-05-17 h10 × 상대 1960-07-07 ·
 *   둘 다 = 나 1960-01-06 × 상대 1960-07-07.
 * ⚠️★**이 자가 안 보는 것**: 진행 막대(아직 없다 · 0328 §5-B 2 모양 몫 — 그때 막대 칸 = 선 걸음 수를 여기에 더한다) ·
 *   정상 판 바이트 동일(→ `_workspace/0328/null/{before,after}` 캡처 대조) · vi 글자 뜻.
 * ⚠️무겁다(N4 브라우저). playwright 가 없으면 N4 만 건너뛴다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { judgePair } from '../engine/judge.js';
import { COUPLE_STEPS } from './v2CoupleKeys.js';
import { PRECISION_BIRTHTIME } from './v2StepKeys.js';
import * as screen from './screens/v2-couple-steps.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const VI = beforeViFill('i18n/vi.json', JSON.parse(readFileSync(join(ROOT, 'i18n/vi.json'), 'utf8')));

const WHEN = '2026-08-05';
const SAMPLES = Object.freeze({
  base: { me: { birth: '1990-05-17', hour: 10 }, target: '1985-02-12' },
  onlyA: { me: { birth: '1960-01-06' }, target: '1985-02-12' },
  onlyB: { me: { birth: '1990-05-17', hour: 10 }, target: '1960-07-07' },
  both: { me: { birth: '1960-01-06' }, target: '1960-07-07' },
});
const pairedOf = (s) => judgePair(s.me, { birth: s.target }, WHEN, null);

/** ★판정서 §4-1 의 글자 셋 — 대조군은 **판정서 파일**이다(⛔i18n 을 i18n 으로 확인하지 않는다). */
const ORDER_SENTENCES = (() => {
  const src = readFileSync(join(ROOT, '.Lumi_doc/supervisor/0328-order-couple-has-color-not-shape.md'), 'utf8');
  const a = src.indexOf('### 4-1.');
  const b = src.indexOf('### 4-2.');
  assert.ok(a > 0 && b > a, '★판정서에 §4-1 구간이 없다 — 대조군이 비었다');
  const all = [...src.slice(a, b).matchAll(/「\*\*(.+?)\*\*」/g)].map((m) => m[1]);
  assert.equal(all.length, 3, `★§4-1 굵은 글자 ${all.length} — 셋이어야 한다`);
  return { me: all[0], them: all[1], both: all[2] };
})();

/** 여는 층 — 화면 코드를 안 거치고 09장 §1 표에서 다시 센다. */
const standsByField = (rel) => ({
  attract: !!rel.natal.aToB,
  tension: !!rel.directional.aToB,
  flow: !!rel.directional.bToA,
  understand: !!(rel.directional.aToB || rel.directional.bToA),
});

test('N0 ★표본 셋이 정말 그 판이다(엔진 필드) — 표본이 썩으면 아래가 공허해진다', () => {
  const band = (s) => { const p = pairedOf(s); return [p.a.judgment.strength.band === 'uncertain', p.b.judgment.strength.band === 'uncertain']; };
  assert.deepEqual(band(SAMPLES.base), [false, false]);
  assert.deepEqual(band(SAMPLES.onlyA), [true, false]);
  assert.deepEqual(band(SAMPLES.onlyB), [false, true]);
  assert.deepEqual(band(SAMPLES.both), [true, true]);
});

test('N1 ★★여는 층이 null 인 걸음은 서지 않는다 — 남은 걸음만 1..k · 던짐 0', () => {
  for (const [name, s] of Object.entries(SAMPLES)) {
    const p = pairedOf(s);
    const st = standsByField(p.relation);
    const expected = COUPLE_STEPS.filter((k) => st[k]);
    let rows;
    assert.doesNotThrow(() => { rows = screen.coupleStepTexts(PACK, p.relation, null, null, null); }, `${name}: 던졌다`);
    assert.deepEqual(rows.map((r) => r.step), expected, `${name}: 선 걸음`);
    assert.deepEqual(rows.map((r) => r.n), expected.map((_, i) => i + 1), `${name}: 번호는 선 걸음 수로 센다`);
  }
  /* 모형 확인(판정서 §11 예상) — 필드가 이긴다. 이 줄은 위 계산의 결과를 **적어 둔** 것이다. */
  const stood = (s) => screen.coupleStepTexts(PACK, pairedOf(s).relation).map((r) => r.step);
  assert.deepEqual(stood(SAMPLES.onlyA), ['flow', 'understand']);
  assert.deepEqual(stood(SAMPLES.onlyB), ['attract', 'tension', 'understand']);
  assert.deepEqual(stood(SAMPLES.both), []);
  assert.equal(stood(SAMPLES.base).length, 4);
});

test('N2 ★안내 한 줄은 strength.band 로 고른다 · 상대 쪽이면 precisionNote 가 붙는다', () => {
  assert.equal(typeof screen.coupleNullNote, 'function', '★coupleNullNote 가 없다');
  assert.equal(screen.coupleNullNote(pairedOf(SAMPLES.base)), null);
  assert.deepEqual(screen.coupleNullNote(pairedOf(SAMPLES.onlyA)), { key: 'v2steps.coupleNullMe', precision: false });
  assert.deepEqual(screen.coupleNullNote(pairedOf(SAMPLES.onlyB)), { key: 'v2steps.coupleNullThem', precision: true });
  assert.deepEqual(screen.coupleNullNote(pairedOf(SAMPLES.both)), { key: 'v2steps.coupleNullBoth', precision: true });
  assert.equal(typeof PACK[PRECISION_BIRTHTIME], 'string', '★precisionNote 팩 키가 없다');
});

test('N3 ★글자 셋 = 판정서 글자 그대로 · vi 패리티 [VI-TODO]', () => {
  assert.equal(KO.v2steps.coupleNullMe, afterCoupleCopy('v2steps.coupleNullMe', ORDER_SENTENCES.me));
  assert.equal(KO.v2steps.coupleNullThem, afterCoupleCopy('v2steps.coupleNullThem', ORDER_SENTENCES.them));
  assert.equal(KO.v2steps.coupleNullBoth, afterCoupleCopy('v2steps.coupleNullBoth', ORDER_SENTENCES.both));
  for (const k of ['coupleNullMe', 'coupleNullThem', 'coupleNullBoth']) {
    assert.equal(typeof VI.v2steps[k], 'string', `vi ${k} 없음`);
    assert.ok(VI.v2steps[k].startsWith('[VI-TODO]'), `vi ${k} 표지`);
  }
});

/**
 * ★컴프 12b 가 안내 줄에 붙인 훅 이름 — 대조군은 **컴프 파일**이다(0336 qa-batch a4 · 3548ce6 후속).
 *   12b 판 안에서 `precisionNote` 바로 앞 `data-role` 값 = 안내 줄(CaptionShape P2 가 같은 순서를 렌더로 잰다).
 *   코드·CSS·시험이 한꺼번에 같은 이름으로 바뀌어도 컴프가 안 바뀌면 이 값과 어긋나 운다.
 */
const COMP_NULL_ROLE = (() => {
  const html = readFileSync(join(ROOT, '_comp-import/incoming/RC20-H-couple.dc.html'), 'utf8');
  const ids = [...html.matchAll(/id="(\d+[a-z][\w-]*)"/g)];
  const k = ids.findIndex((m) => m[1] === '12b');
  assert.ok(k >= 0, '★컴프에 12b 판이 없다 — 대조군이 비었다');
  const slice = html.slice(ids[k].index, k + 1 < ids.length ? ids[k + 1].index : html.length);
  const roles = [...slice.matchAll(/data-role="([^"]+)"/g)].map((m) => m[1]);
  const at = roles.indexOf('precisionNote');
  assert.ok(at > 0, '★컴프 12b 에 precisionNote 가 없다 — 대조군이 썩었다');
  return roles[at - 1];
})();

test('N5 ★훅 이름 = 컴프 12b 이름 — 코드가 다는 data-role · CSS 선택자가 컴프와 같다', () => {
  assert.ok(COMP_NULL_ROLE && COMP_NULL_ROLE !== 'precisionNote', '컴프 안내 줄 훅을 못 뽑았다');
  const js = readFileSync(join(ROOT, 'web/screens/v2-couple-steps.js'), 'utf8');
  const at = js.indexOf('const nullNote = coupleNullNote(paired);');
  assert.ok(at > 0, '★화면 코드에 안내 줄 자리가 없다');
  const m = /note\.setAttribute\('data-role', '([^']+)'\)/.exec(js.slice(at, at + 600));
  assert.ok(m, '★안내 줄에 data-role 을 다는 줄을 못 찾았다');
  assert.equal(m[1], COMP_NULL_ROLE, `코드 훅 「${m[1]}」 ≠ 컴프 12b 「${COMP_NULL_ROLE}」`);
  const css = readFileSync(join(ROOT, 'public/assets/v2-couple.css'), 'utf8');
  assert.ok(css.includes(`> [data-role="${COMP_NULL_ROLE}"]`), `v2-couple.css 가 컴프 훅 「${COMP_NULL_ROLE}」 선택자를 안 쓴다`);
});

/* ── N4 실렌더 ─────────────────────────────────────────────────────────── */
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
      resolve({ server, base: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

async function walkSample(browser, base, s) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await fixClock(ctx);
  await ctx.addInitScript((seed) => {
    if (sessionStorage.getItem('__0328n')) return;
    sessionStorage.setItem('__0328n', '1');
    localStorage.clear();
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
  }, {
    'lumi:anonId': 'anon_fixed_0328n', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': s.me.birth,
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
    await page.locator('.v2-skeleton__go').click();
    await page.locator('[data-face="none"]').first().click({ timeout: 20000 });
    await page.waitForTimeout(300);
    const first = await page.evaluate((role) => {
      const root = document.querySelector('.v2-steps--couple');
      const note = root.querySelector(`[data-role="${role}"]`);
      const nodes = [...root.querySelectorAll('[data-couple-step]')];
      return {
        note: note ? note.textContent : null,
        noteVisible: !!note?.offsetParent,
        precision: [...root.querySelectorAll('.v2-steps__steps .v2-step__precision')].map((e) => e.textContent),
        steps: nodes.map((e) => e.getAttribute('data-couple-step')),
        nums: nodes.map((e) => e.getAttribute('data-step')),
        visible: nodes.filter((e) => !!e.offsetParent).map((e) => e.getAttribute('data-couple-step')),
      };
    }, COMP_NULL_ROLE);
    /* 「다음」으로 끝까지 — 본 걸음을 센다. */
    const seen = [...first.visible];
    for (let i = 0; i < 6; i += 1) {
      /* ★걸음 ① 은 굴린 뒤에 「다음」이 선다(0332 §9-1 D3 · 13b) — 사람처럼 굴린다. */
      const roll = page.locator('.v2-step:not([hidden]) .v2-step__act:visible');
      if (await roll.count()) await roll.first().click();
      const next = page.locator('.v2-step:not([hidden]) .v2-step__next');
      if (!(await next.count())) break;
      await next.first().click();
      await page.waitForTimeout(100);
      const v = await page.evaluate(() => [...document.querySelectorAll('[data-couple-step]')]
        .filter((e) => !!e.offsetParent).map((e) => e.getAttribute('data-couple-step')));
      seen.push(...v);
    }
    await page.locator('.v2-steps--couple .v2-steps__back').click();
    const afterBack = await page.evaluate(() => !!document.querySelector('.v2-steps--couple .v2-skeleton__target')?.offsetParent);
    return { first, seen, afterBack, errors };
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
      for (const name of ['onlyA', 'onlyB', 'both']) out[name] = await walkSample(browser, base, SAMPLES[name]);
      return out;
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return walked;
}

test('N4 ★★실렌더 — 표본 셋 pageerror 0 · 선 걸음 = 번호 칸 · 안내 한 줄 · 둘 다 = 뒤로 가기', { skip: SKIP }, async () => {
  const w = await walkAll();
  const expectNote = { onlyA: afterCoupleCopy('v2steps.coupleNullMe', ORDER_SENTENCES.me), onlyB: afterCoupleCopy('v2steps.coupleNullThem', ORDER_SENTENCES.them), both: afterCoupleCopy('v2steps.coupleNullBoth', ORDER_SENTENCES.both) };
  const expectPrecision = { onlyA: [], onlyB: [PACK[PRECISION_BIRTHTIME]], both: [PACK[PRECISION_BIRTHTIME]] };
  for (const [name, r] of Object.entries(w)) {
    assert.deepEqual(r.errors, [], `${name}: pageerror`);
    const expected = COUPLE_STEPS.filter((k) => standsByField(pairedOf(SAMPLES[name]).relation)[k]);
    assert.deepEqual(r.first.steps, expected, `${name}: 선 걸음(DOM)`);
    assert.deepEqual(r.first.nums, expected.map((_, i) => String(i + 1)), `${name}: 걸음 번호 칸 = 선 걸음 수`);
    assert.deepEqual(r.seen, expected, `${name}: 「다음」으로 본 걸음`);
    assert.equal(r.first.note, expectNote[name], `${name}: 안내 한 줄`);
    assert.equal(r.first.noteVisible, true, `${name}: 안내가 안 보인다`);
    assert.deepEqual(r.first.precision, expectPrecision[name], `${name}: precisionNote`);
    assert.equal(r.afterBack, true, `${name}: 뒤로 가기가 상대 칸으로 안 돌아갔다(막다른 길)`);
  }
});
