/**
 * v2 상대 칸 셋의 **안 읽힌 생일 = 한 문장** 잠금 — ★판정 `0366 §14-2` 1 · 1′ · 1″ · 5 · OPEN-1 (162) · design.md §10 인라인 층.
 *
 *   면 셋 = 궁합 상대 칸(`#/v2/couple`) · 그 사람 보기(`#/v2/curious`) · 보드(`#/v2/board`) · 입력 둘 = 덜 적음(199502) · 빈칸 ·
 *   「다음」(보드 = 「사이 보기」)을 **두 번** 누른다 · 430 · 360 · 플래그 켠 컨텍스트(lumi:flagOverrides) · N=3 같은 값.
 *   B1 ★누른 뒤 새로 보이는 줄 = **1** (쌓임 0 — 앞 판 궁합 · 그 사람 보기는 누를 때마다 한 줄씩 쌓였다)
 *   B2 ★그 줄의 글 = KO `birth.fillAll` (앞 판 = 라벨 글자 `v2steps.birthLabel` 한 단어 · 무엇을 하라는지가 없다)
 *   B3 ★자리 = 「다음」 바로 위(그 줄의 다음 형제 = 실제 「다음」 단추 · 보드 선례 꼴)
 *   B4 ★궁합 · 그 사람 보기 = 생년월일 칸에 글자가 오면 그 줄이 걷힌다(보이는 새 줄 0)
 *   B5a ★360 궁합 = 누른 뒤 그 줄 전체가 보이는 창(0 .. 창 높이 − 탭바) 안 — **누른 자리 그대로**(Playwright 클릭이 「다음」 을 굴린 그 스크롤).
 *   B5b ★360 궁합 · 빈칸(칸을 안 건드림 = 피커 닫힘) = 그 줄 **위 끝** < 스크롤 0 의 첫 화면 끝(판정 §14-2 5 꼴) — 앞 판은 「다음」 아래라 804 ≥ 743.
 *      ⚠️아래 끝 ≤ 첫 화면 끝(위임 글 꼴)은 **수만**(진단 줄 docBottom) — 360 은 「다음」 위 끝이 이미 첫 화면 끝 12.8 px 위라
 *      그 자리에 선 한 줄(19.5)의 아래 끝은 첫 화면 밖이다(0366 VN 실측 749.7 > 743). 덜 적음은 칸을 채우며 피커가 열려 「다음」 이 아래로 간다 — B5a 만 문다.
 *   집계 = 어긋난 자리 **이름** 수(0 이어야 초록 · 원자료는 진단 줄).
 *
 *   제출 단추 = 접근 이름(role button · 이름 = KO 의 그 면 단추 글자)으로 집는다 — ⛔data-act · 클래스로 집지 않는다 ·
 *   못 찾거나 둘 이상이면 **던진다**(조용히 삼킨 클릭이 「노트 없음」 으로 읽히는 길 0 · OPEN-1 (163)).
 *   새 줄 = 누르기 전 화면에 있던 요소를 표지한 뒤, 누른 뒤 **보이는 잎 요소** 중 표지 없는 것(클래스 · 글자로 고르지 않는다).
 *
 * ⚠️★이 자가 안 보는 것: 보드의 「칸 입력 뒤 걷힘」(판정 1″ 「보드는 글자만」 — 보드는 다시 누를 때 걷힌다 · 수만 적는다) ·
 *   음력 오류 둘(피커 인라인 · 이 줄과 다른 층) · 방 안 상대 칸 · VN(달력 피커 0) · 다크 · 자판 열린 상태 ·
 *   스크롤 0 에서 그 줄이 첫 화면 안인지(360 은 「다음」 이 이미 첫 화면 밖이라 그 위 줄도 밖일 수 있다 — 수만 · B5 는 누른 자리 기준).
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject. PNG 는 env `LUMI_VN_OUT` 이 있을 때만 그 자리에.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(await readFile(join(ROOT, 'i18n', 'ko.json'), 'utf8'));
const J = (x) => JSON.stringify(x);
const OUT = process.env.LUMI_VN_OUT || '';

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf',
};
function serve() {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent((req.url || '/').split('?')[0]);
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(body);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      resolve({ server, base: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

const SEED = {
  'lumi:anonId': 'anon_fixed_0366vn', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-05-17', 'lumi:selfBirthHour': '10',
  'lumi:flagOverrides': J({ v2CoupleDoor: true }),
};

/** 면 셋 — 주소 · 생년월일 칸 선택자 · 제출 단추 이름(KO) · 칸 입력 뒤 걷힘을 문다(B4)? */
const SURFACES = Object.freeze([
  Object.freeze({ id: 'couple', hash: '#/v2/couple', births: '#v2c-target', go: KO.v2steps.next, clearsOnInput: true }),
  Object.freeze({ id: 'curious', hash: '#/v2/curious', births: '#v2cur-target', go: KO.v2steps.next, clearsOnInput: true }),
  Object.freeze({ id: 'board', hash: '#/v2/board', births: '[id^="v2b-member"]', go: KO.v2steps.boardStart, clearsOnInput: false }),
]);
const CASES = Object.freeze([Object.freeze({ id: 'short', value: '199502' }), Object.freeze({ id: 'empty', value: '' })]);
const SIZES = Object.freeze([[430, 932], [360, 800]]);

