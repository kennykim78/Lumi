#!/usr/bin/env node
/**
 * 0326 §5-B → 0323 §6-A 1 — **생일 없는 첫 사용자의 착지**(실브라우저 · 울릴 것 먼저).
 *
 * ★무엇을 재나(관측 대상을 먼저 적는다):
 *   생일이 저장돼 있지 않은 사람이 `#/today`(무상황) · `#/today?s=bored` 에서 v1 생일 폼에 생일을 넣고
 *   「오늘의 나 보기」를 누른 **뒤에 서는 화면**이 무엇인가 + 같은 주소로 다시 왔을 때 서는 화면과 같은가.
 *   D1 `#/today`        제출 뒤 = v2 오늘 면(`.v2-step--1` ≥ 1) · 생일 저장됨 · 다시 방문 = v2 · **제출 뒤 글자 == 다시 방문 글자**
 *   D2 `#/today?s=bored` 같은 네 단언
 *   D3 `#/today?s=work`  (대조군) 제출 뒤 = v1(`.v2-step--1` 0 · 결과 앵커 `data-anchor="hero"` ≥ 1) — 회사 3b 는 그대로
 *   D4 `#/today?s=date`  (대조군) 제출 뒤 = v1 — 그 밖 `?s=` 는 그대로(북마크 동결 · 불변 #3)
 *   ★양성 대조(각 판): 제출 전에 생일 폼(`.birth-picker`)과 제출 버튼이 **섰다** — 안 섰으면 제출이 공허 → INVALID.
 *   HEAD(a743148) = D1·D2 빨강(제출 뒤 v1 결과 · 다시 방문만 v2) · D3·D4 초록.
 *
 * ⛔안 보는 것: 색·레이아웃(글자·DOM 표식만) · vi(ko 고정) · GA4 발화(v2 는 0 이 정본 — 14장) · 생시 입력 갈래 ·
 *   v2 걸음 ②~④(착지 걸음 ① 만).
 * ★원자료 = `<out>/<판>.{submit,revisit}.txt`(document.body.innerText 전문) + `<out>/summary.json` · stdout 은 요약이다.
 * ★상태 고정(목록 · 개수를 찍는다): 날짜(page.clock 2026-01-02T09:00) · locale ko-KR · 뷰포트 430×932 ·
 *   `lumi:anonId` · `lumi:ageConfirmed` · `lumi:selfBirth` **없음** · 저장소 비움(새 컨텍스트) · 목 API 같은 출처 = **8**.
 *   미고정으로 아는 것: 서버 포트(listen 0 · 화면 글자에 안 나온다).
 *
 * 사용: node tools/measure/0326-today-landing.mjs [--out=_workspace/0326/a1/landing]
 *   LUMI_ROOT=<다른 트리> 로 다른 판(되돌린 판 · HEAD 워크트리)을 같은 자로 잰다(0321 capture 선례).
 * 종료 코드: FAIL 이 하나라도 있으면 1 · INVALID 2.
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
const OUT = arg('out', join(HERE, '_workspace', '0326', 'a1', 'landing'));
const { handleMockApi } = await import(pathToFileURL(join(ROOT, 'tools/mock-api.mjs')).href);

const KO = JSON.parse(readFileSync(join(ROOT, 'i18n', 'ko.json'), 'utf8'));
const REVEAL = KO.today && KO.today.reveal;
if (!REVEAL) throw new Error('INVALID: i18n today.reveal 없음');

const BIRTH = '1990-05-17';
const SEED = { 'lumi:anonId': 'anon_fixed_0326', 'lumi:ageConfirmed': '1' };
const FIXED = 8;

/** [판, 주소, 제출 뒤 v2 여야 하나] */
const CASES = [
  ['D1', '#/today', true],
  ['D2', '#/today?s=bored', true],
  ['D3', '#/today?s=work', false],
  ['D4', '#/today?s=date', false],
];

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
};

function serve() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    if (url.pathname.startsWith('/api/')) {
      const handled = await handleMockApi(req, res, url).catch(() => { res.writeHead(500).end(); return true; });
      if (handled) return;
    }
    if (url.pathname === '/config.js' || url.pathname === '/public/config.js') {
      res.writeHead(200, { 'content-type': MIME['.js'] }).end('window.LUMI_CONFIG = { apiBase: "", gaId: "" };\n');
      return;
    }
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

