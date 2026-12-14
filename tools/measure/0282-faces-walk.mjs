#!/usr/bin/env node
/**
 * 0282 §4 — ★**완주 표(면 다섯)**. 선 면까지 **진짜 브라우저**로 한 판씩 걷는다.
 *
 * ★**완주의 정의**(`0278` §3 · `OPEN-1 §6-b`): ★**하네스가 대신 눌러 준 것은 완주가 아니다.**
 *   ✅ 넣는 것은 **사람이 넣을 입력뿐** — 생년월일 **타이핑** · 생시 **고르기** · 버튼 **클릭**.
 *   ⛔저장소 주입 0 · ⛔시간 초과로 건너뛰기 0 · ⛔다음 화면으로 직접 이동 0.
 *
 * ★★**면마다 「끝」이 다르다** — 그래서 이 표는 **걸음 수를 가로로 비교하지 않는다**:
 *   · 오늘  걸음 ①~④(결론)            — 도구 넷이 각각 한 판(`0282-browser-walk` 가 본다)
 *   · 궁합  걸음 ①~④(끌림·긴장·흐름·이해)
 *   · 그 사람 **한 줄**(첫 신호)        — ★09장 §1 에 이 면의 걸음 뼈대가 **없다**
 *   · 리포트 **걸음 0**(09장 §2-b)      — 층을 차례로 편다 ⇒ 「닿은 걸음」이 아니라 **선 섹션**을 센다
 *   · 보드  렌즈 셋                     — ★액션 무관(눌러서 값이 안 바뀐다)
 *   ⇒ 「끝까지」는 **그 면의 끝 화면에 닿았나**이고, 수는 면마다 뜻이 다르다(상위 조항: 자를 적는다).
 *
 * ★같이 싣는 것: **면별 임시 수**(`web/skeletonTemp.js` · `0278` §4 가 요구한 그 칸).
 *
 * ⚠️**대신 해 준 것**: 시계 고정(표본의 날에 선다) · 전송은 로컬 정적 서버. ⛔앱 상태는 안 건드렸다.
 * ⚠️**안 보는 것**: 흔들림(한 판씩만 걷는다) · 오늘 면의 도구 넷(그건 `0282-browser-walk` 축이다).
 *
 * 실행: node tools/measure/0282-faces-walk.mjs
 */
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { isMain } from '../_is-main.mjs';
import { tempCountByFace } from '../../web/skeletonTemp.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
/* ★포트는 OS 가 고른다(`0313 §5 1` · 커밋 232450c 꼴) — 고정 4191 은 `comp13-render-probe` 와 같은 번호라
   둘이 겹치면 둘째가 EADDRINUSE 로 죽고 listen 약속이 안 풀렸다. `listen(0)` + error→reject ·
   받은 포트로 `BASE` 를 채운다(⚠️한 프로세스 안에서 `facesWalk` 를 동시에 두 번 부르지 않는다는 전제). */
let BASE = '';
const VIEWPORT = { width: 430, height: 932 };

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png',
};

/**
 * 캡처가 앉는 자리 — ★**회차마다 옮긴다**(앞 회차 판을 덮으면 대조군이 사라진다).
 * ⚠️`0284` 회차 판은 `_workspace/0284/screens/` 에 그대로 있다.
 */
export const CAPTURE_DIR = '_workspace/0295/screens';

/** ★표본 입력은 **고정**이다(⛔무작위 0) — 같은 입력이면 같은 경로다(결정론). */
export const SELF = Object.freeze({ birth: '1990-05-17', hour: 10, when: '2026-01-02' });
/** 상대·구성원 — 보드는 나까지 **셋**(쌍 셋). */
export const OTHERS = Object.freeze(['1985-12-24', '1993-11-02']);