for (const s of SURFACES) if (typeof s.go !== 'string' || !s.go) throw new Error(`KO 단추 글자 없음 — ${s.id}`);
if (typeof KO.birth.fillAll !== 'string' || !KO.birth.fillAll) throw new Error('KO birth.fillAll 없음');

/** 누르기 전 — **보이는** 요소에 표지(페이지 안 · 숨어 있다가 선 줄도 「새 줄」 로 잡히게). */
function markBefore() {
  const vis = (el) => {
    const b = el.getBoundingClientRect();
    if (b.height <= 0 || b.width <= 0) return false;
    for (let e = el; e; e = e.parentElement) {
      if (e.hidden) return false;
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    }
    return true;
  };
  for (const el of document.querySelectorAll('body *')) if (vis(el)) el.setAttribute('data-vn-before', '');
  return true;
}

/** 누른 뒤 새 줄에 표지 — 칸 입력 뒤 그 줄이 아직 보이는지 센다(입력이 여는 피커 요소는 안 센다). */
function markFresh() {
  const vis = (el) => {
    const b = el.getBoundingClientRect();
    if (b.height <= 0 || b.width <= 0) return false;
    for (let e = el; e; e = e.parentElement) {
      if (e.hidden) return false;
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    }
    return true;
  };
  const fresh = [...document.querySelectorAll('body *')]
    .filter((el) => !el.hasAttribute('data-vn-before') && el.children.length === 0 && el.textContent.trim() && vis(el));
  for (const el of fresh) el.setAttribute('data-vn-fresh', '');
  return fresh.length;
}

/** 표지한 새 줄 중 아직 보이는 수. */
function freshStillVisible() {
  const vis = (el) => {
    if (!el.isConnected) return false;
    const b = el.getBoundingClientRect();
    if (b.height <= 0 || b.width <= 0) return false;
    for (let e = el; e; e = e.parentElement) {
      if (e.hidden) return false;
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    }
    return true;
  };
  return [...document.querySelectorAll('[data-vn-fresh]')].filter(vis).length;
}

/** 누른 뒤 새로 보이는 잎 요소(표지 없음 · 글자 있음 · 보임)와 자리 · 첫 화면 끝(페이지 안 · 바깥 변수 0). */
function readAfter(goName) {
  const r1 = (x) => Math.round(x * 10) / 10;
  const vis = (el) => {
    if (!el.isConnected) return false;
    const b = el.getBoundingClientRect();
    if (b.height <= 0 || b.width <= 0) return false;
    for (let e = el; e; e = e.parentElement) {
      if (e.hidden) return false;
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    }
    return true;
  };
  const buttons = [...document.querySelectorAll('button')].filter((b) => vis(b) && b.textContent.trim() === goName);
  const go = buttons.length === 1 ? buttons[0] : null;
  const fresh = [...document.querySelectorAll('body *')]
    .filter((el) => !el.hasAttribute('data-vn-before') && el.children.length === 0 && el.textContent.trim() && vis(el));
  const tab = document.querySelector('nav.tabbar');
  const tabH = tab && vis(tab) ? tab.getBoundingClientRect().height : 0;
  const firstScreenEnd = innerHeight - tabH;
  const lines = fresh.map((el) => {
    const b = el.getBoundingClientRect();
    return {
      text: el.textContent.trim(),
      beforeGo: !!go && el.nextElementSibling === go,
      viewTop: r1(b.top), viewBottom: r1(b.bottom),
      docTop: r1(b.top + scrollY), docBottom: r1(b.bottom + scrollY),
    };
  });
  const gb = go ? go.getBoundingClientRect() : null;
  return {
    goCount: buttons.length, lines, scrollY: r1(scrollY), tabH: r1(tabH), firstScreenEnd: r1(firstScreenEnd),
    goViewTop: gb ? r1(gb.top) : null, goDocTop: gb ? r1(gb.top + scrollY) : null, goDocBottom: gb ? r1(gb.bottom + scrollY) : null,
  };
}

