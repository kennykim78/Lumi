/**
 * 6h 폴리시 2건 검증 (2026-07-29).
 *
 * ② [복사] 인라인 — `.report-tldr__callout` 스코프 안에서만 행 레이아웃.
 *    · 같은 행에 있는가(버튼 top 이 문구 박스 안) · 우측인가 · 최소 48pt 유지 · 멘트 3줄에서도 안 찌그러지는가
 *    · **전역 회귀 0**: 1d·3a·3c 카테고리 행동 카드는 컴프대로 "문구 아래 좌측" 유지
 * ③ 아카이브 전면 펼침 — #/report 는 5그룹 open, 최초 열람(구매 직후 인라인)은 3그룹 접힘 유지
 *    (GA4 section_expand 토글 지표 보존 · 분석사전 #17)
 *
 * 개발 도구 — 배포 산출물 아님. 읽기/계측만.
 *   node tools/verify-6h-policy.mjs
 */
/**
 * ★원자료(재현성 비교 대상): stdout + 캡처 PNG(아래 PNG 규칙)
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
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

import { fixedContextOptions, fixClock, clockBanner, FIXED_DATE } from './harness-clock.mjs';
const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PORT = 5198;
const BASE = `http://127.0.0.1:${PORT}`;
const OUT = join(ROOT, '_workspace', 'step2-6gh');
const SEED = {
  // ★ anonId 고정 필수 — getSelfPerson() 이 이걸 person id 로 쓰고 궁합 시드는 정렬 페어 id 라,
  //   안 고정하면 실행마다 점수·밴드색이 달라진다(재현 실패의 실제 원인 · 2026-08-04).
  'lumi:anonId': 'anon_fixed_harness',
  'lumi:selfBirth': '1990-01-01',
  'lumi:selfName': '예시',
  'lumi:selfGender': 'male',
  'lumi:selfBirthHour': '9',
  'lumi:ageConfirmed': '1',
  'lumi:people': JSON.stringify([{ id: 'p2', nickname: '서연', birth: '1994-03-02', relation: 'date' }]),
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

const out = [];
const check = (label, ok, detail) => {
  out.push(ok);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`);
};

/** 콜아웃 안 [복사] 배치 측정: 같은 행인가 · 우측인가 · 크기 유지되는가. */
const measureCallout = (page) => page.evaluate(() => {
  const c = document.querySelector('.report-tldr__callout .action-ment-card');
  if (!c) return null;
  const line = c.querySelector('.action-ment-card__line');
  const btn = c.querySelector('.action-ment-card__copy');
  if (!line || !btn) return null;
  const L = line.getBoundingClientRect(); const B = btn.getBoundingClientRect();
  return {
    sameRow: B.top < L.bottom && B.bottom > L.top, // 수직 구간이 겹치면 같은 행
    btnRightOfLine: B.left >= L.right - 1,
    btnW: Math.round(B.width), btnH: Math.round(B.height),
    lineH: Math.round(L.height), lineLines: Math.round(L.height / parseFloat(getComputedStyle(line).lineHeight || 24)),
    flexDir: getComputedStyle(c).flexDirection,
  };
});

async function reachPaid(page) {
  await page.goto(`${BASE}/public/index.html#/couple?s=date`, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(700);
  await page.fill('#app input[type=text]', '1994.03.02').catch(() => {});
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: /함께 케미 보기/ }).first().click({ timeout: 5000 });
  await page.waitForTimeout(1400);
  await page.getByRole('button', { name: /자세한 리포트 보기/ }).first().click({ timeout: 5000 });
  await page.waitForTimeout(800);
  await page.locator('[data-act="pay"]').first().click({ timeout: 5000 });
  await page.waitForTimeout(2600);
}

