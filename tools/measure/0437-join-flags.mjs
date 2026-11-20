#!/usr/bin/env node
/**
 * 0437 FX-JOIN — **join.html 손님 기기의 `flag()` 전수 + 고침 전후 손님 화면 대조**(판정 `0437` §4-1 · §5 C1).
 *
 * ★왜: `web/join.js` 가 `loadFlags` 를 안 불러 손님 기기에서는 모든 `flag()` 가 **코드 기본값**이었다.
 *   고치면(호스트와 대칭 · `await loadFlags(getCountry())`) 보드 넷만이 아니라 **join 에서 닿는 모든 플래그**가
 *   국가 설정값으로 바뀐다 — 라이브(main · 보드 꺼짐) 손님 화면이 바뀔 수 있다(위험 X1). 그래서 둘을 잰다:
 *   ① **정적 전수**: `web/join.js` 를 node 에 실제로 import 해 로더가 푼 모듈 그래프(정규식 import 추적 0)를 얻고,
 *      그 모듈들의 `flag(…)` 호출 자리(파일:줄 · 이름 · 기본값 · kr · vn)를 찍는다.
 *   ② **실렌더 대조**: 같은 측정기(이 파일 · 같은 목 백엔드 · 같은 날)로 **고침 전 트리**(`--base=`)와 **고침 뒤 트리**(`--root=`)의
 *      손님 걸음을 N 회씩 걷고, 걸음마다 body DOM · 글자 · 같은 출처 요청 열 · `flag()` 호출 기록(이름 · 값) · 표면 수를 원자료로 남긴다.
 *      flags.js 는 **서버가 내보낼 때만** 감싼다(`flag` 함수 머리 한 줄 · 정확히 1 회 치환이 아니면 터진다 · 제품 파일 손 0).
 *
 * ★걸음(시나리오) 7 — 전부 main 국가 설정 그대로(KR) · `lumi:flagOverrides` 안 심음:
 *   C  코드 입력 폼(`join.html` 방 없음)          X  완성 초대 폼(`?complete=`)            G  없는 방(`?room=` 미존재 → 사라짐)
 *   P  파티 방 손님 → 대기실 → 「케미 보드 열기」 → 보드      Q  v1 두 사람 방(날 없음) 손님 → 완성 화면
 *   V  v2 두 사람 방(날 있음) 손님 → 19b 폼 → 걸음 ①~④ → 구 만지기 → 드러남(공유 단추 자리)
 *   PB 파티 방 손님 · ★config 응답에 보드 넷(boardQueue · boardEvent · boardReplay · boardSeal) = true 를 덧댄 판(가지 G-open 모사 · 라우트로만)
 * ★상태 고정(목록 · 개수): 시계(서버 오늘 09:00 KST — 목 v2 방의 날 검증이 서버 실시계라 날을 서버와 맞춘다) · TZ · locale · 뷰포트 390×844 ·
 *   `lumi:anonId`(손님) · 방 멤버 생일·별명 · 손님 생일·별명 · 목 id(LUMI_MOCK_DETERMINISTIC · 원자료에선 `det…` 를 `<id>` 로 · 코드는 `<code>` 로 지움) ·
 *   걸음마다 새 컨텍스트 · 걸음마다 새 방 = **10**.
 * ⛔**안 보는 것 / 못 보는 것**(출력에도 찍는다):
 *   · 정적 전수는 **로딩 때 import 그래프**만 본다 — 런타임 동적 `import()` 대상은 그래프에 안 든다(그래서 동적 import 자리 수를 따로 센다).
 *   · `flag(` 인자가 문자열 리터럴이나 같은 파일 `const 이름 = '…'` 가 아니면 **터진다**(추측 0). 별칭 import(`flag as`)도 터진다.
 *   · 한 줄 단위 문자열 판정(`tools/_string-spans.mjs` 한계) — 여러 줄 템플릿 안의 `flag(` 글자는 오판할 수 있다.
 *   · 실렌더는 위 7 걸음만 · 실서버(PHP) · 실기기 · config 지연/실패 판(3 초 폴백) · VN 설정 · PNG 픽셀은 안 본다.
 *   · 「바뀐 것」은 걸음 끝 상태 원자료의 차이다 — 걸음 중간의 일시 화면은 대조하지 않는다.
 * ★원자료 = `<out>/raw.json`(두 트리 × 걸음 × 회) + `<out>/inventory.json` · stdout 은 요약이다.
 *
 * 사용: node tools/measure/0437-join-flags.mjs --base=<고침 전 트리> --root=<고침 뒤 트리> [--n=3] [--out=_workspace/0437/join-flags] [--only=P,V]
 *       node tools/measure/0437-join-flags.mjs --inventory [--root=<트리>]   (정적 전수만 · 브라우저 0)
 * 종료 코드: 0(재현 N 회 동일 · 대조 끝) · 2(INVALID — 걸음이 안 섰거나 N 회가 서로 다르다).
 */
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, normalize, extname, relative, resolve } from 'node:path';
import { registerHooks } from 'node:module';
import { stripComments } from '../strip-strings.mjs';
import { stringSpans, inString } from '../_string-spans.mjs';