/** 한 회차의 어긋난 자리 이름(집계 = 이름 수 · 순수 몸). */
export function misses(tag, surface, after, afterInput, w, caseId) {
  const out = [];
  if (after.lines.length !== 1) out.push(`${tag} count ${after.lines.length}`);
  for (const l of after.lines) if (l.text !== KO.birth.fillAll) out.push(`${tag} text ${J(l.text)}`);
  if (after.lines.length === 1 && !after.lines[0].beforeGo) out.push(`${tag} place`);
  if (!Number.isInteger(afterInput)) throw new Error(`${tag}: afterInput 이 수가 아니다 ${J(afterInput)}`);
  if (surface.clearsOnInput && afterInput !== 0) out.push(`${tag} afterInput ${afterInput}`);
  if (surface.id === 'couple' && w === 360) {
    /* B5a 누른 자리 그대로(클릭이 굴린 스크롤) — 줄 전체가 보이는 창(0 .. 창 높이 − 탭바) 안. */
    for (const l of after.lines) if (l.viewBottom > after.firstScreenEnd || l.viewTop < 0) out.push(`${tag} offscreen ${l.viewTop}..${l.viewBottom}>${after.firstScreenEnd}`);
    /* B5b 칸을 안 건드린 빈칸(피커 닫힘) — 스크롤 0 의 첫 화면 안에 줄 **위 끝**이 선다(판정 §14-2 5 「노트 위 끝 < 첫 화면 끝」).
       ⚠️아래 끝 ≤ 첫 화면 끝(위임 글 꼴)은 수만 — 「다음」 이 이미 첫 화면 밖인 360 에서 그 바로 위 줄의 아래 끝은 「다음」 위 끝 + 줄 높이다. */
    if (caseId === 'empty') for (const l of after.lines) if (!(l.docTop < after.firstScreenEnd)) out.push(`${tag} firstScreen top ${l.docTop}≥${after.firstScreenEnd}`);
  }
  return out;
}

/** ★제외 목록(실행 규칙 5) — 칸 입력 뒤 걷힘을 안 무는 면. 수는 목록에서 센다(리터럴 0). */
const EXCLUDED = SURFACES.filter((s) => !s.clearsOnInput).map((s) => s.id);
const excludedLine = () => `제외 ${EXCLUDED.length} = 보드 칸 입력 뒤 걷힘 · 0366 §15-2 2 (${EXCLUDED.join(',')})`;

test('misses — 순수 몸: 한 줄 · fillAll · 「다음」 위 · 입력 뒤 0 · 360 궁합 화면 안이면 0 · 어긋나면 이름', (t) => {
  t.diagnostic(excludedLine());
  const ok = { lines: [{ text: KO.birth.fillAll, beforeGo: true, viewTop: 600, viewBottom: 620, docTop: 690 }], firstScreenEnd: 700 };
  assert.deepEqual(misses('t', SURFACES[0], ok, 0, 360, 'empty'), []);
  const bad = { lines: [
    { text: KO.v2steps.birthLabel, beforeGo: false, viewTop: 750, viewBottom: 770, docTop: 800 },
    { text: KO.v2steps.birthLabel, beforeGo: false, viewTop: 780, viewBottom: 800, docTop: 820 },
  ], firstScreenEnd: 700 };
  assert.deepEqual(misses('t', SURFACES[0], bad, 1, 360, 'empty').map((x) => x.split(' ')[1]),
    ['count', 'text', 'text', 'afterInput', 'offscreen', 'offscreen', 'firstScreen', 'firstScreen']);
  assert.deepEqual(misses('t', SURFACES[0], bad, 1, 360, 'short').map((x) => x.split(' ')[1]),
    ['count', 'text', 'text', 'afterInput', 'offscreen', 'offscreen']);
  const one = { lines: [{ text: KO.birth.fillAll, beforeGo: false, viewTop: 0, viewBottom: 1, docTop: 0 }], firstScreenEnd: 700 };
  assert.deepEqual(misses('t', SURFACES[2], one, 1, 430, 'empty').map((x) => x.split(' ')[1]), ['place']);   // 보드 = 입력 뒤 걷힘 안 문다
  assert.throws(() => misses('t', SURFACES[0], ok, undefined, 360, 'empty'), /수가 아니다/);
});

