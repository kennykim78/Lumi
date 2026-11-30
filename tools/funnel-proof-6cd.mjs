/**
 * 6c·6d 선행 점검 3문항 실측 (R3 회신 3번 — **이식 착수 전 게이트**).
 *
 * `funnel-proof-6g.mjs` 의 계측 패턴("탭 → 네트워크 호출 계수 + back 어포던스 계수")을 유지하고
 * **계측 대상만** report.php → room.php(create/join/get) 로 바꾼다.
 *
 * ① 동의 없는 화면 전환 — 폴러가 softRevealFull 로 뷰를 갈아끼울 때 scrollY·activeElement 소실을 수치로.
 * ② 분기 대칭 — host(room-solo/room-unlock) ↔ guest(join.js) 를 같은 조건에서 각각 계측.
 * ③ 되돌릴 수 있는가 — 해금 후 반쪽 결과로 돌아갈 수단. **2번 전수 감사와 같은 기준**
 *    (`[data-act="back"]` ∪ `.result-view__back` 가시 개수).
 *
 * 개발 도구 — 배포 산출물 아님. 읽기/계측만(엔진·시드·퍼널 무접촉).
 *   node tools/funnel-proof-6cd.mjs
 */
/**
 * ★원자료(재현성 비교 대상): stdout(수치 인용 대상 — scrollY·최대 스크롤)
 *
 * 규칙(CLAUDE.md 상위 조항) — 실렌더 하네스는 **원자료가 N회(≥3) 동일**해야 한다.
 *   · stdout 이 원자료가 아닌 하네스는 **산출 파일**을 비교한다(flow-qa 가 그랬다 — stdout 73B).
 *   · **PNG 규칙**: 픽셀 바이트는 비교하지 않는다(폰트 래스터라이즈가 빌드·환경에 따라 미세하게 다르다).
 *     캡처 하네스는 **산출 개수·치수**와 **동반 stdout 수치**를 비교 대상으로 삼는다.
 *     조용히 빼지 않고 여기 적는 이유: 안 적으면 다음에 "캡처는 어차피 다르니까"로 빠진다.
 *   · **정규화·제외는 목록으로 적고 개수를 찍는다.** 목록에 없는 걸 눈감으면 그건 비교가 아니다.
 *     (현재 정규화 2종: 소요시간 `NNms`/`N.Ns` · ISO 타임스탬프)
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

import { fixedContextOptions, fixClock, clockBanner, FIXED_DATE } from './harness-clock.mjs';
const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PORT = 5195;
const BASE = `http://127.0.0.1:${PORT}`;
const SEED = {
  // ★ anonId 고정 필수 — getSelfPerson() 이 이걸 person id 로 쓰고 궁합 시드는 정렬 페어 id 라,
  //   안 고정하면 실행마다 점수·밴드색이 달라진다(재현 실패의 실제 원인 · 2026-08-04).
  'lumi:anonId': 'anon_fixed_harness',
  'lumi:selfBirth': '1990-01-01',
  'lumi:selfName': '예시',
  'lumi:selfGender': 'male',
  'lumi:selfBirthHour': '9',
  'lumi:ageConfirmed': '1',
};

function startDev() {
  const p = spawn(process.execPath, [join(ROOT, 'tools', 'dev-server.mjs'), '--port', String(PORT)], {
    // 목 API 결정론 — 멤버 id 가 궁합 시드에 들어가 무작위면 측정값이 실행마다 달라진다(하네스 전용).
    env: { ...process.env, LUMI_MOCK_DETERMINISTIC: '1' },
    cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'],
  });
  return new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('dev timeout')), 15000);
    p.stdout.on('data', (b) => { if (String(b).includes(String(PORT))) { clearTimeout(t); res(p); } });
    p.on('error', rej);
  });
}

const results = [];
function check(label, ok, detail) {
  results.push({ label, ok, detail });
  console.log(clockBanner());
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`);
}
function note(label, detail) {
  results.push({ label, ok: null, detail });
  console.log(`INFO  ${label}${detail ? ` — ${detail}` : ''}`);
}

/* ★계수축 2개(2026-07-29 · 키보드 어포던스 축 신설):
 *   visible        = 가시 개수            — 마우스로 도달 가능한가
 *   focusable      = 가시 ∧ 포커스 가능   — **키보드로 도달 가능한가**
 * 둘을 각각 남기는 이유: `<span data-act="back">` 은 가시 1 · 포커스가능 0 이라 한 축만 재면
 * "back 1 · PASS" 가 키보드 사용자에게는 어포던스 0 인 화면을 통과시킨다(실제로 17곳 그랬다). */