const HERE_ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => { const m = process.argv.find((a) => a.startsWith(`--${k}=`)); return m ? m.slice(k.length + 3) : d; };
const has = (k) => process.argv.includes(`--${k}`);

export const LIMITS = [
  '정적 전수 = 로딩 때 import 그래프만(런타임 동적 import() 대상 제외 · 그 자리 수는 따로 센다)',
  'flag( 인자 = 문자열 리터럴 또는 같은 파일 const 만(그 밖은 던진다)',
  '문자열 판정은 한 줄 단위(여러 줄 템플릿 안 글자는 오판 가능)',
  '실렌더 = 7 걸음(C X G P Q V PB) 끝 상태만 · 걸음 중간 일시 화면 대조 0',
  '실서버(PHP) · 실기기 · config 지연/실패 판 · VN 설정 · PNG 픽셀 안 봄',
];

/* ═══ ① 정적 전수 ═══ */

/** 로더가 실제로 푼 모듈 목록(file: · 그 트리 안). registerHooks 는 프로세스 전역이라 트리별로 따로 import 한다. */
const RESOLVED = new Set();
registerHooks({
  resolve(specifier, context, nextResolve) {
    const r = nextResolve(specifier, context);
    if (r && typeof r.url === 'string' && r.url.startsWith('file:')) RESOLVED.add(r.url);
    return r;
  },
});

