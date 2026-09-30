#!/usr/bin/env node
/**
 * 0324 §5-A 1 — **v1 리포트 핀 잠금 L1~L6**(실브라우저 · 울릴 것 먼저).
 *
 * ★무엇을 재나(관측 대상을 먼저 적는다):
 *   L1 답 있는 레코드로 `#/report` 재열람 → `generateReport`·`generatePairwise`·`forecastPointsFor`·`pickSeededLine`
 *      호출 **0**(스파이 = 서빙 때 함수 머리에 계수기를 끼운다 · 저장소 파일 편집 0).
 *   L2 엔진·팩을 흔든다(서빙 사본만: `generatePairwise` 점수 +7 · `content/ko/report.json` 모든 글자 뒤 표식)
 *      → 재열람 **보이는 글자 전문**(+ svg aria·경로) 바이트 동일. ★양성 대조: 같은 흔들기로 **첫 열람**은 달라져야 한다
 *      (안 달라지면 흔들기가 안 걸린 것 = INVALID).
 *   L3 가짜 시계 +8일 → 재열람의 눈썹 날짜·예보 7점(스파크라인 경로·aria)·주간 행동 문장 불변 + 눈썹에 저장 `when` 의 월·일.
 *   L4 답 없는 옛 레코드 두 꼴(지금 `saveReport` 꼴 · 1ef58ad 결제 꼴 `orderId`/`claimToken`) → 엔진 호출 0 ·
 *      `report.archive.notKept` 글자 · 홈 링크 · `report_reopen` 0.
 *   L5 아카이브 공유 카드 점수 = 저장 점수(`answers.report.score`) · 공유 누름 동안 `generatePairwise` 0.
 *   L6 궁합 → 리포트 첫 열람 DOM 보이는 글자 3회 동일(+ `--baseline=<dir>` 이면 그 판과 바이트 동일).
 *
 * ⛔안 보는 것: 색·레이아웃(글자·svg 속성만) · vi(ko 고정) · 옷(`t()` 라벨) 변화 · 용량 초과 경로(단위 시험 몫) ·
 *   v2 리포트(`#/v2/report`).
 * ★원자료 = `<out>/*.txt`(각 캡처 전문) + `<out>/summary.json` · stdout 은 요약이다.
 * ★상태 고정(목록 · 개수를 찍는다): 날짜(page.clock) · TZ Asia/Seoul · locale ko-KR · `lumi:anonId` ·
 *   `lumi:ageConfirmed` · `lumi:selfBirth` · `lumi:people`(상대 1) · 저장소 비움(새 컨텍스트) · 목 API 같은 출처 = **9**.
 *   미고정으로 아는 것: 서버 포트(listen 0 · 화면 글자에 안 나온다).
 *
 * 사용: node tools/measure/0324-report-pin.mjs [--out=_workspace/0324/run] [--baseline=<dir>]
 *   LUMI_ROOT=<다른 트리> 로 HEAD 워크트리를 같은 자로 잰다(0321 capture 선례).
 * 종료 코드: FAIL 이 하나라도 있으면 1 · INVALID(흔들기·스파이 미적용) 2.
 */
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { chromium } from 'playwright';

const HERE = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const ROOT = normalize(process.env.LUMI_ROOT || HERE);
const arg = (k, d) => { const m = process.argv.find((a) => a.startsWith(`--${k}=`)); return m ? m.slice(k.length + 3) : d; };
const OUT = arg('out', join(HERE, '_workspace', '0324', 'run'));
const BASELINE = arg('baseline', '');
const { handleMockApi } = await import(pathToFileURL(join(ROOT, 'tools/mock-api.mjs')).href);

const KO = JSON.parse(readFileSync(join(ROOT, 'i18n', 'ko.json'), 'utf8'));
const NOT_KEPT = KO.report && KO.report.archive ? KO.report.archive.notKept : undefined;

