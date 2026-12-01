#!/usr/bin/env node
/**
 * 0326 §5-B → 0323 §6-B ⑨ — **「모임에 합류하기」 단독 N=10**(게이트 밖 · 목 백엔드 · 상태 고정).
 *
 * ★왜: 보통 게이트 두 회차에서 RW2 의 `진입`(join.html → 「모임에 합류하기」)이 예산 2500ms 를 넘겼다
 *   (0321 r1 9407 · r2 3729 · r3 431 — `0322` §10 · `0323 §3 3`). 부하 탓인지 제품(합류 폼) 성능인지를 가른다:
 *   **단독**(병렬 시험 0)으로 같은 걸음을 N 판 재서 p95 < 2500 이면 「부하」로 닫고, 아니면 백로그.
 *
 * ★무엇을 재나(판마다 · 같은 걸음 · `tools/round-walk.mjs` 진입과 같은 꼴):
 *   `dcl`   goto 시작 → domcontentloaded
 *   `boot`  domcontentloaded 뒤 networkidle 까지(round-walk `boot()` 와 같은 정의 · 예산 밖)
 *   `see`   boot 뒤 → 「모임에 합류하기」 보임(= round-walk 예산 2500 이 재는 구간)
 *   `total` goto 시작 → 보임
 *   상한 20000ms(round-walk `SEE_CEIL_MS` 와 같다) — 넘으면 그 판은 `안보임` 으로 적는다(수에서 빼지 않고 세어 찍는다).
 * ★판정 한 줄 = `see` p95 < 2500 → 「부하」 · 아니면 「백로그」. `total` p95 도 같이 찍는다(부팅을 뺀 자와 넣은 자를 나란히).
 * ★상태 고정(목록 · 개수): 날짜·TZ·locale(harness-clock) · 뷰포트 430×932 · `lumi:selfBirth` · `lumi:selfName` ·
 *   `lumi:ageConfirmed` · `lumi:anonId` · 판마다 새 컨텍스트 · 판마다 새 방(목 · 같은 모양 pair) = **8**.
 *   미고정으로 아는 것: 방 id(판마다 증가 · 주소에만 · 화면 글자 무관) · 서버 포트 · 기계 부하(단독이지만 OS 는 고정 못 한다).
 * ⛔안 보는 것: 실서버(php) · 게이트 안 병렬 부하(그건 게이트 늦음 줄 몫) · 화면 글자·레이아웃 · 합류 뒤 걸음.
 * ★원자료 = `<out>/runs.txt`(판마다 한 줄) + `<out>/summary.json` · stdout 은 요약이다.
 *
 * 사용: node tools/measure/0326-join-latency.mjs [--n=10] [--out=_workspace/0326/b9]
 * 종료 코드: 0(판정이 섰다 — 「부하」든 「백로그」든) · 2(판이 하나도 안 섰다 = INVALID).
 */
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { chromium } from 'playwright';
import { handleMockApi } from '../mock-api.mjs';
import { fixedContextOptions, fixClock, clockBanner } from '../harness-clock.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => { const m = process.argv.find((a) => a.startsWith(`--${k}=`)); return m ? m.slice(k.length + 3) : d; };
const N = Number(arg('n', '10'));
const OUT = arg('out', join(ROOT, '_workspace', '0326', 'b9'));
const BUDGET = 2500;
const CEIL = 20000;
const TEXT = '초대받은 모임에 참여해요'; // = join.title (0451③)
const SELF_BIRTH = '1990-01-01';
const SEED = { 'lumi:selfBirth': SELF_BIRTH, 'lumi:selfName': '예시', 'lumi:ageConfirmed': '1', 'lumi:anonId': 'walk-anon-0001' };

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
      res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' }).end('window.LUMI_CONFIG = { apiBase: "", gaId: "" };\n');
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

/** 가장 가까운 순위(nearest-rank) 백분위 — 표본 10 에서 p95 = 10 번째(최댓값). */
export function pct(xs, p) {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length, Math.max(1, Math.ceil((p / 100) * s.length))) - 1];
}

async function once(browser, base, i) {
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await fixClock(ctx);
  await ctx.addInitScript((seed) => { try { for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); } catch { /* 없음 */ } }, SEED);
  const r = await ctx.request.post(`${base}/api/room.php?action=create`, { data: { kind: 'pair', birth: SELF_BIRTH, nickname: '호스트', closeFriends: false } });
  const room = await r.json();
  if (!room || !room.roomId) { await ctx.close(); throw new Error(`INVALID: 목이 방을 안 만들었다 ${JSON.stringify(room)}`); }
  const page = await ctx.newPage();
  const t0 = Date.now();
  await page.goto(`${base}/public/join.html?room=${room.roomId}`, { waitUntil: 'domcontentloaded' });
  const tDcl = Date.now();
  let idle = true;
  try { await page.waitForLoadState('networkidle', { timeout: CEIL }); } catch { idle = false; }
  const tBoot = Date.now();
  let seen = true;
  try { await page.locator(`text=${TEXT}`).first().waitFor({ state: 'visible', timeout: CEIL }); } catch { seen = false; }
  const tSee = Date.now();
  await ctx.close();
  return { i, dcl: tDcl - t0, boot: tBoot - tDcl, see: tSee - tBoot, total: tSee - t0, idle, seen };
}

await mkdir(OUT, { recursive: true });
const { server, base } = await serve();
const browser = await chromium.launch();
const runs = [];
try {
  for (let i = 1; i <= N; i += 1) runs.push(await once(browser, base, i));
} finally {
  await browser.close();
  server.close();
}
const ok = runs.filter((r) => r.seen);
const col = (k) => ok.map((r) => r[k]);
const stats = Object.fromEntries(['dcl', 'boot', 'see', 'total'].map((k) => [k, { p50: pct(col(k), 50), p95: pct(col(k), 95), max: Math.max(...col(k)) }]));
const verdict = ok.length === 0 ? 'INVALID' : stats.see.p95 < BUDGET ? '부하' : '백로그';
const lines = runs.map((r) => `run ${String(r.i).padStart(2)} · dcl ${r.dcl} · boot ${r.boot}${r.idle ? '' : '(idle 미도달)'} · see ${r.see} · total ${r.total} · ${r.seen ? '보임' : '안보임'}`);
await writeFile(join(OUT, 'runs.txt'), `${lines.join('\n')}\n`);
await writeFile(join(OUT, 'summary.json'), JSON.stringify({ n: N, seen: ok.length, budget: BUDGET, ceil: CEIL, stats, verdict, runs }, null, 2));
console.log(`0326 join-latency · ${clockBanner()} · 단독 · N ${N} · 보임 ${ok.length} / 안보임 ${runs.length - ok.length} · 고정 상태 8`);
for (const l of lines) console.log(`  ${l}`);
for (const k of ['dcl', 'boot', 'see', 'total']) console.log(`  ${k.padEnd(5)} p50 ${stats[k].p50} · p95 ${stats[k].p95} · max ${stats[k].max} ms`);
console.log(`판정 — see p95 ${stats.see.p95} ${stats.see.p95 < BUDGET ? '<' : '>='} ${BUDGET} → 「${verdict}」`
  + ` · total p95 ${stats.total.p95} (부팅 포함 · 참고) · ⚠️p95 = nearest-rank(N ${ok.length} → ${Math.ceil(0.95 * ok.length)} 번째)`);
process.exit(verdict === 'INVALID' ? 2 : 0);
