import { afterCoupleCopy, beforeCoupleCopy } from '../tools/measure/0451-couple-copy-expectations.mjs';
/**
 * 보드 면 **7g 모양** 잠금 — ★판정 `0311 §5` 4 · §3 4-5 · 컴프 `7g` ②~⑦.
 *
 *   L1 모양 — 제목 「무엇이 궁금해요?」 1 · 렌즈 **버튼** 3 · 결과 카드 **1** · 쌓은 질문 카드 0.
 *   L2 글자 — 버튼 셋 · 제목 · 라벨 「두 사람 운」·「풀이」가 **컴프 파일 7g** 의 글자와 바이트 동일.
 *   L3 ★액션 무관(헌법 5-b) — 버튼을 어떤 차례로 눌러도 **트레이스(엔진이 낸 값) 바이트 동일** ·
 *      엔진 호출 수 불변 · 렌즈마다 결과 카드가 **다시 와도 바이트 동일**.
 *   L4 강조 = 고른 렌즈의 쌍(7g ③·④) · 쌍 없는 렌즈는 0(7g ⑤~⑦).
 *   L5 안 서는 렌즈 = 확정 문장 **한 장** · 두 줄 0(7g ⑤ 후보 0).
 *
 * ★**대조군은 화면 밖이다**(상수 ⑩): 글자는 **컴프 파일**(`_comp-import/live-Lumi-v2.dc.html` 의 7g 블록)에서 뜬다 —
 *   ⛔i18n 을 i18n 으로 확인하지 않는다. 트레이스는 **엔진 모듈을 감싼 판**을 브라우저에 내려 주고
 *   `judgePair` 가 **돌려준 값**을 그대로 적는다(⛔화면이 무엇을 그렸는지로 트레이스를 추정하지 않는다).
 *
 * ⚠️★**이 자가 안 보는 것**: 색·크기·여백(→ `web/v2BoardDress.test.js` · 캡처) · 렌즈 ③ 주의 쌍이 **둘 이상**인 날의 알약
 *   (장이 쌍을 안 골라 알약을 안 세운다 — 표본에 그 판이 없다) · 차 0 표본(렌즈 ② 「기울지 않았다」 문장 — 순수 함수 D7 이 값을 본다) · vi.
 * ⚠️무겁다(브라우저). playwright 가 없으면 **건너뛴다**. 서버는 `listen(0)` + error→reject(`232450c`).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

/** ★컴프 7g 블록 — 파일에서 뜬다(`7g` 머리부터 `7h` 머리 앞까지). */
function comp7g() {
  const src = readFileSync(join(ROOT, '_comp-import', 'live-Lumi-v2.dc.html'), 'utf8');
  const a = src.indexOf('<div id="7g"');
  const b = src.indexOf('<div id="7h"');
  assert.ok(a > 0 && b > a, '★컴프에 7g·7h 가 없다 — 정본이 옛 판이다');
  const g = src.slice(a, b);
  const uniq = (re) => [...new Set([...g.matchAll(re)].map((m) => m[1]))];
  return {
    buttons: uniq(/<button[^>]*>([^<]*)<\/button>/g),
    title: uniq(/<div style="font-size:22px[^"]*">([^<]*)<\/div>/g),
    labels: uniq(/<span style="[^"]*letter-spacing:\.02em;">([^<]*)<\/span>/g),
  };
}

const SELF = Object.freeze({ birth: '1990-05-17', hour: 10, when: '2026-01-02' });
const SAMPLES = Object.freeze([
  { id: 'n5', others: [
    { birth: '1985-12-24', name: '지원' }, { birth: '1993-11-02' },
    { birth: '1982-07-30' }, { birth: '1999-10-10', name: 'Mina' },
  ] },
  /* ★음성 대조 — 후보 0(렌즈 ① 이 「없다」를 말하는 판). */
  { id: 'n2-none', others: [{ birth: '1993-11-02' }] },
]);
/** ★누르는 차례 둘 — 차례가 달라도 같은 값이어야 한다(헌법 5-b). */
const ORDERS = Object.freeze([['role', 'watch', 'pair', 'watch', 'role'], ['watch', 'role', 'pair']]);

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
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