const T0 = '2026-09-30T09:00:00+09:00';
const T8 = '2026-10-08T09:00:00+09:00';
const SEED = {
  'lumi:anonId': 'anon_fixed_0324',
  'lumi:ageConfirmed': '1',
  'lumi:selfBirth': '1993-05-21',
  'lumi:people': JSON.stringify([{ id: 'p2', nickname: 'SY', birth: '1994-03-02', relation: 'date' }]),
};
const SPIES = ['generateReport', 'generatePairwise', 'forecastPointsFor', 'pickSeededLine'];

/* ── 서빙 사본 고치기(스파이 · 흔들기) — 걸린 횟수를 센다(안 걸리면 조용히 무작동 → INVALID) ── */
const hits = { spy: {}, mutate: {} };
const bump = (kind, k) => { hits[kind][k] = (hits[kind][k] || 0) + 1; };
const HIT_FN = 'const __pinHit = (k) => { const g = globalThis.__pin324 || (globalThis.__pin324 = {}); g[k] = (g[k] || 0) + 1; };\n';

function replaceOnce(src, from, to, label) {
  const n = src.split(from).length - 1;
  if (n !== 1) throw new Error(`INVALID 스파이 ${label}: 치환 대상 ${n}회(1 이어야 한다)`);
  bump('spy', label);
  return src.replace(from, to);
}

function rewrite(path, text, mutate) {
  if (path === '/engine/relationship.js') {
    let s = replaceOnce(text, 'export function generateReport(', 'function __pin_generateReport(', 'generateReport');
    s = replaceOnce(s, 'export function generatePairwise(', 'function __pin_generatePairwise(', 'generatePairwise');
    const shake = mutate ? 'r && typeof r.score === "number" ? { ...r, score: Math.min(100, r.score + 7) } : r' : 'r';
    if (mutate) bump('mutate', 'generatePairwise+7');
    s = HIT_FN + s
      + '\nexport function generateReport(...a) { __pinHit("generateReport"); return __pin_generateReport(...a); }'
      + `\nexport function generatePairwise(...a) { __pinHit("generatePairwise"); const r = __pin_generatePairwise(...a); return ${shake}; }\n`;
    return s;
  }
  if (path === '/web/app.js') {
    let s = replaceOnce(text, 'function pickSeededLine(pool, seed) {',
      'function pickSeededLine(pool, seed) { __pinHit("pickSeededLine");', 'pickSeededLine');
    const m = s.match(/function forecastPointsFor\([^)]*\) \{/g) || [];
    if (m.length !== 1) throw new Error(`INVALID 스파이 forecastPointsFor: ${m.length}회`);
    bump('spy', 'forecastPointsFor');
    s = s.replace(m[0], `${m[0]} __pinHit("forecastPointsFor");`);
    return HIT_FN + s;
  }
  if (path === '/web/capture.js') {
    return replaceOnce(text, 'export function renderShareCard(canvas, data = {}) {',
      'export function renderShareCard(canvas, data = {}) { (globalThis.__pin324share || (globalThis.__pin324share = [])).push(JSON.parse(JSON.stringify(data)));',
      'renderShareCard');
  }
  if (mutate && path === '/content/ko/report.json') {
    const j = JSON.parse(text);
    let n = 0;
    const walk = (v) => {
      if (typeof v === 'string') { n += 1; return `${v} ◇`; }
      if (Array.isArray(v)) return v.map(walk);
      if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = k.startsWith('_') ? v[k] : walk(v[k]); return o; }
      return v;
    };
    const out = walk(j);
    if (n === 0) throw new Error('INVALID 흔들기 report.json: 글자 0');
    bump('mutate', 'report.json');
    return JSON.stringify(out);
  }
  return text;
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
};
const state = { mutate: false };
function serve() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    if (url.pathname.startsWith('/api/')) {
      const handled = await handleMockApi(req, res, url).catch(() => { res.writeHead(500).end(); return true; });
      if (handled) return;
    }
    if (url.pathname === '/config.js' || url.pathname === '/public/config.js') {
      res.writeHead(200, { 'content-type': MIME['.js'], 'cache-control': 'no-store' }).end('window.LUMI_CONFIG = { apiBase: "", gaId: "" };\n');
      return;
    }
    const file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    try {
      const ext = extname(file);
      let body = await readFile(file);
      if (ext === '.js' || ext === '.json') body = rewrite(url.pathname, body.toString('utf8'), state.mutate);
      res.writeHead(200, { 'content-type': MIME[ext] || 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
    } catch (e) {
      if (String(e.message).startsWith('INVALID')) { console.error(e.message); process.exitCode = 2; }
      res.writeHead(404).end('not found');
    }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` }));
  });
}

/* ── 브라우저 ── */
async function openPage(browser, { time, reports }) {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
  await ctx.addInitScript(({ seed, reports: recs }) => {
    if (sessionStorage.getItem('__0324_seeded')) return;
    sessionStorage.setItem('__0324_seeded', '1');
    localStorage.clear();
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    if (recs) localStorage.setItem('lumi:reports', recs);
  }, { seed: SEED, reports: reports || null });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  await page.clock.setFixedTime(new Date(time));
  return { ctx, page, errors };
}

async function settle(page, sel = '#app') {
  await page.waitForLoadState('networkidle').catch(() => {});
  let prev = null;
  for (let i = 0; i < 40; i += 1) {
    await page.waitForTimeout(250);
    const cur = await page.evaluate((s) => { const n = document.querySelector(s); return n ? n.innerText : ''; }, sel);
    if (cur === prev && cur.length > 0) return cur;
    prev = cur;
  }
  throw new Error(`글자가 10초 안에 멈추지 않았다(${sel})`);
}

/** 보이는 글자 전문 + svg(aria·경로·글자) — 「본문」 비교의 원자료. */
const snapshot = (page, sel) => page.evaluate((s) => {
  const root = document.querySelector(s);
  if (!root) return `(없음 ${s})`;
  const svgs = [...root.querySelectorAll('svg')].map((g, i) => `svg#${i} aria=${g.getAttribute('aria-label') || ''} `
    + `d=${[...g.querySelectorAll('path')].map((p) => p.getAttribute('d')).join(';')} `
    + `text=${[...g.querySelectorAll('text')].map((x) => x.textContent).join(',')}`);
  return `${root.innerText}\n--- svg ${svgs.length}\n${svgs.join('\n')}`;
}, sel);

