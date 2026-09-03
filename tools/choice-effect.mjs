/**
 * ★★**고르게 해 놓고 결과가 안 바뀌는 것** — 전수 (지시 `0160` 조건 3).
 *
 * Kenny: 「성별을 고르는데 무의미하다」 · 「상사와의 관계도 변하지 않는 듯하다」 ·
 *        「몇 정보들 자체가 고정되어 있는 듯하다」.
 *
 * ★**축의 정의** — 「값을 A→B 로 바꾸면 **화면에 나오는 문자열**이 바뀌나」.
 *   **바뀌는 글자 0 이면 그 컨트롤은 거짓말을 하고 있다**(고르게 해 놓고 아무것도 안 한다).
 *
 * ── ★**이 자가 따라간 층**(㉝) ──────────────────────────────────────────────
 *   1층 **입력 목록** — 사용자가 고를 수 있는 컨트롤을 **등재**한다(`CHOICES`). ★목록이 곧 분모다.
 *        추론하지 않는다 — 화면에 실제로 있는 컨트롤만, 근거(파일:줄)와 함께 적는다.
 *   2층 **적용** — 값을 `localStorage`(또는 클릭)로 A/B 로 놓고 같은 라우트를 **각각 새로 연다**.
 *   3층 **비교** — `document.body.innerText` 를 정규화(공백 접기)해 **문자 단위 diff** 로 잰다.
 *
 * ⚠️⚠️ **이 자가 원리적으로 못 보는 것**
 *   · **숫자만 바뀌는 축** — 점수·퍼센트가 바뀌면 「바뀌었다」로 센다. **문구가 바뀐 것과 구별하려면**
 *     `--words` 로 한글 어절 차이를 따로 본다(둘 다 찍는다).
 *   · **세션 임시 값** — 상대 성별처럼 저장되지 않는 값은 **클릭 경로**로만 잴 수 있다(`click` 필드).
 *   · **날짜 의존** — 시계는 `harness-clock` 으로 고정한다. 고정 안 하면 A/B 가 아니라 시각차를 잰다.
 *   · **엔진 내부** — 같은 문자열을 다른 이유로 골랐는지는 안 본다(화면만 본다).
 *
 *   node tools/choice-effect.mjs
 *   node tools/choice-effect.mjs --json
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from './_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PORT = 4251;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };

const BASE_SEED = {
  'lumi:anonId': 'anon_fixed_harness',
  'lumi:selfBirth': '1993-05-21',
  'lumi:selfName': '민수',
  'lumi:ageConfirmed': '1',
  'lumi:people': JSON.stringify([
    { id: 'p1', nickname: '지훈', birth: '1995-08-15', relation: 'friend' },
    { id: 'p2', nickname: '서연', birth: '1994-03-02', relation: 'date' },
    { id: 'p3', nickname: '팀장님', birth: '1980-11-20', relation: 'work' },
  ]),
};
const people = (relation) => JSON.stringify([
  { id: 'p1', nickname: '지훈', birth: '1995-08-15', relation },
  { id: 'p2', nickname: '서연', birth: '1994-03-02', relation: 'date' },
  { id: 'p3', nickname: '팀장님', birth: '1980-11-20', relation: 'work' },
]);

/**
 * ★**등재된 입력 목록 = 분모.** 각 행은 「이 컨트롤이 화면에 있다」는 근거를 든다.
 *   seed  : localStorage 로 놓는 값(A/B)
 *   clicks: 라우트를 연 뒤 눌러야 결과가 나오는 버튼 이름 조각
 *   after : A/B 를 **클릭으로** 놓는 경우(세션 임시 값) — 결과 화면에서 누른다
 */