function serve() {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent((req.url || '/').split('?')[0]);
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    /* ⛔머리를 **먼저** 쓰지 않는다 — 못 읽으면 404 를 써야 하는데 이미 200 이 나가 있다. */
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(body);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      BASE = `http://127.0.0.1:${server.address().port}`;
      resolve(server);
    });
  });
}

const url = (hash) => `${BASE}/public/index.html${hash}`;

/** 온보딩을 **손으로** 지난다 — ⛔저장소 주입 0. */
async function passOnboarding(page) {
  await page.clock.setFixedTime(new Date(`${SELF.when}T09:00:00`));
  await page.goto(url('#/'), { waitUntil: 'domcontentloaded' });
  /* 첫 소개 3장이 먼저 서면 사람처럼 「건너뛰기」를 누른다(저장소 주입 0 그대로). */
  const skipIntro = page.locator('[data-act="intro-skip"]');
  await page.locator('#onb-birth').or(skipIntro).waitFor({ state: 'visible', timeout: 20000 });
  if (await skipIntro.isVisible()) await skipIntro.click();
  await page.locator('#onb-birth').waitFor({ state: 'visible', timeout: 20000 });
  await page.locator('#onb-birth').click();
  await page.locator('#onb-birth').type(SELF.birth.replace(/-/g, ''), { delay: 10 });
  /* ★생시는 **12 시진 대표시각**만 고를 수 있다 — 표본이 그 값이어야 사람이 만들 수 있는 사람이다. */
  await page.locator('[data-act="optRow"][data-row="hour"]').click();   // 0394 SS — 접힌 「태어난 시 (선택)」 행을 편다(판 RC29-S 20b)
  await page.locator('#onb-hour').selectOption(String(SELF.hour));
  await page.locator('[data-act="start"]').click();
  await page.waitForTimeout(400);
}

/** 한 칸에 숫자를 **타이핑**한다(사람의 입력). */
async function typeBirth(page, selector, birth) {
  const el = page.locator(selector);
  await el.waitFor({ state: 'visible', timeout: 20000 });
  await el.click();
  await el.type(birth.replace(/-/g, ''), { delay: 10 });
}

/** 보이는가 — ⛔존재가 아니라 **가시성**이다. */
async function visible(page, selector) {
  const el = page.locator(selector).first();
  if (await el.count() === 0) return false;
  return el.isVisible();
}

/**
 * ★★**빈 값** — 노출 글자 중 **표지 밖** `{…}` 개수(판정 `0284` §2-나 · 면별 · 절대수).
 *
 * ⚠️★**왜 이 칸이 생겼나**: 리포트 본문에 「일간은 **{dayStem}**이고」처럼 **팩 문장 안 자리가
 *   안 채워진 채** 나갔는데, 완주 표에 칸이 없어 **✅ 로 셌다**(감독이 캡처를 보고 잡았다).
 *   ⇒ 「걸음에 닿았나」와 「그 자리가 **찼나**」는 **다른 축**이다.
 *
 * ⛔**표지는 안 센다** — `[{slot}]`(`data-skeleton`)은 「여기는 아직 없다」고 **말하는** 자리다.
 *   세는 것은 **말 없이 새어 나간 것**뿐이다.
 * ⚠️**못 보는 것**: 이미지·`::before` 같은 CSS 글자 · 화면 밖 노드(숨은 걸음은 안 센다 — 보이는 것만).
 */
async function unfilledCount(page) {
  return page.evaluate(() => {
    const out = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement;
      if (!el || el.closest('[data-skeleton]')) continue;   // ⛔표지 안은 센 것이 아니다
      if (!el.offsetParent && el.tagName !== 'BODY') continue; // 안 보이는 것은 안 센다
      for (const m of String(n.nodeValue || '').match(/\{[^{}]+\}/g) || []) out.push(m);
    }
    return out;
  });
}

