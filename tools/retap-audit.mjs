/**
 * 소진 표면 재탭 — 전수 감사 (R3 회신 2번).
 *
 * 감사 대상 유형(C2에서 잡힌 회귀의 일반형):
 *   일회성으로 소진(hidden)된 표면을 가리키는 CTA가 화면에 남아 있고,
 *   재탭하면 show()가 형제를 숨겨 **화면 내 복귀 어포던스가 0**이 된다.
 *
 * 판정 기준(둘 다 예 → 결함):
 *   ① 이 CTA가 가리키는 노드가 이미 hidden 이 될 수 있는가
 *   ② 그 상태에서 재탭하면 화면 내 복귀 어포던스 가시 개수가 0 이 되는가
 *
 * ★ 어포던스 계수축(중요):
 *   기준은 `[data-act="back"]` 가시 개수다(h1 개수는 friend.js 에 h1 이 없어 오탐이 났던 축이라 폐기).
 *   다만 **레거시 결과 크롬(`createResultView` 비-bareResult 경로)의 뒤로 버튼은
 *   `button.result-view__back` 이고 `data-act` 속성이 없다.** 그 경로를 `data-act` 만으로 세면
 *   멀쩡한 복귀 수단을 0으로 오판한다 → 두 셀렉터의 **합집합**을 어포던스로 센다.
 *   (`dataAct`/`legacy` 를 각각 따로 찍어 어느 쪽이 잡혔는지 근거로 남긴다.)
 *
 * ★판정 규칙에서 하지 말 것(뮤테이션 대조로 실증된 오탐):
 *   "재탭이 가능한가"를 결함 조건에 **넣지 마라.** 스왑이 CTA 자체를 형제와 함께 숨겨 2탭이
 *   불가능해지는 경우(=이미 1탭에서 back 0)를 통과시킨다. 6g 가드를 임시로 무력화하고 돌렸을 때
 *   `back1=0` 인데 판정이 OK 로 나와 발견했다. 조건은 **탭 후 back 어포던스가 0인가** 하나로 충분하다.
 *
 * 개발 도구 — 배포 산출물 아님. 읽기/계측만(엔진·시드·퍼널 무접촉).
 *   node tools/retap-audit.mjs
 *
 * (2026-07-29 통합: 라우트 전역 per-button 스윕판 `reopen-audit.mjs` 를 이 파일로 흡수·삭제.
 *  이 도구가 상위집합이다 — 소프트잠금 **해금 전이**를 순회해 bond 분기 결함을 잡아냈고,
 *  per-button 스윕판은 해금 전이를 순회하지 않아 그 결함을 놓쳤다.)
 */
/**
 * ★원자료(재현성 비교 대상): stdout(수치 인용 대상)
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
/* ★`0323` §3 1 (나) — 「1d 오늘 결과 뷰」 재탭을 잰다. `#/today` 가 v2 오늘 면이면 **던진다**. */
import { expectShell } from './_today-shell-guard.mjs';
const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PORT = 5193;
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
  'lumi:people': JSON.stringify([
    { id: 'p1', nickname: '지훈', birth: '1995-08-15', relation: 'friend' },
    { id: 'p2', nickname: '서연', birth: '1994-03-02', relation: 'date' },
  ]),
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

const rows = [];
/** 감사 1행 — 표는 이 배열에서만 만든다(서술과 수치가 갈라지지 않게). */
function row(cta, target, exhaust, backAfterRetap, verdict, note) {
  rows.push({ cta, target, exhaust, backAfterRetap, verdict, note: note || '' });
}

/** 화면 내 복귀 어포던스 계수 — **2축**. data-act + 레거시 결과 크롬의 합집합.
 *   visible   = 가시 개수            (마우스로 도달 가능한가)
 *   focusable = 가시 ∧ 포커스 가능   (**키보드로 도달 가능한가**)
 * ★두 축을 각각 남기는 이유(2026-07-29): `<span data-act="back">` 은 가시 1 · 포커스가능 0 이라
 *   한 축만 재면 "back 1 · PASS" 가 키보드 사용자에게는 어포던스 0 인 화면을 통과시킨다.
 *   실제로 web/screens 의 back 17곳·share 4곳이 그 상태였다(전수 전환 완료). `total` 은
 *   레거시 호출부 호환으로 visible 을 가리킨다 — 새 판정은 두 축을 각각 본다. */
const AFFORDANCE = () => {
  const vis = (n) => n.offsetParent !== null;
  const canFocus = (n) => {
    if (n.disabled) return false;
    if (n.tabIndex >= 0) return true;
    if (n.tagName === 'A') return !!n.getAttribute('href');
    return ['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA'].includes(n.tagName);
  };
  const nodes = [...document.querySelectorAll('[data-act="back"], .result-view__back')].filter(vis);
  const dataAct = nodes.filter((n) => n.matches('[data-act="back"]')).length;
  const legacy = nodes.filter((n) => n.matches('.result-view__back')).length;
  const focusable = nodes.filter(canFocus).length;
  return { dataAct, legacy, visible: nodes.length, focusable, total: nodes.length };
};

