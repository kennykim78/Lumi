/**
 * 리포트 추이 그래프 요일 줄(2026-11-25 · 총괄 결정: **리포트 기준일부터 7일**).
 * 정본 컴프(1e)는 「과거 6일 → 오늘」이지만, 그래프의 7점은 `forecastPointsFor` 의 기준일부터 7일이라 날짜를 따라간다.
 * 칸 = 기준일 + i 의 요일(`birth.weekday.*`). 첫 칸은 기준일이 오늘일 때만 「오늘」. 기준일 없으면 줄 생략.
 * 현재점 노드도 같은 조건(첫 점 = 오늘)에서만 찍는다.
 * 보는 것: 순수 계산 · sparkline 노드 자리 · 실렌더(첫 열람 · 자정 넘긴 재열람 · 기준일 없는 기록 · KST · KO/VI · 칸-점 정렬).
 * 글자 겹침 = 320·390px 에서 글자 상자가 칸 안 · 이웃 틈 4px 이상 · 줄 수.
 * 안 보는 것: 색 값 · 글꼴이 다른 기기 · 이번 주/이번 달 예보 문단.
 * ⚠️실렌더는 playwright 가 없으면 건너뛴다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import * as dateUtil from './dateUtil.js';
import { sparkline } from './ui/charts.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const dict = (lang) => JSON.parse(readFileSync(join(ROOT, `i18n/${lang}.json`), 'utf8'));
const KO = dict('ko');
const VI = dict('vi');
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

test('forecastDays: 기준일부터 7일의 요일 · 기준일 = 오늘일 때만 첫 칸 today', () => {
  const days = dateUtil.forecastDays('2026-11-25', '2026-11-25'); // 수요일
  assert.deepEqual(days.map((d) => d.dow), [3, 4, 5, 6, 0, 1, 2]);
  assert.deepEqual(days.map((d) => d.today), [true, false, false, false, false, false, false]);
});

test('forecastDays: 자정이 지나면 같은 요일 · today 0', () => {
  const days = dateUtil.forecastDays('2026-11-25', '2026-11-26');
  assert.deepEqual(days.map((d) => d.dow), [3, 4, 5, 6, 0, 1, 2]);
  assert.equal(days.some((d) => d.today), false);
});

test('forecastDays: 기준일 없음·형식 위반 → 빈 배열', () => {
  for (const when of [undefined, null, '', 'abc']) assert.deepEqual(dateUtil.forecastDays(when, '2026-11-25'), []);
});

test('sparkline: highlightIndex 가 주어지면 그 점에 노드', () => {
  const points = [{ value: 10 }, { value: 50 }, { value: 90 }];
  const svg = sparkline({ points, ariaLabel: 'a', highlightIndex: 0 });
  assert.equal((svg.match(/<circle /g) || []).length, 1);
  assert.match(svg, /<circle cx="12"/);
});

const SEED = {
  'lumi:anonId': 'anon_fixed_days',
  'lumi:ageConfirmed': '1',
  'lumi:selfBirth': '1993-05-21',
  'lumi:people': JSON.stringify([{ id: 'p2', nickname: 'SY', birth: '1994-03-02', relation: 'date' }]),
};
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
};

function serve() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    const file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404).end('not found'); }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` }));
  });
}

/* 그래프 + 요일 줄의 실측: 라벨 글자 · 칸 중심과 점 x 의 차 · 노드 자리. */
const probe = (page) => page.evaluate(() => {
  const sec = document.querySelector('.report-view__forecast-chart');
  const svg = sec.querySelector('svg');
  const sr = svg.getBoundingClientRect();
  const spans = [...sec.querySelectorAll('.report-view__forecast-days > span')];
  const offsets = spans.map((s, i) => {
    const r = s.getBoundingClientRect();
    return Math.abs((r.left + r.width / 2) - (sr.left + sr.width * ((12 + 36 * i) / 240)));
  });
  const dot = svg.querySelector('circle');
  /* 글자 상자(칸 상자가 아니라) — 칸을 넘친 폭 · 이웃 글자와의 가장 좁은 틈 · 칸별 줄 수. */
  const ink = spans.map((s) => {
    const range = document.createRange();
    range.selectNodeContents(s);
    const rects = [...range.getClientRects()];
    return {
      left: Math.min(...rects.map((r) => r.left)),
      right: Math.max(...rects.map((r) => r.right)),
      lines: new Set(rects.map((r) => Math.round(r.top))).size,
      cell: s.getBoundingClientRect().width,
    };
  });
  return {
    spill: ink.length ? Math.max(...ink.map((x) => x.right - x.left - x.cell)) : 0,
    minGap: ink.length ? Math.min(...ink.slice(1).map((x, i) => x.left - ink[i].right)) : 0,
    lines: ink.map((x) => x.lines),
    labels: spans.map((s) => s.textContent),
    today: spans.map((s) => s.hasAttribute('data-today')),
    maxOffset: offsets.length ? Math.max(...offsets) : 0,
    dotX: dot ? dot.getAttribute('cx') : null,
  };
});

