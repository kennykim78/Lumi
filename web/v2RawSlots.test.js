/**
 * ★★v2 면 **화면 글자에 채워지지 않은 자리표시 0** — 판정 `0311 §5` 3-a(새 잠금).
 *
 * ★왜 이 잠금이 생겼나(`0311 §2-2 R1`): 리포트 머리 카드에 「… {when} 기준으로 계산했어요.」와
 *   「[{when}]」가 **그대로** 보였다(`_workspace/0309/compare/report-*+gender.png`).
 *   문장↔부품 잠금(`v2ReportParts` P1)은 「문장이 가리키는 부품이 있나」를 보지 **글자에 중괄호가 남았나**를 안 본다
 *   (상위 조항: 관측 대상이 좁으면 통과는 아무것도 보장하지 않는다).
 *
 * ★R1 의 길 — **하네스 길이었다**(앱 길 아님):
 *   앱은 핀을 박는 **유일한 자리**(`web/v2ReportPin.js openReport`)에서 `trace.when = when` 을 붙인다(2026-09-23 첫 판부터).
 *   `_workspace/0309/compare-0310.mjs` 는 성별 표본의 핀을 **손으로** 짓다가 그 한 줄을 빠뜨렸다
 *   (`v2ReportParts.test.js` 의 `traceOf` 는 붙였다) ⇒ 두 성별 표본만 `{when}` 을 못 채웠다.
 *   ⇒ 이 시험은 핀을 **손으로 안 짓는다** — 앱의 `openReport` 가 짓게 하고(판단자만 주입: 성별·카드) 그 레코드를 심는다.
 *   ★그래도 손 핀 길이 다시 생길 수 있으니 **양성 대조**로 그 꼴(`trace.when` 없음)을 한 판 돌려 이 자가 **우는 것**을 매번 본다.
 *
 * ★재는 것: 표본마다 `document.body.innerText`(보이는 글자) 안의 `{` 개수 · `}` 개수 · `[{` 개수 — **절대수**.
 *   면 다섯(리포트 · 오늘 · 궁합 · 보드 · 상대 보기) · 면마다 표본 전부 · 걸음 있는 면은 **걸음마다**.
 *
 * ⚠️★**이 자가 안 보는 것**: 입력 칸의 값·placeholder · aria/title 속성 · 캡처 이미지(공유카드) ·
 *   문 화면(`#/v2` · 임시 표지 `doorLabels` 가 **등재된** 자리표시다 — 면이 아니다) · vi ·
 *   걷지 않은 갈래(보드 n=3·4 · 궁합 연인·일 면 · 오늘 도구의 다른 날).
 * ⚠️무겁다(브라우저 여러 판). playwright 가 없으면 **건너뛴다**. 서버는 `listen(0)` + error→reject(`232450c`).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { judgeToday } from '../engine/judge.js';
import { openReport, pinKey, _resetMemory } from './v2ReportPin.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const WHEN = '2026-01-02';
const SELF = Object.freeze({ birth: '1990-05-17', hour: 10 });
const PICKS = Object.freeze({ spread: 'today-3', picks: ['fool', 'magician', 'sun'] });

/** 리포트 표본 — 판정 `0311 §5` 3-c 와 같은 다섯(뽑음 넷 + 안 뽑음 하나). */
const REPORT_SAMPLES = Object.freeze([
  { id: 'hour+gender', hour: 10, gender: 'M', tarot: true },
  { id: 'hour-nogender', hour: 10, gender: null, tarot: true },
  { id: 'nohour+gender', hour: undefined, gender: 'F', tarot: true },
  { id: 'nohour-nogender', hour: undefined, gender: null, tarot: true },
  { id: 'hour-nogender-nopick', hour: 10, gender: null, tarot: false, fresh: true },
]);

/**
 * ★핀 레코드를 **앱이 짓게** 한다 — `openReport` 에 판단자만 주입(성별 · 카드는 앱이 아직 안 받는 입력).
 * ⛔레코드 모양을 손으로 안 적는다(손으로 적은 판이 R1 을 만들었다).
 */
