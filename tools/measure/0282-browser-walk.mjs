#!/usr/bin/env node
import { browserTodayDriver, walkTodayCards } from '../_today-walk.mjs';
/**
 * 0282 §2 — ★**눈**. 진짜 브라우저로 오늘 면 도구 넷 × 걸음 ①~④ 를 한 판씩 걷는다.
 *
 * ★**완주의 정의**(`0278` §3 · `OPEN-1 §6-b`): ★**하네스가 대신 눌러 준 것은 완주가 아니다.**
 *   ✅ 넣는 것은 **사람이 넣을 입력뿐** — 생년월일 **타이핑** · 버튼 **클릭**.
 *   ⛔**저장소 주입 0** — `lumi:selfBirth` 를 넣지 않는다. 온보딩을 **손으로 지나간다**.
 *     (`tools/handoff.mjs` 는 `localStorage` 를 심는데, 그건 **캡처용**이고 완주 정의로는 실격이다.)
 *   ⛔시간 초과로 건너뛰기 0 · ⛔다음 화면으로 직접 이동 0.
 *
 * ★**이 자가 최소 DOM 판(`0278-walk`)에 **더하는** 것**: ★**가시성**.
 *   걸음마다 「그 걸음의 주요 버튼이 **보이는가**」를 묻는다 — 안 보이는 것을 누르면 **멈춤**이다.
 *   ⇒ 최소 DOM 판이 못 보던 축(CSS·레이아웃)이 여기서 선다.
 *
 * 산출: `_workspace/0299/screens/<도구>/<걸음>.png`(무추적) — 걸음마다 한 장.
 *
 * 실행: node tools/measure/0282-browser-walk.mjs
 */
import { createServer } from 'node:http';
import { earlierTodayConfig } from '../../tests/helpers/earlier-today.mjs';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { mkdirSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { isMain } from '../_is-main.mjs';
import { SAMPLES } from './0278-walk.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
/* ★포트는 OS 가 고른다(2026-09-28 · `0309` qa gap 1) — 고정 `4192` 였을 때 두 실행이 겹치면
   둘째가 EADDRINUSE 로 죽고, listen 약속에 error 길이 없어 부르는 쪽(`web/v2TodayFace.test.js`)이
   **시험마다 240초씩 매달렸다**. ⇒ `listen(0)` + 받은 포트를 `serve()` 가 돌려준다 · error 는 reject. */
const VIEWPORT = { width: 430, height: 932 };
/* ★회차마다 자리를 옮긴다 — 덮어쓰면 **앞 회차의 증거가 사라진다**(`0282-faces-walk` 와 같은 규약). */
const OUT = join(ROOT, '_workspace/0299/screens');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
};

/** 저장소 루트를 그대로 서빙한다(배포 docroot 규약 · CLAUDE.md). */
function serve() {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent((req.url || '/').split('?')[0]);
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
      res.end(earlierTodayConfig(file, body));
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

/**
 * ★`page.goto` **늦음 / 안 보임 판별**(2026-09-30 · `0323 §6-B ③` · RW 가족 「못 가른 하나」).
 *
 * 부하에서 이 자는 `page.goto: Timeout 30000ms` 로 멈췄는데(`0318` · `_workspace/0317/final-node-test.txt:2449`)
 * 초과 **뒤 관측이 없어서** 「탐색이 늦었다」와 「문서는 섰는데 화면이 안 보인다」를 못 갈랐다.
 * ⇒ 초과한 **바로 그 순간**의 문서 상태를 한 번 읽어 가른다(⛔더 기다리지 않는다 · 타임아웃·재시도 무변경 —
 *   판정은 여전히 「멈춤」이다. 더하는 것은 **왜 멈췄나 한 줄**뿐).
 * 순수 — 입력 = 초과 순간 스냅샷(`page.evaluate` 결과 · 못 읽으면 `null`) · 목표 URL.
 * @param {{ready:string, href:string, kids:number}|null} snap
 * @param {string} target
 * @returns {string}
 */
export function gotoVerdict(snap, target) {
  if (!snap) return '판별 불가 — 초과 순간 문서를 못 읽었다';
  if (snap.ready === 'loading' || snap.href !== target) {
    return `늦음 — 탐색이 안 끝났다(readyState ${snap.ready} · 목표 주소 ${snap.href === target ? '도착' : '미도착'})`;
  }
  if (snap.kids > 0) return `늦음 — 문서·화면은 섰다(#app 자식 ${snap.kids}) · 기다린 이벤트만 초과`;
  return `안 보임 — 문서는 섰는데(readyState ${snap.ready}) #app 이 비었다`;
}

/** `page.goto` + 걸린 시간 · 초과면 판별 한 줄을 남기고 **그대로 다시 던진다**(멈춤은 멈춤이다). */
async function timedGoto(page, url, where, log) {
  const t0 = Date.now();
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    log.push({ where, ms: Date.now() - t0, verdict: '제때' });
  } catch (e) {
    const ms = Date.now() - t0;
    const snap = await page.evaluate(() => {
      const app = document.getElementById('app');
      return { ready: document.readyState, href: location.href, kids: app ? app.childElementCount : 0 };
    }).catch(() => null);
    log.push({ where, ms, verdict: gotoVerdict(snap, url) });
    throw e;
  }
}