const counters = (page) => page.evaluate(() => ({ ...(globalThis.__pin324 || {}) }));
const pick = (c) => Object.fromEntries(SPIES.map((k) => [k, c[k] || 0]));
const sumOf = (c) => SPIES.reduce((a, k) => a + (c[k] || 0), 0);

/** 궁합(소개팅) → 결과 → 「자세한 리포트 보기」 → 첫 열람 본문. */
async function firstOpen(browser, time) {
  const { ctx, page, errors } = await openPage(browser, { time });
  await page.goto(`${BASE}/public/index.html#/couple?s=date&p=p2`, { waitUntil: 'domcontentloaded' });
  await settle(page);
  await page.fill('#app input[type=text]', '19940302');
  await page.waitForTimeout(300);
  await page.click('#app [data-act="submit"]');
  await settle(page);
  await page.click('#app [data-act="report"]');
  await settle(page, '.report-view');
  const text = await snapshot(page, '.report-view');
  const reports = await page.evaluate(() => localStorage.getItem('lumi:reports'));
  await ctx.close();
  return { text, reports, errors };
}

/** `#/report` 재열람(레코드 주입) — 글자 · 계수 · gtag · 눈썹. */
async function reopen(browser, time, reports, { share = false } = {}) {
  const { ctx, page, errors } = await openPage(browser, { time, reports });
  await page.goto(`${BASE}/public/index.html#/report`, { waitUntil: 'domcontentloaded' });
  await settle(page);
  const text = await snapshot(page, '#app');
  const calls = pick(await counters(page));
  const gt = await page.evaluate(() => (window.dataLayer || []).map((a) => Array.from(a)).filter((a) => a[0] === 'event').map((a) => a[1]));
  const eyebrow = await page.evaluate(() => { const n = document.querySelector('.report-tldr__eyebrow, [class*="eyebrow"]'); return n ? n.textContent.trim() : ''; });
  const homeLink = await page.evaluate(() => { const a = document.querySelector('#app a[href="#/"]'); return !!(a && a.offsetParent); });
  let shareRes = null;
  if (share) {
    const before = pick(await counters(page));
    const btn = page.locator('#app [data-act="share"]');
    if (await btn.count()) {
      await btn.first().click();
      await page.waitForTimeout(800);
    }
    const after = pick(await counters(page));
    const cards = await page.evaluate(() => globalThis.__pin324share || []);
    shareRes = { before, after, cards, pressed: (await btn.count()) > 0 };
  }
  await ctx.close();
  return { text, calls, gt, eyebrow, homeLink, errors, share: shareRes };
}

