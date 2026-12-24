/**
 * 사람 상세(`#/people/:id`) 리포트 재열람 — 경로 A(박스 안 「← 다시 보기」) 버그.
 *
 * `0329-order-...md` §2-8 · §3 B5. K-009 체크 ⑤ 원자료(`_workspace/0328/k009/c5-head.txt` ==
 * `c5-origin.txt`)로 이미 확정: 경로 A 만 HEAD·origin **둘 다** 「뒤로 뒤 다시 안 열림」(v1 버그 ·
 * e85cd90 회귀 아님 · 프로덕에도 있다). 뒤로 가는 손 셋:
 *   A 리포트 상자 안 「← 다시 보기」(`common.backToForm`) → 같은 화면에서 `[data-act="report"]` 다시
 *   B 머리 뒤로(`[data-act="back"]` → #/people) → 목록에서 다시 들어와 `[data-act="report"]`
 *   C B 뒤 브라우저 뒤로(`history.back` → #/people/p2) → `[data-act="report"]`
 * 「열렸다」 = 보이는 「← 다시 보기」 단추 수 ≥ 1 그리고 보이는 리포트 본문 글자 수(상자 innerText) > 200.
 *
 * ★B·C 무변경 증거 — 상자(outerHTML) sha256 을 HEAD(이 버그를 고치기 전)에서 두 번 독립 측정해
 *   바이트 동일을 먼저 확인한 값을 아래 `HEAD_BC_BOX_SHA256` 에 얼렸다(`_workspace/0329/people-reopen/
 *   head-run1.json` == `head-run2.json`, raw diff 0). 고치는 수정은 B·C 손이 지나는 코드(라우터
 *   전체 재렌더)를 건드리지 않으므로 고친 뒤에도 이 해시가 그대로여야 한다 — 바뀌면 회귀.
 *
 * 핀 의미론 불변: `pinReportOnce` 는 키당 "답 있는 레코드"를 덮지 않는다(이 시험은 핀 내용을 보지
 * 않는다 — 열림/안열림과 B·C 해시만). 엔진·시드·캐시 키 무접촉.
 *
 * ⚠️무겁다(브라우저). playwright 가 없으면 **건너뛴다**. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { createHash } from 'node:crypto';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const BACK_LABEL = KO.common.backToForm;

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

/** HEAD(이 고침 전) 두 독립 실측에서 바이트 동일을 확인한 B·C 상자 해시(§위 docstring). */
/* 2026-11-25 갱신(옛 eaad7ca1…): 옛 상자는 본문에 self id(anon_…) 21곳이 박힌 결함 상태였다. 새 상자와의 차이 =
   그 자리의 「나」/「내가」 치환뿐(HEAD 워크트리 대조 · 노드 340 동수 · 남은 anon_ 0). */
/* 2026-11-25 갱신 2(옛 56fd9c87…): 추이 그래프에 요일 줄(.report-view__forecast-days-wrap)이 붙고 현재점이 첫 점(오늘)으로 옮겼다.
   새 상자에서 그 줄을 빼고 점을 마지막 점으로 되돌리면 옛 해시와 바이트 동일(실측) = 차이는 그 둘뿐. */
/* 2026-11-26 갱신 3(옛 0344b6fc…): 아카이브 총평(.report-view__hero)에서 TL;DR 요약과 겹치던 첫 문장이 빠졌고, 정렬 막대 5칸의
   fill 이 --token-{good,mid,caution}-bg → --chart-bar-{good,mid,caution} 이 됐다. 새 상자에서 그 둘을 되돌리면 옛 해시와 바이트 동일(실측). */
/* 2026-11-30 갱신 4(옛 44cb2c6f…): 시드 생일을 예시값으로 바꿨다. HEAD 사본에서 옛 생일 = 옛 해시, 예시 생일 = 아래 새 해시(실측). */
/* 2026-12-02 갱신 5(옛 6624c3a0…): 0451③ 설명체 — 접이식 묶음 제목 다섯이 「…살펴봐요」로 바뀌고 도움말 두 줄(report-group__help · __more)과
   summary 클래스 --help 가 붙었다. 차이 = 그것뿐: 옛 64c880d 사본 재측정값이 옛 해시와 같고, 새 상자에서 그 문구·클래스만 되돌리면 바이트가 옛 해시와 같다(실측). */