/** 걸음 넷을 「다음」으로 끝까지 — 궁합 면. */
async function walkCouple(page) {
  await page.goto(url('#/v2/couple'), { waitUntil: 'domcontentloaded' });
  await typeBirth(page, '#v2c-target', OTHERS[0]);
  await page.locator('.v2-skeleton__go').click();
  /* ★★**걸음 ① 앞에 「면 고르기」가 섰다**(2026-09-23 · `0293` · 7판 7e) —
     사람은 칩 하나를 **누른다**(⛔하네스가 건너뛰지 않는다 · 완주의 정의). */
  const chip = page.locator('.v2-steps__face[data-face="friend"]');
  await chip.waitFor({ state: 'visible', timeout: 20000 });
  if (!await chip.isVisible()) return { reached: 0, total: 4, stop: '면 고르는 칩이 **안 보인다**' };
  await chip.click();
  await page.locator('.v2-steps__picker .v2-steps__face-start').click();   // 7e ③ — 줄은 고르기만 · 걸음 시작이 선다(0334 B3)
  await page.locator('.v2-step--1').waitFor({ state: 'visible', timeout: 20000 });
  for (let n = 1; n <= 4; n += 1) {
    if (!await visible(page, `.v2-step--${n}`)) return { reached: n - 1, total: 4, stop: `걸음 ${n} 이 안 열린다` };
    if (n === 4) break;
    /* ★걸음 ① 은 굴린 뒤에 「다음」이 선다(0332 §9-1 D3 · 13b) — 사람은 굴린다(완주의 정의). */
    const roll = page.locator(`.v2-step--${n} .v2-step__act`);
    if (await roll.count() && await roll.first().isVisible()) await roll.first().click();
    const next = page.locator(`.v2-step--${n} .v2-step__next`);
    if (!await next.isVisible()) return { reached: n, total: 4, stop: `걸음 ${n}→${n + 1} 버튼이 **안 보인다**` };
    await next.click();
    await page.waitForTimeout(150);
  }
  return { reached: 4, total: 4, stop: null };
}

/** 한 줄 — 그 사람 면(⛔걸음이 장에 없다). */
async function walkCurious(page) {
  await page.goto(url('#/v2/curious'), { waitUntil: 'domcontentloaded' });
  await typeBirth(page, '#v2cur-target', OTHERS[0]);
  await page.locator('.v2-skeleton__go').click();
  const step = page.locator('.v2-step--1');
  await step.waitFor({ state: 'visible', timeout: 20000 });
  const text = ((await step.locator('.v2-step__signal0').textContent()) || '').trim();
  if (!text) return { reached: 0, total: 1, stop: '첫 신호가 비었다' };
  return { reached: 1, total: 1, stop: null };
}

/**
 * ★★**노출 글자에 자리표시가 남았나**(2026-09-23 · `0295 §2` 잠금) — `{` 나 `[` 가 **보이면** 안 된다.
 *
 * ⛔`unfilledCount` 와 **다른 자**다: 그 자는 표지(`[data-skeleton]`) 안을 **일부러 안 세고** `{…}` 만 본다.
 *   이 자는 **표지를 포함해** 보이는 글자 전부를 보고 `[` 도 문다 — 감독이 캡처에서 본 것이
 *   `[{tarot}]` 였기 때문이다(표지가 **사용자에게 보였다**는 것이 결함의 본체였다).
 */
async function bracketLeak(page) {
  return page.evaluate(() => {
    const out = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement;
      if (!el || (!el.offsetParent && el.tagName !== 'BODY')) continue;   // 안 보이는 것은 안 센다
      const s = String(n.nodeValue || '').trim();
      if (s.includes('{') || s.includes('[')) out.push(s.slice(0, 40));
    }
    return out;
  });
}