const FLAG_CALL = /(?<![\w$.])flag\s*\(/g;

/**
 * 한 모듈 소스에서 `flag(…)` 호출 자리를 뽑는다(주석 제거 · 문자열 안 제외 · `function flag(` 정의 제외).
 * @param {string} src @param {string} label
 * @returns {{line:number, name:string, via:string}[]}
 */
export function flagCallsIn(src, label) {
  const code = stripComments(src, label);
  if (/import\s*\{[^}]*\bflag\s+as\b/.test(code)) throw new Error(`${label}: flag 별칭 import — 이 자는 그 이름을 못 따라간다`);
  const lines = code.split('\n');
  const out = [];
  for (let li = 0; li < lines.length; li += 1) {
    const line = lines[li];
    const spans = stringSpans(line);
    for (const m of line.matchAll(FLAG_CALL)) {
      if (inString(spans, m.index)) continue;
      if (/function\s+$/.test(line.slice(0, m.index))) continue; // 정의(flags.js)
      const rest = line.slice(m.index + m[0].length);
      const lit = rest.match(/^\s*(['"])([A-Za-z0-9_]+)\1\s*\)/);
      if (lit) { out.push({ line: li + 1, name: lit[2], via: 'literal' }); continue; }
      const id = rest.match(/^\s*([A-Za-z_$][\w$]*)\s*\)/);
      if (!id) throw new Error(`${label}:${li + 1}: flag( 인자를 못 읽는다 — ${line.trim().slice(0, 120)}`);
      const defs = [...code.matchAll(new RegExp(`(?:const|let|var)\\s+${id[1].replace(/\$/g, '\\$')}\\s*=\\s*(['"])([A-Za-z0-9_]+)\\1`, 'g'))];
      if (defs.length !== 1) throw new Error(`${label}:${li + 1}: flag(${id[1]}) — 같은 파일 const 정의가 ${defs.length} 개(1 이어야 한다)`);
      out.push({ line: li + 1, name: defs[0][2], via: `const ${id[1]}` });
    }
  }
  return out;
}

/** 동적 import( 자리 수(주석 제거 · 문자열 밖) — 정적 그래프가 못 보는 구멍의 크기. */
function dynamicImportsIn(src, label) {
  const code = stripComments(src, label);
  let n = 0;
  for (const line of code.split('\n')) {
    const spans = stringSpans(line);
    for (const m of line.matchAll(/(?<![\w$.])import\s*\(/g)) if (!inString(spans, m.index)) n += 1;
  }
  return n;
}

/**
 * 트리 하나의 join 전수.
 * @param {string} root 트리 절대경로
 */
export async function joinFlagInventory(root) {
  const entry = pathToFileURL(join(root, 'web', 'join.js')).href;
  const before = new Set(RESOLVED);
  await import(entry);
  const rootUrl = pathToFileURL(root).href.replace(/\/?$/, '/');
  const mods = [entry, ...[...RESOLVED].filter((u) => !before.has(u))].filter((u, i, a) => a.indexOf(u) === i && u.startsWith(rootUrl));
  const { parseFeatures } = await import(pathToFileURL(join(root, 'web', 'flags.js')).href);
  const defaults = parseFeatures(null);
  const kr = parseFeatures(JSON.parse(readFileSync(join(root, 'locale', 'kr', 'config.json'), 'utf8')));
  const vn = parseFeatures(JSON.parse(readFileSync(join(root, 'locale', 'vn', 'config.json'), 'utf8')));
  const sites = [];
  let dyn = 0;
  for (const u of mods.sort()) {
    const file = fileURLToPath(u);
    if (!/\.m?js$/.test(file)) continue;
    const rel = relative(root, file).split('\\').join('/');
    const src = readFileSync(file, 'utf8');
    dyn += dynamicImportsIn(src, rel);
    for (const c of flagCallsIn(src, rel)) {
      if (!(c.name in defaults)) throw new Error(`${rel}:${c.line}: 모르는 플래그 ${c.name} — DEFAULT_FLAGS 에 없다`);
      sites.push({ at: `${rel}:${c.line}`, name: c.name, via: c.via, default: defaults[c.name], kr: kr[c.name], vn: vn[c.name], krDiffers: defaults[c.name] !== kr[c.name] });
    }
  }
  return { modules: mods.length, dynamicImports: dyn, sites, names: [...new Set(sites.map((s) => s.name))].sort() };
}

/* ═══ ② 실렌더 대조 ═══ */

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};
const FLAG_HEAD = 'export function flag(name) {';
/** flags.js 를 감싼다 — `flag` 가 부를 때마다 [이름, 값] 을 남긴다. 머리가 정확히 1 회가 아니면 터진다(모르면 터진다). */
export function instrumentFlags(src) {
  const n = src.split(FLAG_HEAD).length - 1;
  if (n !== 1) throw new Error(`flags.js 의 「${FLAG_HEAD}」 가 ${n} 회 — 감싸기 좌표가 깨졌다`);
  return src.replace(FLAG_HEAD, 'export function flag(name) { const __v = __flagImpl(name); (globalThis.__lumiFlagLog || (globalThis.__lumiFlagLog = [])).push([name, __v]); return __v; }\nfunction __flagImpl(name) {');
}

/** @param {string} root @param {{handle:Function|null}} mock 걸음 묶음마다 갈아 끼우는 목 손(새 모듈 인스턴스 = 새 id 수열) */
function serve(root, mock) {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    if (url.pathname.startsWith('/api/')) {
      if (!mock.handle) throw new Error('목 손이 없다');
      const handled = await mock.handle(req, res, url).catch(() => { res.writeHead(500).end(); return true; });
      if (handled) return;
    }
    if (url.pathname === '/config.js' || url.pathname === '/public/config.js') {
      res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' }).end('window.LUMI_CONFIG = { apiBase: "", gaId: "" };\n');
      return;
    }
    const file = normalize(join(root, decodeURIComponent(url.pathname)));
    if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
    try {
      let body = await readFile(file);
      if (url.pathname === '/web/flags.js') body = Buffer.from(instrumentFlags(body.toString('utf8')));
      res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404).end('not found'); }
  });
  return new Promise((ok, no) => {
    server.once('error', no);
    server.listen(0, '127.0.0.1', () => ok({ server, base: `http://127.0.0.1:${server.address().port}` }));
  });
}