/* 2026-12-11 갱신 6(옛 0ac55f54…): 11-3b 문구 — 상자 안 오행 줄 제목 「오행의 흐름」(i18n relaxes.element)이 「오행으로 본 관계를 살펴봐요.」로 바뀌었다.
   차이 = 그 한 칸뿐: 새 상자를 파일로 덤프해 그 문구만 옛 값(fixture 0464-copy113b 의 after → before)으로 되돌리면 sha256 이 옛 해시 0ac55f54… 와 같다(실측). */
/* 2026-12-11 갱신 7(옛 5f75fcff…): 11-3f 첫 조각 — 상자 안 리포트 문구 세 칸이 바뀌었다(weekAction.mid[4] 한 줄 · frictions.mid[0] · dialogWhen[0].recommend.intro[0] 본문).
   차이 = 그 세 칸뿐: HEAD 의 report.json·_versions.json 으로 같은 시험을 돌려 옛 상자를 덤프하고 새 상자와 줄 단위로 대면 다른 줄이 정확히 그 세 줄이다(실측 · 옛 상자 해시 == 옛 해시). */
/* 2026-12-12 갱신 8(옛 63c7cf6e…): 11-3f 나머지(0469) — 상자 안 리포트 문구 여덟 칸이 바뀌었다(summary.mid[0] · strengths.mid[3] · advice.mid[0] · breakdown.lead[12] · breakdown.synth[11] · hero.mid.intro[2] · hero.mid.core[0] · hero.mid.action[3]).
   차이 = 그 여덟 칸뿐: HEAD 의 report.json·_versions.json 으로 같은 시험을 돌려 옛 상자를 덤프하니 해시가 옛 해시 63c7cf6e… 와 같았고(실측), 옛·새 상자를 줄 단위로 대면 다른 줄이 정확히 그 칸을 담은 6줄이다(총평 요약 · hero · 점수 해설 구간 · advice · summary · strengths). */
/* 2026-12-12 갱신 9(옛 aeb976bc…): 11-3g(0470) — 상자 안 리포트 문구 다섯 칸이 바뀌었다(reasons.zodiac.samhap[1] · reasons.element.same[0] · reasons.saju.neutral[1] · reasons.star.synergy[2] · reasons.tarot.upright[0]).
   차이 = 그 다섯 칸뿐: HEAD 의 report.json·_versions.json 으로 같은 시험을 돌려 옛 상자를 덤프하니 해시가 옛 해시 aeb976bc… 와 같았고(실측), 옛·새 상자를 `>` 뒤 조각 460개로 대면 다른 조각이 정확히 8개다(3줄 요약 3조각 + 본문 5조각 — 앞 세 칸은 요약과 본문 양쪽에 쓰인다). */
/* 2026-12-12 갱신 10(옛 701637fd…): 11-3h(0471) — 상자 안 리포트 문구 열두 칸이 바뀌었다(phases.love.mid.intro[1]·core[5]·action[5] · phases.friend.mid.intro[3]·core[4]·action[5] · phases.work.mid.intro[4]·core[5]·action[0] · numPair.harmony.intro[3]·core[4]·action[2]).
   차이 = 그 열두 칸뿐: HEAD 의 report.json·_versions.json 으로 같은 시험을 돌려 옛 상자를 덤프하니 해시가 옛 해시 701637fd… 와 같았고(실측), 옛·새 상자를 `>` 뒤 조각 460개로 대면 다른 조각이 정확히 4개다(연애·친구·업무·생명수 본문 각 1조각 — 칸 셋씩이 한 조각에 모인다). */
