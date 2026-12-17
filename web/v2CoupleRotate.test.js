/**
 * 궁합 면 문장 번갈아 고르기 잠금 — design_1213b (f) · `web/v2CoupleRotate.js`
 *
 *   RT1 다른 표현 팩의 꼴 — 키 = couplealt.<걸음 팩 키>.<n> · n 빈틈 없음 · 칸마다 정한 수
 *   RT2 글자 규칙 — 원래 문장까지 겹침 0 · 자리표시 0 · 가운뎃점 0 · 공유되는 {story} 는 40자 이하
 *   RT3 같은 두 사람 · 같은 판정이면 후보 수만큼의 날 동안 겹치는 문장 0(본문 7일 · 질문 3일 · 달 · 해 넘김 포함)
 *   RT4 같은 날 같은 값 · 두 사람 차례를 바꿔도 같은 소금
 *   RT5 걸음 · 밴드 · 카드 · 배지 · 엔진 판단은 그대로 — 글자만 갈린다 · 고른 글자는 후보 안에 있다
 *   RT6 rotation 이 없거나 팩을 못 실으면 원래 문장
 *   RT7 실렌더 — 화면이 그 날의 문장을 세운다(두 날이 다르다)
 * ★이 자가 안 보는 것: 문장의 뜻이 원래 문장과 같은가(사람 검수) · vi · 픽셀 · 줄 수.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { coupleStepTexts, judgeCouple } from './screens/v2-couple-steps.js';
import { ALT_PACK, altKey, rotateLine, rotationIndex, dayNumberOf } from './v2CoupleRotate.js';
import {
  COUPLE_BANDS, COUPLE_FACES, Q_COUPLE, Q_FIRST_BY_FACE, ATTRACT, TENSION_BY_BAND, FLOW_COUPLE_BY_BAND,
  UNDERSTAND_BY_BAND, STORY_BY_BAND, COUPLE_INTERP,
} from './v2CoupleKeys.js';
import { pairDeckId } from '../engine/tarot2/spread.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (name) => JSON.parse(readFileSync(join(ROOT, `content/ko/_v2/${name}.json`), 'utf8'));
const PACK = read('step');
const ALT = read(ALT_PACK);

const Q_KEYS = [...Object.values(Q_COUPLE), ...Object.values(Q_FIRST_BY_FACE)];
const BODY_KEYS = [ATTRACT, TENSION_BY_BAND, FLOW_COUPLE_BY_BAND, UNDERSTAND_BY_BAND, STORY_BY_BAND,
  COUPLE_INTERP.tension, COUPLE_INTERP.flow, COUPLE_INTERP.understand].flatMap((m) => Object.values(m));
/** 칸마다 다른 표현 수 — 질문 2(3일 주기) · 판정 문장 6(7일 주기). */
const EXTRA = new Map([...Q_KEYS.map((k) => [k, 2]), ...BODY_KEYS.map((k) => [k, 6])]);
const linesOf = (key) => [PACK[key], ...Array.from({ length: EXTRA.get(key) || 0 }, (_, i) => ALT[altKey(key, i + 1)])];

const PAIRS = [
  ['1975-03-14', '1978-08-20'], ['1992-11-03', '1994-07-21'], ['1988-01-31', '2001-12-01'],
  ['1969-05-05', '1969-05-05'], ['1980-02-29', '1999-09-09'],
];
const pairIdOf = (a, b) => pairDeckId(`p:${a}`, `p:${b}`);
const dateAt = (start, i) => new Date(Date.parse(`${start}T00:00:00Z`) + i * 86400000).toISOString().slice(0, 10);
const STARTS = ['2026-12-12', '2027-02-26', '2028-02-26', '2026-08-01'];

/** 걸음 넷이 다 서는 판정 하나 — 밴드와 끌림 갈래를 정해 만든다(coupleStepTexts 가 읽는 칸만). */
function relationOf(band, [yong, hee] = [1, 1]) {
  return {
    natal: { aToB: { detail: { yong, heeCount: hee } } },
    directional: { aToB: { value: 3, band }, bToA: { value: 3, band } },
    flowStep: { to: band },
    current: {},
  };
}
const RELATIONS = [
  ...COUPLE_BANDS.map((b) => relationOf(b)),
  relationOf('neutral', [1, 0]), relationOf('neutral', [0, 1]), relationOf('neutral', [0, 0]),
];
const FIELDS = ['q', 'body', 'interp', 'story'];