function appPin(s) {
  _resetMemory();
  const person = { birth: SELF.birth, hour: s.hour };
  const judge = (input) => (s.tarot
    ? judgeToday({ ...input, gender: s.gender }, { tarot: PICKS })
    : judgeToday({ ...input, gender: s.gender }, {}));
  const opened = openReport(person, WHEN, { judge, savedAt: WHEN });
  const raw = JSON.stringify(opened.pin);
  _resetMemory();
  return { key: pinKey(person, WHEN), raw };
}

/** 셈 — 보이는 글자 안의 세 표지(절대수). */
function countRaw(text) {
  const s = String(text);
  const n = (re) => (s.match(re) || []).length;
  return { open: n(/\{/g), close: n(/\}/g), bracket: n(/\[\{/g) };
}

/* ── 정적 서버(빈 포트) ─────────────────────────────────────────────── */
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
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
  return new Promise((r, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => { server.off('error', reject); r(server); });
  });
}

const bodyText = (page) => page.evaluate(() => document.body.innerText);

/* ── 한 번 걷고 면마다 나눠 읽는다 ─────────────────────────────────── */
let walked = null;
function walk() {
  walked ||= (async () => {
    const rows = [];
    const push = (face, sample, state, text) => rows.push({ face, sample, state, ...countRaw(text), text });

    /* 오늘 — 완주 하네스(`0282-browser-walk`)의 걸음 이음매에서 **걸음마다** 읽는다(⛔따로 걷지 않는다). */
    const { browserWalk } = await import('../tools/measure/0282-browser-walk.mjs');
    const { SAMPLES } = await import('../tools/measure/0278-walk.mjs');
    const walks = await browserWalk(SAMPLES, {
      shots: false,
      outDir: join(tmpdir(), 'lumi-0311-raw-slots'),
      onStep: async (page, name) => {
        if (name === '0-onboarding') return;
        const tool = await page.locator('[data-instrument]').first().getAttribute('data-instrument').catch(() => null);
        push('today', tool || '?', name, await bodyText(page));
      },
    });
    for (const w of walks) rows.push({ face: 'today-walk', sample: w.instrument, state: `reached ${w.reached}`, stop: w.stop, open: 0, close: 0, bracket: 0, text: '' });

    const { chromium } = await import('playwright');
    const server = await serve();
    const base = `http://127.0.0.1:${server.address().port}/public/index.html`;
    const browser = await chromium.launch();
    /* ⚠️hour 에 기본값을 두지 않는다 — undefined 가 기본값으로 바뀌면 「시각 모름」 표본이 조용히 시각 있음이 된다(0310 캡처 결함 · 이 자의 첫 판도 밟았다). */
    const open = async (extra, hour) => {
      const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 1, locale: 'ko-KR' });
      const seed = { 'lumi:anonId': 'anon_fixed_harness', 'lumi:selfBirth': SELF.birth, ...extra };
      if (Number.isInteger(hour)) seed['lumi:selfBirthHour'] = String(hour);
      await ctx.addInitScript((kv) => { try { for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, v); localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false, v2FriendTalk: false, ageOneTap: false })); } catch { /* 차단 */ } }, seed);
      const page = await ctx.newPage();
      page.setDefaultTimeout(20000);
      await page.clock.setFixedTime(new Date(`${WHEN}T09:00:00`));
      return { ctx, page };
    };
    try {
      /* 리포트 — 다섯 표본 + ★양성 대조(손 핀 꼴: trace.when 없음) */
      const reportOf = async (id, extra, hour) => {
        const { ctx, page } = await open(extra, hour);
        await page.goto(`${base}#/v2/report`);
        await page.locator('[data-report-section]').first().waitFor({ state: 'attached' });
        await page.waitForTimeout(200);
        const text = await bodyText(page);
        const pin = await page.locator('.v2-report').getAttribute('data-pin');
        await ctx.close();
        return { text, pin };
      };
      for (const s of REPORT_SAMPLES) {
        const extra = {};
        if (!s.fresh) { const p = appPin(s); extra[p.key] = p.raw; }
        const got = await reportOf(s.id, extra, s.hour);
        push('report', s.id, got.pin, got.text);
        rows[rows.length - 1].want = s.fresh ? 'fresh' : 'stored';
      }
      {
        const p = appPin(REPORT_SAMPLES[0]);
        const rec = JSON.parse(p.raw);
        delete rec.trace.when;
        const got = await reportOf('control', { [p.key]: JSON.stringify(rec) }, REPORT_SAMPLES[0].hour);
        push('control', 'hand-pin-no-when', got.pin, got.text);
      }

      /* 궁합 — 친구 면 · 면 고르기 + 걸음 ①~④ */
      {
        const { ctx, page } = await open({}, SELF.hour);
        await page.goto(`${base}#/v2/couple`);
        push('couple', 'friend', 'form', await bodyText(page));
        await page.locator('#v2c-target').click();
        await page.locator('#v2c-target').type('19851224', { delay: 5 });
        await page.locator('.v2-skeleton__go').click();
        await page.locator('.v2-steps__face[data-face="friend"]').first().waitFor({ state: 'visible' });
        push('couple', 'friend', 'face', await bodyText(page));
        await page.locator('.v2-steps__face[data-face="friend"]').click();
        await page.locator('.v2-steps__picker .v2-steps__face-start').click();   // 7e ③ — 줄은 고르기만 · 걸음 시작이 선다(0334 B3)
        await page.locator('.v2-step--1').waitFor({ state: 'visible' });
        push('couple', 'friend', 'step1', await bodyText(page));
        for (let n = 1; n <= 3; n += 1) {
          /* ★걸음 ① 은 굴린 뒤에 「다음」이 선다(0332 §9-1 D3 · 13b) — 사람처럼 굴린다(굴린 뒤 글자도 센다). */
          const roll = page.locator(`.v2-step--${n} .v2-step__act:visible`);
          if (await roll.count()) {
            await roll.first().click();
            push('couple', 'friend', `step${n}-rolled`, await bodyText(page));
          }
          await page.locator(`.v2-step--${n} .v2-step__next`).click();
          await page.locator(`.v2-step--${n + 1}`).waitFor({ state: 'visible' });
          push('couple', 'friend', `step${n + 1}`, await bodyText(page));
        }
        await ctx.close();
      }
      /* 상대 보기 */
      {
        const { ctx, page } = await open({}, SELF.hour);
        await page.goto(`${base}#/v2/curious`);
        push('curious', 'one', 'form', await bodyText(page));
        await page.locator('#v2cur-target').click();
        await page.locator('#v2cur-target').type('19851224', { delay: 5 });
        await page.locator('.v2-skeleton__go').click();
        await page.locator('.v2-step--1').waitFor({ state: 'visible' });
        push('curious', 'one', 'result', await bodyText(page));
        await ctx.close();
      }
      /* 보드 n=2 · n=5 — 칸 + 결과 */
      for (const s of [
        { id: 'n2', others: [{ birth: '1985-12-24', name: '지원' }] },
        { id: 'n5', others: [{ birth: '1985-12-24', name: '지원' }, { birth: '1993-11-02' }, { birth: '1982-07-30' }, { birth: '1999-10-10', name: 'Mina' }] },
      ]) {
        const { ctx, page } = await open({}, SELF.hour);
        await page.goto(`${base}#/v2/board`);
        await page.locator('#v2b-member1').waitFor({ state: 'visible' });
        const start = await page.locator('[id^="v2b-member"]').count();
        for (let k = start; k > s.others.length; k -= 1) await page.locator('.v2-board__remove').last().click();
        for (let k = start; k < s.others.length; k += 1) await page.locator('.v2-board__add').click();
        push('board', s.id, 'form', await bodyText(page));
        for (let k = 0; k < s.others.length; k += 1) {
          await page.locator(`#v2b-member${k + 1}`).click();
          await page.locator(`#v2b-member${k + 1}`).type(s.others[k].birth.replace(/-/g, ''), { delay: 5 });
          if (s.others[k].name) await page.locator(`#v2b-name${k + 1}`).fill(s.others[k].name);
        }
        await page.locator('.v2-skeleton__go').click();
        await page.locator('.v2-board__faces').waitFor({ state: 'visible' });
        push('board', s.id, 'result', await bodyText(page));
        await ctx.close();
      }
    } finally {
      await browser.close();
      server.close();
    }
    return rows;
  })();
  return walked;
}