/** 섹션 열둘 — 리포트 면(걸음 0). ★「닿은 걸음」이 아니라 **선 섹션**을 센다. */
async function walkReport(page) {
  await page.goto(url('#/v2/report'), { waitUntil: 'domcontentloaded' });
  const first = page.locator('[data-report-section]').first();
  await first.waitFor({ state: 'attached', timeout: 20000 });
  await page.waitForTimeout(150);
  const all = await page.locator('[data-report-section]').count();
  /* ★★**없는 층은 이제 노드도 없다**(2026-09-23 · `0295 §2` · 09장 §2-d) —
     앞 판은 빈 `div` 에 `data-skipped` 를 달았고, 이 자는 그것을 빼고 셌다.
     ⇒ 이제 **선 섹션 = 전체**다. 열둘을 기대하던 줄은 **서는 수**를 기대하는 줄로 좁힌다. */
  const stood = await page.locator('[data-report-section]:not([data-skipped])').count();
  if (all !== stood) return { reached: stood, total: all, stop: `자국 남은 섹션 ${all - stood} — 없는 층은 노드도 없어야 한다` };
  if (stood === 0) return { reached: 0, total: all, stop: '선 섹션이 없다' };
  /* ★`0295 §2` 잠금 — 카드 없는 리포트의 **노출 글자**에 `{`·`[` 가 0. */
  const leak = await bracketLeak(page);
  if (leak.length) return { reached: stood, total: all, stop: `자리표시가 보인다 ${leak.length} — ${leak[0]}` };
  return { reached: stood, total: all, stop: null, note: `선 섹션 ${stood} · 노출 자리표시 0` };
}

/**
 * ★★**보드 표본 셋**(2026-09-22 · `0286` §2-ⓔ — 감독이 「후보 0 표본 · 렌즈 ② 서는 표본 하나씩 더」를 요구했다).
 *
 * ⚠️★**왜 표본을 더 걷나**: 한 판만 걸으면 **규칙이 값으로 적힌 가장자리**를 한 번도 안 지난다 —
 *   기본 표본은 1위 쌍이 **있는데 차가 0** 이라 렌즈 ② 가 서지 않는다(그것도 규칙이다).
 *   ⇒ 세 판이 09장 §4 의 세 갈래를 각각 지난다. ⛔표본은 **탐색으로 고정**했다(`_workspace/0286/board-samples.mjs`).
 */
export const BOARD_SAMPLES = Object.freeze([
  Object.freeze({
    label: null, members: OTHERS,
    expect: '1위 쌍 (1,2)는 남들끼리 · ★렌즈 ② 는 **내가 낀 쌍 (0,1)** 로 선다(`0288` 개정이 보이는 판)',
    pairNone: false, role: true,
  }),
  Object.freeze({
    label: '후보 0', members: Object.freeze(['1970-03-08', '1974-06-21']),
    expect: '렌즈 ① 이 「없다」를 말한다(신호·해석은 안 선다) · ★그래도 렌즈 ② 는 **선다**(`0288`)',
    pairNone: true, role: true,
  }),
  Object.freeze({
    label: '1위가 곧 내 쌍', members: Object.freeze(['1970-01-11', '1972-01-11']),
    expect: '1위 쌍 (0,2) 가 **나를 포함**한다 ⇒ 두 규칙이 같은 쌍을 고른다(옛 규칙과 안 갈리는 판)',
    pairNone: false, role: true,
  }),
  /* ★★**앞 회차에 감독자리로 올린 그 판**(`0287 §A-4ⓒ`) — 1위 쌍이 **남들끼리**인데 글자는 「내가」였다.
     `0288` 이 09장 §4 를 고쳐 쌍을 **「내가 낀 쌍」**으로 바꿨다 ⇒ 이 판에서 내 쌍은 (0,1) 이고
     그 두 방향 **차가 0** 이라 ★**역할 문장이 규칙대로 안 선다**. ⇒ 남의 쌍을 두고 말하던 것이 **사라졌다**. */
  Object.freeze({
    label: '남의 쌍이 1위', members: Object.freeze(['1970-01-11', '1970-03-08']),
    expect: '★1위는 (1,2) 지만 **내 쌍 (0,1) 의 차가 0** ⇒ 역할이 안 선다(⛔남의 쌍으로 말하지 않는다)',
    pairNone: false, role: false,
  }),
]);