async function newPage(browser) {
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await fixClock(ctx);
  await ctx.addInitScript((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, SEED);
  const page = await ctx.newPage();
  return { ctx, page };
}

const count = (page) => page.evaluate(AFFORDANCE);

/** 있으면 탭하고 true. 없으면 false(정직 — 없는 걸 눌렀다고 하지 않는다). */
async function tapIfAny(page, name, ms = 1200) {
  const loc = page.getByRole('button', { name });
  if (!(await loc.count())) return false;
  await loc.first().click({ timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(ms);
  return true;
}

/* ── A. 결과 4종 → 유료 리포트 CTA(6g 프리뷰 스왑) ─────────────────────── */
async function auditReportCta(browser, { situation, partnerBirth, revealName, ctaName, label }) {
  const { ctx, page } = await newPage(browser);
  await page.goto(`${BASE}/public/index.html#/couple?s=${situation}`, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(700);
  await page.fill('#app input[type=text]', partnerBirth).catch(() => {});
  await page.waitForTimeout(300);
  await tapIfAny(page, revealName, 1500);

  // ① 첫 탭 — 프리뷰 열림
  await tapIfAny(page, ctaName, 1400);
  const first = await count(page);

  // ② 재탭(프리뷰 미소진 상태) — 스왑은 isOpen 가드로 no-op 이어야 한다
  await tapIfAny(page, ctaName, 900);
  const reOpen = await count(page);

  // ③ 결제 → 프리뷰 소진(hidden) 후 같은 CTA 재탭
  const pay = page.locator('[data-act="pay"]');
  let paidOk = false;
  if (await pay.count()) {
    await pay.first().click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(2500);
    paidOk = await page.evaluate(() => /총평|대화 가이드/.test(document.body.innerText));
  }
  await tapIfAny(page, ctaName, 1000);
  const afterPaid = await count(page);

  row(
    `${label} — "${String(ctaName).replace(/[/\\]/g, '')}"`,
    '6g 프리뷰 호스트(previewHost)',
    `결제 성공 시 previewHost.hidden=true · box.dataset.paid='1'`,
    `열림중 ${reOpen.visible}/${reOpen.focusable} · 소진후 ${afterPaid.visible}/${afterPaid.focusable}`,
    afterPaid.visible >= 1 && reOpen.visible >= 1 && afterPaid.focusable >= 1 && reOpen.focusable >= 1 ? 'PASS' : 'FAIL',
    `첫탭 ${first.total}(dataAct ${first.dataAct}/legacy ${first.legacy}) · paid=${paidOk}`,
  );
  await ctx.close();
}

/* ── B. 소프트잠금(6c 반쪽 → 6d 해금) ─────────────────────────────────── */
async function auditSoftLock(browser, { situation, label }) {
  const { ctx, page } = await newPage(browser);
  const roomIds = [];
  page.on('response', async (r) => {
    const u = r.url();
    if (!u.includes('room.php') || !u.includes('action=create')) return;
    const j = await r.json().catch(() => null);
    if (j && j.roomId) roomIds.push(j.roomId);
  });

  await page.goto(`${BASE}/public/index.html#/couple?s=${situation}`, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(700);
  const started = await tapIfAny(page, /혼자 시작|나만 먼저|먼저 시작/, 1800);
  if (!started) {
    row(`${label} 소프트잠금 시작`, 'room-solo(6c)', '—', 'n/a', 'SKIP', '진입 CTA 미발견(시드 상태에서 도달 불가)');
    await ctx.close();
    return;
  }
  const solo = await count(page); // 반쪽 결과(6c) — 모듈이 back 소유

  // 상대 합류를 서버에 직접 주입 → 폴러가 감지해 softRevealFull 로 자동 해금
  const roomId = roomIds[0];
  if (roomId) {
    await page.evaluate(async ([base, id]) => {
      await fetch(`${base}/api/room.php?action=join`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ roomId: id, birth: '1994-03-02', nickname: '서연' }),
      });
    }, [BASE, roomId]);
  }
  await page.waitForTimeout(6000); // 폴링 간격 대기
  const unlocked = await count(page);
  const unlockedBody = await page.evaluate(() => /해금|열렸|케미|우정/.test(document.body.innerText));

  row(
    `${label} 소프트잠금 — 상대 합류 자동 해금`,
    'room-solo(6c) → softRevealFull 이 resultSlot.replaceChildren',
    '해금 시 6c 모듈(back 소유)이 통째로 교체됨',
    `해금후 ${unlocked.visible}/${unlocked.focusable}`,
    unlocked.visible >= 1 && unlocked.focusable >= 1 ? 'PASS' : 'FAIL',
    `반쪽 ${solo.total}(dataAct ${solo.dataAct}/legacy ${solo.legacy}) → 해금 dataAct ${unlocked.dataAct}/legacy ${unlocked.legacy} · roomId=${roomId ? 'ok' : 'none'} · 본문=${unlockedBody}`,
  );
  await ctx.close();
}

/* ── C. 단독 라우트(재탭해도 형제를 숨기지 않는 경로의 어포던스 하한) ──── */
async function auditRoute(browser, { hash, doc, label, target }) {
  const { ctx, page } = await newPage(browser);
  // doc 이 있으면 별도 문서(join.html 등) — 해시 라우트가 아니다.
  const url = doc ? `${BASE}/public/${doc}` : `${BASE}/public/index.html${hash}`;
  await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(1200);
  if (!doc && hash.startsWith('#/today')) await expectShell(page, 'v1', `retap-audit ${label}`);
  const first = await count(page);
  // 화면의 첫 액션을 두 번 눌러 형제 숨김이 일어나는지 본다(파괴 버튼 제외).
  const tapped = await tapIfAny(page, /보기|열기|확인|시작|복사|저장|공유|더 보기/, 1000);
  const after1 = await count(page);
  if (tapped) await tapIfAny(page, /보기|열기|확인|시작|복사|저장|공유|더 보기/, 1000);
  const after2 = await count(page);
  const actionable = await page.evaluate(
    () => [...document.querySelectorAll('button,a,[data-act],input')].filter((n) => n.offsetParent !== null).length,
  );
  row(
    `${label} (${doc || hash})`,
    target,
    '형제 숨김 경로 없음(단독 라우트)',
    `초기 ${first.visible}/${first.focusable} · 1탭 ${after1.visible}/${after1.focusable} · 재탭 ${after2.visible}/${after2.focusable}`,
    // ★판정 누수 수정(2026-07-29 뮤테이션 대조에서 발견): `|| actionable > 0` 를 무조건 OR 로 두면
    //   back 이 **가시 1 · 키보드 0** 인 화면(전환 전 span back)이 PASS 로 새어나간다.
    //   → back 이 보이는데 포커스 불가면 그건 FAIL 이다. actionable 폴백은 **back 자체가 0**일 때만
    //     복구 CTA(홈으로 등)로 막다른 길이 아님을 인정하는 용도로 남긴다.
    after2.visible >= 1
      ? (after2.focusable >= 1 ? 'PASS' : 'FAIL')
      : (actionable > 0 ? 'PASS' : 'FAIL'),
    `탭대상 ${tapped ? '있음' : '없음'} · actionable ${actionable}`,
  );
  await ctx.close();
}

const dev = await startDev();
const browser = await chromium.launch();
try {
  await auditReportCta(browser, {
    situation: 'date', partnerBirth: '1994.03.02', label: '3c 소개팅 결과',
    revealName: /함께 케미 보기|설렘 시그널 보기/, ctaName: /자세한 리포트 보기/,
  });
  await auditReportCta(browser, {
    situation: 'bond', partnerBirth: '1995.08.15', label: '3a 친목 결과',
    revealName: /함께 케미 보기|우정 케미 보기/, ctaName: /관계 리포트 보기/,
  });
  await auditSoftLock(browser, { situation: 'bond', label: '3a 친목' });
  await auditSoftLock(browser, { situation: 'date', label: '3c 소개팅' });
  await auditRoute(browser, { hash: '#/today', label: '1d 오늘의 나', target: '오늘 결과 뷰' });
  await auditRoute(browser, { hash: '#/today?s=work', label: '3b 회사', target: '회사 결과 뷰' });
  await auditRoute(browser, { hash: '#/report', label: 'report-archive 6h', target: '구매 리포트 아카이브' });
  await auditRoute(browser, { hash: '#/history', label: 'history 지난 모임', target: '히스토리' });
  await auditRoute(browser, { doc: 'join.html', label: 'join 무설치 합류', target: '합류 폼(별도 문서)' });
} finally {
  await browser.close();
  dev.kill();
}

const w = (s, n) => String(s).padEnd(n);
console.log('\n| CTA | 대상 노드 | 소진 조건 | back 어포던스 가시/**키보드** | 판정 |');
console.log('|---|---|---|---|---|');
for (const r of rows) console.log(`| ${r.cta} | ${r.target} | ${r.exhaust} | ${r.backAfterRetap} | **${r.verdict}** |`);
console.log('\n근거 상세');
for (const r of rows) console.log(`  ${w(r.verdict, 5)} ${r.cta} — ${r.note}`);
const fail = rows.filter((r) => r.verdict === 'FAIL');
console.log(`\n${rows.length - fail.length - rows.filter((r) => r.verdict === 'SKIP').length} PASS · ${fail.length} FAIL · ${rows.filter((r) => r.verdict === 'SKIP').length} SKIP`);
process.exit(fail.length ? 1 : 0);
