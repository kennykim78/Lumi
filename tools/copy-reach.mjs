/**
 * ★★**문구 도달 — 「팩에 있다」와 「1차 오픈에서 읽힌다」는 다른 축이다** (지시 `0160` 조건 1).
 *
 * ★**왜** — 감독 실측으로 손댈 대상이 **4,363 셀(12자 이상)** 이라는 수가 나왔다. 그런데 그 수는
 *   **파일에 있는 것**을 센 수다. **1차 오픈 ko 흐름에서 실제로 읽히는 것**이 분모여야
 *   오픈 날짜가 정해진다. 두 수는 같지 않다.
 *
 * ── ★**이 자가 따라간 층**(먼저 적는다 · 규율 ㉝) ────────────────────────────
 *   ⓐ **정적 참조 pass** — 네 층을 이 순서로 따라간다.
 *      1층 **모듈**   `public/*.html` 진입 → `import` 그래프(`tools/reachability.mjs`
 *                     `reachableModules()` 재사용) → **닿는 모듈 집합**. `web/`·`engine/`·`locale/` 를
 *                     가로지른다(★`0159` 가 파일 경계에서 다친 자리다).
 *      2층 **로더**   `web/contentClient.js` 의 `loadPack(locale,'<도메인>')` 을 감싼 export 이름을
 *                     뽑고, **그 이름을 부르는 자리가 닿는 모듈 안에 있나**를 본다 → 팩 도달.
 *      3층 **플래그** `locale/kr/config.json` 의 `features` 실값을 읽어 **등재된 표**(`FLAG_PACKS`)로
 *                     팩·블록을 끈다. ⚠️**추론이 아니라 등재다** — 표에 없는 게이트는 **못 본다**.
 *      4층 **블록**   팩의 최상위 키가 닿는 모듈 소스에 **리터럴로** 나타나나(`.key`·`'key'`).
 *                     i18n 은 키 토큰 참조(`golden-lint` 의 orphan 판정과 같은 방식).
 *   ⓑ **실브라우저 pass** — 목 백엔드 + Playwright 로 화면을 실제로 열고 `innerText` 를 모아
 *      셀 문자열이 **그 판에서 실제로 화면에 나왔나**를 본다.
 *
 * ── ★**두 수가 다른 이유**(둘 다 참이다) ─────────────────────────────────────
 *   ⓐ 는 **풀 전체**를 센다(그 풀이 열리면 언젠가 이 셀도 뽑힌다).
 *   ⓑ 는 **한 판에서 뽑힌 것**만 센다(결정론 픽이라 한 풀에서 1셀만 그려진다).
 *   ⇒ ⓑ ≪ ⓐ 가 정상이다. **ⓐ 가 오픈 전에 손봐야 할 분모**고, ⓑ 는 **한 판의 노출량**이다.
 *
 * ⚠️⚠️ **이 자가 원리적으로 못 보는 것**
 *   · **게이트는 등재분만** — `FLAG_PACKS` 밖의 조건(상태·날짜·확률)은 「닿는다」로 샌다.
 *   · **블록 리터럴은 단어일 뿐** — `hero`·`general` 같은 흔한 이름은 다른 뜻으로도 매치된다
 *     (거짓 「닿는다」 방향). 그래서 블록 축은 **보조**고, 팩·플래그 축이 주다.
 *   · **조립 문자열** — `t()`+리터럴·조사 결합은 원문과 화면 문자열이 다르다(실측 138줄).
 *     ⓑ 매칭이 슬롯(`{name}`)을 조각으로 갈라 보는 이유이자, 그래도 놓치는 자리다.
 *   · **ⓑ 는 목 백엔드**(`tools/mock-api.mjs`) — 실 PHP 가 아니다.
 *   · **vi 팩·`_` 파일** 은 분모 밖(ko 1차 오픈 범위).
 *
 *   node tools/copy-reach.mjs             # ⓐ 정적 참조
 *   node tools/copy-reach.mjs --browser   # ⓑ 실브라우저
 *   node tools/copy-reach.mjs --both
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';
import { isMain } from './_is-main.mjs';
import { reachableModules } from './reachability.mjs';
/* ★`0323` §3 1 (나) — 「오늘 입력/결과」 칸은 v1 1d 글자 도달을 센다. `#/today` 가 v2 오늘 면이면 **던진다**. */
import { expectShell } from './_today-shell-guard.mjs';
import { addSourceTokens, l7IsUsed } from '../.claude/skills/lumi-qa/golden-lint.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
export const CELL_MIN = 12;          // 감독 분모와 같은 기준(12자 이상 = 손댈 대상)
const hasHangul = (s) => /[가-힣]/.test(s);