/** 서버(이 프로세스) 실시계의 서울 날짜 — 목 v2 방 날 검증(±1 일)이 이 시계를 쓴다. */
const seoulToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

const HOST = { birth: '1990-03-14', nickname: '가온' };
const MEMBERS = [{ birth: '1991-07-02', nickname: '나래' }, { birth: '1988-11-23', nickname: '다솜' }];
const GUEST = { birthDots: '1993.05.21', nickname: '마루' };
const BOARD4 = ['boardQueue', 'boardEvent', 'boardReplay', 'boardSeal'];
export const STEPS = ['C', 'X', 'G', 'P', 'Q', 'V', 'PB'];

async function main() {
  const root = resolve(arg('root', HERE_ROOT));
  if (has('inventory')) {
    const inv = await joinFlagInventory(root);
    printInventory(root, inv);
    return 0;
  }
  const baseRoot = arg('base', null);
  if (!baseRoot) throw new Error('--base=<고침 전 트리> 가 없다(대조 없이는 이 자의 뜻이 없다 · 정적 전수만이면 --inventory)');
  const N = Number(arg('n', '3'));
  const OUT = resolve(arg('out', join(HERE_ROOT, '_workspace', '0437', 'join-flags')));
  const only = arg('only', null);
  const steps = only ? only.split(',') : STEPS;
  for (const s of steps) if (!STEPS.includes(s)) throw new Error(`모르는 걸음 ${s}`);
  await mkdir(OUT, { recursive: true });

  const trees = { base: resolve(baseRoot), fix: root };
  const inventory = {};
  for (const [k, r] of Object.entries(trees)) inventory[k] = await joinFlagInventory(r);
  await writeFile(join(OUT, 'inventory.json'), JSON.stringify(inventory, null, 2));

  process.env.LUMI_MOCK_DETERMINISTIC = '1';
  /* ★목은 (회 · 트리)마다 **새 모듈 인스턴스**다 — 같은 걸음 순서면 방 id 가 같다(보드 시드 = 방 id 라 id 가 다르면 A/A 도 보드가 갈린다 · 실측 aa1).
   *   같은 측정기 파일을 쿼리만 달리해 다시 import 한다(제품 · 목 파일 손 0). */
  const MOCK_URL = pathToFileURL(join(HERE_ROOT, 'tools', 'mock-api.mjs')).href;
  const freshMock = async (tag) => (await import(`${MOCK_URL}?inst=${tag}`)).handleMockApi;
  const { chromium } = await import('playwright');
  const DAY = seoulToday();
  const FIXED = `${DAY}T09:00:00+09:00`;
  const servers = {};
  const mocks = {};
  for (const [k, r] of Object.entries(trees)) { mocks[k] = { handle: null }; servers[k] = await serve(r, mocks[k]); }
  const browser = await chromium.launch();
  const codes = new Set();
  const origins = () => Object.values(servers).map((s) => s.base);
  const scrub = (s) => {
    let o = String(s).replace(/det\d{21}/g, '<id>');
    for (const c of codes) o = o.split(c).join('<code>');
    for (const b of origins()) o = o.split(b).join('<origin>');
    return o;
  };

  const post = async (base, action, body) => {
    const r = await fetch(`${base}/api/room.php?action=${action}`, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(body) });
    return r.json();
  };
  async function room(base, kind, withDay) {
    const c = await post(base, 'create', { country: 'KR', locale: 'ko', birth: HOST.birth, nickname: HOST.nickname, kind, ...(withDay ? { day: DAY } : {}) });
    if (!c.roomId) throw new Error(`INVALID: 목이 방을 안 만들었다 ${JSON.stringify(c)}`);
    if (c.code) codes.add(String(c.code));
    if (kind === 'party') for (const m of MEMBERS) { const j = await post(base, 'join', { roomId: c.roomId, ...m }); if (j.error) throw new Error(`INVALID: 합류 실패 ${JSON.stringify(j)}`); }
    return c.roomId;
  }

  const settled = async (page) => {
    let prev = null; let same = 0;
    for (let i = 0; i < 80; i += 1) {
      const cur = await page.evaluate(() => document.body.innerHTML);
      if (cur === prev) { same += 1; if (same >= 6) return true; } else { same = 0; prev = cur; }
      await page.waitForTimeout(100);
    }
    return false;
  };
  const snap = (page) => page.evaluate(() => {
    const app = document.getElementById('app');
    const q = (s) => document.querySelectorAll(s).length;
    const vis = (e) => !!e && !e.hidden && !e.closest('[hidden]') && e.getClientRects().length > 0;
    return {
      hash: location.hash,
      dom: document.body.innerHTML,
      text: (app ? app.innerText : '').replace(/\s+/g, ' ').trim(),
      surfaces: {
        boardQueue: q('.board-queue'), boardEvent: q('.board-event'), boardSeal: q('.board-seal'), boardReplay: q('.board-replay'),
        queueItems: q('.board-queue__item'), queueItemsOpen: [...document.querySelectorAll('.board-queue__item')].filter((e) => !e.hidden).length,
        boardCards: q('[class*="board-card"]'), whyFold: q('.discovery-why, [data-block="why"], details'),
        v2Share: [...document.querySelectorAll('.v2-share-btn[data-role="share"]')].filter(vis).length,
      },
      flagLog: (globalThis.__lumiFlagLog || []).map(([n, v]) => `${n}=${v}`),
      histKeys: JSON.parse(localStorage.getItem('lumi:history') || '[]').map((h) => Object.keys(h).sort().join(',')),
      overrides: localStorage.getItem('lumi:flagOverrides'),
    };
  });

  async function walk(side, step) {
    const base = servers[side].base;
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Seoul', locale: 'ko-KR' });
    await ctx.clock.setFixedTime(new Date(FIXED));
    await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('__seeded')) { sessionStorage.setItem('__seeded', '1'); localStorage.setItem('lumi:anonId', 'anon_fixed_0437_guest'); } } catch { /* 없음 */ } });
    if (step === 'PB') {
      await ctx.route(/\/locale\/kr\/config\.json/, async (r) => {
        const res = await r.fetch();
        const j = await res.json();
        j.features = { ...(j.features || {}), ...Object.fromEntries(BOARD4.map((k) => [k, true])) };
        await r.fulfill({ response: res, body: JSON.stringify(j) });
      });
    }
    const page = await ctx.newPage();
    const errs = [];
    const reqs = [];
    page.on('pageerror', (e) => errs.push(`pageerror:${String(e && e.message)}`));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(`console:${m.text()}`); });
    page.on('request', (r) => { const u = new URL(r.url()); if (u.origin === base) reqs.push(`${r.method()} ${u.pathname}${u.search}`); });
    const out = { side, step, why: [] };
    const need = async (sel, label, ms = 20000) => { try { await page.waitForSelector(sel, { timeout: ms }); return true; } catch { out.why.push(`안섬:${label}`); return false; } };
    try {
      if (step === 'C') {
        await page.goto(`${base}/public/join.html`);
        await need('[data-role="code"]', '코드 폼');
      } else if (step === 'X') {
        await page.goto(`${base}/public/join.html?complete=p0437.tok0437`);
        await need('#app *', '완성 폼');
      } else if (step === 'G') {
        await page.goto(`${base}/public/join.html?room=nope0437nope0437nope0`);
        await need('#app *', '사라짐');
      } else if (step === 'P' || step === 'PB') {
        const id = await room(base, 'party', false);
        await page.goto(`${base}/public/join.html?room=${id}`);
        if (await need('[data-role="birth"]', '합류 폼')) {
          await page.fill('[data-role="birth"]', GUEST.birthDots);
          await page.fill('[data-role="nick"]', GUEST.nickname);
          await page.click('[data-act="join"]');
          if (await need('[data-act="openBoard"]', '대기실')) {
            await page.click('[data-act="openBoard"]');
            await need('[class*="board-card"], .board-queue', '보드');
          }
        }
      } else if (step === 'Q') {
        const id = await room(base, 'pair', false);
        await page.goto(`${base}/public/join.html?room=${id}`);
        if (await need('[data-role="birth"]', '합류 폼')) {
          await page.fill('[data-role="birth"]', GUEST.birthDots);
          await page.fill('[data-role="nick"]', GUEST.nickname);
          await page.click('[data-act="join"]');
          await page.waitForFunction(() => !document.querySelector('[data-act="join"]'), null, { timeout: 20000 }).catch(() => out.why.push('안섬:완성'));
        }
      } else if (step === 'V') {
        const id = await room(base, 'pair', true);
        await page.goto(`${base}/public/join.html?room=${id}`);
        if (await need('[data-room-state="join"]', '19b 폼')) {
          await page.fill('#v2r-guest', GUEST.birthDots.replace(/\./g, ''));
          await page.fill('#v2r-guest-name', GUEST.nickname);
          await page.click('[data-role="enter"]');
          if (await need('[data-room-state="steps"] .v2-steps__face-start', '걸음 시작')) {
            await page.click('.v2-steps__face[data-face="friend"]', { timeout: 2000 }).catch(() => {});
            await page.click('[data-room-state="steps"] .v2-steps__face-start');
            for (const n of [1, 2, 3]) {
              if (n === 1) { const roll = page.locator('.v2-step--1 .v2-step__act:visible'); if (await roll.count()) await roll.first().click().catch(() => {}); }
              if (!(await need(`.v2-step--${n} .v2-step__next`, `걸음 ${n} 다음`, 8000))) break;
              await page.click(`.v2-step--${n} .v2-step__next`);
            }
            if (await need('[data-couple-step="understand"]:not([hidden]) .v2-step__act', '구 만지기', 8000)) {
              await page.locator('[data-couple-step="understand"]:not([hidden]) .v2-step__act:visible').first().click();
              await need('[data-couple-step="understand"][data-reveal="done"]', '드러남', 10000);
            }
          }
        }
      }
      if (!(await settled(page))) out.why.push('안정 안 됨(8 초)');
      const s = await snap(page);
      Object.assign(out, { hash: s.hash, dom: scrub(s.dom), text: scrub(s.text), surfaces: s.surfaces, flagLog: s.flagLog, histKeys: s.histKeys, overrides: s.overrides });
    } catch (e) { out.why.push(`예외:${String(e && e.message).slice(0, 200)}`); }
    out.requests = reqs.map(scrub).sort(); // 다중집합(병렬 로드 순서는 미고정 · 실측 aa1)
    out.configRequests = reqs.filter((r) => /\/locale\/[a-z]+\/config\.json/.test(r)).length;
    out.errors = errs.map(scrub);
    await ctx.close();
    return out;
  }

  const raw = { day: DAY, fixed: FIXED, n: N, steps, trees: { base: trees.base, fix: trees.fix }, limits: LIMITS, runs: [] };
  try {
    for (let i = 1; i <= N; i += 1) {
      for (const side of ['base', 'fix']) mocks[side].handle = await freshMock(`${i}-${side}`);
      for (const step of steps) for (const side of ['base', 'fix']) raw.runs.push({ i, ...(await walk(side, step)) });
    }
  } finally {
    await browser.close();
    for (const s of Object.values(servers)) s.server.close();
  }
  await writeFile(join(OUT, 'raw.json'), JSON.stringify(raw, null, 2));

  /* 판정: ⓐ 걸음이 섰나 ⓑ 같은 (side, step) N 회 원자료 동일 ⓒ base ↔ fix 차이(칸별) */
  const FIELDS = ['hash', 'dom', 'text', 'surfaces', 'flagLog', 'histKeys', 'requests', 'configRequests', 'errors', 'why'];
  const key = (r) => JSON.stringify(FIELDS.map((f) => r[f]));
  let invalid = 0;
  const lines = [];
  printInventory(trees.fix, inventory.fix, inventory.base);
  console.log(`\n0437 join-flags 실렌더 · 날 ${DAY}(서버 실시계 서울 · 두 트리 같은 날 · 같은 프로세스) · N ${N} · 걸음 ${steps.length} · 고정 상태 10`);
  for (const step of steps) {
    const by = (side) => raw.runs.filter((r) => r.step === step && r.side === side);
    const stab = {};
    for (const side of ['base', 'fix']) {
      const ks = new Set(by(side).map(key));
      stab[side] = ks.size;
      const why = by(side).flatMap((r) => r.why);
      if (ks.size !== 1 || why.length) { invalid += 1; lines.push(`  ${step} ${side}: INVALID — N 회 원자료 ${ks.size} 가지 · 사유 ${why.length ? why.join(' / ') : '0'}`); }
    }
    const b = by('base')[0]; const f = by('fix')[0];
    const diff = FIELDS.filter((k) => JSON.stringify(b[k]) !== JSON.stringify(f[k]));
    const surf = Object.keys(b.surfaces || {}).filter((k) => (b.surfaces || {})[k] !== (f.surfaces || {})[k]).map((k) => `${k} ${b.surfaces[k]}→${f.surfaces[k]}`);
    const fl = (r) => [...new Set(r.flagLog || [])].sort().join(' ');
    lines.push(`  ${step.padEnd(2)} 재현 base ${stab.base}/fix ${stab.fix} 가지 · 바뀐 칸 ${diff.length}${diff.length ? ` (${diff.join(' · ')})` : ''}`
      + `${surf.length ? ` · 표면 ${surf.join(' · ')}` : ''} · config 요청 ${b.configRequests}→${f.configRequests} · 요청 ${(b.requests || []).length}→${(f.requests || []).length}`
      + `\n     flag() 호출 base [${fl(b)}] → fix [${fl(f)}] · 오류 ${(b.errors || []).length}→${(f.errors || []).length}`);
  }
  for (const l of lines) console.log(l);
  console.log(`\n⚠️안 보는 것: ${LIMITS.join(' · ')}`);
  console.log(`원자료 = ${relative(HERE_ROOT, join(OUT, 'raw.json'))} · 판정 = ${invalid ? `INVALID ${invalid}` : '재현 동일 · 대조 끝'}`);
  return invalid ? 2 : 0;
}