/* ── 판정 ── */
const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${id}${detail ? ` — ${detail}` : ''}`);
};
const answerScore = (recJson) => {
  try { const r = JSON.parse(recJson)[0]; return r && r.answers && r.answers.report ? r.answers.report.score : undefined; } catch { return undefined; }
};
const recWhen = (recJson) => { try { return JSON.parse(recJson)[0].when; } catch { return undefined; } };

await mkdir(OUT, { recursive: true });
const { server, base } = await serve();
const BASE = base;
const browser = await chromium.launch();
const files = {};
const put = async (name, s) => { files[name] = s; await writeFile(join(OUT, name), s); };
try {
  console.log(`0324 report pin · ROOT ${ROOT} · 고정 상태 9 · 시계 ${T0}`);

  // ── L6 첫 열람 3회 ──────────────────────────────────────────
  const firsts = [];
  for (let i = 1; i <= 3; i += 1) {
    const f = await firstOpen(browser, T0);
    await put(`L6-first-r${i}.txt`, f.text);
    firsts.push(f);
  }
  const f1 = firsts[0];
  check('L6 첫 열람 3회 동일', firsts.every((f) => f.text === f1.text), `${f1.text.length}자`);
  if (BASELINE) {
    let base0 = null;
    try { base0 = readFileSync(join(BASELINE, 'L6-first-r1.txt'), 'utf8'); } catch { /* 없음 */ }
    check('L6 첫 열람 before == after', base0 !== null && firsts.every((f) => f.text === base0),
      base0 === null ? `기준 판 없음(${BASELINE})` : `before ${base0.length}자`);
  }
  await put('record.json', f1.reports || 'null');
  const recBytes = Buffer.byteLength(f1.reports || '', 'utf8');
  const recChars = (f1.reports || '').length;
  console.log(`레코드 1건: ${recBytes} B(UTF-8) · ${recChars} 자(UTF-16 저장 ≈ ${recChars * 2} B)`);

  // ── L1 재열람 호출 0 ─────────────────────────────────────────
  const r0 = await reopen(browser, T0, f1.reports, { share: true });
  await put('L1-reopen-T0.txt', r0.text);
  check('L1 재열람 엔진·픽 호출 0', sumOf(r0.calls) === 0, JSON.stringify(r0.calls));
  check('L1 재열람 report_reopen 1', r0.gt.filter((e) => e === 'report_reopen').length === 1, r0.gt.join(','));

  // ── L5 공유 카드 = 저장 점수 · generatePairwise 0 ─────────────
  const stored = answerScore(f1.reports);
  const card = r0.share && r0.share.cards[0];
  check('L5 공유 누름 동안 generatePairwise 0', !!(r0.share && r0.share.pressed)
    && r0.share.after.generatePairwise - r0.share.before.generatePairwise === 0,
  r0.share ? `before ${r0.share.before.generatePairwise} → after ${r0.share.after.generatePairwise}` : '공유 없음');
  check('L5 공유 카드 점수 = 저장 점수', !!card && stored !== undefined && card.score === stored,
    `card ${card ? card.score : '(없음)'} · stored ${stored}`);

  // ── L3 가짜 시계 +8일 ────────────────────────────────────────
  const r8 = await reopen(browser, T8, f1.reports);
  await put('L3-reopen-T8.txt', r8.text);
  check('L3 +8일 재열람 글자·예보 7점·주간 행동 불변', r8.text === r0.text,
    r8.text === r0.text ? '' : `T0 ${r0.text.length}자 · T8 ${r8.text.length}자`);
  const when = recWhen(f1.reports);
  const md = when ? `${Number(when.slice(5, 7))}월 ${Number(when.slice(8, 10))}일` : null;
  check('L3 눈썹에 저장 when 의 월·일', !!md && r0.eyebrow.includes(md) && r8.eyebrow.includes(md),
    `when ${when} · 눈썹 「${r0.eyebrow}」`);

  // ── L2 흔들기(서빙 사본) ─────────────────────────────────────
  state.mutate = true;
  const fm = await firstOpen(browser, T0);
  const rm = await reopen(browser, T0, f1.reports);
  state.mutate = false;
  await put('L2-first-mutated.txt', fm.text);
  await put('L2-reopen-mutated.txt', rm.text);
  const live = fm.text !== f1.text && (hits.mutate['generatePairwise+7'] || 0) > 0 && (hits.mutate['report.json'] || 0) > 0;
  console.log(`L2 흔들기 적용: ${JSON.stringify(hits.mutate)} · 첫 열람 달라짐 ${fm.text !== f1.text}`);
  if (!live) { console.log('INVALID  L2 양성 대조 — 흔들기가 첫 열람을 안 바꿨다(무작동)'); process.exitCode = 2; }
  check('L2 흔들어도 재열람 보이는 글자 바이트 동일', live && rm.text === r0.text,
    `재열람 동일 ${rm.text === r0.text}`);

  // ── L4 옛 레코드 두 꼴 ───────────────────────────────────────
  const pairRec = JSON.parse(f1.reports)[0].pair;
  const OLD = {
    'now-shape': { pairKey: 'old0324a', orderId: null, claimToken: null, pair: pairRec, meta: { engineVersion: '1.0.0', packVersions: { report: 9 } }, ts: Date.parse(T0) },
    '1ef58ad-paid': { pairKey: 'old0324b', orderId: 'ord_0324', claimToken: 'tok_0324', pair: pairRec, meta: { engineVersion: '1.0.0', packVersions: { report: 5 } }, ts: Date.parse(T0) },
  };
  for (const [name, rec] of Object.entries(OLD)) {
    const r = await reopen(browser, T0, JSON.stringify([rec]));
    await put(`L4-${name}.txt`, r.text);
    check(`L4 ${name} 엔진 호출 0`, sumOf(r.calls) === 0, JSON.stringify(r.calls));
    check(`L4 ${name} 새 글자 notKept`, typeof NOT_KEPT === 'string' && r.text.includes(NOT_KEPT),
      NOT_KEPT ? '' : 'i18n 키 없음');
    check(`L4 ${name} 홈 링크(막다른 길 0)`, r.homeLink);
    check(`L4 ${name} report_reopen 0`, !r.gt.includes('report_reopen'), r.gt.join(','));
  }

  const errs = [...firsts.flatMap((f) => f.errors), ...r0.errors, ...r8.errors, ...fm.errors, ...rm.errors];
  check('pageerror 0', errs.length === 0, errs.slice(0, 3).join(' | '));
} finally {
  await browser.close();
  server.close();
}
const fail = results.filter((r) => !r.ok);
const summary = { root: ROOT, hitsSpy: hits.spy, hitsMutate: hits.mutate, pass: results.length - fail.length, fail: fail.length, results };
await writeFile(join(OUT, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`);
console.log(`\n${results.length - fail.length} PASS · ${fail.length} FAIL · 스파이 적용 ${JSON.stringify(hits.spy)}`);
if (fail.length && !process.exitCode) process.exitCode = 1;
