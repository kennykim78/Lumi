#!/usr/bin/env node
/**
 * yeona-flow-qa — 전환·피드백 기계 순회 (design.md §10 / lumi-feedback-layer-spec §C-2)
 *
 * ① 정적 grep: alert()/confirm()/window.prompt() = 0 (PWA deferred.prompt() 제외) + 에러 문구 복구 CTA 후보.
 * ② 전환 매트릭스(Playwright): 라우트 × {정상·리로드·뒤로} — 막다른 길·스크롤 위치·상태 누수.
 * ③ 피드백 존재성: 안전 버튼 탭 → 1초 내 시각 변화(무반응 탭 0).
 * ④ 시트/다이얼로그 규율: 열림 시 스크롤 잠금·포커스 트랩·백버튼=닫기.
 * 산출: _workspace/flow-qa-report.md. exit 비0 = 위반.
 *
 * 로컬 정적서버 내장(백엔드 0·시드로 온보딩 우회). --base <url> 로 배포 대상. 엔진·시드·퍼널 무접촉(검사만).
 */
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..'));
const PORT = 4199;
const VIEWPORT = { width: 430, height: 932 };
const argBase = (() => { const i = process.argv.indexOf('--base'); return i !== -1 ? process.argv[i + 1] : null; })();
const JSON_OUT = process.argv.includes('--json');
const SEED = { birth: '1993-05-21', name: '민수', ageConfirmed: '1' };
const ROUTES = ['#/', '#/today', '#/couple', '#/people', '#/settings', '#/curious'];
const NATIVE_DIALOG = /(?<![.\w])(?:window\.)?(?:alert|confirm|prompt)\s*\(/;
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
const SAFE_TAP = /복사|저장|공유|보기|확인|시작|더 보기|열기/;
const UNSAFE_TAP = /삭제|나가기|초기화|재설정|로그아웃|delete|remove/;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };

const violations = []; // {kind, where, detail, prescription}
const rows = [];       // matrix rows