/** 렌즈 셋 — 보드 면(액션 무관). ★표본을 **인자로** 받는다(가장자리를 따로 걷는다). */
async function walkBoard(page, sample = BOARD_SAMPLES[0]) {
  await page.goto(url('#/v2/board'), { waitUntil: 'domcontentloaded' });
  await typeBirth(page, '#v2b-member1', sample.members[0]);
  await typeBirth(page, '#v2b-member2', sample.members[1]);
  await page.locator('.v2-skeleton__go').click();
  /* ★★2026-09-28 `0311 §5` 4 — 7g 모양: 렌즈는 **버튼 셋**(`data-lens-pick`) + 결과 카드 **하나**(`data-lens`).
     ⇒ 렌즈를 **눌러 가며** 읽는다(앞 판은 세 카드가 쌓여 있어 한 번에 셌다). */
  await page.locator('[data-lens-pick]').first().waitFor({ state: 'visible', timeout: 20000 });
  const lenses = await page.locator('[data-lens-pick]').count();
  if (lenses !== 3) return { reached: lenses, total: 3, stop: `렌즈 버튼이 ${lenses} — 09장 §1 은 셋이다` };
  let bodies = 0;
  const seen = {};
  for (const lens of ['pair', 'role', 'watch']) {
    await page.locator(`[data-lens-pick="${lens}"]`).click();
    const card = page.locator(`[data-lens="${lens}"]`);
    if (await card.count() !== 1) return { reached: 3, total: 3, stop: `렌즈 ${lens} 결과 카드가 하나가 아니다` };
    seen[lens] = {
      pairNone: await card.getAttribute('data-pair-none') !== null,
      /* ★역할이 **선다** = 규칙대로 안 서는 표지(`data-stands-not`)가 없다(차 0 날은 「기울지 않았다」 문장만 선다). */
      stands: await card.getAttribute('data-stands-not') === null,
    };
    if (await card.locator('.v2-step__body').count() > 0) bodies += 1;
  }
  /* ★★**그 표본이 정말 그 갈래를 지났나** — ⛔「걸었다」로 안 끝낸다(안 물으면 세 판이 같은 판이다). */
  const pairNone = seen.pair.pairNone;
  if (pairNone !== sample.pairNone) {
    return { reached: 3, total: 3, stop: `후보 0 갈래가 ${pairNone} — 표본이 기대와 다르다(격자가 움직였나)` };
  }
  const roleStands = seen.role.stands;
  if (roleStands !== sample.role) {
    return { reached: 3, total: 3, stop: `렌즈 ② 가 ${roleStands ? '섰다' : '안 섰다'} — 표본이 기대와 다르다` };
  }
  /* ★후보 0 인 날은 렌즈 ① 에 **신호·해석 표지도 안 단다**(규약 7) — 그것까지 눈으로 본다. */
  const bandMarks = await page.locator('[data-lens="pair"] [data-skeleton="boardLensBand"]').count();
  if (sample.pairNone && bandMarks !== 0) {
    return { reached: 3, total: 3, stop: `후보 0 인데 렌즈 ① 에 밴드 표지 ${bandMarks}` };
  }
  return { reached: 3, total: 3, stop: null, note: `글자가 선 렌즈 ${bodies} / 3 · ${sample.expect}` };
}

