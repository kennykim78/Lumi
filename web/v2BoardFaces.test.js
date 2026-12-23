/**
 * 보드 면(v2 · 문 뒤 라우트) 얼굴 줄 · 렌즈 질문 셋 · 뒤로 가는 손 잠금 — ★판정 `0309 §3` 4 · 컴프 `7g`.
 *
 *   ① 얼굴 수 = 구성원 수(나 포함) — 표본 n=2 · n=5(7h 한도 「나 포함 5명」의 양 끝).
 *   ② 강조 노드 = **렌즈 ① 이 고른 쌍** 둘 — 후보 0 인 날은 **0**(음성 대조 · 고른 쌍이 없다).
 *   ③ 얼굴 마크업이 구성원마다 **바이트 동일**(표정 차이 0 · 헌법 제4조) — 강조는 얼굴 **밖**(감싸는 자리)에 선다.
 *   ④ 이름 = 부르는 이름 · 비면 「사람 N」(N = 나를 1 로 센 자리 · 컴프 7g ① 「나 · 지원 · 사람 3 · 사람 4」).
 *   ⑤ ★(0311 §3 4-5 로 뒤집힘) 렌즈 질문 셋이 화면에 **안 쌓인다**(7g = 버튼 셋 + 결과 카드 하나).
 *   ⑥ 뒤로 가는 손 — 결과에서 누르면 구성원 칸으로 · 칸에서 누르면 문(`#/v2`)으로.
 *
 * ★**대조군은 화면 밖이다**(상수 ⑩): 1위 쌍은 **09장 §4 정의대로** 여기서 다시 계산한다(엔진 `judgePair` 만 부른다 ·
 *   ⛔`topPair` 를 안 부른다 — 같은 코드로 같은 답을 내면 0 을 잠근다). 글자는 **디스크** i18n·팩 바이트다.
 * ★**걸음은 사람의 입력으로만 간다** — 온보딩 타이핑 · 버튼 클릭(⛔저장소 주입 0).
 *
 * ⚠️★**이 자가 안 보는 것**: 색·크기·여백(사람이 캡처로 본다) · 렌즈 ②·③ 의 쌍 강조(렌즈 버튼이 선 뒤 —
 *   `web/v2BoardLensPick.test.js` L4 가 든다 · 여기서는 **처음 = 렌즈 ①** 강조만 본다) · n=3·4 의 줄 나눔 · vi.
 * ⚠️무겁다(브라우저 세 판). playwright 가 없으면 **건너뛴다**. 서버는 `listen(0)`(고정 포트 0 · `232450c`).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { judgePair } from '../engine/judge.js';
import { Q_BOARD } from './v2BoardKeys.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const ko = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));

/** ★표본은 **고정**이다 — 나(온보딩) + 구성원. 이름은 사람이 넣는 **입력**이다(글자가 아니다). */
const SELF = Object.freeze({ birth: '1990-05-17', hour: 10, when: '2026-01-02' });
const SAMPLES = Object.freeze([
  { id: 'n2', others: [{ birth: '1985-12-24', name: '지원' }] },
  /* ★1위 쌍이 **나를 안 낀 쌍**(1,4)인 판 — 「강조 = 나 + 누구」로 어림하면 여기서 운다. */
  { id: 'n5', others: [
    { birth: '1985-12-24', name: '지원' }, { birth: '1993-11-02' },
    { birth: '1982-07-30' }, { birth: '1999-10-10', name: 'Mina' },
  ] },
  /* ★음성 대조 — 후보 0(렌즈 ① 이 「없다」를 말하는 판) ⇒ 강조 **0**. */
  { id: 'n2-none', others: [{ birth: '1993-11-02' }] },
]);

/**
 * ★09장 §4 「오늘 가장 먼저 움직이는 관계」를 **정의대로** 다시 센다:
 * 두 방향 `directional` 이 둘 다 0 이상인 쌍 가운데 `current.a + current.b` 최대 ·
 * 동점이면 `natal.aToB + natal.bToA` 최대 · 그래도 동점이면 입력 순 앞.
 */
