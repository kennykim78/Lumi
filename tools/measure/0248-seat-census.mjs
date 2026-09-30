#!/usr/bin/env node
/**
 * 0248 조건 3 — ★★**첫 통을 다시 고를 분모: 덩어리마다 「그릴 자리」가 v1 제품 화면에 서 있나**(⛔고르지 않는다 · 재기만).
 *
 * ★**렌더 경로를 돌린다**(⛔`grep` 아님 · `0247` 이 한 그대로) — 실제 제품(`public/index.html`)을 Playwright 로 열고,
 *   후보 덩어리의 옛 팩 요청을 **가로채** 한글 셀만 **파일마다 다른 표지 글자**로 바꿔 넘긴 뒤,
 *   **렌더된 DOM 글자**에서 표지를 찾는다. ⇒ 표지가 보이면 그 파일의 셀이 **지금 v1 화면에 서 있다**(= 갈아 끼울 자리가 있다).
 *   ⛔디스크의 팩은 **한 바이트도 안 바꾼다**(가로채기만) · 시드 프로필·저장된 사람은 `tools/parity-capture.mjs` 와 같다.
 *
 * ── 판정 셋(발주 3-a) ─────────────────────────────────────────────────
 *   · **서 있다** — 덩어리의 파일 중 하나라도 표지가 **렌더에 보였다**.
 *   · **없다** — **실행으로 증명**된 것만: 제품 로더가 그 파일의 셀을 **아무 소비자에게도 안 넘긴다**(`0246-first-bucket` 의 실행 대조).
 *   · **못 잼** — 훑은 경로에서 표지가 **안 보였고** 「없다」의 증명도 없다 — ★**그 사실이 다음 분모다**(3-d). 왜인지 같이 적는다.
 *
 * ── ★단위(상수 ④) ─────────────────────────────────────────────────────
 *   · **덩어리** = `0244-bucket-census.clusters()` 에서 셀 > 0 · 전부 NOT BUILD 아님(수입 · 사본 0).
 *   · **경로** = 제품 해시 라우트 한 개(+ 결과 열기 클릭).
 *   · **보였다** = 그 경로를 연 뒤 `document.body.innerText` 에 표지가 **한 번 이상**.
 *
 * ⚠️**못 보는 것**: 훑은 경로 **밖**의 화면(모임 보드 — 방이 있어야 선다 · 유료였던 리포트 · 공유 카드) ·
 *   조건부 섹션(접힘 · 스크롤 밖은 `innerText` 에 들 수 있다 — 「보였다」는 **DOM 에 글자로 있다**까지다) · `vi`.
 * ★원자료: `_workspace/0248/seat-census.json`(경로별 가져간 파일·보인 파일). **N 회(기본 3) 원자료가 같아야** 인용한다.
 *
 * 실행: node tools/measure/0248-seat-census.mjs [--runs=3]
 */
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { fixedContextOptions, fixClock } from '../harness-clock.mjs';
import { clusters } from './0244-bucket-census.mjs';
import { engineProbe, loaderProbe } from './0246-first-bucket.mjs';
import { isMain } from '../_is-main.mjs';
/* ★`0323` §3 1 (나) — 8b·1d 는 v1 아트보드 자리 판정이다. `#/today` 가 v2 오늘 면이면 **던진다**. */
import { expectShell } from '../_today-shell-guard.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const PORT = 4248;
const HANGUL = /[가-힣]/;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };

/** 「그 사람」 결과 버튼의 이름표 — ⛔손으로 안 적는다: `i18n/ko.json` 의 `curious.reveal` 을 읽는다(없으면 던진다). */
export const REVEAL_CURIOUS = (() => {
  const ko = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
  const v = 'curious.reveal'.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), ko) ?? ko['curious.reveal'];
  if (typeof v !== 'string' || !v) throw new Error('0248-seat-census: i18n `curious.reveal` 을 못 읽었다');
  return v;
})();

/** 시드 — `tools/parity-capture.mjs` 의 `SEED` 와 같은 값(그 자는 모듈 맨 위에서 돌아 수입할 수 없다 · 다시 적었다). */
/* ★저장된 사람은 **배열 상수로** 둔다 — 첫 판이 `SEED['lumi:people']` 로 색인했고 `silent-read`(S6)가 물었다
 *   (없는 키면 조용히 `undefined`). ⇒ 색인을 없앴다: 결과 열기는 `PEOPLE.find` 를 쓴다. */