// ---------- ① static scan ----------
async function walk(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const e of await readdir(dir)) {
    if (['node_modules', '.git', 'dist'].includes(e)) continue;
    const p = join(dir, e); const st = await stat(p);
    if (st.isDirectory()) await walk(p, acc);
    else if (/\.jsx?$/.test(e)) acc.push(p);
  }
  return acc;
}
async function staticScan() {
  const files = await walk(join(ROOT, 'web'));
  let recoveryCandidates = 0;
  for (const f of files) {
    const raw = await readFile(f, 'utf8');
    const rel = normalize(f).replace(/\\/g, '/').replace(/^.*\/(web)\//, '$1/');
    // ★ raw 라인 순회(정확한 라인번호). 주석 전용 라인만 스킵 — stripComments 는 블록주석 줄바꿈을
    //   삭제해 라인번호를 어긋나게 하므로 여기선 쓰지 않는다.
    raw.split(/\r?\n/).forEach((line, i) => {
      const tr = line.trim();
      if (tr.startsWith('//') || tr.startsWith('*') || tr.startsWith('/*')) return;
      if (NATIVE_DIALOG.test(line)) violations.push({
        kind: 'native-dialog', where: `${rel}:${i + 1}`, detail: tr.slice(0, 80),
        prescription: '계층 2/3/4 — toast/bottomSheet/confirmDialog 로 대체(§A 전역금지 1칙)',
      });
    });
    // 복구 CTA 후보(advisory): 에러 문구 렌더가 있는 파일에 retry/돌아가기 키가 전무하면 리뷰 대상.
    if (/error|에러|실패|db_error|room_full/i.test(raw) && !/retry|재시도|돌아가기|goBack|onRetry|재입장/i.test(raw)) recoveryCandidates++;
  }
  return { recoveryCandidates, filesScanned: files.length };
}

// ---------- server ----------
function startServer() {
  const server = createServer(async (req, res) => {
    try {
      const url = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = url === '/' ? '/public/index.html' : url;
      const abs = normalize(join(ROOT, rel));
      if (!abs.startsWith(ROOT)) return void res.writeHead(403).end('forbidden');
      const buf = await readFile(abs);
      res.writeHead(200, { 'Content-Type': MIME[abs.slice(abs.lastIndexOf('.')).toLowerCase()] || 'application/octet-stream' });
      res.end(buf);
    } catch { res.writeHead(404).end('not found'); }
  });
  return new Promise((r) => server.listen(PORT, '127.0.0.1', () => r(server)));
}

// ---------- ②③④ playwright sweep ----------
async function sweep(base, page) {
  const url = (r) => `${base}/public/index.html${r}`;
  const probe = () => page.evaluate(() => {
    const app = document.getElementById('app');
    const vis = (e) => e && e.offsetParent !== null;
    const actionable = Array.from(document.querySelectorAll('button, a[href], input, [role="button"], summary, select')).filter(vis).length;
    const openLayer = !!document.querySelector('.feedback-sheet, .feedback-dialog, [role="dialog"]');
    return {
      actionable,
      scrollTop: (document.scrollingElement || document.documentElement).scrollTop,
      appLen: app ? app.innerHTML.length : 0,
      openLayer,
      bodyScrollLocked: getComputedStyle(document.body).overflow === 'hidden',
    };
  });

  for (const route of ROUTES) {
    // normal
    await page.goto(url(route), { waitUntil: 'networkidle', timeout: 40000 }).catch(() => {});
    await page.waitForTimeout(1300);
    const n = await probe();
    const deadEnd = n.actionable === 0;
    if (deadEnd) violations.push({ kind: 'dead-end', where: route, detail: 'actionable=0', prescription: '복구 CTA(돌아가기/홈) 추가 — 계층 1/2' });
    if (n.scrollTop > 4) violations.push({ kind: 'scroll-not-top', where: route, detail: `scrollTop=${n.scrollTop}`, prescription: '전환 직후 scrollTo(0,0)' });

    // feedback-on-tap: safe primary button → mutation within 1s
    let tapVerdict = 'n/a';
    const btn = await page.evaluate((rx) => {
      const vis = (e) => e && e.offsetParent !== null;
      const btns = Array.from(document.querySelectorAll('button, [role="button"], a.btn--block')).filter(vis);
      const safe = new RegExp(rx.safe), unsafe = new RegExp(rx.unsafe);
      const pick = btns.find((b) => safe.test(b.textContent || '') && !unsafe.test(b.textContent || ''));
      if (!pick) return null;
      pick.setAttribute('data-flowqa-tap', '1');
      return (pick.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 24);
    }, { safe: SAFE_TAP.source, unsafe: UNSAFE_TAP.source });
    if (btn) {
      const before = await probe();
      await page.click('[data-flowqa-tap="1"]').catch(() => {});
      await page.waitForTimeout(1000);
      const changed = await page.evaluate(() => {
        const app = document.getElementById('app');
        return { appLen: app ? app.innerHTML.length : 0, layer: !!document.querySelector('.feedback-toast, .feedback-sheet, .feedback-dialog, [role="dialog"], [aria-live]') };
      });
      const reacted = changed.appLen !== before.appLen || changed.layer;
      tapVerdict = reacted ? `ok("${btn}")` : `DEAD("${btn}")`;
      if (!reacted) violations.push({ kind: 'dead-tap', where: `${route} · "${btn}"`, detail: 'no DOM change/feedback within 1s', prescription: '탭 후 계층 2 토스트(복사됐어요 등)' });
      await page.evaluate(() => { const e = document.querySelector('[data-flowqa-tap]'); if (e) e.removeAttribute('data-flowqa-tap'); });
    }

    // reload state
    await page.reload({ waitUntil: 'networkidle', timeout: 40000 }).catch(() => {});
    await page.waitForTimeout(1000);
    const r = await probe();
    const leak = r.openLayer; // an open sheet/dialog surviving reload = leak
    if (leak) violations.push({ kind: 'state-leak', where: route, detail: 'open layer after reload', prescription: '전환/리로드 시 열린 시트/다이얼로그 정리' });

    rows.push({ route, actionable: n.actionable, deadEnd, scrollTop: n.scrollTop, tap: tapVerdict, reloadActionable: r.actionable, leak });
  }
}

// ---------- run ----------
const staticRes = await staticScan();
let server = null, base = argBase;
if (!base) { server = await startServer(); base = `http://127.0.0.1:${PORT}`; }
const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 2 });
  await ctx.addInitScript((s) => { try { localStorage.setItem('lumi:selfBirth', s.birth); localStorage.setItem('lumi:selfName', s.name); localStorage.setItem('lumi:ageConfirmed', s.ageConfirmed); } catch {} }, SEED);
  const page = await ctx.newPage();
  const perr = [];
  page.on('pageerror', (e) => perr.push(String(e && e.message)));
  await sweep(base, page);
  for (const e of perr) violations.push({ kind: 'pageerror', where: '(sweep)', detail: e.slice(0, 80), prescription: '런타임 에러 수정' });
  await ctx.close();
} catch (e) { violations.push({ kind: 'harness', where: '(run)', detail: String(e && e.message), prescription: '하네스/타깃 확인' }); }
finally { await browser.close(); if (server) server.close(); }