function topPairByDefinition(people, when) {
  let best = null;
  for (let i = 0; i < people.length; i += 1) {
    for (let j = i + 1; j < people.length; j += 1) {
      const r = judgePair(people[i], people[j], when, null).relation;
      if (!(r.directional.aToB.value >= 0 && r.directional.bToA.value >= 0)) continue;
      const cur = r.current.a.value + r.current.b.value;
      const nat = r.natal.aToB.count + r.natal.bToA.count;
      if (!best || cur > best.cur || (cur === best.cur && nat > best.nat)) best = { i, j, cur, nat };
    }
  }
  return best ? [best.i, best.j] : null;
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
};

/** 저장소 루트를 그대로 서빙 — ★`listen(0)` + error → reject(고정 포트 금지). */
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

/** 한 판 — 온보딩(손) → 보드 → 인원 맞추기(+ / −) → 생일·이름 타이핑 → 「관계 보기」 → 읽기 → 뒤로 둘. */
async function walkOne(browser, base, sample) {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, locale: 'ko-KR' });
  await ctx.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); } catch { /* 저장 불가 시험 */ } }); // 첫 소개 3장은 introCards.test.js 가 본다
  await ctx.addInitScript(() => { try { localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), ageOneTap: false })); } catch { /* storage blocked */ } }); // the one-tap age screen has its own test
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const url =(hash) => `${base}/public/index.html${hash}`;
  try {
    await page.clock.setFixedTime(new Date(`${SELF.when}T09:00:00`));
    await page.goto(url('#/'), { waitUntil: 'domcontentloaded' });
    await page.locator('#onb-birth').waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('#onb-birth').click();
    await page.locator('#onb-birth').type(SELF.birth.replace(/-/g, ''), { delay: 10 });
    await page.locator('[data-act="optRow"][data-row="hour"]').click();   // 0394 SS — 접힌 「태어난 시 (선택)」 행을 편다(판 RC29-S 20b)
    await page.locator('#onb-hour').selectOption(String(SELF.hour));
    await page.locator('[data-act="start"]').click();
    /* 0451③ 환영 안내는 「다음」을 눌러야 홈으로 넘어간다. */
    await page.getByRole('button', { name: '다음', exact: true }).click();
    await page.waitForTimeout(400);

    await page.goto(url('#/v2/board'), { waitUntil: 'domcontentloaded' });
    await page.locator('#v2b-member1').waitFor({ state: 'visible', timeout: 20000 });
    const startRows = await page.locator('[id^="v2b-member"]').count();
    /* ★사람이 누르는 것으로 인원을 맞춘다 — ⛔DOM 을 하네스가 만들지 않는다. */
    for (let k = startRows; k > sample.others.length; k -= 1) await page.locator('.v2-board__remove').last().click();
    for (let k = startRows; k < sample.others.length; k += 1) await page.locator('.v2-board__add').click();
    for (let k = 0; k < sample.others.length; k += 1) {
      const o = sample.others[k];
      await page.locator(`#v2b-member${k + 1}`).click();
      await page.locator(`#v2b-member${k + 1}`).type(o.birth.replace(/-/g, ''), { delay: 5 });
      if (o.name) await page.locator(`#v2b-name${k + 1}`).fill(o.name);
    }
    await page.locator('.v2-skeleton__go').click();
    await page.locator('.v2-board__faces').waitFor({ state: 'visible', timeout: 20000 });

    const read = await page.evaluate(() => {
      const vis = (el) => !!el && !!el.offsetParent;
      const members = [...document.querySelectorAll('.v2-board__faces .v2-board__member')].map((m) => ({
        idx: Number(m.getAttribute('data-member')),
        picked: m.hasAttribute('data-picked'),
        name: (m.querySelector('.v2-board__name') || {}).textContent || null,
        face: (m.querySelector('.v2-board__face') || {}).outerHTML || null,
      }));
      const qs = [...document.querySelectorAll('[data-lens] .v2-step__q')].filter(vis).map((q) => q.textContent);
      const back = document.querySelector('.v2-steps--board .v2-steps__head .v2-steps__back');
      return {
        members, qs,
        text: document.querySelector('.v2-steps--board').innerText,
        backTag: back ? back.tagName : null,
        backVisible: vis(back),
        formVisible: vis(document.querySelector('.v2-steps--board .v2-skeleton__target')),
      };
    });

    mkdirSync(join(ROOT, '_workspace/0309/screens-4'), { recursive: true });
    await page.screenshot({ path: join(ROOT, `_workspace/0309/screens-4/board-${sample.id}.png`), fullPage: true });

    /* ⑥ 뒤로 — 결과 → 칸(입력 보존) → 문. */
    let back1 = null;
    let back2 = null;
    if (read.backTag) {
      await page.locator('.v2-steps--board .v2-steps__back').click();
      back1 = await page.evaluate(() => ({
        formVisible: !!document.querySelector('.v2-steps--board .v2-skeleton__target')?.offsetParent,
        facesVisible: !!document.querySelector('.v2-board__faces')?.offsetParent,
        kept: document.querySelector('#v2b-member1')?.value || '',
      }));
      await page.locator('.v2-steps--board .v2-steps__back').click();
      await page.waitForTimeout(200);
      back2 = await page.evaluate(() => location.hash);
    }
    return { ...read, back1, back2 };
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

const people = (s) => [{ birth: SELF.birth, hour: SELF.hour }, ...s.others.map((o) => ({ birth: o.birth }))];
const labels = (s) => [ko.v2steps.boardMe,
  ...s.others.map((o, i) => o.name || ko.v2steps.boardPerson.replace('{n}', String(i + 2)))];

test('F0 ★표본 전제 — 정의대로 센 1위 쌍이 기대대로다(n2=(0,1) · n5=(1,4) · none=없음)', () => {
  assert.deepEqual(topPairByDefinition(people(SAMPLES[0]), SELF.when), [0, 1]);
  assert.deepEqual(topPairByDefinition(people(SAMPLES[1]), SELF.when), [1, 4],
    '★n5 의 1위 쌍이 나를 안 낀 (1,4) 가 아니다 — 표본이 「나 + 누구」 어림을 못 가른다');
  assert.equal(topPairByDefinition(people(SAMPLES[2]), SELF.when), null, '★음성 대조가 후보 0 이 아니다');
});

test('F1 ★★얼굴 수 = 구성원 수 · 이름 = 부르는 이름/「사람 N」(n=2·5)', { skip: SKIP, timeout: 240000 }, async () => {
  const got = await walkAll();
  for (const s of SAMPLES) {
    const n = s.others.length + 1;
    assert.equal(got[s.id].members.length, n, `★${s.id}: 얼굴 ${got[s.id].members.length} ≠ 구성원 ${n}`);
    assert.deepEqual(got[s.id].members.map((m) => m.idx), [...Array(n).keys()], `★${s.id}: 얼굴 차례가 입력 순이 아니다`);
    assert.deepEqual(got[s.id].members.map((m) => m.name), labels(s), `★${s.id}: 얼굴 이름이 다르다`);
  }
});

test('F2 ★★강조 노드 = 렌즈 ① 이 고른 쌍 둘 · 후보 0 이면 0', { skip: SKIP, timeout: 240000 }, async () => {
  const got = await walkAll();
  for (const s of SAMPLES) {
    const want = topPairByDefinition(people(s), SELF.when);
    const picked = got[s.id].members.filter((m) => m.picked).map((m) => m.idx);
    assert.deepEqual(picked, want || [], `★${s.id}: 강조 ${JSON.stringify(picked)} ≠ 렌즈 ① 쌍 ${JSON.stringify(want)}`);
  }
  assert.equal(got.n5.members.filter((m) => m.picked).length, 2, '★n5 강조가 둘이 아니다 — 위 비교가 공허하다');
});

test('F3 ★★얼굴 마크업이 구성원마다 바이트 동일 — 표정 차이 0(헌법 제4조)', { skip: SKIP, timeout: 240000 }, async () => {
  const got = await walkAll();
  const all = new Set();
  for (const s of SAMPLES) {
    const faces = got[s.id].members.map((m) => m.face);
    assert.ok(faces.every((f) => typeof f === 'string' && f.length > 0), `★${s.id}: 얼굴 노드가 없다`);
    for (const f of faces) all.add(f);
  }
  /* ★강조된 얼굴과 안 된 얼굴이 **한 판 안에 같이** 있어야 이 동일이 뜻을 가진다. */
  assert.ok(got.n5.members.some((m) => m.picked) && got.n5.members.some((m) => !m.picked), '★강조·비강조가 섞인 판이 없다');
  assert.equal(all.size, 1, `★얼굴 마크업이 ${all.size} 가지 — 구성원마다 표정이 다르다`);
});

/* ★★2026-09-28 `0311 §3 4-5` — **뒤집혔다**: 7g 는 질문 셋을 **쌓지 않는다**(제목 하나 + 렌즈 버튼 셋 + 결과 카드 하나).
   ⇒ 앞 판의 「질문 셋이 보인다」는 이제 **틀린 기대**다. 질문 글자(`{q}`)는 값으로만 남고 화면엔 안 선다.
   모양·버튼 글자·액션 무관은 `web/v2BoardLensPick.test.js` 가 든다. */
test('F4 ★★쌓은 렌즈 질문 0 — 팩의 `{q1}~{q3}`·board 글자가 화면에 안 선다(0311 §3 4-5)', { skip: SKIP, timeout: 240000 }, async () => {
  const got = await walkAll();
  const qs = [PACK[Q_BOARD.pair], PACK[Q_BOARD.role], PACK[Q_BOARD.watch]];
  assert.ok(qs.every((v) => typeof v === 'string'), '★팩에 질문이 없다 — 아래 「안 보인다」가 공허하다');
  for (const s of SAMPLES) {
    assert.deepEqual(got[s.id].qs, [], `★${s.id}: 렌즈 질문 카드가 아직 쌓여 있다`);
    for (const q of qs) assert.equal(got[s.id].text.includes(q), false, `★${s.id}: 질문 글자 「${q}」가 화면에 남았다`);
  }
});

/** 한 규칙 덩어리 — 줄 머리가 정확히 `선택자 {` 인 것 하나(⛔없거나 둘이면 터진다). */
function ruleBlock(css, sel) {
  const lines = css.split('\n');
  const at = lines.map((l, i) => (l === `${sel} {` ? i : -1)).filter((i) => i >= 0);
  assert.equal(at.length, 1, `★${sel} 규칙이 ${at.length} 개`);
  const end = lines.findIndex((l, i) => i > at[0] && l === '}');
  assert.ok(end > at[0], `★${sel} 규칙이 안 닫힌다`);
  return lines.slice(at[0], end + 1).join('\n');
}

/* ★★2026-09-28 `0311 §3 4-3` — 머리 규칙 셋이 **공용 머리 층 한 벌**(`v2-head.css`)로 올라갔다.
   앞 판은 두 면 옷에 두 벌을 적고 「글자 그대로 같다」를 물었다 — 이제는 **한 벌만 있고 면 옷엔 0** 을 문다. */
test('F6 ★뒤로 가는 손 = 공용 부품 · 머리 규칙 셋은 공용 층에 한 벌 · 면 옷엔 0', () => {
  const read = (f) => readFileSync(join(ROOT, 'public/assets', f), 'utf8').replace(/\r\n/g, '\n');
  const head = read('v2-head.css');
  const sels = ['.v2-steps__head', '.v2-steps__back', '.v2-steps__title'];
  for (const sel of sels) assert.ok(ruleBlock(head, sel).length > 0);
  for (const f of ['v2-board.css', 'v2-couple.css', 'v2-report.css', 'v2-today.css']) {
    const css = read(f);
    for (const sel of sels) {
      const lines = css.split('\n').filter((l) => l.trim().startsWith(sel) && /[{,]\s*$/.test(l));
      assert.deepEqual(lines, [], `★${f} 에 ${sel} 규칙이 다시 섰다 — 공용 층 한 벌만 둔다`);
    }
  }
  assert.ok(/\.v2-steps__back \{[\s\S]*?font-size: 22px;[\s\S]*?cursor: pointer;/.test(head), '★공용 뒤로가 단추 옷(22px · pointer)이 아니다');
  /* ★머리 층을 **받는 면**이 정해져 있다 — 보드 · 궁합(상대 보기 포함) · 리포트. */
  const bitsSrc = readFileSync(join(ROOT, 'web/screens/v2-skeleton-bits.js'), 'utf8');
  assert.ok(bitsSrc.includes("HEAD_STYLE = 'v2-head.css'") && bitsSrc.includes("HEAD_FACES = Object.freeze(['couple', 'board', 'report'])"),
    '★머리 공용 층을 받는 면 목록이 없다');
  /* ★★2026-09-28 `0311 §3 4-4` — 뒤로 가는 손이 **공용 부품**(`backButton` · v2-skeleton-bits)으로 올라갔다.
     ⇒ 면 화면 셋(보드 · 궁합 · 상대 보기)이 **그 부품을 부르는지**를 문다(⛔면마다 단추를 따로 짓지 않는다). */
  const bits = readFileSync(join(ROOT, 'web/screens/v2-skeleton-bits.js'), 'utf8');
  assert.ok(/export function backButton\(\)[\s\S]*?b\.type = 'button';[\s\S]*?'v2-steps__back'/.test(bits),
    '★공용 부품 backButton 이 누를 수 있는 단추(v2-steps__back)를 안 짓는다');
  for (const f of ['v2-board-lenses.js', 'v2-couple-steps.js', 'v2-curious-steps.js']) {
    const screen = readFileSync(join(ROOT, 'web/screens', f), 'utf8');
    assert.ok(/=\s*backButton\(\)/.test(screen), `★${f} 가 공용 뒤로 단추를 안 부른다`);
    assert.ok(screen.includes("'v2-steps__head'"), `★${f} 가 머리 부품(v2-steps__head)을 안 쓴다`);
    assert.equal(/createElement\('button'\)[^;]*;\s*\n[^\n]*\n[^\n]*'v2-steps__back'/.test(screen), false,
      `★${f} 가 뒤로 단추를 따로 짓는다`);
  }
});

test('F5 ★★뒤로 가는 손 — 결과 → 구성원 칸(입력 보존) → 문(#/v2)', { skip: SKIP, timeout: 240000 }, async () => {
  const got = await walkAll();
  for (const s of SAMPLES) {
    const g = got[s.id];
    assert.equal(g.backTag, 'BUTTON', `★${s.id}: 뒤로 가는 손이 누를 수 있는 버튼이 아니다(${g.backTag})`);
    assert.equal(g.backVisible, true, `★${s.id}: 뒤로 가는 손이 안 보인다`);
    assert.equal(g.formVisible, false, `★${s.id}: 결과 화면에 구성원 칸이 같이 서 있다(컴프 7g ① → ② 는 다른 장)`);
    assert.deepEqual(g.back1 && { form: g.back1.formVisible, faces: g.back1.facesVisible },
      { form: true, faces: false }, `★${s.id}: 첫 뒤로가 구성원 칸으로 안 간다`);
    assert.ok(g.back1.kept.length > 0, `★${s.id}: 돌아온 칸의 입력이 지워졌다`);
    assert.equal(g.back2, '#/v2', `★${s.id}: 칸에서 뒤로가 문으로 안 간다(${g.back2})`);
  }
});
