/**
 * 궁합 면 `{score}` 배지 **틀 라벨** 잠금 — ★판정 `0309 §3-5` · §8-1(라벨 「나의 오늘」 · 자리 = 09장 §2 규약 8 이해 뒤)
 *   · 디자인 근거 = RC16-D 보드 8f(C4 ④ 틀 + 배지 줄 = 틀 라벨 「나의 오늘」 + 알약 `{score}` 하나).
 *
 * ★★왜 이 잠금이 생겼나(`0309 §2-5` 2): 결과 카드 끝의 「조심할 때예요」는 `{score}` = **A(나)의 오늘 favor**
 *   밴드인데 라벨이 없어 **관계 판정으로 읽혔다**(바로 위 문장들이 두 사람 이야기라서).
 *   ⇒ 배지 앞에 틀 라벨 「나의 오늘」 · 배지 줄은 두 사람 이야기 카드 **밖** 한 줄(8f 배치).
 *
 * ★**진짜 브라우저로 걷는다** — 사람이 넣는 입력(상대 생일 타이핑 · 면 칩/「고르지 않고 볼게요」 · 「다음」)만.
 *   저장소에는 **나의 생일·생시**만 넣는다(온보딩에서 사람이 넣는 값 · anonId 고정 = 시드 흔들림 차단).
 * ★계산은 **디스크** 쪽에서 한다(규율: 구현을 베끼지 않는다) — 라벨 글자 = `i18n/ko.json` · 배지 글자 = 걸음 팩 다섯.
 *
 * ⚠️★**이 자가 안 보는 것**: 색·크기·점(캡처로 사람이 본다 · `COUPLE_SCORE_SHOTS`) · vi(스텁) ·
 *   배지 **어느 밴드인가**(그건 `v2CoupleSteps.test.js` P6 축 — 여기선 다섯 중 하나인가만) · 두 표본 밖 생일.
 * ⚠️무겁다(브라우저 두 판). playwright 가 없으면 **건너뛴다**.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

/** 디스크 바이트 — ⛔로더를 안 거친다. */
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const STEP = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
const LABEL = KO.v2steps.myToday;
const SCORES = [1, 2, 3, 4, 5].map((n) => STEP[`step.score.${n}`]);

const WHEN = '2026-01-02';
const SELF = Object.freeze({ birth: '1990-05-17', hour: 10 });
/** ★표본 둘 — 면을 고른 길 · 안 고른 길(고정 · 무작위 0). */
export const SAMPLES = Object.freeze([
  { id: 'friend', target: '1985-12-24', face: 'friend' },
  { id: 'none', target: '1993-11-02', face: 'none' },
]);

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png',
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
  /* 포트는 OS 할당(0) · listen 실패는 reject(커밋 232450c 꼴 — 시험이 240초 매달리지 않게). */
  return new Promise((r, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => { server.off('error', reject); r(server); });
  });
}

/** 라벨·배지의 원자료 — 문서 전체에서 센다(⛔걸음 카드 안만 보면 카드 밖으로 옮긴 것을 못 센다).
 *  ★제외 목록 **하나**(실행 규칙 5 — 세고 적는다): 걸음 ① 두 카드의 왼쪽 틀 라벨(`.v2-couple__today-card` 안 ·
 *   정본 7e ④ · 컴프 13b 「나의 오늘」 · 0332 §9-1 D3) — 같은 글자의 **다른 요소**다(배지 틀이 아니라 {signal0} 카드 틀).
 *   컴프도 둘을 다 그린다(7e ④ 카드 · 8f 배지 줄). 제외한 수는 `cardLabelCount`·`cardLabelVisible` 로 따로 세고 단언한다. */