export const PEOPLE = Object.freeze([
  Object.freeze({ id: 'p1', nickname: '지훈', birth: '1995-08-15', relation: 'friend' }),
  Object.freeze({ id: 'p2', nickname: '서연', birth: '1994-03-02', relation: 'date' }),
  Object.freeze({ id: 'p3', nickname: '팀장님', birth: '1980-11-20', relation: 'work' }),
  Object.freeze({ id: 'p4', nickname: '민지', birth: '1996-06-06', relation: 'friend' }),
]);
export const SEED = Object.freeze({
  'lumi:anonId': 'anon_fixed_harness',
  'lumi:selfBirth': '1993-05-21',
  'lumi:selfName': '민수',
  'lumi:selfGender': 'male',
  'lumi:selfBirthHour': '9',
  'lumi:ageConfirmed': '1',
  'lumi:people': JSON.stringify(PEOPLE),
});

/** 경로 — `parity-capture` 의 `IMPL_ROUTES` 와 같다(결과 열기 포함). */
export const ROUTES = Object.freeze([
  ['2a', '#/'], ['8b', '#/today'], ['1d', '#/today', { reveal: true }], ['8e', '#/today?s=work'],
  ['3b', '#/today?s=work', { reveal: true }], ['8c', '#/couple?s=bond'], ['8d', '#/couple?s=date'],
  ['3a', '#/couple?s=bond&p=p1', { reveal: true }], ['3c', '#/couple?s=date&p=p2', { reveal: true }],
  ['6f', '#/curious?p=p1', { reveal: true }], ['4c', '#/people'], ['4d', '#/people/p1'], ['4e', '#/settings'], ['8a', '#/party'],
]);

/** ★덩어리 — `0244-bucket-census` 수입. */
export function candidates() {
  return clusters().list.filter((c) => c.cells > 0 && !c.allNotBuild);
}

/** 파일마다 표지 — `ZQ<번호>Q`(한 표지가 다른 표지의 부분 문자열이 되지 않게 끝을 닫는다). */
export const markOf = (i) => `ZQ${i}Q`;

/** 한글이 든 리프만 표지로(⛔슬러그·키는 그대로 — 엔진이 그것으로 고른다). */
export function sentinelizeHangul(node, mark) {
  if (typeof node === 'string') return HANGUL.test(node) ? mark : node;
  if (Array.isArray(node)) return node.map((v) => sentinelizeHangul(v, mark));
  if (node && typeof node === 'object') return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, sentinelizeHangul(v, mark)]));
  return node;
}

/**
 * ★**키 단위 표지**(`0250`) — 한글 셀마다 `pick(path)` 이 고른 표지로 바꾼다. `null` 이면 **글자 그대로** 둔다.
 * ⛔슬러그·키·수는 그대로(엔진이 그것으로 고른다).
 */
export function pickHangul(node, pick, path = []) {
  if (typeof node === 'string') {
    if (!HANGUL.test(node)) return node;
    const mark = pick(path);
    return mark === null || mark === undefined ? node : mark;
  }
  if (Array.isArray(node)) return node.map((v, i) => pickHangul(v, pick, [...path, i]));
  if (node && typeof node === 'object') return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, pickHangul(v, pick, [...path, k])]));
  return node;
}

function startServer() {
  const server = createServer(async (req, res) => {
    try {
      const url = decodeURIComponent((req.url || '/').split('?')[0]);
      const abs = normalize(join(ROOT, url === '/' ? '/public/index.html' : url));
      if (!abs.startsWith(ROOT)) return void res.writeHead(403).end('forbidden');
      const buf = await readFile(abs);
      res.writeHead(200, { 'Content-Type': MIME[abs.slice(abs.lastIndexOf('.')).toLowerCase()] || 'application/octet-stream' });
      res.end(buf);
    } catch { res.writeHead(404).end('not found'); }
  });
  return new Promise((r) => server.listen(PORT, '127.0.0.1', () => r(server)));
}

/** 한 번 돈다 — 경로마다 가져간 파일 · 보인 파일. */
/**
 * 한 번 돈다 — 경로마다 가져간 파일 · 보인 파일.
 * ★`0250` 이 **키 단위 표지**를 쓰려고 연 자리 — ⛔기본값이면 **지금까지와 바이트 같은 동작**이다:
 * @param {string[]} files 가로챌 파일
 * @param {{routes?:Array, pick?:(file:string, path:Array)=>string|null, marks?:string[]}} [o]
 *   `pick` 이 셀마다 표지를 고른다(`null` 이면 **글자 그대로**) · `marks` 는 렌더에서 **찾을** 표지 목록(`marksSeen` 으로 돌려준다).
 */
