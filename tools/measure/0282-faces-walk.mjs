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
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { isMain } from '../_is-main.mjs';
import { tempCountByFace } from '../../web/skeletonTemp.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const PORT = 4191;
const VIEWPORT = { width: 430, height: 932 };

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png',
};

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
  return new Promise((r) => server.listen(PORT, '127.0.0.1', () => r(server)));
}

const url = (hash) => `http://127.0.0.1:${PORT}/public/index.html${hash}`;

/** 온보딩을 **손으로** 지난다 — ⛔저장소 주입 0. */
async function passOnboarding(page) {
  await page.clock.setFixedTime(new Date(`${SELF.when}T09:00:00`));
  await page.goto(url('#/'), { waitUntil: 'domcontentloaded' });
  await page.locator('#onb-birth').waitFor({ state: 'visible', timeout: 20000 });
  await page.locator('#onb-birth').click();
  await page.locator('#onb-birth').type(SELF.birth.replace(/-/g, ''), { delay: 10 });
  /* ★생시는 **12 시진 대표시각**만 고를 수 있다 — 표본이 그 값이어야 사람이 만들 수 있는 사람이다. */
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

/** 걸음 넷을 「다음」으로 끝까지 — 궁합 면. */
async function walkCouple(page) {
  await page.goto(url('#/v2/couple'), { waitUntil: 'domcontentloaded' });
  await typeBirth(page, '#v2c-target', OTHERS[0]);
  await page.locator('.v2-skeleton__go').click();
  await page.locator('.v2-step--1').waitFor({ state: 'visible', timeout: 20000 });
  for (let n = 1; n <= 4; n += 1) {
    if (!await visible(page, `.v2-step--${n}`)) return { reached: n - 1, total: 4, stop: `걸음 ${n} 이 안 열린다` };
    if (n === 4) break;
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

/** 섹션 열둘 — 리포트 면(걸음 0). ★「닿은 걸음」이 아니라 **선 섹션**을 센다. */
async function walkReport(page) {
  await page.goto(url('#/v2/report'), { waitUntil: 'domcontentloaded' });
  const first = page.locator('[data-report-section]').first();
  await first.waitFor({ state: 'attached', timeout: 20000 });
  await page.waitForTimeout(150);
  const all = await page.locator('[data-report-section]').count();
  const stood = await page.locator('[data-report-section]:not([data-skipped])').count();
  if (all !== 12) return { reached: stood, total: all, stop: `섹션이 ${all} — 09장 §2-d 는 열둘이다` };
  if (stood === 0) return { reached: 0, total: all, stop: '선 섹션이 없다' };
  return { reached: stood, total: all, stop: null, note: `섹션째 없는 것 ${all - stood}` };
}

/** 렌즈 셋 — 보드 면(액션 무관). */
async function walkBoard(page) {
  await page.goto(url('#/v2/board'), { waitUntil: 'domcontentloaded' });
  await typeBirth(page, '#v2b-member1', OTHERS[0]);
  await typeBirth(page, '#v2b-member2', OTHERS[1]);
  await page.locator('.v2-skeleton__go').click();
  await page.locator('[data-lens]').first().waitFor({ state: 'visible', timeout: 20000 });
  const lenses = await page.locator('[data-lens]').count();
  if (lenses !== 3) return { reached: lenses, total: 3, stop: `렌즈가 ${lenses} — 09장 §1 은 셋이다` };
  const bodies = await page.locator('[data-lens] .v2-step__body').count();
  return { reached: 3, total: 3, stop: null, note: `글자가 선 렌즈 ${bodies} / 3` };
}

/** 오늘 면은 **다른 자**가 본다 — 여기서는 **첫 화면에 닿나**까지만 보고 그 사실을 적는다. */
async function walkToday(page) {
  await page.goto(url('#/v2/today'), { waitUntil: 'domcontentloaded' });
  const body = page.locator('[data-instrument]');
  try { await body.first().waitFor({ state: 'attached', timeout: 20000 }); }
  catch { return { reached: 0, total: 4, stop: '걸음 ① 이 안 그려졌다' }; }
  return { reached: 1, total: 4, stop: null, note: '걸음 ②~④ 는 `0282-browser-walk` 가 도구 넷으로 본다' };
}

const FACES = Object.freeze([
  { face: 'today', what: '걸음 ①~④', walk: walkToday, partial: true },
  { face: 'couple', what: '걸음 ①~④', walk: walkCouple },
  { face: 'curious', what: '첫 신호 한 줄', walk: walkCurious },
  { face: 'report', what: '섹션 12(걸음 0)', walk: walkReport },
  { face: 'board', what: '렌즈 3', walk: walkBoard },
]);

export async function facesWalk() {
  const { chromium } = await import('playwright');
  const server = await serve();
  const browser = await chromium.launch();
  const rows = [];
  try {
    for (const f of FACES) {
      const ctx = await browser.newContext({ viewport: VIEWPORT, locale: 'ko-KR' });
      const page = await ctx.newPage();
      let out;
      try {
        await passOnboarding(page);
        out = await f.walk(page);
      } catch (e) {
        out = { reached: -1, total: 0, stop: `던졌다 — ${String(e.message).split('\n')[0].slice(0, 80)}` };
      }
      await ctx.close();
      rows.push({ ...f, ...out });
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
  console.log('  | 면 | 끝은 무엇인가 | 닿은 곳 | 끝까지 | 임시 | 적을 것 |');
  console.log('  |---|---|---|---|---|---|');
  for (const r of rows) {
    const mark = r.stop === null ? (r.partial ? '◐' : '✅') : '⛔';
    console.log(`  | ${r.face} | ${r.what} | ${r.reached} / ${r.total} | ${mark} | `
      + `${temps.get(r.face) || 0} | ${r.stop || r.note || '—'} |`);
  }
  console.log('');
  console.log(`  멈춤 **${rows.length - done} / ${rows.length}** · 임시 합 **${[...temps.values()].reduce((a, b) => a + b, 0)}**`);
  console.log('');
  console.log('  ★★면마다 「끝」이 다르다 — **가로로 비교하지 마라**(리포트는 걸음이 0 이고, 그 사람 면은 걸음이 장에 없다).');
  console.log('  ◐ 오늘 면은 여기서 **첫 화면까지만** 본다 — 도구 넷 × 걸음 ①~④ 는 `0282-browser-walk` 가 본다.');
  console.log('  ⚠️저장소 주입 0 — 생일 **타이핑** · 생시 **고르기** · 버튼 **클릭**뿐이다.');
  console.log('  ⚠️대신 해 준 것: **시계 고정**(표본의 날) · 전송은 로컬 서버. ⛔앱 상태는 안 건드렸다.');
  console.log('  ⚠️안 본 것: **흔들림**(한 판씩만 걷는다) · CSS 픽셀.');
  process.exit(rows.every((r) => r.stop === null) ? 0 : 1);
}