async function readScoreArea(page, label) {
  return page.evaluate((lab) => {
    const all = [...document.body.querySelectorAll('*')]
      .filter((el) => el.children.length === 0 && el.textContent.trim() === lab);
    const inCard = all.filter((el) => !!el.closest('.v2-couple__today-card'));
    const leaves = all.filter((el) => !inCard.includes(el));
    const scores = [...document.querySelectorAll('.v2-step__score')];
    const score = scores[0] || null;
    const prev = score ? score.previousElementSibling : null;
    const row = score ? score.parentElement : null;
    const judged = row
      ? row.querySelectorAll('.v2-step__story, .v2-step__signal, .v2-step__interp, .v2-step__body, .v2-step__q').length
      : -1;
    return {
      cardLabelCount: inCard.length,
      cardLabelVisible: inCard.filter((el) => !!el.offsetParent).length,
      labelCount: leaves.length,
      labelVisible: leaves.filter((el) => !!el.offsetParent).length,
      scoreCount: scores.length,
      scoreText: score ? score.textContent.trim() : null,
      scoreVisible: score ? !!score.offsetParent : false,
      prevIsLabel: !!prev && prev.textContent.trim() === lab && leaves.includes(prev),
      rowText: row ? row.textContent.replace(/\s+/g, '') : null,
      rowInStepCard: row ? !!row.closest('.v2-step') : null,
      rowJudgedLines: judged,
    };
  }, label);
}