/** ★문 하나 — 면들로 가는 입구(`0284` §3). 끝 = **링크 다섯이 보이는가**. */
async function walkDoor(page) {
  await page.goto(url('#/v2'), { waitUntil: 'domcontentloaded' });
  const links = page.locator('[data-door]');
  try { await links.first().waitFor({ state: 'visible', timeout: 20000 }); }
  catch { return { reached: 0, total: 5, stop: '문이 안 열린다' }; }
  const n = await links.count();
  if (n !== 5) return { reached: n, total: 5, stop: `문이 ${n} 개 — 면 넷 + 경로 하나여야 한다` };
  /* ⛔**보이는지**까지 본다 — 안 보이는 링크는 못 누른다(`0282` §2 가 더한 축). */
  for (let i = 0; i < n; i += 1) {
    if (!await links.nth(i).isVisible()) {
      return { reached: i, total: 5, stop: `${i + 1} 번째 링크가 **안 보인다**` };
    }
  }
  return { reached: 5, total: 5, stop: null, note: 'v1 에서 이리로 오는 링크는 0(주소로만 온다)' };
}

/** 오늘 면은 **다른 자**가 본다 — 여기서는 **첫 화면에 닿나**까지만 보고 그 사실을 적는다. */
async function walkToday(page) {
  await page.goto(url('#/v2/today'), { waitUntil: 'domcontentloaded' });
  const body = page.locator('[data-instrument]');
  try { await body.first().waitFor({ state: 'attached', timeout: 20000 }); }
  catch { return { reached: 0, total: 4, stop: '걸음 ① 이 안 그려졌다' }; }
  return { reached: 1, total: 4, stop: null, note: '걸음 ②~④ 는 `0282-browser-walk` 가 도구 넷으로 본다' };
}

/**
 * ★면 **넷**과 경로 **하나**.
 * ⚠️★「그 사람」은 **면이 아니다**(2026-09-22 · `0284` §1-ⓑ · 09장 §2-b 가 원래 그렇게 적어 뒀다) —
 *   **궁합 면 안의 「상대 보기」**다. ⇒ 표에서 `couple` 밑의 **경로**로 선다(임시도 `couple` 이 센다).
 */
const FACES = Object.freeze([
  { face: 'door', what: '링크 5(면 넷 + 경로)', walk: walkDoor },
  { face: 'today', what: '걸음 ①~④', walk: walkToday, partial: true },
  { face: 'couple', what: '걸음 ①~④', walk: walkCouple },
  { face: 'couple', path: '상대 보기', what: '첫 신호 한 줄', walk: walkCurious },
  /* ★「12」가 아니라 **서는 섹션**이다(2026-09-23 · `0295 §2`) — 없는 층은 이제 **노드도 없다**
     ⇒ 표에 12 라고 적으면 표가 **거짓말을 한다**(카드 없는 날은 아홉이 정상이다). */
  { face: 'report', what: '서는 섹션(걸음 0 · 없는 층은 노드도 없다)', walk: walkReport },
  /* ★보드는 **표본 셋**을 걷는다(`0286` §2-ⓔ) — 첫 줄이 면이고 뒤 둘은 **같은 면의 다른 갈래**다
     ⇒ 임시는 첫 줄만 센다(`↑`). */
  ...BOARD_SAMPLES.map((s) => ({
    face: 'board',
    sample: s.label,
    what: `렌즈 3${s.label ? ` · ${s.label}` : ''}`,
    walk: (page) => walkBoard(page, s),
  })),
]);

/**
 * ★**화면 글자 전부의 지문** — 흔들림을 재는 값(`0290` §2-③).
 *
 * ⛔픽셀이 아니라 **글자**다(픽셀은 폰트·렌더로 흔들리고, 우리가 묻는 것은 **답이 같은가**다).
 * ⚠️★**표지(`[{slot}]`)도 센다** — 그것도 화면에 뜨는 글자이고, 표지가 흔들리면 그것도 흔들림이다.
 */
async function glyphHash(page) {
  const text = await page.evaluate(() => {
    const out = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement;
      if (!el || (!el.offsetParent && el.tagName !== 'BODY')) continue;   // 안 보이는 것은 안 센다
      const s = String(n.nodeValue || '').trim();
      if (s) out.push(s);
    }
    /* ⚠️★구분자를 **escape 로 타이핑하지 않는다** — 편집기가 그것을 **진짜 바이트**로 굳힌다
       (`0220-ctrlchar` `K1` 이 이 줄을 **네 번째**로 물었다). ⇒ 코드로 **짓는다**. */
    return out.join(String.fromCharCode(1));
  });
  return createHash('sha256').update(text).digest('hex');
}