/** 판별 줄 — 판마다 한 줄(`goto #/ 412ms 제때 · goto #/v2/today 31ms 제때`). */
export function gotoLine(row) {
  const log = row.gotoLog || [];
  if (log.length === 0) return `${row.instrument}: goto 0 회 — 판별 줄 없음`;
  return `${row.instrument}: ${log.map((g) => `goto ${g.where} ${g.ms}ms ${g.verdict}`).join(' · ')}`;
}

/** 보이는가 — ⛔존재가 아니라 **가시성**이다(이 자가 더하는 축). */
async function visible(page, selector) {
  const el = page.locator(selector).first();
  if (await el.count() === 0) return false;
  return el.isVisible();
}

/**
 * ★★**걸음 단위로 묻는다**(2026-09-23 · `0299 §2-3`) — 「그 걸음만 보이는가 · **앞 걸음은 안 보이는가**」.
 *
 * ⚠️★**앞 판은 한 화면 가정 위에 있었다** — 「걸음 ③ 이 보인다」만 물었고, 그때 걸음 ② 가
 *   **아직 같이 보이고 있어도** 초록이었다. ⇒ 나누고 나면 그 초록은 아무것도 안 지킨다.
 * ★★**걸음 ④ 예외가 내려갔다**(2026-09-28 · `0309 §9-4 (c)` · 컴프 `8b`) — 앞 판은 컴프에 ④ 프레임이 없어
 *   ③·④ 가 **한 장**에 섰고 여기에 `{ 4: [3] }` 로 등재돼 있었다. `8b` 가 ④ 를 **따로 그렸으므로**
 *   ④ 에서 ③ 이 보이면 이제 **결함**이다(`0309 §1 ⓕ` 「걸음 ④ 캡처 = 걸음 ③」).
 */
const STEP_TOGETHER = Object.freeze({});
async function onlyStep(page, n) {
  if (!await visible(page, `.v2-step--${n}`)) return `걸음 ${n} 이 안 보인다`;
  const allowed = STEP_TOGETHER[n] || [];
  for (let k = 1; k < n; k += 1) {
    if (allowed.includes(k)) continue;
    if (await visible(page, `.v2-step--${k}`)) return `걸음 ${n} 인데 **앞 걸음 ${k} 이 아직 보인다**`;
  }
  return null;
}

/**
 * 한 판 — 사람의 입력만 넣는다.
 * @param {object} [opts]
 * @param {string|null} [opts.hide] ★**뮤테이션 이음매**(상수 ⑩) — 이 선택자를 **안 보이게** 만든다.
 *   「가시성 판정이 실제로 우는가」를 보이려고만 쓴다(`_workspace/0282/visibility-mutation.mjs`).
 *   ⛔정상 실행 경로는 `null` 이다 — 본 판은 화면을 **안 건드린다**.
 */