/* 2026-12-12 갱신 11(옛 56110d6b…): 11-3i(0472) — 상자 안 리포트 문구 다섯 칸이 바뀌었다(dialogWhen[0].recommend.core[1]·action[1] · dialogWhen[0].avoid.intro[0]·core[1]·action[0]).
   차이 = 그 다섯 칸뿐: HEAD 의 report.json·_versions.json 으로 같은 시험을 돌려 옛 상자를 덤프하니 해시가 옛 해시 56110d6b… 와 같았고(실측), 옛·새 상자를 `>` 뒤 조각 460개로 대면 다른 조각이 정확히 2개다(삼합 추천 본문 1조각 + 삼합 피하기 본문 1조각 — 칸 둘·셋씩이 한 조각에 모인다). */
/* 2026-12-12 갱신 12(옛 270722a3…): 11-3j(0473) — 상자 안 리포트 문구 네 칸이 바뀌었다(forecast.week.mid.observe[3]·advise[3] · forecast.month.mid.observe[1]·advise[2]).
   차이 = 그 네 칸뿐: HEAD 의 report.json·_versions.json 으로 같은 시험을 돌려 옛 상자를 덤프하니 해시가 옛 해시 270722a3… 와 같았고(실측), 옛·새 상자를 `>` 뒤 조각 460개로 대면 다른 조각이 정확히 2개다(주간 예보 본문 1조각 + 월간 예보 본문 1조각 — 칸 둘씩이 한 조각에 모인다). */
/* 2026-12-14 갱신 13(옛 c5c66d23…): 0481 「케미」→「궁합」 — 상자 안 글자 세 곳(점수 줄 접근 이름 · 7일 점수 제목 · 곡선 접근 이름).
   차이 = 그 세 곳뿐: 새 상자에서 그 세 「궁합」만 「케미」로 되돌리면 옛 해시 c5c66d23… 와 같다(실측). */
/* 2026-12-23 re-pin 14 (old 75c32036…): 0544 — friend band core lines in report.json changed; it is the only product file changed, and these B/C tests pass with the old pack at HEAD. */
/* 2026-12-23 re-pin 15 (old 40fa7ac5…): four 0544 core lines shortened to pass the copy length and wording rules; report.json is the only product file changed. */
const HEAD_BC_BOX_SHA256 = 'e298553fbd0da6c95cc7b472ef06ce1072417d38a1d7878d2f7ddd24d6d0cbce';

const SEED = {
  'lumi:anonId': 'anon_fixed_0329',
  /* HEAD 상자 바이트 가드 — 그림 층(v2Art)은 끈 화면에 고정한다. 켠 화면은 v2Art.test.js A14 가 본다. */
  'lumi:flagOverrides': JSON.stringify({ v2Art: false }),
  'lumi:ageConfirmed': '1',
  'lumi:selfBirth': '1990-01-01',
  'lumi:people': JSON.stringify([{ id: 'p2', nickname: 'SY', birth: '1994-03-02', relation: 'date' }]),
};

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
};

function serve() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    const file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404).end('not found'); }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      resolve({ server, base: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

const sha = (s) => createHash('sha256').update(s || '').digest('hex');

const probeState = (page) => page.evaluate((label) => {
  const btns = [...document.querySelectorAll('button')].filter((b) => b.textContent === label && !!b.offsetParent);
  const box = btns[0] ? btns[0].closest('section') : null;
  return { hash: location.hash, backBtnsVisible: btns.length, boxText: box ? box.innerText.length : 0, boxHtml: box ? box.outerHTML : '' };
}, BACK_LABEL);
const opened = (s) => s.backBtnsVisible >= 1 && s.boxText > 200;

async function openDetail(page) {
  await page.locator('[data-act="report"]').first().waitFor({ state: 'visible', timeout: 20000 });
}
async function clickReport(page) {
  await page.locator('[data-act="report"]').first().click();
  await page.waitForTimeout(1500);
}

async function withSeededPage(browser, fn) {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, timezoneId: 'Asia/Seoul', locale: 'ko-KR' });
  await ctx.addInitScript((seed) => {
    localStorage.clear();
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
  }, SEED);
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-09-30T09:00:00+09:00'));
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  try {
    await page.goto(`${(await fn.base)}/public/index.html#/people/p2`, { waitUntil: 'domcontentloaded' });
    await openDetail(page);
    await clickReport(page);
    const first = await probeState(page);
    const second = await fn.step(page);
    return { first, firstOpened: opened(first), second, secondOpened: opened(second), errors };
  } finally {
    await ctx.close();
  }
}