export const CHOICES = Object.freeze([
  // ⚠️★근거는 **내용으로** 든다(`file:line` 금지 — 줄이 밀리면 조용히 빗나간다 · `position-refs`).
  { id: '성별(친목)', where: 'web/screens/friend.js `genderChip(...)` 3종(남/여/미선택)',
    route: '#/couple?s=bond&p=p1', clicks: ['케미 보기'],
    a: { 'lumi:selfGender': 'male' }, b: { 'lumi:selfGender': 'female' } },
  { id: '성별(친목·미선택↔남)', where: "web/screens/friend.js `genderChip('unset', …)`",
    route: '#/couple?s=bond&p=p1', clicks: ['케미 보기'],
    a: { 'lumi:selfGender': 'skip' }, b: { 'lumi:selfGender': 'male' } },
  { id: '성별(소개팅)', where: 'web/screens/dating-entry.js `genderBadge(gender)`',
    route: '#/couple?s=date&p=p2', clicks: ['케미 보기'],
    a: { 'lumi:selfGender': 'male' }, b: { 'lumi:selfGender': 'female' } },
  { id: '성별(오늘)', where: 'web/app.js 온보딩 `setSelfGender(v.gender)` — today 가 소비하나가 이 축',
    route: '#/today', clicks: ['오늘의 나 보기', '고르지 않고 바로 보기'],
    a: { 'lumi:selfGender': 'male' }, b: { 'lumi:selfGender': 'female' } },
  { id: '성별(설정 표시)', where: 'web/app.js `settingsRowValue` 의 gender 행',
    route: '#/settings',
    a: { 'lumi:selfGender': 'male' }, b: { 'lumi:selfGender': 'female' } },

  { id: '생시(오늘)', where: 'web/app.js buildHourOptions · 4주 사주',
    route: '#/today', clicks: ['오늘의 나 보기', '고르지 않고 바로 보기'],
    a: {}, b: { 'lumi:selfBirthHour': '9' } },

  { id: '관계(사람 상세)', where: 'web/savedPeople.js relation · People 4d',
    route: '#/people/p1',
    a: { 'lumi:people': people('friend') }, b: { 'lumi:people': people('work') } },
  { id: '관계(그 사람)', where: '#/curious 상대 관계 라벨',
    route: '#/curious?p=p1',
    a: { 'lumi:people': people('friend') }, b: { 'lumi:people': people('work') } },
  { id: '관계(회사 결과)', where: '회사 = work 관계 저장인 랭킹(Kenny 「상사와의 관계」)',
    route: '#/today?s=work', clicks: ['보기'],
    a: { 'lumi:people': people('friend') }, b: { 'lumi:people': people('work') } },

  { id: '성별(친목·상대까지)', where: 'web/app.js `friendGenderKey` — 둘 다 정해야 same/diff',
    route: '#/couple?s=bond&p=p1', clicks: ['케미 보기', '남성'],
    routeB: '#/couple?s=bond&p=p1', clicksB: ['케미 보기', '여성'],
    a: { 'lumi:selfGender': 'male' }, b: { 'lumi:selfGender': 'male' } },

  { id: '이름(오늘 결과)', where: 'web/app.js setSelfName',
    route: '#/today', clicks: ['오늘의 나 보기', '고르지 않고 바로 보기'],
    a: { 'lumi:selfName': '민수' }, b: { 'lumi:selfName': '가나다' } },
  { id: '이름(홈)', where: '홈 인사 헤더의 「나」 이름',
    route: '#/',
    a: { 'lumi:selfName': '민수' }, b: { 'lumi:selfName': '가나다' } },
  { id: '이름(설정)', where: 'settings 부르는 이름 행',
    route: '#/settings',
    a: { 'lumi:selfName': '민수' }, b: { 'lumi:selfName': '가나다' } },

  { id: '상황(오늘↔회사)', where: '홈 상황 타일(불변 #4)',
    route: '#/today', clicks: ['오늘의 나 보기', '고르지 않고 바로 보기'],
    routeB: '#/today?s=work', clicksB: ['보기'], a: {}, b: {} },
  { id: '상황(친목↔소개팅)', where: '홈 상황 타일',
    route: '#/couple?s=bond&p=p1', clicks: ['케미 보기'],
    routeB: '#/couple?s=date&p=p1', clicksB: ['케미 보기'], a: {}, b: {} },

  { id: '상황 칩(사람↔일)', where: 'web/context.js resolveDailySituation · C-3 칩',
    route: '#/today', clicks: ['오늘의 나 보기', '사람 사이', '이걸로'],
    routeB: '#/today', clicksB: ['오늘의 나 보기', '하려던 일', '이걸로'], a: {}, b: {} },

  { id: '생년월일', where: '내 정보 — 결정론 시드의 축(대조군)',
    route: '#/today', clicks: ['오늘의 나 보기', '고르지 않고 바로 보기'],
    a: { 'lumi:selfBirth': '1993-05-21' }, b: { 'lumi:selfBirth': '1979-02-03' } },
]);

