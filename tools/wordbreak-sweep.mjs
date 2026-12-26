/**
 * §59-2 — **어절 중간 줄바꿈 전 표면 스윕**(430px).
 *
 * 한 화면에서 잡힌 결함이 "그 화면만의 것"인지 **전 표면 공통**인지는 전수로만 갈린다.
 * `word-break: keep-all` 은 상속 속성이라 `body` 1곳이면 원리적으로 전부 덮이지만,
 * **원리는 증거가 아니다** — 실제로 라우트를 돌며 라인박스를 재서 0 을 보인다.
 *
 * ★원자료(재현성 비교 대상) = **stdout 의 표 + `_workspace/wordbreak-sweep.json`**.
 *   PNG 는 안 찍는다(이 하네스는 픽셀을 안 본다).
 *
 * ★관측 대상(= 이 검사가 보는 것)
 *   ① 표면당 **어절 중간 줄바꿈 건수** — 텍스트 노드의 라인 시작 인덱스 앞 문자가 공백인가.
 *   ② `word-break` 계산값이 `keep-all` 이 **아닌** 요소 수(= author 규칙이 상속을 덮은 곳).
 *      0 이 목표가 아니다 — URL·이름 조합처럼 **일부러 덮은 곳**이 있다. 그래서 **목록으로** 찍는다.
 *   ③ 가로 넘침(`documentElement.scrollWidth > 뷰포트`) — keep-all 이 만든 회귀를 잡는 반대 방향 검사.
 *
 * ★안 보는 것(좁힌 범위를 출력에도 적는다 — 상위 조항 ①)
 *   · 줄 수·리듬·고아 단어 — 사람이 캡처로 본다.
 *   · 폼 제출 뒤 **결과 뷰**는 work(3b) 만 연다(나머지는 진입 화면 상태만 · 오늘은 v2 걸음 ① 착지만).
 *   · vi 로케일 · 다크 모드 · 실 API 화면(모임 보드 실합류).
 *
 *   node tools/wordbreak-sweep.mjs [--repeat=1]
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { fixedContextOptions, fixClock, clockBanner } from './harness-clock.mjs';
import { expectShell } from './_today-shell-guard.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const OUT = join(ROOT, '_workspace');
const PORT = 5237;
const BASE = `http://127.0.0.1:${PORT}`;
const VW = 430;
const REPEAT = Number((process.argv.find((a) => a.startsWith('--repeat=')) || '--repeat=1').split('=')[1]);

/** 표면 목록 — `web/app.js resolve()` 의 라우트 전수 + 무설치 합류(별도 문서). */
const SURFACES = [
  { id: 'home', url: '#/' },
  /* ★(가) `0323` §3 1 — `#/today?s=bored`(생일 심음)는 교체(2b1f6e0) 뒤 **v2 오늘 면**이다. 옛 두 줄
   *   `today-entry`·`today-result` 는 v1 1d 이름으로 v2 를 쟀고 `submit` 은 버튼이 없어 조용히 건너뛰었다.
   *   ⇒ 사실대로 한 줄(`v2-today` · 걸음 ① 착지)로 다시 쓰고 `shell: 'v2'` 로 **껍질을 단언**한다(아니면 던진다).
   *   ⚠️안 보는 것: v2 걸음 ②~④(누름으로만 닿는다). `render-coverage` 는 이 주소로 `#/today` 커버를 센다(주소 불변). */
  { id: 'v2-today', url: '#/today?s=bored', shell: 'v2' },
  { id: 'work-entry', url: '#/today?s=work' },
  { id: 'work-result', url: '#/today?s=work', submit: true },
  { id: 'friend-entry', url: '#/couple?s=bond' },
  { id: 'dating-entry', url: '#/couple?s=date' },
  { id: 'curious', url: '#/curious' },
  { id: 'party', url: '#/party' },
  { id: 'share', url: '#/share' },
  { id: 'people', url: '#/people' },
  { id: 'report-archive', url: '#/report' },
  { id: 'history', url: '#/history' },
  /* ★★**고침**(2026-09-12 · `0232` 조건 2-b) — 이 줄이 `f88d4a6`(2026-08-11)부터 **`SyntaxError`** 였다.
   *   그 커밋은 「`#/ritual` 을 wordbreak-sweep 경로에 **추가**」가 의도였는데(커밋 메시지 그대로),
   *   **있던 `settings` 줄을 뭉개서** `{ id: 'settings', url: '#/ritual', '#/settings' }` 가 됐다
   *   — 객체 리터럴에 **떠도는 문자열** 하나. ⇒ 의도대로 **두 줄로** 되돌린다(지어낸 것이 아니라 **복원**이다).
   *   ⚠️★그 커밋은 같은 글에서 「라우트 12 · 도는 것 12 · **안 도는 것 0**」이라고 적었다 —
   *     **방금 자기가 깨뜨린 파일을 긁어서 낸 수**였다. 그 수는 **적힌 순간에 이미 거짓**이었다. */
  { id: 'ritual', url: '#/ritual' },
  { id: 'settings', url: '#/settings' },
  { id: 'move', url: '#/move', seed: { 'lumi:flagOverrides': '{"v2Move":true}' } }, // behind v2Move: walked with the flag on
  { id: 'legal-privacy', url: '#/legal/privacy' },
  { id: 'legal-terms', url: '#/legal/terms' },
  { id: 'birth-later', url: '#/birth' },
  { id: 'notfound', url: '#/zzz-no-such-route' },
  { id: 'join', url: null, path: '/public/join.html' },
];