async function walkOne(browser, base, sample, opts = {}) {
  const dir = join(opts.outDir || OUT, sample.instrument);
  mkdirSync(dir, { recursive: true });
  const ctx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 2, locale: 'ko-KR' });
  // Walk the legacy steps; only the entry-screen and one-tap age flags are pinned.
  await ctx.addInitScript(() => {
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ v2EntryScreens: false, ageOneTap: false }));
  });
  const page = await ctx.newPage();
  const gotoLog = []; // ★`0323 §6-B ③` — 판마다 goto 판별 줄(늦음/안 보임)
  /**
   * 한 장. `sel` 을 주면 ★**그 걸음의 블록만** 찍고, 안 주면 **화면 전체**를 찍는다.
   *
   * ⚠️★**왜 블록인가**(2026-09-21 실측): 앞 판은 전부 화면 전체였는데, 오늘 면은 문서 높이가
   *   **932 = 뷰포트 그대로**라 스크롤이 없다 ⇒ 걸음 ②③④ 가 **한 화면에 같이 있고**,
   *   걸음 ③ 과 ④ 의 그림이 **네 도구 모두 바이트 동일**이었다. 걸음 ④ 를 못 찍은 게 아니라
   *   ⛔**「걸음마다」가 아니라 「화면마다」 찍고 있었다**(`0282` §2 는 걸음마다를 요구한다).
   * ⇒ 걸음 칸은 **블록**으로 찍어 한 장이 한 걸음을 가리키게 한다. 화면 전체는 `1-step1` 이 든다.
   */
  const shot = async (name, sel) => {
    /* ★★**글자 채집**(2026-09-23 · `0297 §2-4①`) — 캡처와 **같은 자리에서** 한 번씩 모은다.
       ⛔따로 걷지 않는다: 두 벌로 걸으면 「같은 걸음」이라는 전제가 조용히 갈린다.
       ⚠️걸음을 **화면마다 나누면** 끝 화면 하나로는 글자를 다 못 본다 ⇒ **걸음마다 모아 잇는다**. */
    if (opts.onStep) await opts.onStep(page, name);
    const path = join(dir, `${name}.png`);
    /* ⛔못 찍으면 **화면 전체로 슬쩍 대체하지 않는다** — 던져서 「던졌다」로 적힌다(모르면 터진다). */
    if (opts.shots === false) return;
    /* ★★**전체 화면도 같이 찍는다**(2026-09-26 · `0303 §2-2`) — 걸음 블록만 찍으면
       **프레임(바탕 · 테두리 · 여백)이 잘려** 컴프와 나란히 놓아도 옷을 못 본다.
       ⇒ 블록은 「그 걸음이 무엇인가」 · 전체는 「그 화면이 어떻게 보이나」 — **다른 축이다**. */
    if (sel) await page.screenshot({ path: join(dir, `full-${name}.png`) });
    if (!sel) { await page.screenshot({ path }); return; }
    await page.locator(sel).first().screenshot({ path });
  };
  const stop = async (where, why) => { await shot(`stop-${where}`); await ctx.close(); return { ...sample, reached: where, stop: why, gotoLog }; };

  try {
    /* ★**시계를 고정한다 — 환경이지 앱 상태가 아니다.**
       화면은 `todayStr()` 로 **오늘**을 읽으므로, 표본의 날을 걸으려면 그 날에 서야 한다.
       ⛔`localStorage`·전역 주입과는 다르다 — 사용자가 **그 날에 여는 것**과 같다.
       ⚠️그래도 **대신 해 준 것**이므로 출력에 적는다(`0278` §3 은 숨기지 말라고 했다). */
    await page.clock.setFixedTime(new Date(`${sample.when}T09:00:00`));
    await timedGoto(page, `${base}/public/index.html#/`, "#/", gotoLog);

    /* ── 온보딩 — ⛔저장소 주입 0. 생일을 **타이핑**한다(사람의 입력). ───────────── */
    const birth = page.locator('#onb-birth');
    try {
      /* 첫 소개 3장이 먼저 서면 사람처럼 「건너뛰기」를 누른다(저장소 주입 0 그대로). */
      const skipIntro = page.locator('[data-act="intro-skip"]');
      await birth.or(skipIntro).waitFor({ state: 'visible', timeout: 20000 });
      if (await skipIntro.isVisible()) await skipIntro.click();
      await birth.waitFor({ state: 'visible', timeout: 20000 });
    } catch {
      return stop(0, '온보딩 생년월일 칸이 **안 보인다**(20초)');
    }
    await birth.click();
    await birth.type(sample.birth.replace(/-/g, ''), { delay: 10 });
    /* ★**생시도 사람의 입력이다** — 표본이 생시를 들면 **고른다**(온보딩의 선택 칸).
       ⚠️이걸 빼먹었더니 `birthTime: unknown` 이 되어 **만세력이 후보로 들어왔고**,
       최소 DOM 판과 **다른 사람을 걷고 있었다**(브라우저 pendulum → almanac).
       ⇒ 두 판이 **같은 사람**을 걸어야 수를 나란히 놓을 수 있다.

       ★★**그리고 이 칸이 표본의 결함을 잡아냈다** — 옛 표본은 `hour: 9` 였는데
       생시 칸은 **12 시진 대표시각**(`0·2…22`)만 낸다 ⇒ ⛔**사람이 못 넣는 값**이었다.
       최소 DOM 판은 값을 **그냥 함수에 건네서** 이 사실을 원리적으로 못 봤다
       (상위 조항: 관측 대상이 좁았다). 표본을 `10` 으로 좁혀 고쳤다. */
    if (typeof sample.hour === 'number') {
      const hour = page.locator('#onb-hour');
      /* ⛔「없으면 30초 기다리다 멈춤」으로 두지 않는다 — **없으면 그 자리에서 말한다**. */
      const choices = await hour.locator('option').evaluateAll((os) => os.map((o) => o.value));
      if (!choices.includes(String(sample.hour))) {
        return stop(0, `생시 ${sample.hour} 은 **사람이 고를 수 없는 값**이다 — 고를 수 있는 값: ${choices.join('·')}`);
      }
      await page.locator('[data-act="optRow"][data-row="hour"]').click();   // 0394 SS — 접힌 「태어난 시 (선택)」 행을 편다(판 RC29-S 20b)
      await hour.selectOption(String(sample.hour));
    }
    await shot('0-onboarding');
    const start = page.locator('[data-act="start"]');
    if (!await start.isVisible()) return stop(0, '온보딩 시작 버튼이 **안 보인다**');
    await start.click();
    await page.waitForTimeout(400);
    /* 0451③ 환영 안내는 「다음」을 눌러야 넘어간다 — 보이면 누른다. */
    const welcomeNext = page.getByRole('button', { name: '다음', exact: true });
    if (await welcomeNext.first().isVisible().catch(() => false)) {
      await welcomeNext.first().click();
      await page.waitForTimeout(300);
    }
    /* Kenny 12/23 (c161dce7): 첫 소개 3장은 나이·환영 다음에 선다 — 사람처럼 「건너뛰기」를 누른다. */
    const introAfter = page.locator('[data-act="intro-skip"]');
    await introAfter.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
    if (await introAfter.isVisible()) await introAfter.click();

    /* ── 문 뒤 라우트로 — ⚠️링크가 없어서 주소로 간다(사양 · `0275` ■2). ─────────── */
    await timedGoto(page, `${base}/public/index.html#/v2/today`, "#/v2/today", gotoLog);

    /* ★**기다리는 것과 건너뛰는 것은 다르다** — 앱이 팩을 받아 그릴 때까지 **기다린다**.
       ⛔못 그리면 그때는 **멈춤**으로 적는다(시간 초과를 성공으로 치지 않는다 · `0278` §3). */
    const bodyEl = page.locator('[data-instrument]');
    try {
      await bodyEl.first().waitFor({ state: 'attached', timeout: 20000 });
    } catch {
      return stop(0, '걸음 ① — 20초 안에 화면이 안 그려졌다(팩 로드 실패?)');
    }
    const actual = await bodyEl.first().getAttribute('data-instrument');
    if (actual !== sample.instrument) return stop(0, `표본이 틀렸다 — ${sample.instrument} 기대, ${actual} 나옴`);
    await shot('1-step1');

    /* ★뮤테이션 이음매 — ⛔본 판에서는 `null` 이라 아무 일도 안 한다. */
    if (opts.hide) await page.addStyleTag({ content: `${opts.hide}{display:none !important}` });

    /* 걸음 ① → ② : **보이는지** 먼저 묻는다. */
    if (!await visible(page, '.v2-step__next')) return stop(1, '걸음 ①→② 버튼이 **안 보인다**');
    await page.locator('.v2-step__next').click();
    await page.waitForTimeout(200);
    const bad2 = await onlyStep(page, 2);
    if (bad2) return stop(1, bad2);
    await shot('2-step2', '.v2-step--2');

    /* 걸음 ② 행동 → 반응 */
    if (!await visible(page, '.v2-step__act')) return stop(2, '걸음 ② 행동 버튼이 **안 보인다**');
    await page.locator('.v2-step__act').click();
    await page.locator('.v2-step__to3').waitFor({ state: 'visible' });
    if (!await visible(page, '.v2-step__reaction')) return stop(2, '걸음 ② 반응이 안 열린다');
    await shot('3-step2-reaction', '.v2-step__reaction');

    /* ★★주사위는 반응 뒤 「다음」으로 걸음 ③ 에 **먼저 선다**(2026-09-28 · 컴프 `8a` 굴린 뒤 · 뽑기 전 = 컴프 `5a` ①).
       ⚠️다른 셋은 반응 자리에 {q3}·뽑기가 선다(컴프 `4b`~`4d` ④) — 그래서 **보이면** 누른다(도구가 가른다 · 화면이 정한다). */
    if (await visible(page, '.v2-step__to3')) {
      await page.locator('.v2-step__to3').click();
      await page.waitForTimeout(200);
      const bad3p = await onlyStep(page, 3);
      if (bad3p) return stop(2, bad3p);
      await shot('3p-step3-pre', '.v2-step--3');
    }

    await walkTodayCards(browserTodayDriver(page), {
      onPick: async index => { if (index < 2) await shot(`3p-pick-${index + 1}`, '.v2-step--3'); },
      onRead: async index => {
        if (index === 2) await opts.onStep?.(page, '4-step3-card-2'); // 4-step3 captures this same frame once.
        else await shot(`4-step3-card-${index}`, '.v2-step--3');
      },
    });
    await shot('4-step3', '.v2-step--3');

    /* 걸음 ④ 결론 — ★따로 선 끝 화면(컴프 `8b`) · ③ 의 「다음」으로 간다 */
    if (!await visible(page, '.v2-step__to4')) return stop(3, '걸음 ③→④ 버튼이 **안 보인다**');
    await page.locator('.v2-step__to4').click();
    await page.waitForTimeout(200);
    const bad4 = await onlyStep(page, 4);
    if (bad4) return stop(3, bad4);
    await page.locator('.rc41-why > summary').click();
    await shot('5-step4-why', '.v2-step--4');
    const finalText = (await page.locator('.v2-step--4 .v2-step__final').first().textContent() || '').trim();
    /* ★`{score}` 는 오늘 면에 없다(09장 §2 `{score}` 면 = couple · `8b` 점수 0) — 대신 ④ 신호를 묻는다. */
    const signalText = (await page.locator('.v2-step--4 .v2-step__signal').first().textContent() || '').trim();
    if (!finalText) return stop(3, '걸음 ④ 한 문장이 비었다');
    if (!signalText) return stop(3, '걸음 ④ 신호(오늘과 카드)가 비었다');
    await page.waitForTimeout(300);   // v2Art 켬: 펼침 흐림(140ms) 동안의 다시 누름은 잡아 둔다
    await page.locator('.rc41-why > summary').click();
    await shot('5-step4', '.v2-step--4');

    /* ★★**새로고침하면 그날 멈춘 걸음으로**(2026-09-23 · `0299 §2-2` · 10장 §1 ⓒ·§3 「장면 복원용」).
       ⛔저장소를 **안 건드린다** — 사용자가 새로고침한 것과 같게 `reload()` 만 한다.
       ⚠️이 줄이 재는 것은 **돌아오나**이지 「같은 화면인가」가 아니다(글자 축은 `0297-today-glyphs` 몫). */
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('[data-instrument]').first().waitFor({ state: 'attached', timeout: 20000 });
    await page.waitForTimeout(250);
    const backTo = await page.evaluate(() => {
      for (let n = 4; n >= 1; n -= 1) {
        const el = document.querySelector(`.v2-step--${n}`);
        if (el && el.offsetParent) return n;
      }
      return 0;
    });

    await ctx.close();
    return { ...sample, reached: 4, stop: null, finalText, signalText, backTo, gotoLog };
  } catch (e) {
    await shot('stop-error').catch(() => {});
    await ctx.close();
    return { ...sample, reached: -1, stop: `던졌다 — ${String(e.message).split('\n')[0].slice(0, 90)}`, gotoLog };
  }
}