function startServer() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
    if (url.pathname.endsWith('/config.js')) {
      // 리터럴 키로 표를 뒤지지 않는다(`silent read` — 없는 키면 조용히 `undefined` 가 나간다).
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end('window.LUMI_CONFIG = { apiBase: "", gaId: "" };\n'); return;
    }
    try {
      const abs = normalize(join(ROOT, decodeURIComponent(url.pathname)));
      if (!abs.startsWith(ROOT)) { res.writeHead(403).end('forbidden'); return; }
      const buf = await readFile(abs);
      res.writeHead(200, { 'Content-Type': MIME[abs.slice(abs.lastIndexOf('.')).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(buf);
    } catch { res.writeHead(404).end('not found'); }
  });
  return new Promise((ok) => server.listen(PORT, '127.0.0.1', () => ok(server)));
}

/** 한글 어절 집합 차이 — 「숫자만 바뀐 것」과 「문구가 바뀐 것」을 가른다. */
export function wordDelta(a, b) {
  const w = (s) => new Set((s.match(/[가-힣]{2,}/g) || []));
  const A = w(a), B = w(b);
  let only = 0;
  for (const x of A) if (!B.has(x)) only++;
  for (const x of B) if (!A.has(x)) only++;
  return only;
}
/** 문자 수준 차이(길이차 + 공통 접두/접미 밖 길이). 정확한 편집거리가 아니라 **하한**이다. */
export function charDelta(a, b) {
  if (a === b) return 0;
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  let j = 0; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return Math.max(a.length, b.length) - i - j;
}

/**
 * ⚠️★**A/B 는 반드시 새 컨텍스트에서 연다.**
 *   첫 판에 한 페이지에서 `localStorage` 만 갈아 끼우고 같은 해시로 `goto` 했더니
 *   **해시가 같아 리로드가 안 일어나** 화면이 그대로였다 — 실측(`_workspace/0160/probe3.mjs`):
 *   저장소는 `female/ZZZ` 인데 화면은 `남성/AAA`. 그 판에서 「안 바뀌는 축 8」이 나왔고
 *   그 8 중 다섯은 **내 자였다**(규율 ㉞ — 「0」은 발견이 아니다).
 */
async function renderOnce(browser, mk, { route, clicks = [], seed }) {
  const ctx = await mk(seed);
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${PORT}/public/index.html${route}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(800);
  const trail = [];
  for (const want of clicks) {
    const ok = await page.evaluate((nm) => {
      const btns = [...document.querySelectorAll('#app button')].filter((x) => x.offsetParent && !/tap-hit/.test(x.className));
      const hit = btns.find((x) => (x.innerText || '').includes(nm));
      if (!hit) return false;
      hit.click(); return true;
    }, want).catch(() => false);
    trail.push(ok ? want : `${want}(못찾음)`);
    if (ok) await page.waitForTimeout(1300);
  }
  await page.evaluate(() => { document.querySelectorAll('details').forEach((d) => { d.open = true; }); }).catch(() => {});
  await page.waitForTimeout(300);
  const txt = await page.evaluate(() => document.body.innerText || '').catch(() => '');
  await ctx.close();
  return { text: txt.replace(/\s+/g, ' ').trim(), trail };
}