test('RT1 다른 표현 팩 — 키 꼴 · n 빈틈 0 · 칸마다 정한 수', () => {
  const want = [];
  for (const [key, n] of EXTRA) {
    assert.equal(typeof PACK[key], 'string', `걸음 팩에 ${key} 가 없다`);
    for (let i = 1; i <= n; i += 1) want.push(altKey(key, i));
  }
  assert.deepEqual(Object.keys(ALT).sort(), want.sort());
});

test('RT2 글자 — 겹침 0 · 자리표시 0 · 가운뎃점 0 · {story} 40자 이하', () => {
  const all = [...EXTRA.keys()].flatMap(linesOf);
  assert.equal(new Set(all).size, all.length, `겹치는 문장: ${all.filter((s, i) => all.indexOf(s) !== i).join(' | ')}`);
  for (const [k, v] of Object.entries(ALT)) {
    assert.ok(v && v === v.trim(), `${k}: 빈 글자 또는 앞뒤 공백`);
    assert.doesNotMatch(v, /[{}·]|반드시|틀림없|무조건|분명히/, `${k}: ${v}`);
  }
  for (const key of Object.values(STORY_BY_BAND)) {
    for (const s of linesOf(key)) assert.ok([...s].length <= 40, `공유 문장 40자 초과(${[...s].length}): ${s}`);
  }
});

test('RT3 ★같은 두 사람 · 같은 판정 — 후보 수만큼의 날 동안 같은 문장 0', (tc) => {
  let windows = 0;
  for (const [a, b] of PAIRS) {
    const pairId = pairIdOf(a, b);
    for (const relation of RELATIONS) {
      for (const face of [null, ...COUPLE_FACES]) {
        for (const start of STARTS) {
          const days = Array.from({ length: 14 }, (_, i) => coupleStepTexts(PACK, relation, null, null, face,
            { alt: ALT, pairId, date: dateAt(start, i) }));
          const base = coupleStepTexts(PACK, relation, null, null, face);
          base.forEach((row, s) => {
            for (const f of FIELDS) {
              if (row[f] === null) continue;
              const key = Object.keys(PACK).find((k) => PACK[k] === row[f] && EXTRA.has(k));
              const span = key ? linesOf(key).length : 1;
              for (let from = 0; from + span <= days.length; from += 1) {
                const seen = new Set(days.slice(from, from + span).map((d) => d[s][f]));
                assert.equal(seen.size, span, `${pairId} ${row.step}.${f} ${dateAt(start, from)} 부터 ${span}일 안에 반복`);
                windows += 1;
              }
            }
          });
        }
      }
    }
  }
  assert.ok(windows > 0, '본 창이 0 이다');
  /* 주기 값 잠금 — 질문 3일 · 본문 7일(요구 = 같은 판정이면 7일 동안 반복 0). */
  for (const key of Q_KEYS) assert.equal(linesOf(key).length, 3, key);
  assert.equal(new Set(BODY_KEYS).size, 39, '본문 칸 수');
  for (const key of BODY_KEYS) assert.equal(linesOf(key).length, 7, key);
  tc.diagnostic(`본 날짜 창 ${windows}`);
});

test('RT4 같은 날 같은 값 · 두 사람 차례 무관', () => {
  const rel = relationOf('good');
  for (const [a, b] of PAIRS) {
    assert.equal(pairIdOf(a, b), pairIdOf(b, a));
    const rot = { alt: ALT, pairId: pairIdOf(a, b), date: '2026-12-14' };
    const swapped = { ...rot, pairId: pairIdOf(b, a) };
    assert.deepEqual(coupleStepTexts(PACK, rel, null, null, null, rot), coupleStepTexts(PACK, rel, null, null, null, swapped));
  }
  /* 값 고정 — 소금이나 날 번호 셈이 바뀌면 운다. */
  assert.equal(dayNumberOf('1970-01-02'), 1);
  assert.equal(dayNumberOf('2027-01-01') - dayNumberOf('2026-12-31'), 1);
  const ids = PAIRS.map(([a, b]) => rotationIndex(pairIdOf(a, b), Q_COUPLE.attract, '2026-12-14', 7));
  assert.ok(new Set(ids).size > 1, `두 사람이 달라도 자리가 같다: ${ids}`);
  assert.throws(() => dayNumberOf('2026/12/14'), /bad date/);
  assert.throws(() => rotationIndex('', 'k', '2026-12-14', 3), /pairId/);
});