/** 한 판 — 온보딩부터 끝 화면까지(⛔앞 판의 상태를 물려받지 않는다: 새 컨텍스트). */
async function onePass(browser, f, { capture }) {
  const ctx = await browser.newContext({ viewport: VIEWPORT, locale: 'ko-KR' });
  const page = await ctx.newPage();
  try {
    await passOnboarding(page);
    const out = await f.walk(page);
    /* ★끝 화면에서 **빈 값**을 센다 — 걸어간 뒤의 상태가 사용자가 보는 상태다. */
    out.unfilled = await unfilledCount(page);
    out.glyph = await glyphHash(page);
    if (capture) {
      /* ★캡처 — **끝 화면 한 장**(`0284` §4-⑤ · 무추적). 리포트는 길어서 전체를 찍는다. */
      const dir = join(ROOT, CAPTURE_DIR);
      mkdirSync(dir, { recursive: true });
      /* ★표본마다 **다른 파일 이름** — 같은 이름에 덮어쓰면 가장자리 판이 사라진다. */
      const SLUG = { '후보 0': '-pairnone', '1위가 곧 내 쌍': '-role', '남의 쌍이 1위': '-role-not-me' };
      const slug = f.path ? '-path' : (f.sample ? SLUG[f.sample] : '');
      await page.screenshot({ path: join(dir, `${f.face}${slug}.png`), fullPage: f.face === 'report' });
    }
    return out;
  } catch (e) {
    return { reached: -1, total: 0, stop: `던졌다 — ${String(e.message).split('\n')[0].slice(0, 80)}`, unfilled: [], glyph: null };
  } finally {
    await ctx.close();
  }
}

/**
 * ★★**면마다 `PASSES` 판**(2026-09-23 · `0290` §2-③ — 「`N회 동일`」).
 *
 * ⚠️★**앞 회차까지 이 표는 한 판씩이었다** — 그래서 「못 본 것」에 **흔들림**을 계속 적어 왔다.
 *   ⇒ 이제 판마다 **화면 글자 지문**을 재고 **다른 판 수**를 `흔들림` 열로 든다.
 *   ⛔멈춤과 **따로** 센다: 끝까지 갔는데 판마다 다른 글자가 나오면 그건 **다른 결함**이다.
 * ⚠️**고정한 것**: 날(표본) · 뷰포트 · 로케일 · 서버 · **판마다 새 컨텍스트**(저장소 0).
 *   ⛔**고정 못 한 것**: 프로세스·시각(같은 세션 안) — 그래서 이 수는 「이 창 안에서」만 참이다.
 */
export const PASSES = 3;

export async function facesWalk(passes = PASSES) {
  const { chromium } = await import('playwright');
  const server = await serve();
  let browser;
  try { browser = await chromium.launch(); } catch (e) { server.close(); throw e; }
  const rows = [];
  try {
    for (const f of FACES) {
      const runs = [];
      for (let i = 0; i < passes; i += 1) runs.push(await onePass(browser, f, { capture: i === 0 }));
      const glyphs = runs.map((r) => r.glyph);
      const shake = new Set(glyphs).size - 1;            // 0 = 판마다 같은 글자
      rows.push({ ...f, unfilled: [], ...runs[0], passes, shake, glyphs });
    }
  } finally {
    await browser.close();
    server.close();
  }
  return rows;
}

