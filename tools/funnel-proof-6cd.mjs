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
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PORT = 5195;
const BASE = `http://127.0.0.1:${PORT}`;
const SEED = {
  'lumi:selfBirth': '1993-05-21',
  'lumi:selfName': '민수',
  'lumi:selfGender': 'male',
  'lumi:selfBirthHour': '9',
  'lumi:ageConfirmed': '1',
};

function startDev() {
  const p = spawn(process.execPath, [join(ROOT, 'tools', 'dev-server.mjs'), '--port', String(PORT)], {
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
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 } });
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
    window.scrollTo(0, Math.max(0, document.body.scrollHeight - window.innerHeight));
    // ★ 포커스 가능한 요소만 고른다. 6c 모듈의 '‹' 는 <span data-act="back"> 이라 focus() 가
    //   조용히 실패한다(tabindex 없음) → 그걸 시드로 쓰면 "포커스 소실 없음"이 위양성이 된다.
    const focusable = [...document.querySelectorAll('button, input, select, textarea, a[href], [tabindex]')]
      .filter((n) => n.offsetParent !== null);
    if (focusable[0]) focusable[0].focus();
    return {
      focusableCount: focusable.length,
      seed: focusable[0] ? `${focusable[0].tagName}.${(focusable[0].className || '').split(' ')[0]}` : 'none',
      backIsFocusable: [...document.querySelectorAll('[data-act="back"]')]
        .filter((n) => n.offsetParent !== null)
        .every((n) => n.tabIndex >= 0 || n.tagName === 'BUTTON' || n.tagName === 'A'),
    };
  });
  await page.waitForTimeout(200);
  const beforeSwap = await page.evaluate(() => ({
    scrollY: Math.round(window.scrollY),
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
  await page.waitForTimeout(6500); // 폴링 간격 + 해금 렌더

  const afterSwap = await page.evaluate(() => ({
    scrollY: Math.round(window.scrollY),
    active: document.activeElement ? document.activeElement.tagName : 'none',
    bodyFocus: document.activeElement === document.body,
  }));
  const unlocked = await affordance(page);
  const unlockedBody = await page.evaluate(() => /해금|열렸|케미|우정|지수/.test(document.body.innerText));

  note(`[host ${situation}] ① 자동 전환 — scrollY ${beforeSwap.scrollY} → ${afterSwap.scrollY} · focus ${beforeSwap.active} → ${afterSwap.active}(body=${afterSwap.bodyFocus})`,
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