function printInventory(root, inv, baseInv = null) {
  console.log(`0437 join flag() 정적 전수 · 트리 ${root}`);
  console.log(`  로더 모듈 ${inv.modules} · 동적 import( 자리 ${inv.dynamicImports}(그래프 밖) · flag() 자리 ${inv.sites.length} · 이름 ${inv.names.length} [${inv.names.join(' ')}]`);
  for (const s of inv.sites) console.log(`  ${s.at.padEnd(40)} ${s.name.padEnd(20)} 기본 ${s.default} · kr ${s.kr} · vn ${s.vn}${s.krDiffers ? '  ★KR 값 ≠ 기본값' : ''}`);
  if (baseInv) {
    const a = baseInv.sites.map((s) => `${s.name}@${s.at}`); const b = inv.sites.map((s) => `${s.name}@${s.at}`);
    console.log(`  고침 전 트리 대비: 자리 ${baseInv.sites.length}→${inv.sites.length} · 이름 집합 ${JSON.stringify(baseInv.names) === JSON.stringify(inv.names) ? '같음' : `다름 ${baseInv.names.join(' ')} → ${inv.names.join(' ')}`} · (줄 번호 이동 ${a.filter((x) => !b.includes(x)).length} 자리)`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((rc) => process.exit(rc), (e) => { console.error(e && e.stack ? e.stack : e); process.exit(2); });
}