if (isMain(import.meta.url)) {
  const rows = await facesWalk();
  const temps = tempCountByFace();
  const done = rows.filter((r) => r.stop === null).length;
  console.log('');
  console.log('  === 완주 표(면) — 문 뒤 `#/v2/*` · 뼈대는 선 만큼 ===');
  console.log('');
  console.log(`  | 면 | 끝은 무엇인가 | 닿은 곳 | 끝까지 | 빈 값 | 흔들림(${PASSES}판) | 임시 | 적을 것 |`);
  console.log('  |---|---|---|---|---|---|---|---|');
  for (const r of rows) {
    const mark = r.stop === null ? (r.partial ? '◐' : '✅') : '⛔';
    const kinds = [...new Set(r.unfilled)];
    /* ★경로 줄은 **면의 임시를 두 번 세지 않는다** — 그 수는 면 줄이 든다(↑). */
    const temp = (r.path || r.sample) ? '↑' : String(temps.get(r.face) || 0);
    console.log(`  | ${r.face}${r.path ? ` · ${r.path}` : ''}${r.sample ? ` · ${r.sample}` : ''} | ${r.what} | ${r.reached} / ${r.total} | ${mark} | `
      + `${r.unfilled.length}${kinds.length ? ` (${kinds.join(' ')})` : ''} | `
      + `${r.shake === 0 ? '0' : `⛔${r.shake}`} | `
      + `${temp} | ${r.stop || r.note || '—'} |`);
  }
  const unfilled = rows.reduce((n, r) => n + r.unfilled.length, 0);
  const shaky = rows.filter((r) => r.shake !== 0);
  console.log('');
  console.log(`  멈춤 **${rows.length - done} / ${rows.length}** · 빈 값 합 **${unfilled}** · `
    + `★**흔들림 ${shaky.length} / ${rows.length}**(${PASSES} 판) · `
    + `임시 합 **${[...temps.values()].reduce((a, b) => a + b, 0)}**`);
  for (const r of shaky) {
    console.log(`     ⛔${r.face}${r.sample ? ` · ${r.sample}` : ''} — 판마다 글자가 다르다: ${r.glyphs.map((g) => (g || '던짐').slice(0, 8)).join(' · ')}`);
  }
  console.log('  ★「빈 값」 = 노출 글자 중 **표지 밖** `{…}` 개수 — ⛔`[{slot}]` 표지는 **말하는 자리**라 안 센다.');
  console.log('');
  console.log('  ★「상대 보기」는 **면이 아니라 궁합의 경로**다(09장 §2-b · `0284` §1-ⓑ) — 임시는 `couple` 이 센다(↑).');
  console.log('  ★★면마다 「끝」이 다르다 — **가로로 비교하지 마라**(리포트는 걸음이 0 이고, 「상대 보기」는 한 줄이 끝이다).');
  console.log('  ◐ 오늘 면은 여기서 **첫 화면까지만** 본다 — 도구 넷 × 걸음 ①~④ 는 `0282-browser-walk` 가 본다.');
  console.log('  ⚠️저장소 주입 0 — 생일 **타이핑** · 생시 **고르기** · 버튼 **클릭**뿐이다.');
  console.log('  ⚠️대신 해 준 것: **시계 고정**(표본의 날) · 전송은 로컬 서버. ⛔앱 상태는 안 건드렸다.');
  console.log(`  ★흔들림 = **${PASSES} 판의 화면 글자 지문이 몇 갈래인가 − 1**(0 이라야 한다) — ⛔멈춤과 **따로** 센다.`);
  console.log('  ⚠️고정한 것: 날 · 뷰포트 · 로케일 · 판마다 **새 컨텍스트**(저장소 0). ⛔못 고친 것: 프로세스·시각(같은 세션).');
  console.log('  ⚠️안 본 것: CSS 픽셀 · 다른 날(창 밖).');
  console.log(`  캡처: \`${CAPTURE_DIR}/<면>.png\`(끝 화면 한 장 · 리포트는 전체 · 무추적 · 보드는 **표본 넷**).`);
  process.exit(rows.every((r) => r.stop === null) ? 0 : 1);
}