async function walk(lang, width = 390) {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width, height: 844 }, timezoneId: 'Asia/Seoul' });
    await ctx.addInitScript((seed) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.clear();
      for (const k of Object.keys(seed)) localStorage.setItem(k, seed[k]);
    }, { ...SEED, 'lumi:lang': lang });
    await ctx.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
    const page = await ctx.newPage();
    // KST 00:30 = UTC 로는 전날 — 로컬 날짜로 읽는지 본다.
    await page.clock.setFixedTime(new Date('2026-11-25T00:30:00+09:00'));
    const chart = () => page.locator('.report-view__forecast-chart svg').first().waitFor({ state: 'attached', timeout: 20000 });

    await page.goto(`${base}/public/index.html#/people/p2`);
    await page.locator('[data-act="report"]').first().click({ timeout: 20000 });
    await chart();
    await page.waitForFunction(() => !!localStorage.getItem('lumi:reports'));
    const first = await probe(page);

    // 자정 넘김 — 저장 리포트 재열람.
    await page.clock.setFixedTime(new Date('2026-11-26T00:05:00+09:00'));
    await page.goto(`${base}/public/index.html#/report`);
    await page.reload();
    await chart();
    const nextDay = await probe(page);

    // 같은 날 재열람.
    await page.clock.setFixedTime(new Date('2026-11-25T23:50:00+09:00'));
    await page.reload();
    await chart();
    const sameDay = await probe(page);

    // 기준일 없는 옛 기록.
    await page.evaluate(() => {
      const list = JSON.parse(localStorage.getItem('lumi:reports'));
      delete list[0].when;
      localStorage.setItem('lumi:reports', JSON.stringify(list));
    });
    await page.reload();
    await chart();
    const noWhen = await probe(page);
    return { first, nextDay, sameDay, noWhen };
  } finally {
    await browser.close();
    server.close();
  }
}

for (const [lang, d, todayWord] of [['ko', KO, KO.today.title], ['vi', VI, VI.today.title]]) {
  for (const width of [320, 390]) test(`실렌더 ${lang} ${width}px: 첫 열람 · 자정 넘김 · 같은 날 · 기준일 없음 · 글자 겹침 0`, { skip: SKIP, timeout: 120000 }, async () => {
    const r = await walk(lang, width);
    for (const view of [r.first, r.nextDay, r.sameDay]) {
      assert.ok(view.spill <= 0.5, `글자가 칸을 ${view.spill}px 넘친다`);
      assert.ok(view.minGap >= 4, `이웃 글자 틈 ${view.minGap}px`);
    }
    // ko 는 모두 한 줄 · vi 는 두 낱말인 「오늘」만 두 줄.
    assert.deepEqual(r.first.lines, lang === 'ko' ? [1, 1, 1, 1, 1, 1, 1] : [2, 1, 1, 1, 1, 1, 1]);
    const week = [3, 4, 5, 6, 0, 1, 2].map((i) => d.birth.weekday[i]);
    const withToday = [todayWord, ...week.slice(1)];
    assert.deepEqual(r.first.labels, withToday);
    assert.deepEqual(r.first.today, [true, false, false, false, false, false, false]);
    assert.equal(r.first.dotX, '12');
    assert.ok(r.first.maxOffset <= 1.5, `칸-점 어긋남 ${r.first.maxOffset}px`);
    assert.deepEqual(r.nextDay.labels, week);
    assert.equal(r.nextDay.today.some(Boolean), false);
    assert.equal(r.nextDay.dotX, null);
    assert.deepEqual(r.sameDay.labels, withToday);
    assert.deepEqual(r.noWhen.labels, []);
    assert.equal(r.noWhen.dotX, null);
  });
}