async function settle(page) {
  await page.waitForLoadState('networkidle').catch(() => {});
  let prev = null;
  for (let i = 0; i < 40; i += 1) {
    await page.waitForTimeout(250);
    const cur = await page.evaluate(() => document.body.innerText);
    if (cur === prev && cur.length > 0) return cur;
    prev = cur;
  }
  throw new Error('글자가 10초 안에 멈추지 않았다');
}

async function marker(page) {
  return page.evaluate(() => {
    const app = document.getElementById('app');
    const q = (s) => app.querySelectorAll(s).length;
    return {
      hash: location.hash,
      v2Step1: q('.v2-step--1'),
      anchorHero: q('[data-anchor="hero"]'),
      birthPicker: q('.birth-picker'),
      stored: localStorage.getItem('lumi:selfBirth'),
    };
  });
}

async function runCase(browser, base, [name, addr, wantV2]) {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, locale: 'ko-KR' });
  await ctx.addInitScript((seed) => {
    if (sessionStorage.getItem('__0326_seeded')) return;
    sessionStorage.setItem('__0326_seeded', '1');
    localStorage.clear();
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
  }, SEED);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  await page.clock.setFixedTime(new Date('2026-01-02T09:00:00'));
  await page.goto(`${base}/public/index.html${addr}`, { waitUntil: 'domcontentloaded' });
  await settle(page);
  const pre = await marker(page);
  const inp = page.locator('#app input[inputmode="numeric"]').first();
  const btn = page.locator('#app button').filter({ hasText: REVEAL }).first();
  const invalid = [];
  if (pre.birthPicker === 0) invalid.push('제출 전 생일 폼 없음');
  if (await inp.count() === 0) invalid.push('생일 입력칸 없음');
  if (await btn.count() === 0) invalid.push('제출 버튼 없음');
  if (pre.stored) invalid.push('제출 전 생일이 이미 있다');
  let submitText = '';
  let revisitText = '';
  let post = null;
  let again = null;
  if (invalid.length === 0) {
    await inp.click();
    await inp.type(BIRTH.replace(/-/g, ''), { delay: 10 });
    await btn.click();
    submitText = await settle(page);
    post = await marker(page);
    await page.goto(`${base}/public/index.html${addr}`, { waitUntil: 'domcontentloaded' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    revisitText = await settle(page);
    again = await marker(page);
  }
  await writeFile(join(OUT, `${name}.submit.txt`), submitText);
  await writeFile(join(OUT, `${name}.revisit.txt`), revisitText);
  await ctx.close();

  const checks = [];
  if (invalid.length === 0) {
    const isV2 = post.v2Step1 > 0;
    checks.push([`제출 뒤 ${wantV2 ? 'v2' : 'v1'}`, wantV2 ? isV2 : !isV2 && post.anchorHero > 0]);
    checks.push(['생일 저장됨', post.stored === BIRTH]);
    if (wantV2) {
      checks.push(['다시 방문 v2', again.v2Step1 > 0]);
      checks.push(['제출 뒤 글자 == 다시 방문 글자', submitText === revisitText]);
    }
  }
  checks.push(['pageerror 0', errors.length === 0]);
  return { name, addr, wantV2, pre, post, again, invalid, errors, checks };
}

await mkdir(OUT, { recursive: true });
const { server, base } = await serve();
const browser = await chromium.launch();
const results = [];
try {
  for (const c of CASES) results.push(await runCase(browser, base, c));
} finally {
  await browser.close();
  server.close();
}
await writeFile(join(OUT, 'summary.json'), JSON.stringify({ root: ROOT, fixed: FIXED, results }, null, 2));

let fail = 0;
let inv = 0;
console.log(`0326 today-landing · root ${ROOT} · 고정 상태 ${FIXED} · 판 ${results.length}`);
for (const r of results) {
  if (r.invalid.length) { inv += 1; console.log(`${r.name} ${r.addr} INVALID ${r.invalid.join(' · ')}`); continue; }
  for (const [label, ok] of r.checks) {
    if (!ok) fail += 1;
    console.log(`${r.name} ${r.addr} ${ok ? 'PASS' : 'FAIL'} ${label}`);
  }
}
const total = results.reduce((n, r) => n + r.checks.length, 0);
console.log(`합 PASS ${total - fail} / FAIL ${fail} / INVALID ${inv}`);
process.exit(inv ? 2 : fail ? 1 : 0);