test('RT5 ★걸음 · 밴드 · 배지 · 판단은 그대로 — 글자만 후보 안에서 갈린다', () => {
  for (const [a, b] of PAIRS) {
    const person = { birth: a };
    const when = '2026-12-14';
    const before = JSON.stringify(judgeCouple(person, { birth: b }, when));
    const { relation, a: me } = judgeCouple(person, { birth: b }, when);
    const myBand = me.today.favor ? me.today.favor.band : null;
    const plain = coupleStepTexts(PACK, relation, null, myBand, 'friend');
    const turned = coupleStepTexts(PACK, relation, null, myBand, 'friend', { alt: ALT, pairId: pairIdOf(a, b), date: when });
    assert.equal(JSON.stringify(judgeCouple(person, { birth: b }, when)), before, '엔진 판단이 바뀌었다');
    const fixed = (rows) => rows.map(({ step, n, band, card, score, face }) => ({ step, n, band, card, score, face }));
    assert.deepEqual(fixed(turned), fixed(plain));
    plain.forEach((row, i) => {
      for (const f of FIELDS) {
        if (row[f] === null) { assert.equal(turned[i][f], null); continue; }
        const key = Object.keys(PACK).find((k) => PACK[k] === row[f]);
        assert.ok(linesOf(key).includes(turned[i][f]), `${row.step}.${f}: 후보 밖 글자`);
      }
    });
  }
});

test('RT6 rotation 없음 · 팩 못 실음 = 원래 문장', () => {
  const rel = relationOf('caution');
  const plain = coupleStepTexts(PACK, rel);
  assert.deepEqual(coupleStepTexts(PACK, rel, null, null, null, { alt: null, pairId: 'x', date: '2026-12-14' }), plain);
  assert.equal(rotateLine('원래', 'no.such.key', { alt: ALT, pairId: 'x', date: '2026-12-14' }), '원래');
});

/* ── 실렌더 ─────────────────────────────────────────────────────────── */
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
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

test('RT7 ★실렌더 — 화면의 질문 · 풀이가 그 날의 문장이다', { skip: SKIP, timeout: 120000 }, async () => {
  const { chromium } = await import('playwright');
  const { fixedContextOptions, FIXED_TZ } = await import('../tools/harness-clock.mjs');
  assert.equal(FIXED_TZ, 'Asia/Seoul');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const me = '1992-11-03';
  const them = '1994-07-21';
  try {
    for (const date of ['2026-12-14', '2026-12-15']) {
      const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 390, height: 844 } }));
      await ctx.clock.setFixedTime(new Date(`${date}T09:00:00+09:00`));
      await ctx.addInitScript((birth) => {
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
        localStorage.setItem('lumi:anonId', 'anon_fixed_rotate');
        localStorage.setItem('lumi:ageConfirmed', '1');
        localStorage.setItem('lumi:selfBirth', birth);
      }, me);
      const page = await ctx.newPage();
      page.setDefaultTimeout(20000);
      await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.locator('#v2c-target').fill(them.replace(/-/g, ''));
      await page.locator('.v2-skeleton__go').click();
      await page.locator('.v2-steps__picker [data-face="none"]').click();
      await page.locator('[data-couple-step]').first().waitFor({ state: 'attached' });
      const text = await page.evaluate(() => [...document.querySelectorAll('[data-couple-step]')].map((s) => s.textContent).join('\n'));
      const { relation } = judgeCouple({ birth: me }, { birth: them }, date);
      const rows = coupleStepTexts(PACK, relation, null, null, null, { alt: ALT, pairId: pairIdOf(me, them), date });
      for (const r of rows) {
        for (const f of FIELDS) if (r[f] !== null) assert.ok(text.includes(r[f]), `${date} ${r.step}.${f} 「${r[f]}」 가 화면에 없다`);
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
    await new Promise((r) => server.close(r));
  }
});