const OPTS = { skip: SKIP, timeout: 300000 };

/** 면 하나의 판정 — 표본 수 · 세 표지 절대수 · 우는 표본 목록. */
async function judgeFace(tc, face, minStates) {
  const rows = (await walk()).filter((r) => r.face === face);
  const crying = rows.filter((r) => r.open || r.close || r.bracket);
  const sum = (k) => rows.reduce((a, r) => a + r[k], 0);
  tc.diagnostic(`[${face}] 상태 ${rows.length} · 「{」 ${sum('open')} · 「}」 ${sum('close')} · 「[{」 ${sum('bracket')} · 우는 상태 ${crying.length}`);
  for (const r of crying) {
    const at = r.text.search(/[{}]/);
    tc.diagnostic(`[${face}]   ${r.sample} · ${r.state} · {${r.open} }${r.close} [{${r.bracket} · …${r.text.slice(Math.max(0, at - 24), at + 24).replace(/\s+/g, ' ')}…`);
  }
  /* ★공허 방지 — 걸은 상태 수가 모자라면 0 은 아무것도 말하지 않는다. */
  assert.ok(rows.length >= minStates, `★${face}: 읽은 상태 ${rows.length} < ${minStates} — 표본이 좁아졌다`);
  assert.deepEqual(crying.map((r) => `${r.sample}·${r.state}`), [], `★${face}: 화면 글자에 채워지지 않은 자리표시`);
}

