/**
 * LUMI — 핵심 루프 회귀 E2E (Playwright · 백엔드 불필요 · Tier 2 T1)
 *
 * 스코프(review-feedback §1 "Playwright 1본"): PHP+MySQL 없이 돌아가는 **클라 결정론 경로**를
 * 고정한다 — 홈 렌더 → 2인 궁합(#/couple) 생일 2개 입력 → reveal → 친목 모듈(friend.js) 점수 렌더.
 * 이 경로가 엔진(generatePairwise)↔UI(friend.js/dating.js) 경계의 최대 회귀 표면.
 * 날짜 넘기기(D)와 단체 진입 순서(E)도 본다. E 의 /api 는 tools/mock-api.mjs(인메모리) — 실 PHP 는 안 본다.
 *
 * 의존: playwright(브라우저 포함). 정적 서버는 내장(repo 루트 서빙) — 외부 도구 0.
 * 종료코드: 성공 0 / 실패 1(어설션·콘솔에러). CI(.github/workflows/ci.yml)에서 호출.
 */
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { handleMockApi } from '../../tools/mock-api.mjs';
import { OLD_VN_FLAGS } from '../../tools/measure/0601-vn-screens.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..', '..'));
const PORT = 4173;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
};

/** 최소 정적 서버(repo 루트). 경로 이탈(..) 차단. */
function startServer() {
  const server = createServer(async (req, res) => {
    try {
      // 방 시나리오(E)만 /api 를 쓴다 — dev-server 와 같은 인메모리 목.
      const full = new globalThis.URL(req.url || '/', `http://127.0.0.1:${PORT}`);
      if (full.pathname.startsWith('/api/') && await handleMockApi(req, res, full)) return;
      const url = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = url === '/' ? '/public/index.html' : url;
      const abs = normalize(join(ROOT, rel));
      if (!abs.startsWith(ROOT)) {
        res.writeHead(403).end('forbidden');
        return;
      }
      const buf = await readFile(abs);
      const ext = abs.slice(abs.lastIndexOf('.')).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      res.end(buf);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  return new Promise((resolve) => server.listen(PORT, '127.0.0.1', () => resolve(server)));
}

function fail(msg) {
  console.error('✖ E2E FAIL:', msg);
  process.exitCode = 1;
}

const URL = `http://127.0.0.1:${PORT}/public/index.html`;
// 정적 로컬 실행에서 의도적으로 부재하는 리소스(회귀 아님):
//  - config.js: Vercel buildCommand 가 생성(로컬 부재 = apiBase/gaId 빈값 폴백, 설계상 정상)
//  - favicon.ico: 미제공
const BENIGN_404 = [/\/config\.js(\?|$)/, /favicon\.ico(\?|$)/];

/** 새 페이지 + 에러 수집기(JS오류·비화이트리스트 4xx). */
async function newPageWithErrors(context, sink) {
  const page = await context.newPage();
  page.on('pageerror', (e) => sink.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource/i.test(m.text())) {
      sink.push('console: ' + m.text());
    }
  });
  page.on('response', (r) => {
    const s = r.status();
    if (s >= 400 && !BENIGN_404.some((re) => re.test(r.url()))) {
      sink.push(`resource ${s}: ${r.url()}`);
    }
  });
  return page;
}

/** At the current viewport: no sideways scroll, no text outside the screen or cut off. */
async function fitsAt(p, where) {
  const hit = await p.evaluate(() => {
    if (document.documentElement.scrollWidth > window.innerWidth) return 'page scrolls sideways';
    for (const node of document.querySelectorAll('#app *')) {
      const box = node.getBoundingClientRect();
      if (!box.width || !box.height || !node.checkVisibility()) continue;
      const own = [...node.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
      if (!own) continue;
      // Skipped: screen-reader-only text.
      if (node.matches('.sr-only')) continue;
      const text = node.textContent.trim().slice(0, 40);
      if (box.left < -1 || box.right > window.innerWidth + 1) return 'outside the screen: ' + text;
      if (node.clientWidth && node.scrollWidth > node.clientWidth + 1
          && getComputedStyle(node).overflowX !== 'visible') return 'clipped: ' + text;
    }
    return null;
  });
  if (hit) fail(`${where} at 320px: ${hit}`);
}

/** KR compatibility start (v2CoupleStart): tap the pressed relation, else friend. A saved partner starts at once. */
async function passCoupleEntry(page) {
  const choices = page.locator('#app [data-entry="couple"] .entry-couple__choice');
  await choices.first().waitFor({ state: 'visible', timeout: 10000 });
  const pressed = page.locator('#app [data-entry="couple"] .entry-couple__choice[aria-pressed="true"]');
  const choice = (await pressed.count()) ? pressed : page.locator('#app [data-entry="couple"] .entry-couple__choice[data-face="friend"]');
  await choice.click({ timeout: 10000 });
}

const server = await startServer();
const browser = await chromium.launch();
const errors = [];
const SCENARIOS_TOTAL = 8; // A · C · B · D · E · F · G · H
const ran = []; // 블록 끝까지 돈 시나리오(= 도달 수. 통과 여부는 종료 코드가 정한다 — fail() 은 던지지 않는다)
try {
  // ── A) 첫 실행 온보딩 회귀 가드(W6-1): 미확인 컨텍스트에서 스플래시→내 정보 온보딩이
  //    나오고, hashchange 로 우회되지 않는가.
  //    (과거 버그: hashchange 리스너가 게이트보다 먼저 등록돼 #/couple 이 게이트를 우회.
  //     이제 게이트는 온보딩(연령 통합)으로 대체 — 내 정보 폼은 생일 입력 1개(numeric 텍스트).)
  {
    const ctx = await browser.newContext(); // 저장소 비어 있음 = 최초 진입(온보딩)
    await ctx.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); } catch {} }); // 첫 소개 3장은 전용 시험이 본다
    const page = await newPageWithErrors(ctx, errors);
    await page.goto(URL, { waitUntil: 'networkidle', timeout: 30000 });
    // First visit = one age question (ageOne.js), no birth input. A hashchange must not get past it.
    await page.waitForSelector('[data-screen="age-one"]', { timeout: 10000 });
    const birthOnAge = await page.locator('[data-role="birth"]').count();
    if (birthOnAge !== 0) fail(`age question must not ask a birth date, got ${birthOnAge} birth inputs`);
    await page.evaluate(() => { location.hash = '#/couple'; });
    await page.waitForTimeout(1200);
    const ageAfter = await page.locator('[data-screen="age-one"]').count();
    const coupleAfter = await page.locator('[data-entry="couple"], .v2-skeleton__target-input').count();
    if (ageAfter !== 1 || coupleAfter !== 0) fail(`age question BYPASSED via hashchange (age screens=${ageAfter}, couple nodes=${coupleAfter})`);
    ran.push('A');
    await ctx.close();
  }

  // ── C) 온보딩 완료 → 홈 → 궁합 "나" 칩(W6-1·W6-2): 내 정보 저장 후 재입력 요구 0.
  {
    const ctx = await browser.newContext(); // 저장소 비어 있음 = 온보딩
    await ctx.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); } catch {} });
    const page = await newPageWithErrors(ctx, errors);
    await page.goto(URL, { waitUntil: 'networkidle', timeout: 30000 });
    // Age "yes" opens home directly; the birth date is entered later on #/birth.
    await page.locator('[data-act="ageYes"]').click({ timeout: 10000 });
    await page.waitForSelector('[data-act="createRoom"]', { timeout: 10000 });
    await page.evaluate(() => { location.hash = '#/birth'; });
    await page.waitForSelector('[data-role="birth"]', { timeout: 10000 });
    const birthInputs = await page.locator('[data-role="birth"]').count();
    if (birthInputs !== 1) fail(`birth form must have exactly 1 birth input, got ${birthInputs}`);
    await page.locator('[data-role="birth"]').fill('1996.04.12');
    await page.locator('[data-act="start"]').first().click();
    await page.waitForFunction(() => location.hash.startsWith('#/today'), null, { timeout: 10000 });
    // 궁합 진입 → 친목(bond) 엔트리 모듈(friend-entry.js): 내 정보 카드(재입력 0) + 친구 생일 단일 입력.
    //   무상황 #/couple = mapRelationToLens → bond, self 보유 → renderCoupleEntry('bond').
    //   KR 기본 길(COUPLE_DOOR_FLAG 켜짐): 앱이 `#/couple` 을 `#/v2/couple` 로 갈음 이동(web/app.js `case 'couple'`).
    //   v1 요소(friendBirth · editInfo)는 이 길에 없다 — v1 은 플래그 꺼짐(VN)에서 산다(지우지 않음).
    //   v2 궁합 면의 상대 생일 칸 = `.v2-skeleton__target-input` (제품에 이미 있는 클래스).
    await page.evaluate(() => { location.hash = '#/couple'; });
    await passCoupleEntry(page);
    await page.waitForSelector('.v2-skeleton__target-input', { timeout: 10000 });
    const coupleHash = await page.evaluate(() => location.hash);
    if (!/^#\/v2\/couple(\?|$)/.test(coupleHash)) fail(`#/couple must be replaced by #/v2/couple on the KR default path, got "${coupleHash}"`);
    // 내 생일 재입력 0: 온보딩 전속 birth 칸 0 · date 입력 0 · 숫자 입력은 상대 칸 정확히 1개(self 재요청 없음).
    const onboardingBirthAgain = await page.locator('[data-role="birth"]').count();
    if (onboardingBirthAgain !== 0) fail(`couple entry must not re-request self birth (onboarding birth inputs=${onboardingBirthAgain})`);
    const coupleDates = await page.locator('input[type=date]').count();
    if (coupleDates !== 0) fail(`couple entry must not re-request self birth (date inputs=${coupleDates})`);
    const friendInputs = await page.locator('.v2-skeleton__target-input').count();
    if (friendInputs !== 1) fail(`couple entry must show exactly 1 partner birth input, got ${friendInputs}`);
    const numericInputs = await page.locator('input[inputmode="numeric"]').count();
    if (numericInputs !== 1) fail(`couple entry must show exactly 1 numeric birth input (partner only), got ${numericInputs}`);
    // 재방문(리로드) → 온보딩 미재노출(스플래시 0 · 바로 홈). 홈 라우트로 되돌린 뒤 리로드
    //   (직전 #/couple 해시가 리로드에 남으면 홈이 아니라 궁합 엔트리가 뜨므로).
    await page.evaluate(() => { location.hash = '#/'; });
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('[data-act="createRoom"]', { timeout: 10000 });
    const splashAgain = await page.locator('.onboarding-splash').count();
    if (splashAgain !== 0) fail('returning user must skip onboarding (no splash on reload)');
    if (await page.locator('[data-screen="age-one"]').count()) fail('returning user must not get the age question again');
    ran.push('C');
    await ctx.close();
  }

  // ── B) 핵심 루프: 연령 확인 상태에서 궁합 reveal(게이트와 격리 — 확인 플래그 선주입).
  const ctx = await browser.newContext();
  await ctx.addInitScript(() => {
    try { localStorage.setItem('lumi:ageConfirmed', '1'); localStorage.setItem('lumi:selfBirth', '1996-04-12'); } catch {}
  });
  const page = await newPageWithErrors(ctx, errors);

  // 1) 홈 렌더(케미 보드 CTA 존재 = app.js 부팅·i18n·라우팅 정상).
  await page.goto(URL, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForSelector('[data-act="createRoom"]', { timeout: 10000 });

  // 2) 2인 궁합 진입(해시 라우팅) → KR 기본 길 `#/v2/couple`. v2 궁합 면은 내 생일(self)이 있어야 서고
  //    (self 없음 = 홈 링크뿐, 입력 칸 0 — 제품 의도 · web/app.js renderV2CoupleStepsRoute) 상대 생일 칸 1개만 받는다.
  //    ⇒ 시나리오 B 는 self 생일을 선주입한다(연령 확인 플래그와 같은 방식 · 온보딩과 격리).
  await page.evaluate(() => { location.hash = '#/couple'; });
  await passCoupleEntry(page);
  await page.waitForSelector('.v2-skeleton__target-input', { timeout: 10000 });
  const birthCount = await page.locator('input[inputmode="numeric"]').count();
  if (birthCount !== 1) fail(`expected 1 partner birth input (self pre-seeded), got ${birthCount}`);

  // 3) 결정론 입력(고정 상대 생일) → 다음 → 걸음. 관계는 진입 화면의 탭이 고르므로 따로 묻는 화면이 없다.
  await page.locator('.v2-skeleton__target-input').fill('1993.11.08');
  // The steps are only the fallback of the friend chat: hand it an unusable pack once.
  await page.route('**/friend-talk.json*', (route) => route.fulfill({ contentType: 'application/json', body: '{}' }), { times: 1 });
  await page.locator('.v2-skeleton__go').click();

  // 4) v2 궁합 걸음 렌더(엔진 judgeCouple ↔ UI 경계) — 걸음 4개가 정해진 순서로 서고 각 걸음에 글이 있다.
  //    (v1 의 chem-score 정수[0..100] 는 이 길에 없다 — v2 는 점수가 아니라 걸음·밴드를 낸다.)
  await page.waitForSelector('[data-couple-step="attract"]', { state: 'attached', timeout: 10000 });
  const steps = await page.evaluate(() =>
    [...document.querySelectorAll('[data-couple-step]')].map((e) => [e.getAttribute('data-couple-step'), (e.textContent || '').trim().length]));
  const stepNames = steps.map((s) => s[0]).join(',');
  if (stepNames !== 'attract,tension,flow,understand') fail(`couple steps must be attract,tension,flow,understand, got "${stepNames}"`);
  if (steps.some((s) => s[1] < 1)) fail(`every couple step must carry text, got lengths ${JSON.stringify(steps.map((s) => s[1]))}`);

  await page.setViewportSize({ width: 320, height: 800 });
  await fitsAt(page, 'kr couple steps');
  // KR today and the saved/ritual/settings screens at 320px (the couple steps above left entries).
  for (const route of ['today', 'history', 'people', 'ritual', 'settings']) {
    await page.evaluate((r) => { location.hash = '#/' + r; }, route);
    await page.waitForTimeout(1500);
    if (!(await page.locator('#app').innerText()).trim()) fail(`kr ${route} rendered nothing`);
    await fitsAt(page, `kr ${route}`);
  }
  // Settings in vi, then ko: there is no language row, and vi shows no Korean text. The saved value picks the language.
  await page.evaluate(() => { location.hash = '#/settings'; });
  for (const lang of ['vi', 'ko']) {
    await page.evaluate((l) => localStorage.setItem('lumi:lang', l), lang);
    await page.reload();
    await page.waitForSelector('[data-row="gender"]', { timeout: 10000 });
    if (await page.locator('[data-row="language"]').count()) fail(`settings (${lang}) still has a language row`);
    if (lang === 'vi') {
      const hit = (await page.locator('#app').innerText()).match(/[\uAC00-\uD7A3].{0,40}/);
      if (hit) fail(`settings in vi still shows Korean text: "${hit[0]}"`);
    }
  }

  ran.push('B');

  // ── D) 날짜 넘기기(v2DatePaging · 기본 꺼짐이라 재정의로 켠다): 내일 풀이 → 이전 = 오늘.
  {
    const c = await browser.newContext();
    await c.addInitScript(() => {
      localStorage.setItem('lumi:ageConfirmed', '1'); localStorage.setItem('lumi:selfBirth', '1996-04-12');
      localStorage.setItem('lumi:flagOverrides', JSON.stringify({ v2DatePaging: true }));
    });
    const p = await newPageWithErrors(c, errors);
    await p.goto(URL, { waitUntil: 'networkidle', timeout: 30000 });
    const [today, tomorrow] = await p.evaluate(() => [0, 1].map((n) => {
      const d = new Date(); d.setDate(d.getDate() + n);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }));
    await p.evaluate((d) => { location.hash = '#/today?d=' + d; }, tomorrow);
    await p.waitForSelector('.date-paging:not([hidden])', { timeout: 10000 });
    const buttons = p.locator('.date-paging__button');
    if (await buttons.count() !== 2) fail('date paging must show two buttons');
    await p.setViewportSize({ width: 320, height: 800 });
    await fitsAt(p, 'kr today (tomorrow)');
    await buttons.first().click();
    await p.waitForFunction((d) => location.hash === '#/today?d=' + d, today, { timeout: 10000 });
    ran.push('D');
    await c.close();
  }

  // ── E) 단체 진입 순서(v2EntryScreens · KR): 방 만들기 → 2명 합류 → 보드 → 순서 고르기 → 시작.
  {
    const c = await browser.newContext();
    await c.addInitScript(() => {
      localStorage.setItem('lumi:ageConfirmed', '1'); localStorage.setItem('lumi:selfBirth', '1990-01-01');
      localStorage.setItem('lumi:selfName', '호스트'); localStorage.setItem('lumi:selfGender', 'male');
    });
    const p = await newPageWithErrors(c, errors);
    await p.goto(URL + '#/party', { waitUntil: 'networkidle', timeout: 30000 });
    await p.locator('[data-act="create"]').click({ timeout: 10000 });
    await p.waitForSelector('[data-act="toggleSpicy"]', { state: 'attached', timeout: 10000 });
    const { roomId } = await p.evaluate(() => JSON.parse(sessionStorage.getItem('lumi:activeParty')));
    for (const [birth, nickname] of [['1995-03-15', '둘째'], ['1990-08-21', '셋째']]) {
      await fetch(`http://127.0.0.1:${PORT}/api/room.php?action=join`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ roomId, birth, nickname }),
      });
    }
    await p.setViewportSize({ width: 320, height: 800 });
    await p.locator('[data-act="openBoard"]:not([disabled])').waitFor({ timeout: 15000 });
    await fitsAt(p, 'kr party lobby');
    await p.locator('[data-act="openBoard"]:not([disabled])').click({ timeout: 15000 });
    await p.waitForSelector('[data-entry-screen="group"]', { timeout: 15000 });
    await fitsAt(p, 'kr group entry');
    const options = p.locator('.entry-group__option');
    const count = await options.count();
    if (count < 2) fail(`group entry needs at least 2 order options, got ${count}`);
    if (await p.locator('.entry-group__queue').isVisible()) fail('cards must stay hidden before start');
    if (!(await p.locator('.entry-group__start').isDisabled())) fail('start must wait for a choice');
    const last = options.nth(count - 1);
    await last.click(); // 처음 고른 것 = 1번
    const number = await last.locator('.entry-group__number').textContent();
    if (number !== '1') fail(`first pick must be numbered 1, got ${number}`);
    await p.locator('.entry-group__start').click();
    await p.waitForSelector('.entry-group__queue', { state: 'visible', timeout: 10000 });
    if (await p.locator('[data-entry-screen="group"]').isVisible()) fail('group entry must hide after start');
    await fitsAt(p, 'kr group queue');
    ran.push('E');
    await c.close();
  }

  // ── F) VN locale (old screens, pinned as before 0601): home, couple entry and today render without Korean text.
  {
    const c = await browser.newContext({ locale: 'vi-VN' });
    await c.addInitScript((oldVn) => {
      localStorage.setItem('lumi:ageConfirmed', '1'); localStorage.setItem('lumi:selfBirth', '1996-04-12');
      localStorage.setItem('lumi:flagOverrides', JSON.stringify(oldVn));
    }, OLD_VN_FLAGS);
    const p = await newPageWithErrors(c, errors);
    await p.goto(URL, { waitUntil: 'networkidle', timeout: 30000 });
    await p.waitForSelector('[data-act="createRoom"]', { timeout: 10000 });
    // Four room lines have no Vietnamese yet (Vietnam is paused, Kenny 12/22). Only these exact lines may show in Korean;
    // a line leaves this list by itself once vi.json has it.
    const [koParty, viParty] = await Promise.all(['ko', 'vi'].map(async (l) => JSON.parse(await readFile(join(ROOT, 'i18n', `${l}.json`), 'utf8')).party));
    const untranslated = ['roomTitle', 'inviteTitle', 'seatWaiting', 'sendInvite'].filter((k) => !viParty[k]).map((k) => koParty[k]);
    const noHangul = async (where) => {
      const lines = (await p.locator('#app').innerText()).split('\n').filter((l) => !untranslated.includes(l.trim()));
      const hit = lines.join('\n').match(/[\uAC00-\uD7A3].{0,40}/);
      if (hit) fail(`vi ${where} shows Korean text: "${hit[0]}"`);
    };
    await noHangul('home');
    await p.evaluate(() => { location.hash = '#/couple'; });
    await p.waitForSelector('[data-role="friendBirth"]', { timeout: 10000 });
    if (await p.locator('[data-entry="couple"]').count()) fail('vi couple must not show the KR entry screen');
    await noHangul('couple entry');
    // Couple result and report at 320px: no Korean text, no clipping, no relation word used as a name.
    await p.setViewportSize({ width: 320, height: 800 });
    const fits = (where) => fitsAt(p, `vi ${where}`);
    const relationWord = JSON.parse(await readFile(join(ROOT, 'i18n', 'vi.json'), 'utf8')).couple.partnerBond;
    await p.locator('[data-role="friendBirth"]').fill('1993.11.08');
    await p.locator('[data-act="submit"]').click();
    await p.waitForSelector('[data-act="report"]', { timeout: 10000 });
    await noHangul('couple result');
    await fits('couple result');
    const cta = await p.locator('[data-act="report"]').innerText();
    if (cta.includes(relationWord)) fail(`vi report button uses the relation word as a name: "${cta}"`);
    await p.locator('[data-act="report"]').click();
    await p.waitForSelector('[data-pin]', { timeout: 10000 });
    await noHangul('report');
    await fits('report');
    const report = await p.locator('[data-pin]').innerText();
    if (report.includes(relationWord)) fail('vi report uses the relation word as a name');
    await p.evaluate(() => { location.hash = '#/today'; });
    await p.waitForTimeout(1500);
    if (!(await p.locator('#app').innerText()).trim()) fail('vi today rendered nothing');
    await noHangul('today');
    await fits('today');
    // Saved screens (the couple result above left entries), ritual cards and settings.
    for (const route of ['history', 'people', 'ritual', 'settings']) {
      await p.evaluate((r) => { location.hash = '#/' + r; }, route);
      await p.waitForTimeout(1000);
      if (!(await p.locator('#app').innerText()).trim()) fail(`vi ${route} rendered nothing`);
      await noHangul(route);
      await fits(route);
    }
    // Group board at 320px: create a room, two guests join, open the board.
    await p.evaluate(() => { location.hash = '#/party'; });
    await p.locator('[data-act="create"]').click({ timeout: 10000 });
    await p.waitForSelector('[data-act="toggleSpicy"]', { state: 'attached', timeout: 10000 });
    await fits('party lobby');
    // Turn the close-friends (spicy) cards on so the board below is checked with them.
    await p.locator('[data-act="toggleSpicy"]').click();
    await noHangul('party lobby, close friends');
    await fits('party lobby, close friends');
    const { roomId } = await p.evaluate(() => JSON.parse(sessionStorage.getItem('lumi:activeParty')));
    for (const [birth, nickname] of [['1995-03-15', 'Thu Hà'], ['1990-08-21', 'Minh Anh']]) {
      await fetch(`http://127.0.0.1:${PORT}/api/room.php?action=join`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ roomId, birth, nickname }),
      });
    }
    await p.locator('[data-act="openBoard"]:not([disabled])').click({ timeout: 15000 });
    await p.waitForTimeout(2500);
    await noHangul('group board');
    await fits('group board');
    ran.push('F');
    await c.close();
  }

  // ── G) KR: saved people without a name. Sentences must not read the list label as a name, or drop the name.
  {
    const c = await browser.newContext();
    await c.addInitScript(() => {
      localStorage.setItem('lumi:ageConfirmed', '1'); localStorage.setItem('lumi:selfBirth', '1996-04-12');
      localStorage.setItem('lumi:people', JSON.stringify([
        { id: 'p1', nickname: '', birth: '1993-11-08', relation: 'friend' },
        { id: 'p2', nickname: '', birth: '1991-03-02', relation: 'work' },
      ]));
    });
    const p = await newPageWithErrors(c, errors);
    await p.goto(URL, { waitUntil: 'networkidle', timeout: 30000 });
    const i18n = JSON.parse(await readFile(join(ROOT, 'i18n', 'ko.json'), 'utf8'));
    const broken = new RegExp(i18n.people.anonymous + '(님|과|와|은|는|의)|^도 불러서', 'm');
    const clean = async (where, expected) => {
      await p.waitForFunction((t) => document.querySelector('#app').innerText.includes(t), expected, { timeout: 15000 })
        .catch(async () => fail(`kr nameless ${where} has no "${expected}": ${(await p.locator('#app').innerText()).slice(0, 600)}`));
      const hit = (await p.locator('#app').innerText()).match(broken);
      if (hit) fail(`kr nameless ${where} shows "${hit[0]}"`);
    };
    await p.evaluate(() => { location.hash = '#/couple?s=bond&p=p1'; });
    await passCoupleEntry(p);
    // KR friend face is the chat: skip to its result and check the nameless sentences there.
    await p.locator('#app [data-friend-action="seeNow"]').click({ timeout: 10000 });
    // The rest of the reading is folded (Kenny's result order, 12/23): open it, then check every sentence.
    const talkPack = async (name) => JSON.parse(await readFile(join(ROOT, 'content/ko/_talk', `${name}-talk.json`), 'utf8'));
    const friendResult = async (where) => {
      await p.locator('#app .v2-friend-talk__fold > summary').click({ timeout: 15000 })
        .catch(() => fail(`kr nameless ${where} has no folded rest of the reading`));
      await clean(where, i18n.v2friendtalk.match);
    };
    await friendResult('couple result');
    // 주입 상대 결과 -> 뒤로 = 관계 고르기, 한 번 더 = 문.
    const back = () => p.locator('#app [data-act="back"]:visible').first().click({ timeout: 10000 });
    await back();
    await p.locator('#app [data-entry="couple"]').waitFor({ state: 'visible', timeout: 15000 })
      .catch(() => fail('kr injected couple result -> back does not show the relation picker'));
    await back();
    await p.waitForFunction(() => location.hash === '#/v2', null, { timeout: 15000 })
      .catch(async () => fail(`kr relation picker -> back does not leave to the door: ${await p.evaluate(() => location.hash)}`));
    // Friend chat history is kept for the day: going in again, or reloading, reopens that chat. Back = picker, back = door.
    await p.evaluate(() => { location.hash = '#/couple?s=bond&p=p1'; });
    await friendResult('couple result again');
    await p.reload({ waitUntil: 'networkidle' });
    await friendResult('couple result after reload');
    await back();
    await p.locator('#app [data-entry="couple"] .entry-couple__choice').first().waitFor({ state: 'visible', timeout: 15000 })
      .catch(async () => fail(`kr injected couple after reload -> back does not show the card entry: ${await p.evaluate(() => location.hash)}`));
    await back();
    await p.waitForFunction(() => location.hash === '#/v2', null, { timeout: 15000 })
      .catch(async () => fail(`kr injected couple after reload -> back does not reach the door: ${await p.evaluate(() => location.hash)}`));
    // p= 가 없는 id 면 상대 칸은 빈 채로, 오류 표시 없이 뜬다.
    await p.evaluate(() => { location.hash = '#/couple?s=date&p=nobody'; });
    await passCoupleEntry(p);
    await p.locator('#app .v2-skeleton__target-input').waitFor({ state: 'visible', timeout: 15000 });
    const krUnknown = await p.evaluate(() => ({
      value: document.querySelector('#app .v2-skeleton__target-input').value,
      errors: [...document.querySelectorAll('#app .feedback-field-error, #app [aria-invalid="true"], #app [role="alert"]')].filter((n) => n.offsetParent).map((n) => n.outerHTML.slice(0, 120)),
    }));
    if (krUnknown.value !== '' || krUnknown.errors.length) fail(`kr date lens with an unknown p=: ${JSON.stringify(krUnknown)}`);
    // date 진입: v2 상대 칸에 저장한 생일이 채워진다(주입 상대라 칸은 숨은 채 — 값만 본다).
    await p.evaluate(() => { location.hash = '#/people'; }); // 앞 방문의 상대 칸이 남아 통과하는 것을 막는다
    await p.waitForFunction(() => !document.querySelector('#app .v2-skeleton__target-input'), null, { timeout: 15000 });
    await p.evaluate(() => { location.hash = '#/couple?s=date&p=p1'; });
    await p.waitForFunction(() => location.hash.startsWith('#/v2/couple')
      && document.querySelector('#app .v2-skeleton__target-input')?.value === '1993.11.08', null, { timeout: 15000 })
      .catch(() => fail('kr date lens does not fill the saved partner birth date on the v2 couple screen'));
    // date 진입 결과에서 새로고침해도 카드 고르기가 뜨고, 뒤로 한 번이면 문이다.
    await passCoupleEntry(p);
    // The date lens and the co-worker drawer open chats (v2LoverTalk, v2CollabTalk). Their results are in web/v2*Talk.test.js.
    await clean('date lens chat', (await talkPack('lover')).asked);
    await p.reload({ waitUntil: 'networkidle' });
    await p.locator('#app [data-entry="couple"] .entry-couple__choice').first().waitFor({ state: 'visible', timeout: 15000 })
      .catch(async () => fail(`kr date lens after reload does not show the card entry: ${await p.evaluate(() => location.hash)}`));
    await back();
    await p.waitForFunction(() => location.hash === '#/v2', null, { timeout: 15000 })
      .catch(async () => fail(`kr date lens after reload -> back does not reach the door: ${await p.evaluate(() => location.hash)}`));
    await p.evaluate(() => { location.hash = '#/today?s=work'; });
    await p.getByText('함께 일하거나 회의해요').click({ timeout: 10000 });
    await clean('work drawer', '조심할 점');
    await p.getByText('자세히 보기').filter({ visible: true }).first().click({ timeout: 10000 });
    await clean('work chat', (await talkPack('collab'))['question.dist']);
    await p.evaluate(() => { location.hash = '#/people'; });
    await clean('saved people', i18n.people.anonymous);
    for (const id of ['p1', 'p2']) {
      await p.evaluate((h) => { location.hash = h; }, `#/people/${id}`);
      await clean(`person detail ${id}`, '지난 7일 궁합');
    }
    ran.push('G');
    await c.close();
  }

  // ── H) VN: saved people without a name. The list label may stand alone, never inside a sentence.
  {
    const c = await browser.newContext({ locale: 'vi-VN' });
    await c.addInitScript((oldVn) => {
      localStorage.setItem('lumi:ageConfirmed', '1'); localStorage.setItem('lumi:selfBirth', '1996-04-12');
      localStorage.setItem('lumi:flagOverrides', JSON.stringify(oldVn));
      localStorage.setItem('lumi:people', JSON.stringify([
        { id: 'p1', nickname: '', birth: '1993-11-08', relation: 'friend' },
        { id: 'p2', nickname: '', birth: '1991-03-02', relation: 'work' },
      ]));
    }, OLD_VN_FLAGS);
    const p = await newPageWithErrors(c, errors);
    await p.goto(URL, { waitUntil: 'networkidle', timeout: 30000 });
    const i18n = JSON.parse(await readFile(join(ROOT, 'i18n', 'vi.json'), 'utf8'));
    const label = i18n.people.anonymous;
    const inSentence = new RegExp(`[^\\n ] ?${label}|${label} ?[^\\n ]`);
    const go = (h) => p.evaluate((x) => { location.hash = x; }, h);
    const clean = async (where, expected) => {
      await p.waitForFunction((t) => document.querySelector('#app').innerText.includes(t), expected, { timeout: 15000 })
        .catch(async () => fail(`vi nameless ${where} has no "${expected}": ${(await p.locator('#app').innerText()).slice(0, 600)}`));
      const hit = (await p.locator('#app').innerText()).match(inSentence);
      if (hit) fail(`vi nameless ${where} puts the list label in a sentence: "${hit[0]}"`);
    };
    // The date lens prefills the saved partner's birth date (display only), like the bond lens.
    await go('#/couple?s=date&p=p1');
    await p.waitForFunction(() => document.querySelector('[data-role="partnerBirth"]')?.value === '1993.11.08', null, { timeout: 15000 })
      .catch(() => fail('vi date lens does not prefill the saved partner birth date'));
    // The two cards injected into the date result keep the same spacing as the rest of the column.
    await p.locator('[data-act="submit"]').click({ timeout: 10000 });
    await p.locator('[data-slot="pending"] > *').nth(1).waitFor({ timeout: 15000 });
    const gaps = await p.evaluate(() => {
      const slot = document.querySelector('[data-slot="pending"]');
      const [a, b] = slot.children;
      const prev = slot.previousElementSibling.getBoundingClientRect();
      const ra = a.getBoundingClientRect();
      return [ra.top - prev.bottom, b.getBoundingClientRect().top - ra.bottom].map(Math.round);
    });
    if (gaps[0] !== 26 || gaps[1] !== 26) fail(`vi date result: gaps around the injected cards are ${gaps}, expected 26`);
    await go('#/couple?s=bond&p=p1');
    await p.locator('[data-act="submit"]').click({ timeout: 10000 });
    await p.locator('[data-act="report"]').waitFor({ timeout: 10000 });
    await clean('couple result', i18n.report.names.other);
    await p.locator('[data-act="report"]').click();
    await clean('couple report', i18n.report.names.other);
    await go('#/today?s=work');
    await p.getByText(i18n.scenario.focus.present).click({ timeout: 10000 });
    await p.locator('[data-act="submit"]').click();
    await clean('work result', i18n.result.work.headline.split('\n')[0]);
    await go('#/curious?p=p1');
    await clean('curious', i18n.curious.headerName.replace('{name}', i18n.report.names.other));
    await go('#/people');
    await clean('saved people', label);
    for (const id of ['p1', 'p2']) {
      await go(`#/people/${id}`);
      await clean(`person detail ${id}`, label);
    }
    // Room pair: the guest joins without a name, and the unlocked result replaces the half result.
    await go('#/couple?s=bond');
    const created = p.waitForResponse((r) => r.url().includes('action=create'), { timeout: 15000 });
    await p.locator('[data-act="soloStart"]').click({ timeout: 10000 });
    const { roomId } = await (await created).json();
    await fetch(`http://127.0.0.1:${PORT}/api/room.php?action=join`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ roomId, birth: '1993-11-08' }),
    });
    await clean('room pair unlock', i18n.couple.unlocked); // only the unlocked screen has this badge
    await clean('room pair result', i18n.report.names.other);
    // p= 가 생일 없는 저장 인물이면 date 상대 칸은 빈 채로, 오류 표시 없이 뜬다.
    await p.evaluate(() => {
      const list = JSON.parse(localStorage.getItem('lumi:people'));
      list.push({ id: 'p3', nickname: '', birth: '', relation: 'friend' });
      localStorage.setItem('lumi:people', JSON.stringify(list));
      location.hash = '#/people';
    });
    await p.waitForFunction(() => !document.querySelector('[data-role="partnerBirth"]'), null, { timeout: 15000 });
    await go('#/couple?s=date&p=p3');
    await p.locator('[data-role="partnerBirth"]').waitFor({ timeout: 15000 });
    const noBirth = await p.evaluate(() => ({
      value: document.querySelector('[data-role="partnerBirth"]').value,
      errors: [...document.querySelectorAll('#app .feedback-field-error, #app [aria-invalid="true"], #app .form-note:not([hidden])')].map((n) => n.outerHTML.slice(0, 120)),
    }));
    if (noBirth.value !== '' || noBirth.errors.length) fail(`vi date lens with a no-birth saved partner: ${JSON.stringify(noBirth)}`);
    // p= 프리필 위에 고쳐 친 생일은 결과 -> 앱 안 뒤로 에서 남는다(새로고침 뒤는 여기서 안 본다).
    await go('#/people');
    await p.waitForFunction(() => !document.querySelector('[data-role="partnerBirth"]'), null, { timeout: 15000 });
    await go('#/couple?s=date&p=p1');
    await p.locator('[data-role="partnerBirth"]').fill('1990.05.05', { timeout: 15000 });
    await p.locator('[data-act="submit"]').click({ timeout: 10000 });
    await p.locator('[data-act="report"]').waitFor({ timeout: 15000 });
    // 다섯 면 이름은 낱말 가운데에서 줄이 바뀌지 않는다.
    await p.evaluate(() => document.fonts.ready);
    const axes = await p.evaluate(() => [...document.querySelectorAll('#app [data-axis-label]')].map((n) => {
      const text = n.firstChild;
      const broken = [...text.textContent.matchAll(/\S+/g)].filter((m) => {
        const range = document.createRange();
        range.setStart(text, m.index);
        range.setEnd(text, m.index + m[0].length);
        return range.getClientRects().length > 1;
      }).map((m) => m[0]);
      return { label: text.textContent, broken };
    }));
    if (axes.length !== 5 || axes.some((a) => a.broken.length)) fail(`vi date lens axis labels break inside a word: ${JSON.stringify(axes)}`);
    await p.locator('#app [data-act="back"]:visible').first().click({ timeout: 10000 });
    await p.waitForFunction(() => {
      const field = document.querySelector('[data-role="partnerBirth"]');
      return field && field.offsetParent && field.value === '1990.05.05';
    }, null, { timeout: 15000 })
      .catch(() => fail('vi date lens loses the typed partner birth date on result -> back'));
    // 결과에서 새로고침한 뒤 뒤로 가도 친 생일이 남는다(p= 의 저장 생일로 돌아가지 않는다).
    const submit = async () => {
      await p.locator('[data-act="submit"]').click({ timeout: 10000 });
      await p.locator('[data-act="submit"]').waitFor({ state: 'hidden', timeout: 15000 });
    };
    const reloadBack = async (where, want) => {
      await p.reload({ waitUntil: 'networkidle' });
      await p.locator('[data-act="submit"]').waitFor({ state: 'hidden', timeout: 15000 });
      await p.locator('#app [data-act="back"]:visible').first().click({ timeout: 10000 });
      await p.waitForFunction((w) => Object.entries(w).every(([role, v]) => {
        const field = document.querySelector(`[data-role="${role}"]`);
        return field && field.offsetParent && field.value === v;
      }), want, { timeout: 15000 })
        .catch(async () => fail(`vi ${where} loses the typed birth date after reload -> back: ${await p.evaluate(() => [...document.querySelectorAll('#app [data-role]')].map((n) => `${n.dataset.role}=${n.value}`).join(' '))}`));
      // 뒤로 한 번 더 = 홈.
      await p.locator('#app [data-act="back"]:visible').first().click({ timeout: 10000 });
      await p.waitForFunction(() => location.hash === '#/' || location.hash === '', null, { timeout: 15000 })
        .catch(async () => fail(`vi ${where} second back after reload does not reach home: ${await p.evaluate(() => location.hash)}`));
      await p.waitForFunction(() => !document.querySelector('[data-role]'), null, { timeout: 15000 })
        .catch(() => fail(`vi ${where} second back keeps the couple form on screen`));
    };
    const leave = async () => {
      await go('#/people');
      await p.waitForFunction(() => !document.querySelector('[data-role]'), null, { timeout: 15000 });
    };
    await submit();
    await reloadBack('date lens', { partnerBirth: '1990.05.05' });
    await leave();
    await go('#/couple?s=bond&p=p1');
    await p.locator('[data-role="friendBirth"]').fill('1990.05.05', { timeout: 15000 });
    await submit();
    await reloadBack('bond lens', { friendBirth: '1990.05.05' });
    await leave();
    await go('#/couple?s=bond');
    await p.locator('[data-mode="pair"]').first().click({ timeout: 15000 });
    await p.locator('[data-role="birthA"]').fill('1990.05.05', { timeout: 15000 });
    await p.locator('[data-role="birthB"]').fill('1992.07.07', { timeout: 15000 });
    await submit();
    await reloadBack('two-friends lens', { birthA: '1990.05.05', birthB: '1992.07.07' });
    // bond 렌즈: p= 가 생일 없는 저장 인물이거나 없는 id 면 친구 칸은 빈 채로, 오류 표시 없이 뜬다.
    for (const id of ['p3', 'nobody']) {
      await leave();
      await go(`#/couple?s=bond&p=${id}`);
      await p.locator('[data-role="friendBirth"]').waitFor({ timeout: 15000 });
      const bond = await p.evaluate(() => ({
        value: document.querySelector('[data-role="friendBirth"]').value,
        errors: [...document.querySelectorAll('#app .feedback-field-error, #app [aria-invalid="true"], #app .form-note:not([hidden])')].map((n) => n.outerHTML.slice(0, 120)),
      }));
      if (bond.value !== '' || bond.errors.length) fail(`vi bond lens with p=${id}: ${JSON.stringify(bond)}`);
    }
    // p= 가 없는 id 면 date 상대 칸은 빈 채로, 오류 표시 없이 뜬다.
    await go('#/people');
    await p.waitForFunction(() => !document.querySelector('[data-role="partnerBirth"]'), null, { timeout: 15000 });
    await go('#/couple?s=date&p=nobody');
    await p.locator('[data-role="partnerBirth"]').waitFor({ timeout: 15000 });
    const viUnknown = await p.evaluate(() => ({
      value: document.querySelector('[data-role="partnerBirth"]').value,
      errors: [...document.querySelectorAll('#app .feedback-field-error, #app [aria-invalid="true"], #app .form-note:not([hidden])')].map((n) => n.outerHTML.slice(0, 120)),
    }));
    if (viUnknown.value !== '' || viUnknown.errors.length) fail(`vi date lens with an unknown p=: ${JSON.stringify(viUnknown)}`);
    // A saved name of the longest typed length (20) stays inside a 360px screen.
    const longName = '가나다라마바사아자차카타파하가나다라마바';
    await p.setViewportSize({ width: 360, height: 740 });
    await p.evaluate((name) => {
      const people = JSON.parse(localStorage.getItem('lumi:people'));
      people.find((x) => x.id === 'p1').nickname = name;
      localStorage.setItem('lumi:people', JSON.stringify(people));
    }, longName);
    await go('#/people/p1');
    await p.waitForFunction((name) => document.querySelector('#app').innerText.includes(name), longName, { timeout: 15000 })
      .catch(() => fail('person detail does not show the long saved name'));
    await fitsAt(p, 'person detail with a 20-character name');
    // The home row for the last group meeting lists those names; it fits a 320px screen.
    await p.setViewportSize({ width: 320, height: 640 });
    await p.evaluate((name) => localStorage.setItem('lumi:history', JSON.stringify([{ roomId: 'r1', date: '2026-12-10', memberNicknames: [name, name, name], topPairs: [{ a: name, b: name, band: 'good', score: 88 }] }])), longName);
    await go('#/');
    await p.locator('[data-act="openMeetup"]').waitFor({ timeout: 15000 })
      .catch(() => fail('home does not show the last group meeting'));
    // Not fitsAt: the warm home has a card row that scrolls sideways on purpose.
    const wide = await p.evaluate(() => [document.documentElement.scrollWidth, Math.round(document.querySelector('[data-act="openMeetup"] > span:last-child').getBoundingClientRect().right)]);
    if (wide[0] > 320 || wide[1] > 320) fail(`home with a long-name group meeting at 320px: page width ${wide[0]}, row arrow ends at ${wide[1]}`);
    // On person detail at 320px today's score and the meeting date each stay on one line.
    await p.evaluate((name) => localStorage.setItem('lumi:history', JSON.stringify([{ roomId: 'r1', date: '2026-12-10', memberNicknames: [name, 'WWWWWWWWWWWWWWWWWWWW'], topPairs: [] }])), longName);
    await go('#/people/p1');
    await p.waitForFunction(() => document.querySelector('#app').innerText.includes('WWWWWWWWWW'), null, { timeout: 15000 })
      .catch(() => fail('person detail does not list the meeting'));
    const lines = await p.evaluate(() => {
      const spans = [...document.querySelectorAll('#app span')];
      const tall = (n) => n ? n.getBoundingClientRect().height / parseFloat(getComputedStyle(n).fontSize) : null;
      return {
        score: tall(spans.find((n) => n.style.fontSize === '36px')),
        date: tall(spans.find((n) => !n.children.length && /^\s*2026/.test(n.textContent))),
        width: document.documentElement.scrollWidth,
      };
    });
    if (!(lines.score < 1.8 && lines.date < 1.8 && lines.width <= 320)) fail(`person detail at 320px (lines in font sizes, page width): ${JSON.stringify(lines)}`);
    ran.push('H');
    await c.close();
  }
  if (errors.length) fail('console errors: '+ JSON.stringify(errors));

  if (!process.exitCode) {
    console.log(`✓ E2E PASS · scenarios=${ran.length}/${SCENARIOS_TOTAL} ${ran.join("")} (A onboarding-gate · C onboarding→couple-entry · B couple-reveal · D date-paging · E group-entry · F vi-locale · G kr-nameless · H vi-nameless) · age gate blocks hash-bypass · home rendered · v2 couple steps=${steps.length} · console errors=0`);
  }
} catch (e) {
  fail(e && e.message ? e.message : String(e));
} finally {
  await browser.close();
  server.close();
}