// ---------- report ----------
const md = [];
md.push('# flow-qa-report — yeona 전환·피드백 순회', '');
md.push(`> 생성: yeona-flow-qa · 대상: ${base} · 뷰포트 430px · 시드(생일 ${SEED.birth}).`, '');
md.push('## ① 정적 스캔');
md.push(`- 네이티브 다이얼로그(alert/confirm/window.prompt) 위반: **${violations.filter((v) => v.kind === 'native-dialog').length}건** (web/ ${staticRes.filesScanned} 파일)`);
md.push(`- 복구 CTA 부재 후보(advisory·수동 확인): ${staticRes.recoveryCandidates} 파일`, '');
md.push('## ② 전환 매트릭스 (라우트 × {정상·탭·리로드})');
md.push('| route | actionable | 막다른길 | scrollTop | 피드백-탭 | reload actionable | 상태누수 |');
md.push('|---|---|---|---|---|---|---|');
for (const r of rows) md.push(`| ${r.route} | ${r.actionable} | ${r.deadEnd ? '⛔' : '✓'} | ${r.scrollTop} | ${r.tap} | ${r.reloadActionable} | ${r.leak ? '⛔' : '✓'} |`);
md.push('', `> 커버리지: 순회 ${ROUTES.length} 라우트 × {정상·탭·리로드}. **미순회(다음 회전): 빈 상태·에러(fetch 차단)·뒤로가기·더블탭·폼보존·시트/다이얼로그 포커스트랩** — 대상 컴포넌트 배선 후 확장.`, '');
md.push('## ③ 위반 목록 (A 정책 처방)');
if (!violations.length) md.push('_위반 0._');
else { md.push('| # | 유형 | 위치 | 상세 | 처방(계층) |', '|---|---|---|---|---|'); violations.forEach((v, i) => md.push(`| ${i + 1} | ${v.kind} | \`${v.where}\` | ${v.detail} | ${v.prescription} |`)); }
md.push('');

const outDir = join(ROOT, '_workspace');
await mkdir(outDir, { recursive: true });
await writeFile(join(outDir, 'flow-qa-report.md'), md.join('\n'), 'utf8');

if (JSON_OUT) console.log(JSON.stringify({ violations, rows, staticRes }, null, 2));
else {
  console.log(`flow-qa: ${violations.length} violation(s) · report → _workspace/flow-qa-report.md`);
  for (const v of violations) console.log(`  [${v.kind}] ${v.where} — ${v.detail}`);
}
process.exit(violations.length ? 1 : 0);
