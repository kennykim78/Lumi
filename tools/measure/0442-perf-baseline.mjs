// 0442 사용자 쪽 성능 기준선 — release-gate 가 못 보는 「첫 로드 크기·시간」 빈칸을 채우는 자.
//   usage: node tools/measure/0442-perf-baseline.mjs [--runs 3] [--port 5202] [--cpu 4] [--out _workspace/0442/perf.json]
//
// ★무엇을 재나(출력에도 같은 문장이 찍힌다)
//   ⓐ 결정값 — 요청 수 · 전송 바이트(원본 · gzip 추정) · JS/JSON/CSS/그 밖 분해. 같은 커밋이면 N 회 **바이트 동일**이어야 한다(다르면 FAIL = 비결정 소스).
//   ⓑ 비결정값 — DCL · load · LCP · CLS · long task(TBT 근사 = Σ max(0, dur-50)). 런마다 흔들린다 → min/중앙값/max 를 다 찍는다. 단독 판정 근거로 쓰지 않는다.
// ★못 보는 것(상위 조항 — 관측 대상이 재려는 것보다 좁다)
//   루프백(dev 서버) · 네트워크 제한 0 → 실망·실기기·Cafe24 TTFB·CDN 캐시는 안 본다 / 헤드리스 크롬 · CPU N 배 감속만 / 콜드 로드 1 화면만(재방문 캐시 · SPA 이동 · INP 는 안 본다) /
//   날짜 고정(Date) · 시드 생일 고정 — 날짜 의존 높이는 제거했지만 시드 밖 화면은 대표하지 않는다.
// 원자료 = --out JSON(런별 전수). 요약 줄만 비교하지 말고 그 파일을 비교한다.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > -1 ? process.argv[i + 1] : d; };
const RUNS = Number(arg('--runs', '3'));
const PORT = Number(arg('--port', '5202'));
const CPU = Number(arg('--cpu', '4'));
const OUT = arg('--out', '_workspace/0442/perf.json');
const BASE = `http://127.0.0.1:${PORT}`;
const TOTAL_MS = Number(arg('--timeout-ms', '600000'));
const T0 = Date.now();
const log = (m) => console.error(`[${((Date.now() - T0) / 1000).toFixed(1)}s] ${m}`);
const SEED = { 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-01-01', 'lumi:selfBirthHour': '9' };
const TARGETS = [
  { id: 'today', url: '/public/index.html#/today' },
  { id: 'people', url: '/public/index.html#/people' },
  { id: 'settings', url: '/public/index.html#/settings' },
  { id: 'join', url: '/public/join.html' },
];

const server = spawn(process.execPath, ['tools/dev-server.mjs', '--port', String(PORT)], { stdio: 'ignore' });
const stop = () => { try { server.kill(); } catch { /* 이미 끝남 */ } };
process.on('exit', stop);
const watchdog = setTimeout(() => { console.error(`FAIL: 전체 시간 제한 ${TOTAL_MS}ms 초과 — 마지막 단계는 위 [..s] 줄`); stop(); process.exit(3); }, TOTAL_MS);
log('서버 기동');
for (let i = 0; i < 40; i++) { try { const r = await fetch(BASE + '/public/index.html'); if (r.ok) break; } catch { /* 아직 */ } await new Promise((r) => setTimeout(r, 250)); }

const kind = (u, ct) => (/\.m?js(\?|$)/.test(u) ? 'js' : /\.json(\?|$)|\/api\//.test(u) ? 'json' : /\.css(\?|$)/.test(u) ? 'css' : /html/.test(ct || '') ? 'html' : 'other');
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
log('서버 준비');
const browser = await chromium.launch(); log('브라우저 기동');
const raw = [];
for (const t of TARGETS) {
  for (let n = 0; n < RUNS; n++) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Seoul', locale: 'ko-KR', serviceWorkers: 'block' });
    const page = await ctx.newPage();
    await page.addInitScript((s) => { for (const k in s) localStorage.setItem(k, s[k]); }, SEED);
    await page.addInitScript(() => {
      const P = (window.__perf = { lcp: [], cls: [], tasks: [], dcl: 0, load: 0 });
      document.addEventListener('DOMContentLoaded', () => { P.dcl = performance.now(); });
      window.addEventListener('load', () => { P.load = performance.now(); });
      const ob = (type, fn) => { try { new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({ type, buffered: true }); } catch { /* 미지원 */ } };
      ob('largest-contentful-paint', (e) => P.lcp.push(e.startTime));
      ob('layout-shift', (e) => { if (!e.hadRecentInput) P.cls.push(e.value); });
      ob('longtask', (e) => P.tasks.push(e.duration));
    });
    await page.clock.setFixedTime(new Date('2026-03-02T12:00:00+09:00'));
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    const reqs = [];
    page.on('response', async (r) => {
      try { const b = await r.body(); const u = r.url(); reqs.push({ u: u.replace(BASE, ''), k: kind(u, r.headers()['content-type']), raw: b.length, gz: gzipSync(b).length }); } catch { /* 본문 없음(리다이렉트 등) */ }
    });
    log(`${t.id} #${n} goto`);
    await page.goto(BASE + t.url, { waitUntil: 'load', timeout: 60000 });
    log(`${t.id} #${n} load`);
    await page.waitForTimeout(1500);
    // 페이지 안 setTimeout 대기는 쓰지 않는다(고정 시계 아래서 영영 안 깨어나 2시간 멈춘 원인 후보) — 관측은 동기 수집, 대기는 노드 쪽.
    await page.waitForTimeout(300);
    log(`${t.id} #${n} 수집`);
    const m = await page.evaluate(() => {
      // 실측: 고정 시계 아래서 navigation 엔트리/timing 이 비어 NaN → 이벤트 시점의 performance.now() 를 직접 기록(initScript)
      const nav = { domContentLoadedEventEnd: window.__perf.dcl, loadEventEnd: window.__perf.load };
      const P = window.__perf;
      const lcp = P.lcp.length ? P.lcp[P.lcp.length - 1] : 0;
      const cls = P.cls.reduce((a, v) => a + v, 0);
      const tasks = P.tasks;
      return { dcl: Math.round(nav.domContentLoadedEventEnd), load: Math.round(nav.loadEventEnd), lcp: Math.round(lcp), cls: +cls.toFixed(4), longTasks: tasks.length, longest: Math.round(Math.max(0, ...tasks)), tbt: Math.round(tasks.reduce((a, d) => a + Math.max(0, d - 50), 0)) };
    });
    const by = {};
    for (const r of reqs) { by[r.k] = by[r.k] || { n: 0, raw: 0, gz: 0 }; by[r.k].n += 1; by[r.k].raw += r.raw; by[r.k].gz += r.gz; }
    raw.push({ id: t.id, run: n, requests: reqs.length, raw: reqs.reduce((a, r) => a + r.raw, 0), gz: reqs.reduce((a, r) => a + r.gz, 0), by, files: reqs.map((r) => r.u).sort(), ...m });
    await ctx.close(); log(`${t.id} #${n} 끝`);
  }
}
await browser.close();
clearTimeout(watchdog);
stop();

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify({ runs: RUNS, cpu: CPU, raw }, null, 1));
let fail = 0;
console.log(`관측 범위: 루프백·네트워크 제한 0 · CPU ${CPU}x · 헤드리스 크롬 · 콜드 로드 1 화면 · 날짜 고정 · ${RUNS} 회 — 실망/실기기/Cafe24 TTFB/재방문 캐시/INP 는 안 봤다`);
console.log('id        req   raw(KB)  gz(KB)  | DCL(min/med/max)  LCP(min/med/max)  TBT med  CLS max | 바이트 동일');
for (const t of TARGETS) {
  const rs = raw.filter((r) => r.id === t.id);
  const same = rs.every((r) => r.raw === rs[0].raw && r.requests === rs[0].requests && JSON.stringify(r.files) === JSON.stringify(rs[0].files));
  if (!same) fail += 1;
  const f = (k) => `${Math.min(...rs.map((r) => r[k]))}/${med(rs.map((r) => r[k]))}/${Math.max(...rs.map((r) => r[k]))}`;
  console.log(`${t.id.padEnd(9)} ${String(rs[0].requests).padStart(3)} ${(rs[0].raw / 1024).toFixed(1).padStart(9)} ${(rs[0].gz / 1024).toFixed(1).padStart(7)}  | ${f('dcl').padEnd(17)} ${f('lcp').padEnd(17)} ${String(med(rs.map((r) => r.tbt))).padStart(7)} ${Math.max(...rs.map((r) => r.cls))} | ${same ? 'YES' : 'NO ← FAIL'}`);
}
console.log(`원자료: ${OUT} · 결정값 불일치 화면 ${fail}/${TARGETS.length} (0 이어야 한다)`);
process.exit(fail ? 1 : 0);