const AXES = () => {
  const vis = (n) => n.offsetParent !== null;
  const canFocus = (n) => {
    if (n.disabled) return false;
    if (n.tabIndex >= 0) return true;
    return ['BUTTON', 'A', 'INPUT', 'SELECT', 'TEXTAREA'].includes(n.tagName) && !(n.tagName === 'A' && !n.getAttribute('href'));
  };
  const nodes = [...document.querySelectorAll('[data-act="back"], .result-view__back')].filter(vis);
  return {
    dataAct: nodes.filter((n) => n.matches('[data-act="back"]')).length,
    legacy: nodes.filter((n) => n.matches('.result-view__back')).length,
    visible: nodes.length,
    focusable: nodes.filter(canFocus).length,
    get total() { return this.visible; },
  };
};

const affordance = (page) =>
  page.evaluate(() => {
    const vis = (n) => n.offsetParent !== null;
    const canFocus = (n) => {
      if (n.disabled) return false;
      if (n.tabIndex >= 0) return true;
      return ['BUTTON', 'A', 'INPUT', 'SELECT', 'TEXTAREA'].includes(n.tagName) && !(n.tagName === 'A' && !n.getAttribute('href'));
    };
    const nodes = [...document.querySelectorAll('[data-act="back"], .result-view__back')].filter(vis);
    const dataAct = nodes.filter((n) => n.matches('[data-act="back"]')).length;
    const legacy = nodes.filter((n) => n.matches('.result-view__back')).length;
    const focusable = nodes.filter(canFocus).length;
    return { dataAct, legacy, visible: nodes.length, focusable, total: nodes.length };
  });