/** 고정 상태 변수 — `tools/verify-w3-lead.mjs` 와 **같은 시드**(창 밖 변수 동일 고정). */
const SEED = {
  'lumi:anonId': 'anon_fixed_harness',
  'lumi:selfBirth': '1988-01-15',
  'lumi:selfName': '예시',
  'lumi:selfGender': 'male',
  'lumi:ageConfirmed': '1',
};

/**
 * 라인박스 감사 — `tools/verify-w3-lead.mjs LINEBREAK_AUDIT` 와 **같은 알고리즘**(문서 전체 판).
 * 텍스트 노드의 각 문자에 Range 를 걸어 top 이 바뀌는 지점 = 줄 시작. 앞 문자가 공백이 아니면 위반.
 * 제외: 노드 첫 문자(<br>·블록 경계) · 한글 0 인 노드 · 공백 0 인 문자열(URL·이름 조합).
 */
const AUDIT = (vw) => {
  const hits = [];
  const punct = [];
  const HAN = (c) => /[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(c);
  let nodes = 0;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    const s = n.nodeValue;
    if (!/[가-힣]/.test(s) || !/\s/.test(s)) continue;
    if (!n.parentElement || !n.parentElement.getClientRects().length) continue;
    nodes += 1;
    const r = document.createRange();
    let prevTop = null;
    for (let i = 0; i < s.length; i += 1) {
      if (/\s/.test(s[i])) continue;
      r.setStart(n, i);
      r.setEnd(n, i + 1);
      const rect = r.getClientRects()[0];
      if (!rect) continue;
      const top = Math.round(rect.top);
      if (prevTop !== null && top > prevTop && i > 0 && !/\s/.test(s[i - 1])) {
        const rec = {
          where: n.parentElement.tagName.toLowerCase()
            + (typeof n.parentElement.className === 'string' && n.parentElement.className.trim()
              ? `.${n.parentElement.className.trim().split(/\s+/)[0]}` : ''),
          broke: `${s.slice(Math.max(0, i - 6), i)} / ${s.slice(i, i + 6)}`,
        };
        // ★관측 대상을 **재려는 것에 맞춘다**(상위 조항 ①). 신고된 결함은 "낱말 한가운데" =
        //   **한글 음절끼리** 갈라진 것("이상/하지" · "오/늘은" · "가/볍게").
        //   경계 한쪽이 구두점이면(`의료/·법률` · `저장소/(local` · `LEGAL-/REVIEW`)
        //   그건 UAX-14 가 허용하는 정상 분리라 **다른 채널로 세서 적는다** — 버리지 않는다.
        if (HAN(s[i - 1]) && HAN(s[i])) hits.push(rec);
        else punct.push(rec);
      }
      if (prevTop === null || top > prevTop) prevTop = top;
    }
  }

  // ② 상속을 덮은 곳 — **개수가 아니라 목록**(의도된 예외를 세고 적는다).
  const overrides = {};
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none') continue;
    if (cs.wordBreak === 'keep-all') continue;
    if (!el.getClientRects().length) continue;
    const key = `${el.tagName.toLowerCase()}${typeof el.className === 'string' && el.className.trim() ? `.${el.className.trim().split(/\s+/)[0]}` : ''}=${cs.wordBreak}`;
    overrides[key] = (overrides[key] || 0) + 1;
  }

  // ③ 가로 넘침 — keep-all 이 만들 수 있는 회귀의 반대 방향.
  const docOverflow = document.documentElement.scrollWidth - vw;
  const wide = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none') continue;
    if (cs.overflowX === 'auto' || cs.overflowX === 'scroll') continue; // 의도된 가로 스크롤(.row-scroll)
    if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0) {
      wide.push(`${el.tagName.toLowerCase()}${typeof el.className === 'string' && el.className.trim() ? `.${el.className.trim().split(/\s+/)[0]}` : ''} ${el.scrollWidth}>${el.clientWidth}`);
    }
  }
  return { nodes, hits, punct, overrides, docOverflow, wide: wide.slice(0, 8), wideCount: wide.length };
};

const dev = spawn(process.execPath, [join(ROOT, 'tools', 'dev-server.mjs'), '--port', String(PORT)], {
  env: { ...process.env, LUMI_MOCK_DETERMINISTIC: '1' },
  cwd: ROOT,
  stdio: ['ignore', 'pipe', 'pipe'],
});
await new Promise((r) => dev.stdout.on('data', (b) => String(b).includes(String(PORT)) && r()));