test('B1~B5 ★v2 상대 칸 셋 안 읽힌 생일 = 한 문장(fillAll) · 쌓임 0 · 「다음」 위 · 입력 뒤 걷힘 · 360 궁합 화면 안 · N=3', { skip: SKIP, timeout: 600000 }, async (t) => {
  const { chromium } = await import('playwright');
  const { fixedContextOptions, fixClock, clockBanner } = await import('../tools/harness-clock.mjs');
  const { fontsInPage } = await import('./v2FontProbe.js');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  t.diagnostic(clockBanner());
  if (OUT) await mkdir(OUT, { recursive: true });
  const names = [];
  try {
    for (const [w, h] of SIZES) {
      for (const s of SURFACES) {
        for (const c of CASES) {
          const tag = `${w}-${s.id}-${c.id}`;
          const rounds = [];
          for (let i = 0; i < 3; i += 1) {
            const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: w, height: h } }));
            await fixClock(ctx);
            await ctx.addInitScript((seed) => {
              if (sessionStorage.getItem('__seeded')) return;
              localStorage.clear();
              for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
              sessionStorage.setItem('__seeded', '1');
            }, SEED);
            const page = await ctx.newPage();
            page.setDefaultTimeout(15000);
            const errors = [];
            page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
            try {
              await page.goto(`${base}/public/index.html${s.hash}`, { waitUntil: 'domcontentloaded' });
              await page.locator(s.births).first().waitFor({ state: 'visible', timeout: 20000 });
              await page.evaluate(fontsInPage);
              await page.evaluate(() => window.scrollTo(0, 0));
              const go = page.getByRole('button', { name: s.go, exact: true });
              const goN = await go.count();
              if (goN !== 1) throw new Error(`${tag}: 제출 단추 ${goN} 개(1 이어야) — 「${s.go}」`);   // ★모르면 터진다(OPEN-1 (163))
              const before = await page.evaluate(readAfter, s.go);
              const birthN = await page.locator(s.births).count();
              /* 빈칸 = 칸을 **안 건드리고** 누른다(§14-5 ⑦ 「빈 채로 「다음」」) — 칸을 누르면 달력 피커가 열려 「다음」 자리가 바뀐다. */
              if (c.value) for (let k = 0; k < birthN; k += 1) await page.locator(s.births).nth(k).fill(c.value);
              await page.evaluate(markBefore);
              await go.click();
              await go.click();
              await page.waitForTimeout(150);
              const after = await page.evaluate(readAfter, s.go);
              if (after.goCount !== 1) throw new Error(`${tag}: 누른 뒤 보이는 제출 단추 ${after.goCount} 개`);
              if (OUT && i === 0 && (s.id === 'couple' || w === 360)) await page.screenshot({ path: join(OUT, `${tag}.png`) });
              await page.evaluate(markFresh);
              await page.locator(s.births).first().press('1');      // 보드 = 수만(⚠️ 머리 · 판정 1″ 「보드는 글자만」)
              await page.waitForTimeout(50);
              const afterInput = await page.evaluate(freshStillVisible);
              assert.deepEqual(errors, [], `pageerror ${tag}`);
              rounds.push({ before: { goDocTop: before.goDocTop, goDocBottom: before.goDocBottom, firstScreenEnd: before.firstScreenEnd, tabH: before.tabH }, after, afterInput });
            } finally {
              await ctx.close();
            }
          }
          assert.equal(J(rounds[1]), J(rounds[0]), `★N=3 둘째 회차 ${tag}`);
          assert.equal(J(rounds[2]), J(rounds[0]), `★N=3 셋째 회차 ${tag}`);
          const m = rounds[0];
          t.diagnostic(`${tag} ${J(m)}`);
          for (const x of misses(tag, s, m.after, m.afterInput, w, c.id)) names.push(x);
        }
      }
    }
    t.diagnostic(`어긋난 자리 ${names.length}`);
    t.diagnostic(excludedLine());
    for (const n of names) t.diagnostic(`  ${n}`);
    assert.deepEqual(names, [], `★안 읽힌 생일 한 문장 어긋난 자리 ${names.length}`);
  } finally {
    await browser.close();
    server.close();
  }
});