export async function run() {
  const { chromium } = await import('playwright');
  const { fixedContextOptions, fixClock } = await import('./harness-clock.mjs');
  const server = await startServer();
  const browser = await chromium.launch();
  const rows = [];
  const mk = async (seed) => {
    const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
    await fixClock(ctx);
    await ctx.addInitScript((s) => { try { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); } catch { /* noop */ } }, seed);
    return ctx;
  };
  try {
    for (const c of CHOICES) {
      const A = await renderOnce(browser, mk, { route: c.route, clicks: c.clicks || [], seed: { ...BASE_SEED, ...c.a } });
      const B = await renderOnce(browser, mk, { route: c.routeB || c.route, clicks: c.clicksB || c.clicks || [], seed: { ...BASE_SEED, ...c.b } });
      rows.push({ id: c.id, where: c.where,
        chars: charDelta(A.text, B.text), words: wordDelta(A.text, B.text),
        lenA: A.text.length, lenB: B.text.length,
        trailA: A.trail.join('→'), trailB: B.trail.join('→'),
        stuck: /못찾음/.test(A.trail.join('') + B.trail.join('')) });
    }
  } finally { await browser.close().catch(() => {}); server.close(); }
  return rows;
}

if (isMain(import.meta.url)) {
  const rows = await run();
  if (process.argv.includes('--json')) { console.log(JSON.stringify(rows, null, 2)); process.exit(0); }
  console.log('\n=== 고르게 해 놓고 결과가 바뀌나 — 등재 입력 전수 (지시 0160 조건 3) ===\n');
  console.log(`  분모 = 등재된 입력 ${CHOICES.length}개 (목록이 곧 분모 · 추론 아님)`);
  console.log('  잰 것 = 같은 라우트를 A/B 로 각각 새로 열어 화면 문자열을 비교');
  console.log('─'.repeat(84));
  console.log(`  ${'입력'.padEnd(22)} ${'문자차'.padStart(7)} ${'어절차'.padStart(7)}  판정`);
  for (const r of rows) {
    const verdict = r.stuck ? '판정불가(버튼 못찾음)'
      : r.chars === 0 ? '★안 바뀐다'
        : r.words === 0 ? '수치만 바뀐다(문구 0)'
          : '바뀐다';
    console.log(`  ${r.id.padEnd(22)} ${String(r.chars).padStart(7)} ${String(r.words).padStart(7)}  ${verdict}`);
  }
  console.log('─'.repeat(84));
  const dead = rows.filter((r) => !r.stuck && r.chars === 0);
  const numOnly = rows.filter((r) => !r.stuck && r.chars > 0 && r.words === 0);
  const stuck = rows.filter((r) => r.stuck);
  console.log(`  ★안 바뀌는 축 ${dead.length} · 수치만 ${numOnly.length} · 바뀌는 축 ${rows.length - dead.length - numOnly.length - stuck.length} · 판정불가 ${stuck.length}`);
  for (const r of dead) console.log(`   ✖ ${r.id} — ${r.where} (A ${r.lenA}자 · B ${r.lenB}자 · 완전 동일)`);
  for (const r of stuck) console.log(`   ? ${r.id} — A[${r.trailA}] B[${r.trailB}]`);
  console.log('─'.repeat(84));
  console.log('★이 자가 못 보는 것 — 세션 임시 값(상대 성별)은 클릭 경로가 있어야 잰다 · '
    + '같은 문자열을 다른 이유로 골랐는지는 안 본다 · 문자차는 편집거리가 아니라 **하한** · '
    + '⛔**세는 회차다 — 여기서 아무것도 지우지 않는다.**');
  process.exit(0);
}