await mkdir(OUT, { recursive: true });
const dev = await startDev();
const browser = await chromium.launch();
try {
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 }));
  await fixClock(ctx);
  await ctx.addInitScript((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, SEED);
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(String(e)));

  await reachPaid(page);

  // ── ③ 최초 열람(구매 직후 인라인) = 3그룹 접힘 유지
  const firstRead = await page.evaluate(() => {
    const ds = [...document.querySelectorAll('.report-view details')];
    return { total: ds.length, open: ds.filter((d) => d.open).length };
  });
  check('③ 최초 열람 — 5그룹 중 2그룹만 펼침(section_expand 지표 보존)',
    firstRead.total === 5 && firstRead.open === 2, JSON.stringify(firstRead));

  // ── ② 멘트 1줄 상태 측정 + 캡처
  const m1 = await measureCallout(page);
  check('② 1줄 — [복사]가 문구와 같은 행·우측', !!m1 && m1.sameRow && m1.btnRightOfLine, JSON.stringify(m1));
  check('② 1줄 — 버튼 최소 48pt 유지', !!m1 && m1.btnW >= 48 && m1.btnH >= 48, m1 ? `${m1.btnW}×${m1.btnH}` : 'n/a');
  await page.locator('.report-tldr__callout').first().screenshot({ path: join(OUT, 'policy-copy-1line.png') }).catch(() => {});

  // ── ② 멘트 3줄로 늘려도 버튼이 짜부라지지 않는가(표시 계층 스트레스 · DOM 텍스트만 교체)
  await page.evaluate(() => {
    const line = document.querySelector('.report-tldr__callout .action-ment-card__line');
    if (line) line.textContent = '오늘은 서로의 속도를 존중하면서, 먼저 짧은 안부를 건네고 답이 올 때까지 조급해하지 않는 편이 좋아요';
  });
  await page.waitForTimeout(300);
  const m3 = await measureCallout(page);
  check('② 3줄 — 같은 행 유지 · 버튼 48pt 이상(flex:none)',
    !!m3 && m3.sameRow && m3.btnW >= 48 && m3.btnH >= 48 && m3.btnW === m1.btnW,
    m3 ? `lineH ${m3.lineH}(≈${m3.lineLines}줄) · btn ${m3.btnW}×${m3.btnH}` : 'n/a');
  await page.locator('.report-tldr__callout').first().screenshot({ path: join(OUT, 'policy-copy-3line.png') }).catch(() => {});

  // ── ③ 아카이브 = 5그룹 전부 펼침
  await page.goto(`${BASE}/public/index.html#/report`, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(1600);
  const archive = await page.evaluate(() => {
    const ds = [...document.querySelectorAll('.report-view details')];
    return { total: ds.length, open: ds.filter((d) => d.open).length, docH: Math.round(document.body.scrollHeight) };
  });
  check('③ 아카이브 — 5그룹 전부 펼침(컴프 6h "15섹션 펼침")',
    archive.total === 5 && archive.open === 5, JSON.stringify(archive));
  await page.screenshot({ path: join(OUT, 'impl-6h.png'), fullPage: true });

  // ── ② 전역 회귀 0 — **CSS 계약**을 직접 검사한다.
  //   ★ 화면을 순회해 대조군을 찾는 방식을 버린 이유(실측): `.action-ment-card` 의 live 소비자는
  //     `ReportView`(6h/1e 콜아웃)와 `bondFriendshipSections`(bond 소프트잠금 해금) **둘뿐**이다.
  //     1d·3a·3b·3c 는 R3 컴프 재구축 때 바운드 모듈(today/friend/work/dating.js)이 자체 마크업으로
  //     복사 버튼을 소유하게 되어 이 클래스를 쓰지 않는다(`#/today`·`#/couple?s=bond` 실측 0개).
  //     그러니 "화면이 안 깨졌나"가 아니라 "전역 규칙이 그대로인가"를 재는 게 정확하다.
  const globalCard = await page.evaluate(() => {
    const host = document.createElement('div');
    host.innerHTML = '<article class="card action-ment-card">'
      + '<p class="action-ment-card__line">문구</p>'
      + '<button class="btn btn--ghost action-ment-card__copy tap">복사</button></article>';
    document.body.appendChild(host); // 콜아웃 밖 = 전역 규칙만 적용되는 자리
    const c = host.querySelector('.action-ment-card');
    const line = c.querySelector('.action-ment-card__line');
    const btn = c.querySelector('.action-ment-card__copy');
    const L = line.getBoundingClientRect(); const B = btn.getBoundingClientRect();
    const res = { flexDir: getComputedStyle(c).flexDirection, below: B.top >= L.bottom - 1, alignSelf: getComputedStyle(btn).alignSelf };
    host.remove();
    return res;
  });
  check('② 전역 회귀 0 — 콜아웃 밖 .action-ment-card 는 컴프대로 세로·아래 좌측',
    globalCard.flexDir === 'column' && globalCard.below && globalCard.alignSelf === 'flex-start',
    JSON.stringify(globalCard));

  console.log(errs.length ? `pageerror: ${errs.join(' | ')}` : 'pageerror: 0');
  check('pageerror 0', errs.length === 0);
  await ctx.close();
} finally {
  await browser.close();
  dev.kill();
}
const fail = out.filter((x) => !x).length;
console.log(`\n${out.length - fail} PASS · ${fail} FAIL`);
process.exit(fail ? 1 : 0);