/**
 * ★**캡처가 걸음마다인가** — 한 판 안에서 **같은 그림이 두 번** 나오면 그건 걸음마다가 아니다.
 * ⚠️이 자가 실제로 잡았다(2026-09-21): 걸음 ③ 과 ④ 가 **네 도구 모두 바이트 동일**이었다.
 *   걸음 ④ 가 접힌 자리 아래에 있어 늘 맨 위를 찍고 있었고, 그걸 「걸음마다 캡처」라고 적고 있었다.
 * ⛔`stop-*` 은 뺀다(멈춘 판의 잔상이라 서로 같을 수 있다).
 */
function duplicateShots(dir) {
  if (!existsSync(dir)) return [];
  const seen = new Map();
  const dups = [];
  for (const f of readdirSync(dir).filter((n) => /^\d-.*\.png$/.test(n)).sort()) {
    const h = createHash('md5').update(readFileSync(join(dir, f))).digest('hex');
    if (seen.has(h)) dups.push(`${seen.get(h)} == ${f}`);
    else seen.set(h, f);
  }
  return dups;
}

export async function browserWalk(samples = SAMPLES, opts = {}) {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  let browser;
  try { browser = await chromium.launch(); } catch (e) { server.close(); throw e; }
  const rows = [];
  try {
    for (const s of samples) rows.push(await walkOne(browser, base, s, opts));
  } finally {
    await browser.close();
    server.close();
  }
  return rows;
}