/**
 * ★엔진을 **감싼 판** — `judgePair` 가 돌려준 값을 창에 적는다(⛔화면 코드는 한 글자도 안 바꾼다).
 * ⛔바꿀 자리가 정확히 한 곳이 아니면 **터진다**(조용히 안 감싼 판으로 돌면 L3 이 공허해진다).
 */
function wrappedJudge() {
  const src = readFileSync(join(ROOT, 'engine/judge.js'), 'utf8');
  const needle = 'export function judgePair(';
  assert.equal(src.split(needle).length - 1, 1, '★judge.js 의 judgePair 선언이 한 곳이 아니다 — 감쌀 수 없다');
  return `${src.replace(needle, 'function __rawJudgePair(')}
export function judgePair(...args) {
  const out = __rawJudgePair(...args);
  (globalThis.__v2JudgeLog ||= []).push(JSON.stringify(out));
  return out;
}
`;
}

async function walkOne(browser, base, sample) {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, locale: 'ko-KR' });
  await ctx.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); localStorage.setItem('lumi:flagOverrides', '{"ageOneTap":false}'); } catch { /* 저장 불가 시험 */ } }); // 첫 소개 3장은 introCards.test.js 가 본다
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const judgeSrc = wrappedJudge();
  await page.route('**/engine/judge.js', (route) => route.fulfill({
    status: 200, contentType: 'text/javascript; charset=utf-8', body: judgeSrc,
  }));
  const url = (hash) => `${base}/public/index.html${hash}`;
  try {
    await page.clock.setFixedTime(new Date(`${SELF.when}T09:00:00`));
    await page.goto(url('#/'), { waitUntil: 'domcontentloaded' });
    await page.locator('#onb-birth').waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('#onb-birth').click();
    await page.locator('#onb-birth').type(SELF.birth.replace(/-/g, ''), { delay: 10 });
    await page.locator('[data-act="optRow"][data-row="hour"]').click();   // 0394 SS — 접힌 「태어난 시 (선택)」 행을 편다(판 RC29-S 20b)
    await page.locator('#onb-hour').selectOption(String(SELF.hour));
    await page.locator('[data-act="start"]').click();
    await page.getByRole('button', { name: '다음', exact: true }).click(); // 0451③ 환영 안내는 눌러야 넘어간다
    await page.waitForTimeout(400);

    await page.goto(url('#/v2/board'), { waitUntil: 'domcontentloaded' });
    await page.locator('#v2b-member1').waitFor({ state: 'visible', timeout: 20000 });
    const startRows = await page.locator('[id^="v2b-member"]').count();
    for (let k = startRows; k > sample.others.length; k -= 1) await page.locator('.v2-board__remove').last().click();
    for (let k = startRows; k < sample.others.length; k += 1) await page.locator('.v2-board__add').click();
    for (let k = 0; k < sample.others.length; k += 1) {
      const o = sample.others[k];
      await page.locator(`#v2b-member${k + 1}`).click();
      await page.locator(`#v2b-member${k + 1}`).type(o.birth.replace(/-/g, ''), { delay: 5 });
      if (o.name) await page.locator(`#v2b-name${k + 1}`).fill(o.name);
    }
    /* 계산 전 로그(온보딩·다른 화면이 부른 것)는 비운다 — 이 화면의 계산만 센다. */
    await page.evaluate(() => { globalThis.__v2JudgeLog = []; });
    await page.locator('.v2-skeleton__go').click();
    await page.locator('.v2-board__faces').waitFor({ state: 'visible', timeout: 20000 });

    const snap = () => page.evaluate(() => {
      const vis = (el) => !!el && !!el.offsetParent;
      const scope = document.querySelector('.v2-steps--board');
      const cards = [...scope.querySelectorAll('[data-lens]')].filter(vis);
      const card = cards[0] || null;
      return {
        log: JSON.stringify(globalThis.__v2JudgeLog || null),
        calls: (globalThis.__v2JudgeLog || []).length,
        titles: [...scope.querySelectorAll('.v2-board__ask')].filter(vis).map((n) => n.textContent),
        buttons: [...scope.querySelectorAll('[data-lens-pick]')].filter(vis).map((b) => ({
          tag: b.tagName, lens: b.getAttribute('data-lens-pick'), text: b.textContent,
          pressed: b.getAttribute('aria-pressed'),
        })),
        cards: cards.length,
        stackedQ: [...scope.querySelectorAll('.v2-step__q')].filter(vis).length,
        lens: card && card.getAttribute('data-lens'),
        cardHTML: card && card.outerHTML,
        pair: card && card.querySelector('[data-pair]') ? card.querySelector('[data-pair]').getAttribute('data-pair') : null,
        labels: card ? [...card.querySelectorAll('.v2-board__label')].map((n) => n.textContent) : [],
        signal: card && card.querySelector('.v2-step__signal') ? card.querySelector('.v2-step__signal').textContent : null,
        interp: card && card.querySelector('.v2-step__interp') ? card.querySelector('.v2-step__interp').textContent : null,
        bodies: card ? card.querySelectorAll('.v2-step__body').length : 0,
        pairNone: !!(card && card.hasAttribute('data-pair-none')),
        picked: [...scope.querySelectorAll('.v2-board__member[data-picked]')].map((m) => m.getAttribute('data-member')),
      };
    });

    const first = await snap();
    const orders = [];
    for (const order of ORDERS) {
      const seen = [];
      for (const lens of order) {
        await page.locator(`[data-lens-pick="${lens}"]`).click();
        seen.push({ want: lens, ...(await snap()) });
      }
      orders.push(seen);
    }
    return { first, orders };
  } finally {
    await ctx.close();
  }
}