async function runAll() {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const pathA = await withSeededPage(browser, {
      base,
      step: async (page) => {
        await page.locator('button', { hasText: BACK_LABEL }).first().click();
        await page.waitForTimeout(300);
        await clickReport(page);
        return probeState(page);
      },
    });
    const pathB = await withSeededPage(browser, {
      base,
      step: async (page) => {
        await page.locator('[data-act="back"]').first().click();
        await page.waitForTimeout(500);
        await page.locator('a[href="#/people/p2"]').first().click();
        await openDetail(page);
        await clickReport(page);
        return probeState(page);
      },
    });
    const pathC = await withSeededPage(browser, {
      base,
      step: async (page) => {
        // Not the on-screen back button: since backTo() it leaves no entry to come back to.
        await page.evaluate(() => { location.hash = '#/people'; });
        await page.waitForTimeout(500);
        await page.goBack();
        await openDetail(page);
        await clickReport(page);
        return probeState(page);
      },
    });
    return { pathA, pathB, pathC };
  } finally {
    await browser.close();
    server.close();
  }
}

let cached = null;
function all() {
  cached ||= runAll();
  return cached;
}

const OPTS = { skip: SKIP, timeout: 180000 };

test('A ★★사람 상세 — 박스 안 「← 다시 보기」 뒤 리포트를 다시 열 수 있다(0329 §2-8)', OPTS, async () => {
  const { pathA } = await all();
  assert.deepEqual(pathA.errors, [], `pageerror ${JSON.stringify(pathA.errors)}`);
  assert.equal(pathA.firstOpened, true, `★첫 열기부터 실패 ${JSON.stringify(pathA.first)}`);
  assert.equal(pathA.secondOpened, true, `★「← 다시 보기」 뒤 리포트가 다시 안 열린다 ${JSON.stringify({ ...pathA.second, boxHtml: undefined })}`);
});

test('B ★목록 거쳐 재진입 — 열림 + 상자 바이트가 HEAD 와 같다(무변경 가드)', OPTS, async () => {
  const { pathB } = await all();
  assert.equal(pathB.secondOpened, true, `★경로 B 가 깨졌다 ${JSON.stringify({ ...pathB.second, boxHtml: undefined })}`);
  assert.equal(sha(pathB.second.boxHtml), HEAD_BC_BOX_SHA256, '★경로 B 의 상자 내용이 고치기 전(HEAD)과 달라졌다');
});

/* ── D 핀은 한 번 · 상자는 하나(qa 0329 B5 후속) ───────────────────────────────────────────
 * ★앞 판 A~C 는 「열렸다」와 B·C 해시만 봐서 `reportCta` 의 `pinned` 가드를 지워도 초록이었다
 *   (재열림마다 `pinIfSeen` 이 다시 돌아도 열림·해시는 같다). 그래서 **쓰기 횟수 · 레코드 수 ·
 *   `data-pin` · 상자 정체성**을 열기 → 뒤로 → 열기 → 뒤로 → 열기 다섯 걸음 내내 직접 잰다.
 *   - `lumi:reports` setItem 호출 수 = 1 · 레코드 수 = 1(첫 표시 때 한 번만 쓴다)
 *   - `data-pin` = `fresh` 그대로(가드가 없으면 두 번째 `pinReportOnce` 가 「이미 있다」로 `kept` 를 덮어쓴다)
 *   - 다시 연 상자 = 첫 상자와 **같은 노드**(재열람이 새 상자를 짓지 않는다 — 다시 계산 0) */