test('RS0 ★양성 대조 — 손 핀 꼴(trace.when 없음)이면 리포트가 운다(이 자가 공허하지 않다)', OPTS, async (tc) => {
  const rows = (await walk()).filter((r) => r.face === 'control');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].state, 'stored', '★대조 핀을 안 폈다');
  tc.diagnostic(`[control] 「{」 ${rows[0].open} · 「}」 ${rows[0].close} · 「[{」 ${rows[0].bracket}`);
  assert.ok(rows[0].open >= 2 && rows[0].bracket >= 1, '★when 을 뺀 핀인데 날글자를 못 셌다 — 자가 눈이 멀었다');
});

test('RS1 리포트 — 다섯 표본(뽑음 넷 · 안 뽑음 하나) 날글자 0 · 심은 핀을 폈다', OPTS, async (tc) => {
  const rows = (await walk()).filter((r) => r.face === 'report');
  /* ★심은 핀을 안 폈으면(열쇠가 어긋나 새로 계산) 그 표본은 **다른 사람**이다 — 0 이어도 말하는 것이 없다. */
  assert.deepEqual(rows.map((r) => r.state), rows.map((r) => r.want), '★리포트 표본이 심은 핀을 안 폈다');
  await judgeFace(tc, 'report', 5);
});
/* ★오늘 — 도구 넷 × 걸음(① · ② · ②반응 · (③전) · ③ · ④). 다른 트랙이 고치는 면이라도 기대는 판정서대로 0 이다. */
test('RS2 오늘 — 도구 넷 × 걸음 날글자 0 · 넷 다 걸음 ④ 까지 닿았다', OPTS, async (tc) => {
  const w = (await walk()).filter((r) => r.face === 'today-walk');
  for (const r of w) tc.diagnostic(`[today] ${r.sample} ${r.state}${r.stop ? ` · 멈춤 ${r.stop}` : ''}`);
  await judgeFace(tc, 'today', 4 * 12);
  const states = ['1-step1','2-step2','3-step2-reaction','3p-step3-pre','3p-pick-1','3p-pick-2',
    '4-step3-card-0','4-step3-card-1','4-step3-card-2','4-step3','5-step4-why','5-step4'];
  const all = (await walk()).filter(r => r.face === 'today');
  assert.equal(all.length, 48);
  assert.equal(w.length, 4);
  for (const tool of ['dice','pendulum','crystal','almanac'])
    assert.deepEqual(all.filter(r=>r.sample===tool).map(r=>r.state).sort(), [...states].sort());
  assert.deepEqual(w.filter((r) => r.state !== 'reached 4').map((r) => r.sample), [], '★오늘 걷기가 끝까지 안 갔다 — 안 읽은 걸음이 있다');
});
test('RS3 궁합 — 친구 면 칸 · 면 고르기 · 걸음 ①~④ 날글자 0', OPTS, async (tc) => judgeFace(tc, 'couple', 6));
test('RS4 보드 — n=2 · n=5 칸 · 결과 날글자 0', OPTS, async (tc) => judgeFace(tc, 'board', 4));
test('RS5 상대 보기 — 칸 · 결과 날글자 0', OPTS, async (tc) => judgeFace(tc, 'curious', 2));