let walked = null;
function walkAll() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const out = {};
      for (const s of SAMPLES) out[s.id] = await walkOne(browser, base, s);
      return out;
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return walked;
}

const OPTS = { skip: SKIP, timeout: 240000 };

test('L0 ★대조군 — 컴프 7g 에서 버튼 셋 · 제목 하나 · 라벨 둘이 뜬다(⛔훑기가 비면 아래가 공허하다)', () => {
  const c = comp7g();
  assert.equal(c.buttons.length, 3, `★7g 버튼 글자 ${c.buttons.length} 가지`);
  assert.equal(c.title.length, 1, `★7g 제목 ${c.title.length} 가지`);
  assert.equal(c.labels.length, 2, `★7g 라벨 ${c.labels.length} 가지`);
});

test('L1 ★★7g 모양 — 제목 1 · 렌즈 버튼 3 · 결과 카드 1 · 쌓은 질문 카드 0', OPTS, async () => {
  const got = await walkAll();
  for (const [id, g] of Object.entries(got)) {
    const f = g.first;
    assert.equal(f.titles.length, 1, `★${id}: 제목 ${f.titles.length}`);
    assert.equal(f.buttons.length, 3, `★${id}: 렌즈 버튼 ${f.buttons.length}`);
    assert.ok(f.buttons.every((b) => b.tag === 'BUTTON'), `★${id}: 렌즈 고르는 자리가 누를 수 있는 버튼이 아니다`);
    assert.deepEqual(f.buttons.map((b) => b.pressed), ['true', 'false', 'false'], `★${id}: 처음 고른 렌즈가 ① 이 아니다`);
    assert.equal(f.cards, 1, `★${id}: 결과 카드 ${f.cards}`);
    assert.equal(f.lens, 'pair', `★${id}: 처음 카드가 렌즈 ① 이 아니다`);
    assert.equal(f.stackedQ, 0, `★${id}: 렌즈 질문 카드가 쌓여 있다(7g 는 버튼 셋 + 카드 하나)`);
    for (const seen of g.orders) {
      for (const s of seen) {
        assert.equal(s.cards, 1, `★${id}: ${s.want} 를 누른 뒤 결과 카드 ${s.cards}`);
        assert.equal(s.lens, s.want, `★${id}: ${s.want} 를 눌렀는데 카드가 ${s.lens}`);
        assert.deepEqual(s.buttons.filter((b) => b.pressed === 'true').map((b) => b.lens), [s.want],
          `★${id}: 눌린 버튼 표시가 ${s.want} 하나가 아니다`);
      }
    }
  }
});