let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const server = await serve();
    const port = server.address().port;
    let browser;
    try { browser = await chromium.launch(); } catch (e) { server.close(); throw e; }
    const shots = process.env.COUPLE_SCORE_SHOTS || '';
    if (shots) mkdirSync(join(ROOT, shots), { recursive: true });
    const out = [];
    try {
      for (const s of SAMPLES) {
        const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2, locale: 'ko-KR' });
        const seed = { 'lumi:flagOverrides': JSON.stringify({ v2Category4: false, v2FriendTalk: false }), 'lumi:anonId': 'anon_fixed_harness', 'lumi:selfBirth': SELF.birth, 'lumi:selfBirthHour': String(SELF.hour) };
        await ctx.addInitScript((kv) => { try { for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, v); } catch { /* 차단 */ } }, seed);
        const page = await ctx.newPage();
        await page.clock.setFixedTime(new Date(`${WHEN}T09:00:00`));
        // 0449 §5-6: 동시 3 에서도 goto 시한 초과 — page.goto 만 30초(단언 시한 그대로)
        await page.goto(`http://127.0.0.1:${port}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded', timeout: 30000 });
        const input = page.locator('#v2c-target');
        await input.waitFor({ state: 'visible', timeout: 20000 });
        await input.click();
        await input.type(s.target.replace(/-/g, ''), { delay: 10 });
        await page.locator('.v2-skeleton__go').click();
        const chip = page.locator(s.face === 'none' ? '[data-face="none"]' : `.v2-steps__face[data-face="${s.face}"]`);
        await chip.waitFor({ state: 'visible', timeout: 20000 });
        await chip.click();
        if (s.face !== 'none') await page.locator('.v2-steps__picker .v2-steps__face-start').click();   // 7e ③(0334 B3)
        await page.locator('.v2-step--1').waitFor({ state: 'visible', timeout: 20000 });
        const atStep1 = await readScoreArea(page, LABEL);
        for (let n = 1; n <= 3; n += 1) {
          /* ★걸음 ① 은 굴린 뒤에 「다음」이 선다(0332 §9-1 D3 · 13b) — 사람처럼 굴린다. */
          const roll = page.locator(`.v2-step--${n} .v2-step__act:visible`);
          if (await roll.count()) await roll.first().click();
          await page.locator(`.v2-step--${n} .v2-step__next`).click();
          await page.waitForTimeout(120);
        }
        await page.locator('.v2-step--4').waitFor({ state: 'visible', timeout: 20000 });
        /* ★★걸음 ④ 이해는 드러내기 세 상태다(0334 §3 B2 · 13d) — 배지 줄은 ⓒ 에 선다 → 「구를 만지기」를 누르고 ⓑ 가 끝나길 기다린다. */
        const touch = page.locator('[data-couple-step="understand"]:not([hidden]) .v2-step__act:visible');
        if (await touch.count()) await touch.first().click();
        await page.locator('[data-reveal="busy"]').waitFor({ state: 'detached', timeout: 15000 });
        const atStep4 = await readScoreArea(page, LABEL);
        if (shots) await page.screenshot({ path: join(ROOT, shots, `couple-step4-${s.id}.png`), fullPage: true });
        out.push({ sample: s, atStep1, atStep4 });
        await ctx.close();
      }
    } finally {
      await browser.close();
      server.close();
    }
    return out;
  })();
  return walked;
}

const OPTS = { skip: SKIP, timeout: 240000 };

test('S0 라벨 글자는 i18n 에 이미 있는 「나의 오늘」이다(새 글자 아님 · 09장 §2-e) · 배지 글자 다섯', () => {
  assert.equal(LABEL, '나의 오늘 운');
  assert.equal(SCORES.length, 5);
  for (const v of SCORES) assert.equal(typeof v, 'string');
});

test('S1 ★★걸음 ④ 에서 `{score}` 배지 바로 앞 형제가 틀 라벨 「나의 오늘」 — 문서 전체에 정확히 하나(표본 둘 · 절대수)', OPTS, async () => {
  const rows = await walk();
  assert.equal(rows.length, 2);
  for (const r of rows) {
    const a = r.atStep4;
    assert.equal(a.scoreCount, 1, `${r.sample.id}: 배지 수 ${a.scoreCount}`);
    assert.ok(SCORES.includes(a.scoreText), `${r.sample.id}: 배지 글자가 밴드 다섯 밖 — '${a.scoreText}'`);
    assert.equal(a.labelCount, 1, `${r.sample.id}: 「${LABEL}」 노드 ${a.labelCount}(하나여야 한다)`);
    /* 제외 하나(위 readScoreArea 머리) — 걸음 ① 카드 틀 라벨은 끌림 걸음이 서는 표본에서 문서에 1 · 걸음 ④ 에선 안 보인다. */
    assert.equal(a.cardLabelCount, 1, `${r.sample.id}: 걸음 ① 카드 「${LABEL}」 ${a.cardLabelCount}`);
    assert.equal(a.cardLabelVisible, 0, `${r.sample.id}: 걸음 ④ 에서 걸음 ① 카드 라벨이 보인다`);
    assert.equal(a.prevIsLabel, true, `${r.sample.id}: 배지 바로 앞 형제가 라벨이 아니다`);
    assert.equal(a.labelVisible, 1, `${r.sample.id}: 라벨이 안 보인다`);
    assert.equal(a.scoreVisible, true, `${r.sample.id}: 배지가 안 보인다`);
  }
});

test('S2 ★배지 줄은 관계 판정 문장과 섞이지 않는다 — 걸음 카드 밖 · 줄 안 판정 문장 0 · 줄 글자 = 라벨 + 배지뿐(8f)', OPTS, async () => {
  const rows = await walk();
  for (const r of rows) {
    const a = r.atStep4;
    assert.equal(a.rowInStepCard, false, `${r.sample.id}: 배지 줄이 걸음 카드(두 사람 이야기) 안에 있다`);
    assert.equal(a.rowJudgedLines, 0, `${r.sample.id}: 배지 줄 안에 판정 문장 ${a.rowJudgedLines}`);
    assert.equal(a.rowText, (LABEL + a.scoreText).replace(/\s+/g, ''), `${r.sample.id}: 배지 줄에 다른 글자가 섞였다 — '${a.rowText}'`);
  }
});

test('S3 이해 걸음 전에는 라벨·배지가 안 보인다(자리 = 09장 §2 규약 8 이해 뒤)', OPTS, async () => {
  const rows = await walk();
  for (const r of rows) {
    const a = r.atStep1;
    assert.equal(a.labelVisible, 0, `${r.sample.id}: 걸음 ① 에서 라벨이 보인다`);
    /* 걸음 ① 의 「나의 오늘」은 배지 틀이 아니라 {signal0} 카드 틀이다(7e ④ · 13b · 제외 하나) — 그쪽 수만 따로 센다. */
    assert.equal(a.cardLabelVisible, 1, `${r.sample.id}: 걸음 ① 카드 라벨 ${a.cardLabelVisible}`);
    assert.equal(a.scoreVisible, false, `${r.sample.id}: 걸음 ① 에서 배지가 보인다`);
  }
});