async function walkPinOnce() {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, timezoneId: 'Asia/Seoul', locale: 'ko-KR' });
    await ctx.addInitScript((seed) => {
      localStorage.clear();
      for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
      /* 시드를 다 넣은 **뒤** 계측을 건다(시드 쓰기는 세지 않는다). */
      window.__reportWrites = 0;
      const orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (this === window.localStorage && k === 'lumi:reports') window.__reportWrites += 1;
        return orig.call(this, k, v);
      };
    }, SEED);
    const page = await ctx.newPage();
    await page.clock.setFixedTime(new Date('2026-09-30T09:00:00+09:00'));
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
    await page.goto(`${base}/public/index.html#/people/p2`, { waitUntil: 'domcontentloaded' });
    await openDetail(page);
    const snap = (label) => page.evaluate(([label, back]) => {
      const btn = [...document.querySelectorAll('button')].find((b) => b.textContent === back);
      const box = btn ? btn.closest('section') : null;
      if (box && !window.__firstBox) window.__firstBox = box;
      const view = box ? box.querySelector('[data-pin]') : null;
      let records = null;
      try { records = JSON.parse(localStorage.getItem('lumi:reports') || '[]').length; } catch { records = 'unparsable'; }
      return {
        label,
        boxFound: !!box,
        boxVisible: !!(box && !box.hidden && box.offsetParent),
        sameBox: !!box && box === window.__firstBox,
        dataPin: view ? view.getAttribute('data-pin') : null,
        writes: window.__reportWrites,
        records,
      };
    }, [label, BACK_LABEL]);
    const log = [];
    for (let i = 1; i <= 3; i++) {
      await clickReport(page);
      log.push(await snap(`open${i}`));
      if (i < 3) {
        await page.locator('button', { hasText: BACK_LABEL }).first().click();
        await page.waitForTimeout(300);
        log.push(await snap(`back${i}`));
      }
    }
    await ctx.close();
    return { log, errors };
  } finally {
    await browser.close();
    server.close();
  }
}

test('D ★★열기→뒤로→열기→뒤로→열기 — 핀 쓰기 1 · 레코드 1 · data-pin=fresh 유지 · 같은 상자(pinned 가드 잠금)', OPTS, async () => {
  const { log, errors } = await walkPinOnce();
  assert.deepEqual(errors, [], `pageerror ${JSON.stringify(errors)}`);
  assert.deepEqual(log.map((s) => s.label), ['open1', 'back1', 'open2', 'back2', 'open3'], '걸음 수가 다르다 — 표본이 썩었다');
  for (const s of log) {
    const at = JSON.stringify(s);
    assert.equal(s.boxFound, true, `상자가 없다 ${at}`);
    assert.equal(s.sameBox, true, `★다시 연 상자가 첫 상자와 다른 노드다 ${at}`);
    assert.equal(s.writes, 1, `★lumi:reports setItem 횟수가 1 이 아니다 ${at}`);
    assert.equal(s.records, 1, `★lumi:reports 레코드 수가 1 이 아니다 ${at}`);
    assert.equal(s.dataPin, 'fresh', `★data-pin 이 fresh 가 아니다(핀이 두 번 돌았다) ${at}`);
  }
  /* 열림/닫힘이 실제로 오갔다 — 아니면 위 다섯 줄은 한 상태를 다섯 번 잰 것이다(공허). */
  assert.deepEqual(log.map((s) => s.boxVisible), [true, false, true, false, true], `열기/뒤로가 실제로 오가지 않았다 ${JSON.stringify(log)}`);
});

test('C ★브라우저 뒤로 — 열림 + 상자 바이트가 HEAD 와 같다(무변경 가드)', OPTS, async () => {
  const { pathC } = await all();
  assert.equal(pathC.secondOpened, true, `★경로 C 가 깨졌다 ${JSON.stringify({ ...pathC.second, boxHtml: undefined })}`);
  assert.equal(sha(pathC.second.boxHtml), HEAD_BC_BOX_SHA256, '★경로 C 의 상자 내용이 고치기 전(HEAD)과 달라졌다');
});