test('L2 ★★글자 = 컴프 7g — 버튼 셋(차례까지) · 제목 · 라벨 「두 사람 운」·「풀이」', OPTS, async () => {
  const c = comp7g();
  const got = await walkAll();
  for (const [id, g] of Object.entries(got)) {
    assert.deepEqual(g.first.buttons.map((b) => b.text), c.buttons.map((text,i)=>afterCoupleCopy(['v2steps.boardLensPair','v2steps.boardRoleCta','v2steps.boardLensWatch'][i],text)), `★${id}: 버튼 글자가 7g 와 다르다`);
    assert.deepEqual(g.first.titles, c.title.map(text=>afterCoupleCopy('v2steps.boardAsk',text)), `★${id}: 제목이 7g 와 다르다`);
  }
  /* ★라벨은 **선 렌즈**에서만 선다 — n5 렌즈 ① 은 선다(쌍 (1,4)). */
  assert.deepEqual(got.n5.first.labels, c.labels.map(text=>text==='두 사람 운'?afterCoupleCopy('v2steps.boardSignalLabel',text):text), '★n5 렌즈 ① 라벨이 7g 「두 사람 운」·「풀이」가 아니다');
  assert.ok(got.n5.first.signal && got.n5.first.interp, '★n5 렌즈 ① 두 줄의 값이 비었다(라벨만 있고 값이 없다)');
});

test('L3 ★★액션 무관 — 버튼 차례가 달라도 트레이스 바이트 동일 · 엔진 호출 불변 · 카드 재방문 바이트 동일', OPTS, async (tc) => {
  const got = await walkAll();
  for (const [id, g] of Object.entries(got)) {
    const n = SAMPLES.find((s) => s.id === id).others.length + 1;
    /* ★감싼 판이 정말 돌았나 — 쌍 수 = n(n−1)/2 (⛔0 이면 아래 비교가 공허하다). */
    assert.equal(g.first.calls, (n * (n - 1)) / 2, `★${id}: 엔진 호출 ${g.first.calls} ≠ 쌍 수 — 감싼 판이 안 돌았다`);
    const byLens = new Map([['pair', g.first.cardHTML]]);
    let clicks = 0;
    for (const seen of g.orders) {
      for (const s of seen) {
        clicks += 1;
        assert.equal(s.log, g.first.log, `★${id}: ${s.want} 를 누르자 트레이스가 바뀌었다`);
        assert.equal(s.calls, g.first.calls, `★${id}: ${s.want} 를 누르자 엔진이 다시 불렸다`);
        if (byLens.has(s.want)) assert.equal(s.cardHTML, byLens.get(s.want), `★${id}: ${s.want} 카드가 다시 오자 바이트가 다르다`);
        else byLens.set(s.want, s.cardHTML);
      }
    }
    tc.diagnostic(`[${id}] 쌍 ${g.first.calls} · 누름 ${clicks} · 트레이스 ${g.first.log.length} B 동일 · 렌즈 카드 ${byLens.size}`);
    assert.equal(byLens.size, 3, `★${id}: 세 렌즈를 다 안 봤다`);
  }
});

test('L4 ★강조 = 고른 렌즈의 쌍 · 쌍 없는 카드는 강조 0', OPTS, async () => {
  const got = await walkAll();
  let withPair = 0;
  for (const [id, g] of Object.entries(got)) {
    for (const s of [g.first, ...g.orders.flat()]) {
      const want = s.pair ? s.pair.split('-') : [];
      assert.deepEqual(s.picked, want, `★${id}: ${s.lens} 카드 쌍 ${s.pair} 인데 강조 ${JSON.stringify(s.picked)}`);
      if (s.pair) withPair += 1;
    }
  }
  assert.ok(withPair > 0, '★쌍 있는 카드를 한 번도 안 봤다 — 위가 공허하다');
});

test('L5 ★안 서는 렌즈 — 확정 문장 한 장 · 두 줄 0(후보 0 · 7g ⑤)', OPTS, async () => {
  const got = await walkAll();
  const f = got['n2-none'].first;
  assert.equal(f.pairNone, true, '★음성 대조가 후보 0 이 아니다');
  assert.equal(f.bodies, 1, `★후보 0 카드 문장 ${f.bodies}`);
  assert.deepEqual(f.labels, [], '★안 서는 렌즈에 두 줄 라벨이 섰다');
  assert.equal(f.signal, null);
  assert.equal(f.interp, null);
});