async function visit(browser, s) {
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: VW, height: 932 } }));
  await fixClock(ctx);
  await ctx.addInitScript((seed) => {
    localStorage.clear();
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
  }, { ...SEED, ...s.seed });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const url = s.path ? `${BASE}${s.path}` : `${BASE}/public/index.html${s.url}`;
  await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(700);
  if (s.shell) await expectShell(page, s.shell, `wordbreak-sweep ${s.id}`);
  if (s.submit) {
    const b = page.locator('[data-act="submit"]');
    if (await b.count()) await b.first().click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(900);
  }
  // 접기(<details>)를 전부 펼쳐 **숨은 텍스트까지** 잰다 — 안 펴면 관측 대상이 화면보다 좁다.
  await page.evaluate(() => { for (const d of document.querySelectorAll('details')) d.open = true; });
  await page.waitForTimeout(250);
  const res = await page.evaluate(AUDIT, VW);
  await ctx.close();
  return { ...res, errors };
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
console.log(`${clockBanner()} · 뷰포트 ${VW}px · 표면 ${SURFACES.length}개 · 반복 ${REPEAT}회`);
console.log('관측 = ①어절 중간 줄바꿈 ②word-break 상속 덮음(목록) ③가로 넘침\n');

let fail = 0;
const all = [];
for (let r = 0; r < REPEAT; r += 1) {
  const one = {};
  for (const s of SURFACES) one[s.id] = await visit(browser, s);
  all.push(one);
}
await browser.close();
dev.kill();

const overrideTotals = {};
let totalNodes = 0;
let totalHits = 0;
let totalPunct = 0;
const punctSamples = [];
for (const s of SURFACES) {
  const runs = all.map((a) => a[s.id]);
  const hits = runs.flatMap((x) => x.hits);
  const errs = runs.flatMap((x) => x.errors);
  totalPunct += runs[0].punct.length;
  for (const p of runs[0].punct) punctSamples.push(`${s.id}: <${p.where}> "${p.broke}"`);
  const d = runs[0];
  totalNodes += d.nodes;
  totalHits += hits.length;
  for (const [k, v] of Object.entries(d.overrides)) overrideTotals[k] = (overrideTotals[k] || 0) + v;
  if (hits.length) fail += 1;
  if (d.docOverflow > 0) fail += 1;
  if (errs.length) fail += 1;
  const flag = hits.length ? '**✗**' : '✓';
  console.log(
    `${flag} ${s.id.padEnd(15)} 한글 텍스트노드 ${String(d.nodes).padStart(3)} · 어절잘림 ${hits.length}`
    + ` · 구두점분리 ${d.punct.length}`
    + ` · 가로넘침 ${d.docOverflow > 0 ? `**+${d.docOverflow}px**` : '0'}`
    + ` · 내부넘침 ${d.wideCount} · pageerror ${errs.length}`,
  );
  if (hits.length) for (const h of hits.slice(0, 5)) console.log(`      <${h.where}> "${h.broke}"`);
  if (d.wideCount) console.log(`      내부넘침 예: ${d.wide.join(' · ')}`);
  if (errs.length) for (const e of errs.slice(0, 3)) console.log(`      ERROR ${e}`);
}

console.log(`\n합계 — 표면 ${SURFACES.length} · 한글 텍스트노드 ${totalNodes} · **어절 중간 줄바꿈 ${totalHits}건**`);
console.log(`\n구두점 인접 분리 ${totalPunct}건 — FAIL 아님(UAX-14 허용). 세고 적는다:`);
if (!punctSamples.length) console.log('   (없음)');
for (const p of punctSamples) console.log(`   ${p}`);
console.log('\nword-break 상속을 덮은 요소(= 의도된 예외. 개수만 세면 무엇인지 안 보인다):');
const ov = Object.entries(overrideTotals).sort((a, b) => b[1] - a[1]);
if (!ov.length) console.log('   (없음 — 전 표면이 body 의 keep-all 을 그대로 상속)');
for (const [k, v] of ov) console.log(`   ${v}× ${k}`);

console.log('\n⚠️ 이 스윕이 **안 보는 것**: 줄 수·리듬·고아 단어(사람이 캡처로) · vi 로케일 · 다크 모드 ·');
console.log('   실 API 결과 화면(모임 보드 실합류·유료 리포트 결제 후) · 폼 제출 결과는 work 만 · 오늘 = v2 걸음 ① 착지만.');

writeFileSync(join(OUT, 'wordbreak-sweep.json'), JSON.stringify(all, null, 2));
console.log(`\n원자료 → _workspace/wordbreak-sweep.json`);
console.log(`${fail ? `**${fail} FAIL**` : '0 FAIL'}`);
process.exit(fail ? 1 : 0);