async function newPage(browser) {
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await fixClock(ctx);
  await ctx.addInitScript((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, SEED);
  const page = await ctx.newPage();
  const room = { create: 0, join: 0, get: 0 };
  const roomIds = [];
  page.on('request', (r) => {
    const u = r.url();
    if (!u.includes('room.php')) return;
    if (u.includes('action=create')) room.create += 1;
    else if (u.includes('action=join')) room.join += 1;
    else if (u.includes('action=get')) room.get += 1;
  });
  page.on('response', async (r) => {
    const u = r.url();
    if (!u.includes('room.php') || !u.includes('action=create')) return;
    const j = await r.json().catch(() => null);
    if (j && j.roomId) roomIds.push(j.roomId);
  });
  return { ctx, page, room, roomIds };
}

async function tap(page, name, ms = 1400) {
  const loc = page.getByRole('button', { name });
  if (!(await loc.count())) return false;
  await loc.first().click({ timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(ms);
  return true;
}

/* ══ HOST 경로 — 6c 반쪽 결과 → 폴러 자동 해금 → 6d ═══════════════════ */
async function auditHost(browser, situation) {
  const { ctx, page, room, roomIds } = await newPage(browser);
  await page.goto(`${BASE}/public/index.html#/couple?s=${situation}`, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(700);

  const beforeStart = { ...room };
  const started = await tap(page, /혼자 시작|나만 먼저|먼저 시작/, 1800);
  if (!started) { note(`[host ${situation}] 진입 CTA 미발견 — 계측 불가`); await ctx.close(); return null; }
  check(`[host ${situation}] "혼자 시작" 탭 → room create 1회(join·get 미발화)`,
    room.create - beforeStart.create === 1 && room.join - beforeStart.join === 0,
    `create+${room.create - beforeStart.create} join+${room.join - beforeStart.join} get+${room.get - beforeStart.get}`);

  const solo = await affordance(page);
  check(`[host ${situation}] 6c 반쪽 결과 back 어포던스 ≥1(가시∧포커스)`, solo.visible >= 1 && solo.focusable >= 1, JSON.stringify(solo));

  // ── ① 동의 없는 화면 전환: 폴러 해금 직전 상태를 사용자 상태로 만들어 둔다.
  //     스크롤을 내리고 포커스를 실제 요소에 준 뒤, 합류를 주입해 자동 전환을 유발.
  const focusSeed = await page.evaluate(() => {
    // ★bond 는 6c 반쪽 화면이 짧아 스크롤이 0 이라 소실이 **드러나지 않는다**(안전의 증거가 아니라
    //   측정 불가의 증거). 그래서 스페이서를 넣어 인위적으로 길게 만든 뒤 잰다 — 두 분기를 같은
    //   조건(스크롤 있음)에서 비교해야 ①축이 닫힌다.
    // ★스크롤 시딩은 **되읽어 확인될 때까지** 한다. 계산값(scrollHeight-innerHeight)을 한 번 쓰고
    //   마는 방식은 렌더가 덜 끝난 시점에 0 을 넣고 "스크롤 없음"으로 오독한다(QR 등 비동기 블록).
    //   1) 큰 값으로 밀어 브라우저가 클램프하게 하고 2) 그래도 0 이면 스페이서를 넣어 강제로 길게 만든다.
    const se = document.scrollingElement || document.documentElement;
    // ★ 포커스 가능한 요소만 고른다. 6c 모듈의 '‹' 는 <span data-act="back"> 이라 focus() 가
    //   조용히 실패한다(tabindex 없음) → 그걸 시드로 쓰면 "포커스 소실 없음"이 위양성이 된다.
    const focusable = [...document.querySelectorAll('button, input, select, textarea, a[href], [tabindex]')]
      .filter((n) => n.offsetParent !== null);
    // ★순서 주의(하네스 자신도 같은 함정에 빠졌었다): **포커스 → 스크롤** 이어야 한다.
    //   스크롤을 먼저 주고 focus() 를 부르면 브라우저가 포커스 대상(상단 back 버튼)을 보이게
    //   하려고 **스크롤을 0 으로 되끈다** → 시딩이 0 으로 되읽혀 "측정 불가"가 계속 났다.
    if (focusable[0]) focusable[0].focus({ preventScroll: true });
    se.scrollTop = 99999;                       // 큰 값 → 브라우저가 클램프
    if (se.scrollTop === 0) {                   // 그래도 0 이면 강제로 길게
      const sp = document.createElement('div');
      sp.id = '__scrollSpacer';
      sp.style.height = '600px';
      document.body.appendChild(sp);
      se.scrollTop = 99999;
    }
    return {
      focusableCount: focusable.length,
      seed: focusable[0] ? `${focusable[0].tagName}.${(focusable[0].className || '').split(' ')[0]}` : 'none',
      spacer: !!document.getElementById('__scrollSpacer'),
      // ★세팅한 스크롤을 **같은 evaluate 안에서 되읽는다.** 안 읽으면 "스크롤이 0인데 보존됐다"가
      //   PASS 로 새어나간다(측정 불가를 성공으로 오독 — 이 하네스에서 두 번 겪은 유형).
      seeded: Math.round((document.scrollingElement || document.documentElement).scrollTop),
      backIsFocusable: [...document.querySelectorAll('[data-act="back"]')]
        .filter((n) => n.offsetParent !== null)
        .every((n) => n.tabIndex >= 0 || n.tagName === 'BUTTON' || n.tagName === 'A'),
    };
  });
  await page.waitForTimeout(200);
  const beforeSwap = await page.evaluate(() => ({
    scrollY: Math.round((document.scrollingElement || document.documentElement).scrollTop),
    active: document.activeElement ? `${document.activeElement.tagName}${document.activeElement.dataset && document.activeElement.dataset.act ? `[data-act=${document.activeElement.dataset.act}]` : ''}` : 'none',
    activeConnected: document.activeElement ? document.activeElement.isConnected : false,
  }));

  const roomId = roomIds[0];
  const beforePoll = { ...room };
  if (roomId) {
    await page.evaluate(async ([base, id]) => {
      await fetch(`${base}/api/room.php?action=join`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ roomId: id, birth: '1994-03-02', nickname: '서연' }),
      });
    }, [BASE, roomId]);
  }
  await page.waitForTimeout(3200); // 폴링 간격 + 해금 렌더(토스트 2.5s 소멸 전에 읽어야 한다)

  const afterSwap = await page.evaluate(() => ({
    scrollY: Math.round((document.scrollingElement || document.documentElement).scrollTop),
    active: document.activeElement ? document.activeElement.tagName : 'none',
    bodyFocus: document.activeElement === document.body,
    activeIsHeading: !!(document.activeElement && document.activeElement.matches('[data-region="unlock-heading"]')),
    // 전환 후 문서가 짧아지면 브라우저가 클램프한다 — "복원 실패"와 "복원 불가"를 구분하려면
    // 전환 후 **최대 스크롤**을 함께 봐야 한다.
    maxScroll: Math.max(0, (document.scrollingElement || document.documentElement).scrollHeight - window.innerHeight),
    // ③ 공지 — 토스트(role=status · aria-live=polite). 자동 소멸 2.5s 이라 전환 직후에만 잡힌다.
    notice: (() => {
      const h = document.querySelector('.feedback-toast-host');
      const item = h && h.querySelector('.feedback-toast');
      return { live: h ? h.getAttribute('aria-live') : null, role: item ? item.getAttribute('role') : null,
        text: item ? item.innerText.trim().slice(0, 40) : '' };
    })(),
  }));
  const unlocked = await affordance(page);
  const unlockedBody = await page.evaluate(() => /해금|열렸|케미|우정|지수/.test(document.body.innerText));

  if (focusSeed.seeded === 0) {
    note(`[host ${situation}] ① scrollY 보존 — **측정 불가**(스크롤 세팅이 0으로 되읽힘)`,
      `bodySH 대비 뷰포트가 크거나 앱이 상단으로 되돌린다 — 이 조건에선 소실 여부를 알 수 없다`);
  } else {
    // 전환 후 문서가 짧아 그만큼 못 내려가는 건 **복원 실패가 아니라 물리적 상한**이다.
    //   기대값 = min(전환 전 위치, 전환 후 최대 스크롤).
    //
    // ★ 판정식을 `max`·평균 등으로 바꾸지 마라 — **`min` 은 큰 쪽 인자의 오차에 둔감하다.**
    //   그 둔감성이 이 검증을 지켜 줬다: `전환후 최대` 가 한때 1160↔1184 로 흔들렸는데
    //   bond 는 `min(600, ·) = 600` 이라 결과가 안 변했다(2026-08-04 실측·정정).
    //   `max`/평균으로 바꾸면 그 둔감성이 사라져 흔들리는 인자가 곧바로 판정에 실린다.
    //   반대로 date 쪽 `전환후 최대 = 0`(스크롤 불가)은 **측정값이 아니라 구조적 상수**라
    //   재측정에서도 정확히 0 이다 — 둘을 같은 눈으로 보면 안 된다.
    const want = Math.min(beforeSwap.scrollY, afterSwap.maxScroll);
    check(`[host ${situation}] ① 자동 전환 — scrollY 보존(상한 감안)`, afterSwap.scrollY === want,
      `세팅 ${focusSeed.seeded} · 전환전 ${beforeSwap.scrollY} → 전환후 ${afterSwap.scrollY} `
      + `(전환후 최대 ${afterSwap.maxScroll} · 기대 ${want})${focusSeed.spacer ? ' · 스페이서' : ''}`);
  }
  check(`[host ${situation}] ① 공지 — 토스트(role=status·aria-live=polite)`,
    afterSwap.notice.live === 'polite' && afterSwap.notice.role === 'status' && !!afterSwap.notice.text,
    JSON.stringify(afterSwap.notice));
  check(`[host ${situation}] ① 자동 전환 — 포커스가 BODY 로 떨어지지 않음`, !afterSwap.bodyFocus,
    `${beforeSwap.active} → ${afterSwap.active}${afterSwap.activeIsHeading ? '(헤딩 ✓)' : ''}`);
  note(`[host ${situation}] ① 상세 — scrollY ${beforeSwap.scrollY} → ${afterSwap.scrollY} · focus ${beforeSwap.active} → ${afterSwap.active}(body=${afterSwap.bodyFocus})`,
    `해금본문=${unlockedBody} · 사용자 탭 0회 · 폴링 get +${room.get - beforePoll.get} · 포커스가능 ${focusSeed.focusableCount}개(시드 ${focusSeed.seed}) · 6c back 포커스가능=${focusSeed.backIsFocusable}`);

  // ── ③ 되돌릴 수 있는가 — 2번과 동일 축.
  check(`[host ${situation}] ③ 해금 후 복귀 어포던스 ≥1(가시)`, unlocked.visible >= 1,
    `가시 ${solo.visible} → ${unlocked.visible} · dataAct ${unlocked.dataAct} · legacy ${unlocked.legacy}`);
  check(`[host ${situation}] ③ 해금 후 복귀 어포던스 ≥1(**키보드**)`, unlocked.focusable >= 1,
    `포커스가능 ${solo.focusable} → ${unlocked.focusable}`);

  await ctx.close();
  return {
    situation, scrollLost: beforeSwap.scrollY !== afterSwap.scrollY,
    scrollBefore: beforeSwap.scrollY, scrollAfter: afterSwap.scrollY,
    focusLost: !afterSwap.bodyFocus ? false : true,
    focusBefore: beforeSwap.active, focusAfter: afterSwap.active,
    soloBack: solo.visible, unlockedBack: unlocked.visible,
    soloFocus: solo.focusable, unlockedFocus: unlocked.focusable, autoSwapped: unlockedBody,
    focusSeed: focusSeed.seed, focusableCount: focusSeed.focusableCount, backFocusable: focusSeed.backIsFocusable,
  };
}

/* ══ GUEST 경로 — join.js(무설치 합류) ════════════════════════════════ */
async function auditGuest(browser, situation) {
  // 호스트 방을 먼저 만든다(게스트가 합류할 대상).
  const host = await newPage(browser);
  await host.page.goto(`${BASE}/public/index.html#/couple?s=${situation}`, { waitUntil: 'networkidle', timeout: 30000 });
  await host.page.waitForTimeout(700);
  await tap(host.page, /혼자 시작|나만 먼저|먼저 시작/, 1800);
  const roomId = host.roomIds[0];
  if (!roomId) { note(`[guest ${situation}] 호스트 방 생성 실패 — 계측 불가`); await host.ctx.close(); return null; }

  const { ctx, page, room } = await newPage(browser);
  // ★ 게스트는 해시 라우트가 아니라 **별도 문서**다(urls.joinUrlFor = join.html?room=…).
  //   index.html#/join 으로 재면 존재하지 않는 라우트의 폴백을 재게 된다(계측 무효).
  await page.goto(`${BASE}/public/join.html?room=${roomId}`, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(1200);
  const entry = await affordance(page);
  const beforeSubmit = { ...room };

  await page.fill('input[type=text], input[inputmode=numeric]', '1994.03.02').catch(() => {});
  await page.waitForTimeout(400);
  const submitted = await tap(page, /합류|참여|시작|확인|보기|결과/, 3000);

  const after = await affordance(page);
  const guestBody = await page.evaluate(() => document.body.innerText.slice(0, 400));
  note(`[guest ${situation}] 합류 폼 — 제출 ${submitted ? '성공' : '대상 미발견'} · room join+${room.join - beforeSubmit.join} get+${room.get - beforeSubmit.get}`,
    `back 가시 ${entry.visible}→${after.visible} · 포커스가능 ${entry.focusable}→${after.focusable}`);

  await ctx.close();
  await host.ctx.close();
  return { situation, entryBack: entry.visible, afterBack: after.visible, entryFocus: entry.focusable, afterFocus: after.focusable, joinCalls: room.join - beforeSubmit.join, submitted, sample: guestBody.replace(/\s+/g, ' ').slice(0, 160) };
}

const dev = await startDev();
const browser = await chromium.launch();
const hosts = [];
const guests = [];
try {
  for (const s of ['bond', 'date']) hosts.push(await auditHost(browser, s));
  for (const s of ['bond', 'date']) guests.push(await auditGuest(browser, s));
} finally {
  await browser.close();
  dev.kill();
}

console.log('\n── ① 동의 없는 화면 전환(host) ─────────────────────────────');
console.log('| 분기 | 전환 전 scrollY | 전환 후 scrollY | 전환 전 focus | 전환 후 focus | 사용자 탭 |');
console.log('|---|---|---|---|---|---|');
for (const h of hosts.filter(Boolean)) {
  console.log(`| ${h.situation} | ${h.scrollBefore} | ${h.scrollAfter} | ${h.focusBefore}(시드 ${h.focusSeed}) | ${h.focusAfter} | 0회(자동) |`);
}
console.log(`
※ 6c '‹' back 이 키보드 포커스 가능한가: ${hosts.filter(Boolean).map((h) => `${h.situation}=${h.backFocusable}`).join(' · ')}`);

console.log('\n── ② 분기 대칭(host ↔ guest) ──────────────────────────────');
console.log('| 분기 | host 반쪽 back | host 해금 back | host 자동전환 | guest 진입 back | guest 제출후 back | guest join 호출 |');
console.log('|---|---|---|---|---|---|---|');
for (const s of ['bond', 'date']) {
  const h = hosts.find((x) => x && x.situation === s);
  const g = guests.find((x) => x && x.situation === s);
  console.log(`| ${s} | ${h ? h.soloBack : '-'} | ${h ? h.unlockedBack : '-'} | ${h ? (h.autoSwapped ? '예' : '아니오') : '-'} | ${g ? g.entryBack : '-'} | ${g ? g.afterBack : '-'} | ${g ? g.joinCalls : '-'} |`);
}

console.log('\n── ③ 되돌릴 수 있는가(2번 전수 감사와 동일 축) ──────────────');
console.log('| 분기 | 반쪽 가시/포커스 | 해금 가시/포커스 | 마우스 축 | 키보드 축 |');
console.log('|---|---|---|---|---|');
for (const h of hosts.filter(Boolean)) {
  console.log(`| ${h.situation} | ${h.soloBack}/${h.soloFocus} | ${h.unlockedBack}/${h.unlockedFocus} | ${h.unlockedBack >= 1 ? 'PASS' : '**FAIL**'} | ${h.unlockedFocus >= 1 ? 'PASS' : '**FAIL**'} |`);
}

const failed = results.filter((r) => r.ok === false);
console.log(`\n${results.filter((r) => r.ok === true).length} PASS · ${failed.length} FAIL · ${results.filter((r) => r.ok === null).length} INFO`);
process.exit(failed.length ? 1 : 0);