/**
 * ★**등재 표** — 플래그가 끄는 팩·블록. 추론 금지(`reachability.NEVER_CONDITIONS` 와 같은 규약).
 * 값은 여기서 정하지 않는다 — `locale/kr/config.json` 의 **실값**을 읽어 적용한다.
 */
export const FLAG_PACKS = Object.freeze([
  { flag: 'premiumEnabled', packs: ['report'],
    why: '유료 리포트 본문 — CTA·티저·본문 전부 이 플래그 뒤 (web/app.js:3356·4242)' },
  { flag: 'discoveryWhyEnabled', packs: ['discovery'],
    why: '「왜 이렇게 나왔나요」 접기 — web/discoveryBlocks.js whyFoldFor() 가 첫 줄에서 반환' },
]);

/** JSON 트리 → [key, value] 리프. */
function leaves(node, path, acc) {
  if (Array.isArray(node)) { node.forEach((v, i) => leaves(v, `${path}[${i}]`, acc)); return; }
  if (node && typeof node === 'object') { for (const [k, v] of Object.entries(node)) leaves(v, path ? `${path}.${k}` : k, acc); return; }
  acc.push([path, node]);
}

/** 분모 — ko 셀(12자 이상 · 한글 포함). */
export function collectCells(locale = 'ko') {
  const out = [];
  const dir = join(ROOT, 'content', locale);
  if (existsSync(dir)) {
    for (const f of readdirSync(dir).filter((x) => /\.json$/.test(x) && !x.startsWith('_')).sort()) {
      let data; try { data = JSON.parse(readFileSync(join(dir, f), 'utf8')); } catch { continue; }
      const acc = []; leaves(data, '', acc);
      for (const [key, v] of acc) {
        if (typeof v !== 'string' || !hasHangul(v) || v.length < CELL_MIN) continue;
        out.push({ file: `content/${locale}/${f}`, pack: f.replace(/\.json$/, ''), key, block: key.split(/[.[]/)[0], text: v });
      }
    }
  }
  const i18nPath = join(ROOT, 'i18n', `${locale}.json`);
  if (existsSync(i18nPath)) {
    let data; try { data = JSON.parse(readFileSync(i18nPath, 'utf8')); } catch { data = null; }
    if (data) {
      const acc = []; leaves(data, '', acc);
      for (const [key, v] of acc) {
        if (typeof v !== 'string' || !hasHangul(v) || v.length < CELL_MIN) continue;
        out.push({ file: `i18n/${locale}.json`, pack: '(i18n)', key, block: key.split('.')[0], text: v });
      }
    }
  }
  return out;
}

/** 2층 — contentClient 의 export 로더 이름 → 팩 도메인. */
export function packLoaders(src) {
  const map = new Map();                       // 로더 export 이름 → 도메인
  const re = /export\s+(?:async\s+)?function\s+(\w+)\s*\(([\s\S]*?)\n\}/g;
  for (const m of src.matchAll(re)) {
    const body = m[2];
    for (const d of body.matchAll(/loadPack\(\s*\w+\s*,\s*['"]([\w-]+)['"]/g)) {
      const g = map.get(m[1]) || new Set(); g.add(d[1]); map.set(m[1], g);
    }
  }
  return map;
}

/**
 * 닿는 모듈 소스 모음(repo 상대경로 → 소스).
 * ⚠️★`reachableModules()` 는 **repo 상대경로를 키로 한 Map** 을 준다(절대경로 배열이 아니다).
 *   처음에 절대경로로 알고 읽었더니 **모듈 0 · 전 팩 「팩미로드」**가 나왔다 — 「0」이 대상이 아니라
 *   내 자였던 자리다(규율 ㉞). 그래서 아래는 **0 이면 터진다**: 조용한 0 을 다시 만들지 않는다.
 */
function reachableSources() {
  const mods = reachableModules();
  const out = new Map();
  for (const key of mods.keys()) {
    const rel = String(key).replace(/\\/g, '/');
    const abs = rel.startsWith(ROOT) ? rel : join(ROOT, rel);
    try { out.set(relative(ROOT, abs).replace(/\\/g, '/'), readFileSync(abs, 'utf8')); } catch { /* 못 읽으면 없는 것으로 */ }
  }
  if (!out.size) throw new Error('닿는 모듈 0 — reachableModules() 의 키 형태가 바뀌었다(조용한 0 금지)');
  return out;
}

/**
 * 4층 — 팩 최상위 블록이 소스에 **리터럴로** 나타나나.
 * ⚠️★첫 판에 `(?<![\w$])` 를 **점 앞에도** 걸었더니 `pack.animals` 가 안 잡혔다
 *   (점 앞 글자가 `k` 라 lookbehind 가 막는다) → `zodiac` 96셀이 통째로 「블록미참조」로 떨어졌다.
 *   **점 표기에는 앞 경계가 없다.** 뒤 경계만 본다. 따옴표형에만 앞 경계를 건다.
 */
export function blockRefRegex(b) {
  return new RegExp(`(?:\\.${b}(?![\\w$])|(?<![\\w$])['"\`]${b}['"\`.])`);
}

export function staticPass({ locale = 'ko' } = {}) {
  const cells = collectCells(locale);
  const sources = reachableSources();
  const ccPath = [...sources.keys()].find((p) => p.endsWith('web/contentClient.js'));
  const loaders = ccPath ? packLoaders(sources.get(ccPath)) : new Map();

  // 로더 호출부 — contentClient 자신은 제외(정의만 있는 자리를 호출로 세지 않는다).
  const reachedPacks = new Set();
  for (const [p, src] of sources) {
    if (p === ccPath) continue;
    for (const [name, domains] of loaders) {
      if (new RegExp(`(?<![\\w.])${name}\\s*\\(`).test(src)) for (const d of domains) reachedPacks.add(d);
    }
  }

  // 3층 — 플래그 실값(등재 표만).
  const cfgPath = join(ROOT, 'locale', 'kr', 'config.json');
  let features = {};
  try { features = (JSON.parse(readFileSync(cfgPath, 'utf8')).features) || {}; } catch { /* 없으면 게이트 0 */ }
  const offPacks = new Map();                  // 팩 → {flag, why}
  for (const row of FLAG_PACKS) {
    if (features[row.flag] === false) for (const p of row.packs) offPacks.set(p, row);
  }

  // 4층 — 블록/키 리터럴 참조.
  const allSrc = [...sources.values()].join('\n');
  const blockSeen = new Map();
  const refBlock = (b) => {
    if (blockSeen.has(b)) return blockSeen.get(b);
    const hit = blockRefRegex(b).test(allSrc);
    blockSeen.set(b, hit); return hit;
  };
  // ★키 토큰 문법·사용 판정은 **`golden-lint` 의 것을 빌린다**(사본 금지 — `0150`).
  //   ⚠️다만 **창은 다르다**: `golden-lint` 는 `web/`·`public/` 전체를 보고,
  //   여기는 **진입에서 닿는 모듈만** 본다(그게 이 조건의 축이다). 그래서 수집기만 빌리고
  //   대상은 내가 고른다 — 빌린 것과 좁힌 것을 섞지 않으려고 이 줄에 적어 둔다.
  const tokens = new Set();
  for (const src of sources.values()) addSourceTokens(tokens, src);
  const i18nUsed = (key) => l7IsUsed(tokens, key);

  for (const c of cells) {
    if (c.pack === '(i18n)') {
      c.verdict = i18nUsed(c.key.replace(/\[\d+\]$/, '')) ? '닿는다' : '키참조없음';
      continue;
    }
    if (offPacks.has(c.pack)) { c.verdict = '게이트오프'; c.gate = offPacks.get(c.pack); continue; }
    if (!reachedPacks.has(c.pack)) { c.verdict = '팩미로드'; continue; }
    c.verdict = refBlock(c.block) ? '닿는다' : '블록미참조';
  }
  return { cells, reachedPacks, loaders, offPacks, features, moduleCount: sources.size };
}

/* ── ⓑ 실브라우저 ─────────────────────────────────────────────────────────── */

/**
 * 1차 오픈 ko 흐름 — **등재된 걸음**(추론 아님).
 * `clicks` = 누를 버튼 **이름 조각**을 순서대로. ⚠️★**「보이는 마지막 버튼」으로는 안 된다** —
 *   실측(`_workspace/0160/probe2.mjs`): `#/today` 는 한 번 누르면 **상황 칩 화면**이 나오고
 *   결과는 두 번째 누름에서 나온다 · `#/couple` 의 마지막 버튼은 `혼자 시작하기`(방 만들기)라
 *   결과가 아니라 **대기실**로 간다 · `#/curious` 의 CTA 는 궁합 화면으로 **떠난다**(누르면 안 된다).
 *   이름으로 못 찾으면 **그 걸음은 안 눌린 채로 기록된다**(조용한 성공 금지 · `clicked` 로 표시).
 */
export const OPEN1_ROUTES = Object.freeze([
  ['홈', '#/'],
  ['오늘 입력', '#/today'],
  ['오늘 결과', '#/today', { clicks: ['오늘의 나 보기', '고르지 않고 바로 보기'] }],
  ['회사 입력', '#/today?s=work'],
  ['회사 결과', '#/today?s=work', { clicks: ['보기'] }],
  ['친목 입력', '#/couple?s=bond'],
  ['친목 결과', '#/couple?s=bond&p=p1', { clicks: ['케미 보기'] }],
  ['소개팅 입력', '#/couple?s=date'],
  ['소개팅 결과', '#/couple?s=date&p=p2', { clicks: ['시그널 보기', '케미 보기'] }],
  ['그 사람', '#/curious?p=p1'],
  ['사람 목록', '#/people'],
  ['사람 상세', '#/people/p1'],
  ['기록', '#/history'],
  ['설정', '#/settings'],
  ['약관', '#/legal/terms'],
  ['모임 입구', '#/party'],
  ['리추얼', '#/ritual'],
]);

/** 슬롯을 가른 조각 중 가장 긴 것이 화면에 있으면 「나왔다」로 센다(조립 문자열 대응). */
export function cellSeen(text, hay) {
  const parts = text.split(/\{[^}]*\}/g).map((s) => s.replace(/\s+/g, ' ').trim()).filter((s) => s.length >= 6);
  if (!parts.length) return hay.includes(text.replace(/\s+/g, ' ').trim());
  return parts.some((p) => hay.includes(p));
}

async function browserPass({ locale = 'ko' } = {}) {
  const { chromium } = await import('playwright');
  const { createServer } = await import('node:http');
  const { readFile } = await import('node:fs/promises');
  const { handleMockApi } = await import('./mock-api.mjs');
  const { fixedContextOptions, fixClock } = await import('./harness-clock.mjs');
  const PORT = 4231;
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
    if (url.pathname.startsWith('/api/')) {
      const handled = await handleMockApi(req, res, url).catch(() => { res.writeHead(500).end('{}'); return true; });
      if (handled) return;
    }
    if (url.pathname.endsWith('/config.js')) {
      // 리터럴 키로 표를 뒤지지 않는다(`silent read` — 없는 키면 조용히 `undefined` 가 나간다).
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end('window.LUMI_CONFIG = { apiBase: "", gaId: "" };\n'); return;
    }
    try {
      const abs = normalize(join(ROOT, decodeURIComponent(url.pathname)));
      if (!abs.startsWith(ROOT)) { res.writeHead(403).end('forbidden'); return; }
      const buf = await readFile(abs);
      const ext = abs.slice(abs.lastIndexOf('.')).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(buf);
    } catch { res.writeHead(404).end('not found'); }
  });
  await new Promise((ok) => server.listen(PORT, '127.0.0.1', ok));

  const SEED = {
    'lumi:anonId': 'anon_fixed_harness',
    'lumi:selfBirth': '1993-05-21', 'lumi:selfName': '민수',
    'lumi:selfGender': 'male', 'lumi:selfBirthHour': '9', 'lumi:ageConfirmed': '1',
    'lumi:people': JSON.stringify([
      { id: 'p1', nickname: '지훈', birth: '1995-08-15', relation: 'friend' },
      { id: 'p2', nickname: '서연', birth: '1994-03-02', relation: 'date' },
      { id: 'p3', nickname: '팀장님', birth: '1980-11-20', relation: 'work' },
    ]),
  };
  const browser = await chromium.launch();
  const perRoute = [];
  let hay = '';
  try {
    const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
    await fixClock(ctx);
    await ctx.addInitScript((s) => { try { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); } catch { /* 스토리지 미가용 */ } }, SEED);
    const page = await ctx.newPage();
    for (const [label, hash, opt = {}] of OPEN1_ROUTES) {
      await page.goto(`http://127.0.0.1:${PORT}/public/index.html${hash}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(700);
      if (hash.startsWith('#/today')) await expectShell(page, 'v1', `copy-reach ${label}`);
      const clicked = [];
      for (const want of (opt.clicks || [])) {
        const ok = await page.evaluate((nm) => {
          const btns = [...document.querySelectorAll('#app button')]
            .filter((x) => x.offsetParent && !/tap-hit/.test(x.className));
          const hit = btns.find((x) => (x.innerText || '').includes(nm));
          if (!hit) return false;
          hit.click(); return true;
        }, want).catch(() => false);
        clicked.push(`${want}${ok ? '' : '(못찾음)'}`);
        if (ok) await page.waitForTimeout(1500);
      }
      // 접힌 곳(details)도 편다 — 화면에 있으나 닫혀 있을 뿐이다.
      // 두 번 펴는 이유: 바깥이 열려야 안쪽 `details` 가 DOM 에 붙는 자리가 있다.
      for (let i = 0; i < 2; i++) {
        await page.evaluate(() => { document.querySelectorAll('details').forEach((d) => { d.open = true; }); }).catch(() => {});
        await page.waitForTimeout(500);
      }
      const txt = await page.evaluate(() => document.body.innerText || '').catch(() => '');
      const flat = txt.replace(/\s+/g, ' ');
      perRoute.push({ label, hash, chars: flat.length, clicked: clicked.join(' → ') });
      hay += ` ${flat}`;
    }
    await ctx.close();
  } finally { await browser.close().catch(() => {}); server.close(); }

  const cells = collectCells(locale);
  for (const c of cells) c.seen = cellSeen(c.text, hay);
  return { cells, perRoute, hayChars: hay.length };
}

/* ── 출력 ────────────────────────────────────────────────────────────────── */
const bar = () => console.log('─'.repeat(72));

function printStatic(r) {
  const cells = r.cells;
  console.log('\n=== ⓐ 정적 참조 — 「닿는가」 (지시 0160 조건 1) ===\n');
  console.log(`  따라간 층: 모듈(${r.moduleCount}) → 로더(${r.loaders.size}종) → 플래그(등재 ${FLAG_PACKS.length}행) → 블록/키`);
  console.log(`  플래그 실값(locale/kr/config.json): ${Object.entries(r.features).map(([k, v]) => `${k}=${v}`).join(' · ')}`);
  console.log(`  게이트 오프 팩: ${r.offPacks.size ? [...r.offPacks.keys()].join(' · ') : '없음'}`);
  bar();
  const tally = new Map();
  for (const c of cells) tally.set(c.verdict, (tally.get(c.verdict) || 0) + 1);
  console.log(`  분모(12자 이상 한글 셀) ${cells.length}`);
  for (const [k, n] of [...tally.entries()].sort((a, b) => b[1] - a[1]))
    console.log(`   ${k === '닿는다' ? '★' : ' '} ${k.padEnd(10)} ${String(n).padStart(5)}  ${((n / cells.length) * 100).toFixed(1)}%`);
  bar();
  console.log('  파일별 「닿는 셀 / 전체」');
  const perFile = new Map();
  for (const c of cells) {
    const g = perFile.get(c.file) || { hit: 0, all: 0, why: new Set() };
    g.all++; if (c.verdict === '닿는다') g.hit++; else g.why.add(c.verdict);
    perFile.set(c.file, g);
  }
  for (const [f, g] of [...perFile.entries()].sort((a, b) => b[1].all - a[1].all))
    console.log(`   ${g.hit === g.all ? ' ' : '!'} ${f.padEnd(32)} ${String(g.hit).padStart(4)} / ${String(g.all).padStart(4)}`
      + (g.why.size ? `   ← ${[...g.why].join(',')}` : ''));
  bar();
  console.log('  안 닿는 덩어리 (큰 것부터)');
  const chunk = new Map();
  for (const c of cells) {
    if (c.verdict === '닿는다') continue;
    const k = `${c.file} · ${c.verdict}${c.gate ? ` (${c.gate.flag}=false)` : ''}`;
    chunk.set(k, (chunk.get(k) || 0) + 1);
  }
  [...chunk.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20)
    .forEach(([k, n]) => console.log(`   ${String(n).padStart(5)}  ${k}`));
  for (const row of FLAG_PACKS)
    if (r.offPacks.has(row.packs[0])) console.log(`   · ${row.flag}=false → ${row.why}`);
}

function printBrowser(r) {
  console.log('\n=== ⓑ 실브라우저 — 「한 판에서 실제로 나왔는가」 ===\n');
  console.log(`  걸음 ${r.perRoute.length} · 모은 화면 글자 ${r.hayChars}`);
  r.perRoute.forEach((x) => console.log(`   ${x.label.padEnd(12)} ${x.hash.padEnd(26)} ${String(x.chars).padStart(6)}자${x.clicked ? `  [${x.clicked}]` : ''}`));
  bar();
  const seen = r.cells.filter((c) => c.seen).length;
  console.log(`  분모 ${r.cells.length} · ★화면에 나온 셀 ${seen} (${((seen / r.cells.length) * 100).toFixed(1)}%)`);
  const perFile = new Map();
  for (const c of r.cells) {
    const g = perFile.get(c.file) || { hit: 0, all: 0 }; g.all++; if (c.seen) g.hit++; perFile.set(c.file, g);
  }
  console.log('  파일별 「나온 셀 / 전체」');
  for (const [f, g] of [...perFile.entries()].sort((a, b) => b[1].hit - a[1].hit))
    console.log(`   ${g.hit ? '!' : ' '} ${f.padEnd(32)} ${String(g.hit).padStart(4)} / ${String(g.all).padStart(4)}`);
  console.log('  ⚠️ 이 걸음 목록 밖 — **모임 보드**(방을 만들어야 열린다 · `chemistry.json`)와 **유료 리포트**.'
    + ' 보드 판은 `tools/round-walk.mjs` 가 따로 건다. 여기 0 은 「없다」가 아니라 「이 판에서 안 걸었다」다.');
}

/**
 * ★**교집합 — 닿는 셀 ∩ 비유가 든 셀** (지시 `0162` 조건 1).
 *
 * ⛔**새 자를 만들지 않는다.** 이미 있는 두 출력을 **잇기만** 한다:
 *   `staticPass()`(닿는가) × `runGoldenLint` 의 `runBodyLint()`(비유가 들었나 · 사전 무수정).
 * ⚠️ 두 자의 분모가 다르다 — `staticPass` 는 **12자 이상 한글**, `runBodyLint` 는 **한글 리프 전량**.
 *   ⇒ 교집합의 분모는 **12자 이상 쪽**이고, 12자 미만 비유 셀은 **따로 센다**(감춰서 수를 예쁘게 만들지 않는다).
 */
export async function crossPass({ locale = 'ko' } = {}) {
  const { runBodyLint } = await import('../.claude/skills/lumi-qa/golden-lint.mjs');
  const a = staticPass({ locale });
  const body = runBodyLint({ locale });
  const metaKey = new Map();                       // "file:key" → [어휘…]
  for (const r of body.rows) {
    const k = `${r.file}:${r.key}`;
    const g = metaKey.get(k) || []; g.push(r.hit); metaKey.set(k, g);
  }
  const reach = a.cells.filter((c) => c.verdict === '닿는다');
  // ⚠️★첫 판은 「도달 분모에 **있기만** 하면」 비유-only 에서 뺐다 — 그래서 게이트오프 셀
  //   (report 381·discovery 65)이 통째로 빠져 **21** 이라는 헛수가 나왔다. 실제는 471.
  //   ★가르는 축은 「분모에 있나」가 아니라 **「닿나」**다.
  const verdictOf = new Map(a.cells.map((c) => [`${c.file}:${c.key}`, c.verdict]));
  const both = [], reachOnly = [], metaOnly = [];
  for (const [k, hits] of metaKey) {
    if (verdictOf.get(k) === '닿는다') continue;                  // 아래 루프가 센다
    metaOnly.push({ k, why: verdictOf.get(k) || '분모밖(12자 미만)', hits });
  }
  for (const c of reach) {
    const hits = metaKey.get(`${c.file}:${c.key}`);
    if (hits) both.push({ ...c, hits }); else reachOnly.push(c);
  }
  const shortMeta = metaOnly.filter((m) => m.why === '분모밖(12자 미만)');
  return { a, body, both, reachOnly, reach, metaOnly, shortMeta };
}

function printCross(x) {
  const perFile = new Map();
  for (const c of x.both) {
    const g = perFile.get(c.file) || { n: 0, words: new Map() };
    g.n++; for (const h of c.hits) g.words.set(h, (g.words.get(h) || 0) + 1);
    perFile.set(c.file, g);
  }
  console.log('\n=== ★교집합 — 닿는 셀 ∩ 비유가 든 셀 (지시 0162 조건 1) ===\n');
  console.log(`  ★**다시 써야 할 셀 ${x.both.length}**`);
  console.log(`   · 닿는데 비유 없는 셀      ${x.reachOnly.length}   (이번 대상 아님 — 말투는 따로 본다)`);
  const byWhy = new Map();
  for (const m of x.metaOnly) byWhy.set(m.why, (byWhy.get(m.why) || 0) + 1);
  console.log(`   · 비유인데 안 닿는 셀      ${x.metaOnly.length}   (⛔이번에 안 한다 — `
    + `${[...byWhy.entries()].sort((p, q) => q[1] - p[1]).map(([w, n]) => `${w} ${n}`).join(' · ')})`);
  console.log(`   · 닿는 셀 합              ${x.reach.length}   · 비유 셀 합 ${x.body.hitCells}`);
  bar();
  console.log('  파일별 (다시 쓸 셀 · 상위 어휘)');
  for (const [f, g] of [...perFile.entries()].sort((a, b) => b[1].n - a[1].n)) {
    const top = [...g.words.entries()].sort((p, q) => q[1] - p[1]).slice(0, 4).map(([w, n]) => `${w} ${n}`).join(' · ');
    console.log(`   ${f.padEnd(32)} ${String(g.n).padStart(4)}   ${top}`);
  }
  bar();
  console.log('★이 수는 **하한이지 총량이 아니다** — `L7_LEXICON` **18종에 든 어휘만** 센다.');
  console.log('  사전 밖 표본 20어 중 **16어가 실제로 쓰인다(합 699건)** — 그 몫은 이 수에 **안 들어 있다**');
  console.log('  (`_workspace/0160/l7-outside-lexicon.txt` · 문자 매칭이라 상한이고, 「사전 밖 전량」은 아무도 안 쟀다).');
  console.log(`  ⚠️ 「안 닿는 ${x.metaOnly.length}」 중 ${x.shortMeta.length} 은 **12자 미만이라 도달 분모 밖**이다 — `
    + '「게이트가 껐다」와 같은 칸에 넣지 않으려고 사유를 갈라 찍는다.');
  console.log(`  ★검산: 다시 쓸 ${x.both.length} + 안 닿는 ${x.metaOnly.length} = ${x.both.length + x.metaOnly.length} `
    + `= 비유 셀 합 ${x.body.hitCells}` + (x.both.length + x.metaOnly.length === x.body.hitCells ? ' ✓' : ' ✗ **안 맞는다**'));
}

if (isMain(import.meta.url)) {
  if (process.argv.includes('--cross')) {
    const x = await crossPass({});
    if (process.argv.includes('--json')) {
      console.log(JSON.stringify({ both: x.both.map((c) => ({ file: c.file, key: c.key, hits: c.hits, text: c.text })) }, null, 2));
    } else printCross(x);
    process.exit(0);
  }
  const wantB = process.argv.includes('--browser') || process.argv.includes('--both');
  const wantA = !process.argv.includes('--browser') || process.argv.includes('--both');
  let a = null, b = null;
  if (wantA) { a = staticPass({}); printStatic(a); }
  if (wantB) { b = await browserPass({}); printBrowser(b); }
  if (a && b) {
    bar();
    const reach = a.cells.filter((c) => c.verdict === '닿는다').length;
    const seen = b.cells.filter((c) => c.seen).length;
    console.log(`★두 수: 정적 ${reach} · 브라우저 ${seen} — 차이 ${reach - seen}`);
    console.log('  차이는 결함이 아니다: ⓐ 는 **풀 전체**(열리면 언젠가 뽑힌다), ⓑ 는 **이 한 판에서 뽑힌 것**.');
    console.log('  결정론 픽이라 한 풀에서 한 셀만 그려진다 — ⓑ ≪ ⓐ 가 정상이다.');
  }
  bar();
  console.log('★이 자가 못 보는 것 — 게이트는 등재분만(FLAG_PACKS 밖 조건은 「닿는다」로 샌다) · '
    + '블록 리터럴은 흔한 단어라 거짓 「닿는다」 방향 · 조립 문자열(실측 138줄)은 원문과 화면형이 다르다 · '
    + 'ⓑ 는 목 백엔드 · vi 팩과 12자 미만 라벨은 분모 밖.');
  process.exit(0);
}