export async function runOnce(files, { routes = ROUTES, pick = null, marks = [] } = {}) {
  const idx = new Map(files.map((f, i) => [f, i]));
  const server = await startServer();
  const browser = await chromium.launch();
  const rows = [];
  const markBody = (name, body) => (pick ? pickHangul(body, (path) => pick(name, path)) : sentinelizeHangul(body, markOf(idx.get(name))));
  try {
    for (const [id, hash, opt = {}] of routes) {
      const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
      await fixClock(ctx);
      await ctx.addInitScript((seed) => { try { for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); } catch {} }, SEED);
      const fetched = new Set();
      await ctx.route('**/content/ko/*.json', async (route) => {
        const name = route.request().url().split('/').pop().split('?')[0].replace('.json', '');
        if (!idx.has(name)) return route.continue();
        fetched.add(name);
        const body = JSON.parse(readFileSync(join(ROOT, 'content/ko', `${name}.json`), 'utf8'));
        return route.fulfill({ status: 200, contentType: 'application/json; charset=utf-8', body: JSON.stringify(markBody(name, body)) });
      });
      const page = await ctx.newPage();
      await page.goto(`http://127.0.0.1:${PORT}/public/index.html${hash}`, { waitUntil: 'networkidle', timeout: 30000 });
      await page.waitForSelector('h1, h2, .result-view, .mood-header, .screen', { timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(600);
      if (hash.startsWith('#/today')) await expectShell(page, 'v1', `0248-seat-census ${id} ${hash}`);
      let clicked = null;
      if (opt.reveal) {
        /* ★★첫 판은 `parity-capture` 의 **옛 이름표**(「오늘의 흐름 보기」…)로 눌렀다 — L7 교정 뒤라 **하나도 안 맞았고**
         *   `btn--primary 마지막` 폴백으로 떨어져 1d·3b·3c 에서 **결과를 못 열었다**(가져간 팩 0).
         *   ⇒ ⛔이름표를 손으로 적지 않는다: 진입 화면의 **`[data-act="submit"]`** 을 먼저 누르고, 없으면
         *   i18n 의 **`curious.reveal`** 값으로 찾는다. 열렸는지는 **`.result-view` 가 보이나**로 적는다. */
        /* ★★둘째 판도 1d·3c 를 못 열었다 — 원인 둘을 코드에서 읽었다:
         *   ① 소개팅 진입은 `p=` 로 **상대 생일 칸을 안 채운다**(`dating-entry.js` `readPartnerBirth` 가 빈 값) ⇒ 비어 있으면
         *      `p=` 사람의 생일을 **시드에서 읽어** 넣는다(⛔지어내지 않는다 · 시드에 없으면 안 넣는다).
         *   ② 오늘 진입의 제출은 결과가 아니라 **컨텍스트 스테이지**를 연다(`showContextStage` · 컴프 13e) ⇒ 스테이지가 뜨면 `skip` 을 누른다. */
        const pid = (/[?&]p=([^&]+)/.exec(hash) || [])[1];
        const person = pid ? PEOPLE.find((x) => x.id === pid) || null : null;
        const partner = page.locator('#app [data-role="partnerBirth"]');
        if (person && await partner.count().catch(() => 0) && !(await partner.first().inputValue().catch(() => ''))) {
          await partner.first().fill(person.birth.replace(/-/g, '.')).catch(() => {});
        }
        const submit = page.locator('#app [data-act="submit"]');
        if (await submit.count().catch(() => 0)) {
          await submit.first().click({ timeout: 2500 }).catch(() => {}); clicked = '[data-act=submit]';
          await page.waitForTimeout(600);
          const skip = page.locator('#app [data-act="skip"]');
          if (await skip.count().catch(() => 0) && await skip.first().isVisible().catch(() => false)) {
            await skip.first().click({ timeout: 2500 }).catch(() => {}); clicked += ' → [data-act=skip]';
          }
        } else {
          const b = page.getByRole('button', { name: REVEAL_CURIOUS, exact: false });
          if (await b.count().catch(() => 0)) { await b.first().click({ timeout: 2500 }).catch(() => {}); clicked = 'curious.reveal'; }
          else clicked = '⛔누를 버튼을 못 찾았다';
        }
        await page.waitForLoadState('networkidle').catch(() => {});
        await page.waitForTimeout(1200);
      }
      const opened = opt.reveal ? await page.locator('.result-view').first().isVisible().catch(() => false) : null;
      const text = await page.evaluate(() => document.body.innerText).catch(() => '');
      const seen = files.filter((f) => text.includes(markOf(idx.get(f))));
      /* ★`marksSeen` 은 `marks` 를 줄 때만 산다(키 단위 표지 · `0250`) — 기본 호출에서는 **키 자체를 안 붙인다**(원자료 바이트가 그대로다). */
      const row = { id, hash, clicked, opened, fetched: [...fetched].sort(), seen: seen.sort(), textLength: text.length };
      if (marks.length) row.marksSeen = marks.filter((m) => text.includes(m));
      rows.push(row);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  return rows;
}

/** ★판정 — 덩어리마다 서 있다 / 없다 / 못 잼. */
export function verdicts(cands, rows, dead) {
  return cands.map((c) => {
    const seenOn = rows.filter((r) => r.seen.some((f) => c.files.includes(f))).map((r) => r.id);
    const fetchedOn = rows.filter((r) => r.fetched.some((f) => c.files.includes(f))).map((r) => r.id);
    const seenFiles = [...new Set(rows.flatMap((r) => r.seen.filter((f) => c.files.includes(f))))].sort();
    let verdict;
    let why;
    if (seenOn.length) { verdict = '서 있다'; why = `표지가 렌더에 보였다 — 파일 ${seenFiles.join(' · ')}`; }
    else if (c.files.every((f) => dead.has(f))) { verdict = '없다'; why = '실행 대조로 증명 — 제품 로더가 셀을 어떤 소비자에게도 안 넘긴다(`0246-first-bucket`)'; }
    else { verdict = '못 잼'; why = fetchedOn.length ? `가져간 경로 ${fetchedOn.join(' · ')} 에서 표지가 안 보였다(조건부 섹션·클릭 실패일 수 있다)` : '훑은 경로 14 에서 **한 번도 안 가져갔다** — 그 화면을 이 하네스가 못 연다'; }
    return { files: c.files, cells: c.cells, slots: c.slots, stepKeys: c.stepKeys, verdict, why, seenOn, fetchedOn, seenFiles };
  });
}

/** 3-b — 컴프(`live-Lumi-v2`)에 그 덩어리의 슬롯이 서는 줄. ⛔읽기만. */
export function compLines(slots) {
  const lines = readFileSync(join(ROOT, '_comp-import/live-Lumi-v2.dc.html'), 'utf8').split('\n');
  return lines.filter((l) => slots.some((s) => l.includes(s))).length;
}

if (isMain(import.meta.url)) {
  const runsArg = process.argv.find((a) => a.startsWith('--runs='));
  const runs = runsArg ? Number(runsArg.slice('--runs='.length)) : 3;
  const cands = candidates();
  const files = [...new Set(cands.flatMap((c) => c.files))].sort();
  /* ★「없다」의 증명 — `0246-first-bucket` 의 실행 대조가 **살아 있을 때만** 쓴다. */
  const e = engineProbe();
  const l = await loaderProbe();
  const dead = new Set(e.sameSentinel && e.controlMoves && l.ran && l.relationshipLength === 0 ? ['relationship'] : []);
  const raws = [];
  for (let i = 0; i < runs; i += 1) raws.push(await runOnce(files));
  const same = raws.every((r) => JSON.stringify(r) === JSON.stringify(raws[0]));
  const v = verdicts(cands, raws[0], dead);
  const standing = v.filter((x) => x.verdict === '서 있다').sort((a, b) => a.cells - b.cells);
  const out = { runs, same, files, routes: ROUTES.length, dead: [...dead], rows: raws[0], verdicts: v.map((x) => ({ ...x, compLines: x.verdict === '서 있다' ? null : compLines(x.slots) })) };
  mkdirSync(join(ROOT, '_workspace/0248'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0248/seat-census.json'), `${JSON.stringify(out, null, 2)}\n`, 'utf8');
  const say = (k, val) => console.log(`${String(k).padEnd(34)} ${val}`);
  console.log('');
  console.log('  ⛔고르지 않았다 — 쟀다. 디스크 팩 무접촉(가로채기만).');
  say('후보 덩어리 · 파일 · 경로', `${cands.length} · ${files.length} · ${ROUTES.length}`);
  say('★원자료 N회 같은가', `${same ? '같다' : '⛔다르다'}  (${runs} 회)`);
  for (const r of raws[0]) say(`  ${r.id} ${r.hash}`, `가져감 ${r.fetched.length} · 보임 ${r.seen.join(',') || '—'}${r.clicked ? ` · 클릭 ${r.clicked}` : ''}`);
  console.log('');
  for (const x of out.verdicts) say(`  ${x.files.join('+')}`, `${x.verdict} · 셀 ${x.cells} · 슬롯 ${x.slots.length} · 걸음 키 ${x.stepKeys}${x.compLines !== null ? ` · 컴프 ${x.compLines} 줄` : ''}`);
  console.log('');
  say('3-a 서 있다 / 없다 / 못 잼', `${v.filter((x) => x.verdict === '서 있다').length} / ${v.filter((x) => x.verdict === '없다').length} / ${v.filter((x) => x.verdict === '못 잼').length}`);
  if (standing[0]) say('3-c 가장 작은 「서 있다」', `${standing[0].files.join(' · ')} · 셀 ${standing[0].cells} · 슬롯 ${standing[0].slots.join(' ')} · 걸음 키 ${standing[0].stepKeys} · 화면 ${standing[0].seenOn.join(' · ')}`);
  say('산출', '_workspace/0248/seat-census.json');
  console.log('');
  console.log(same ? 'PASS(측정)' : '⛔FAIL — N 회 원자료가 다르다(인용하지 마라)');
  process.exit(same ? 0 : 1);
}
