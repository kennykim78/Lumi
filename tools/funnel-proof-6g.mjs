/**
 * 6g 퍼널 경계 실측 증명 (R3 3단계 완료 조건 1).
 *
 * 주장: "자세한 리포트 보기" 탭은 **결제 시퀀스를 발화하지 않는다.**
 *   프리뷰(가격·목차·기기 고지)만 열리고, 결제는 사용자가 [리포트 열기] 를 따로 눌러야 시작된다.
 *
 * 측정: report.php 로 나가는 네트워크 호출을 단계별로 계수한다.
 *   create / callback / get 이 CTA 탭 단계에서 0 이어야 PASS(price 조회는 결과 렌더 시 1회 — 결제 아님).
 *   bond(친목)·date(소개팅) 두 분기를 같은 절차로 돌려 **대칭**임을 함께 증명한다.
 *
 * 개발 도구 — 배포 산출물 아님. 읽기/계측만.
 *   node tools/funnel-proof-6g.mjs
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
const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PORT = 5191;
const BASE = `http://127.0.0.1:${PORT}`;
const SEED = {
  // ★ anonId 고정 필수 — getSelfPerson() 이 이걸 person id 로 쓰고 궁합 시드는 정렬 페어 id 라,
  //   안 고정하면 실행마다 점수·밴드색이 달라진다(재현 실패의 실제 원인 · 2026-08-04).
  'lumi:anonId': 'anon_fixed_harness',
  'lumi:selfBirth': '1993-05-21',
  'lumi:selfName': '민수',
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

const results = [];
function check(label, ok, detail) {
  results.push({ label, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`);
}

async function run(browser, { situation, partnerBirth, revealName, ctaName }) {
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await fixClock(ctx);
  await ctx.addInitScript((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, SEED);
  const page = await ctx.newPage();
  const pay = { create: 0, callback: 0, get: 0, price: 0 };
  page.on('request', (r) => {
    const u = r.url();
    if (!u.includes('report.php')) return;
    if (u.includes('action=create')) pay.create += 1;
    else if (u.includes('action=callback')) pay.callback += 1;
    else if (u.includes('action=get')) pay.get += 1;
    else if (u.includes('action=price')) pay.price += 1;
  });

  await page.goto(`${BASE}/public/index.html#/couple?s=${situation}`, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(700);
  await page.fill('#app input[type=text]', partnerBirth).catch(() => {});
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: revealName }).first().click({ timeout: 5000 });
  await page.waitForTimeout(1500);

  const beforeCta = { ...pay };
  await page.getByRole('button', { name: ctaName }).first().click({ timeout: 5000 });
  await page.waitForTimeout(1500);

  const state = await page.evaluate(() => {
    const txt = document.body.innerText;
    return {
      목차: /리포트에 담기는 내용/.test(txt),
      가격: /₩[\d,]+/.test(txt),
      기기고지: /기기를 바꾸면/.test(txt),
      본문: /총평|대화 가이드|점수의 근거|이런 말을 건네보세요/.test(txt),
      결제버튼: !!document.querySelector('[data-act="pay"]'),
      // 뷰 스왑: 결과 모듈이 숨겨지고 프리뷰만 보이는가 → 화면 back 어포던스가 정확히 1개
      //   (h1 은 모듈마다 유무가 달라 신호로 못 쓴다 — friend.js 는 h1 이 없다)
      보이는back: [...document.querySelectorAll('[data-act="back"]')].filter((n) => n.offsetParent !== null).length,
    };
  });

  const fired = pay.create - beforeCta.create + (pay.callback - beforeCta.callback) + (pay.get - beforeCta.get);
  check(`[${situation}] CTA 탭 → 결제 호출 0`, fired === 0,
    `create+${pay.create - beforeCta.create} callback+${pay.callback - beforeCta.callback} get+${pay.get - beforeCta.get}`);
  check(`[${situation}] CTA 탭 → 가격·목차·기기 고지 노출`, state.목차 && state.가격 && state.기기고지, JSON.stringify(state));
  check(`[${situation}] CTA 탭 → 본문 누출 0`, state.본문 === false);
  check(`[${situation}] 뷰 스왑 — 화면 back 1개(헤더 중복 0)`, state.보이는back === 1, `back=${state.보이는back}`);

  // 사용자가 결제 버튼을 별도로 눌러야 발화
  await page.locator('[data-act="pay"]').first().click({ timeout: 5000 });
  await page.waitForTimeout(2500);
  check(`[${situation}] 결제 버튼 탭 → 결제 시퀀스 발화`, pay.create >= 1 && pay.get >= 1,
    `create=${pay.create} callback=${pay.callback} get=${pay.get}`);
  const paid = await page.evaluate(() => /총평|대화 가이드/.test(document.body.innerText));
  check(`[${situation}] 결제 후 본문 렌더`, paid);

  // 회귀 가드(qa-verifier C2): 결제 후 같은 CTA 를 다시 눌러도 화면 안 복귀 수단이 남아야 한다.
  //   프리뷰는 이미 소진(hidden)됐으므로 여기서 형제를 숨기면 back 이 0이 되어 결과 뷰를 잃는다.
  const reCta = page.getByRole('button', { name: ctaName });
  if (await reCta.count()) await reCta.first().click({ timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(900);
  const after = await page.evaluate(() => ({
    보이는back: [...document.querySelectorAll('[data-act="back"]')].filter((n) => n.offsetParent !== null).length,
    본문유지: /총평|대화 가이드/.test(document.body.innerText),
  }));
  check(`[${situation}] 결제 후 CTA 재탭 → 결과 크롬 유지(막다른 길 0)`,
    after.보이는back >= 1 && after.본문유지, JSON.stringify(after));

  await ctx.close();
}

const dev = await startDev();
const browser = await chromium.launch();
try {
  await run(browser, { situation: 'date', partnerBirth: '1994.03.02', revealName: /함께 케미 보기|설렘 시그널 보기/, ctaName: /자세한 리포트 보기/ });
  await run(browser, { situation: 'bond', partnerBirth: '1995.08.15', revealName: /함께 케미 보기|우정 케미 보기/, ctaName: /관계 리포트 보기/ });
} finally {
  await browser.close();
  dev.kill();
}
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length} PASS · ${failed.length} FAIL`);
process.exit(failed.length ? 1 : 0);