if (isMain(import.meta.url)) {
  const rows = await browserWalk();
  const done = rows.filter((r) => r.reached === 4).length;
  console.log('');
  console.log('  === 완주 표(브라우저) — 오늘 면 · 문 뒤 `#/v2/today` ===');
  console.log('');
  console.log('  | 도구 | 표본 | 닿은 걸음 | 끝까지 | 새로고침 복귀 | 멈춘 자리 |');
  console.log('  |---|---|---|---|---|---|');
  for (const r of rows) {
    const back = r.backTo === undefined ? '—' : `걸음 ${r.backTo}${r.backTo === 4 ? ' ✅' : ' ⛔'}`;
    console.log(`  | ${r.instrument} | ${r.birth} · ${r.when} | ${r.reached} / 4 | `
      + `${r.reached === 4 ? '✅' : '⛔'} | ${back} | ${r.stop || '—'} |`);
  }
  console.log('');
  console.log(`  끝까지 **${done} / ${rows.length}** · 멈춤 **${rows.length - done}**`);
  /* ★판마다 goto 판별 줄(`0323 §6-B ③`) — 초과가 없으면 「제때」와 걸린 ms 만 선다. */
  for (const r of rows) console.log(`  goto 판별 — ${gotoLine(r)}`);
  console.log('');
  console.log('  ⚠️저장소 주입 0 — 생일을 **타이핑**해서 온보딩을 지났다(사람의 입력).');
  console.log('  ⚠️대신 해 준 것: **시계 고정**(표본의 날에 선다) · 전송은 로컬 서버. ⛔앱 상태는 안 건드렸다.');
  console.log('  ★이 판이 더한 축: **가시성**(안 보이는 것을 누르면 멈춤).');
  console.log(`  캡처: _workspace/0299/screens/<도구>/  (${existsSync(OUT) ? '있다' : '없다'})`);

  /* ★캡처가 걸음마다인지 **자가 묻는다** — 같은 그림 둘은 걸음 하나를 못 본 것이다. */
  const dupLines = [];
  for (const r of rows) {
    for (const d of duplicateShots(join(OUT, r.instrument))) dupLines.push(`${r.instrument}: ${d}`);
  }
  console.log(`  걸음마다 캡처: ${dupLines.length === 0 ? '✅ 여섯 장이 서로 다르다' : `⛔같은 그림이 있다 — ${dupLines.join(' · ')}`}`);
  process.exit(done === rows.length && dupLines.length === 0 ? 0 : 1);
}
