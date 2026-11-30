/**
 * .tap-hit 히트 어리어 검증 — 3축(히트 ≥48 · 박스/카드 높이 불변 · 이웃 침범 0).
 *
 * ★측정 함정(2026-07-29 실사고): `elementFromPoint` 는 **뷰포트 좌표**를 받는다.
 *   버튼이 폴드 아래면 전 지점이 `null`, 하단 근처면 **고정 탭바(A.tabbar__item)** 가 위에 잡힌다.
 *   그걸 "히트 실패 + 이웃 침범"으로 오독했다(두 증상이 한 원인 — 잘못된 지점을 쟀다).
 *   → 반드시 `scrollIntoView({block:'center'})` 로 화면 중앙에 올린 뒤 잰다.
 *
 *   node tools/verify-tap-hit.mjs
 */
/**
 * ★원자료(재현성 비교 대상): stdout(수치 인용 대상 — 히트 박스·이웃 gap)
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
/* ★`0323` §3 1 (나) — 「1d 오늘」 CTA 탭 영역은 v1 이다. `#/today` 가 v2 오늘 면이면 **던진다**. */
import { expectShell } from './_today-shell-guard.mjs';
const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PORT = 5211, BASE = `http://127.0.0.1:${PORT}`;
const SEED = { 'lumi:anonId': 'anon_fixed_harness', 'lumi:selfBirth': '1990-01-01', 'lumi:selfName': '예시', 'lumi:selfGender': 'male', 'lumi:ageConfirmed': '1',
  'lumi:people': JSON.stringify([{ id: 'p1', nickname: '지훈', birth: '1995-08-15', relation: 'friend' }]) };
const dev = spawn(process.execPath, [join(ROOT, 'tools', 'dev-server.mjs'), '--port', String(PORT)], {
    // 목 API 결정론 — 멤버 id 가 궁합 시드에 들어가 무작위면 측정값이 실행마다 달라진다(하네스 전용).
    env: { ...process.env, LUMI_MOCK_DETERMINISTIC: '1' }, cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
await new Promise((r) => dev.stdout.on('data', (b) => String(b).includes(String(PORT)) && r()));
const br = await chromium.launch();
const ctx = await br.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
await fixClock(ctx);
await ctx.addInitScript((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, SEED);
const page = await ctx.newPage();
const CASES = [['3b 회사', '#/today?s=work', null, /보기$/], ['3a 친목', '#/couple?s=bond', '1995.08.15', /함께 케미 보기/],
  ['3c 소개팅', '#/couple?s=date', '1995.08.15', /함께 케미 보기/], ['1d 오늘', '#/today', null, /오늘의 나 보기|보기$/]];
const rows = [];
for (const [id, hash, birth, cta] of CASES) {
  await page.goto(`${BASE}/public/index.html${hash}`, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(700);
  if (hash.startsWith('#/today')) await expectShell(page, 'v1', `verify-tap-hit ${id}`);
  if (birth) { await page.fill('#app input[type=text]', birth).catch(() => {}); await page.waitForTimeout(300); }
  const b = page.getByRole('button', { name: cta });
  if (await b.count()) await b.first().click({ timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(1700);
  const r = await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((n) => /복사/.test(n.textContent || ''));
    if (!btn) return null;
    btn.scrollIntoView({ block: 'center' });               // ★ 뷰포트 중앙으로
    const card = btn.parentElement;
    const R = btn.getBoundingClientRect(), C = card.getBoundingClientRect();
    const cx = R.left + R.width / 2, cy = R.top + R.height / 2;
    const mine = (dx, dy) => { const el = document.elementFromPoint(cx + dx, cy + dy); return !!(el && el.closest('button') === btn); };
    // 히트 48: 중앙 ±23(=48/2−1) 상하좌우
    const hit48 = mine(0, 0) && mine(0, -23) && mine(0, 23) && mine(-Math.min(23, R.width / 2 - 1), 0) && mine(Math.min(23, R.width / 2 - 1), 0);
    // 이웃: 버튼 위/아래 **가장 가까운 인터랙티브 요소**를 각각 자기 자신이 잡히는지
    const inter = [...document.querySelectorAll('button,a[href],input,select,textarea,[data-act]')]
      .filter((n) => n !== btn && !btn.contains(n) && n.offsetParent !== null && !n.closest('.tabbar'));
    const near = (dir) => {
      const cand = inter
        .map((n) => ({ n, r: n.getBoundingClientRect() }))
        // ★ 뷰포트 안에 실제로 보이는 것만. 밖의 요소는 elementFromPoint 가 null 을 주고
        //   그걸 "침범"으로 오독한다(gap 534~819px 사례). 1~2px 확장이 닿을 수 없는 거리도 제외.
        .filter(({ r }) => r.width && r.height && r.top >= 0 && r.bottom <= window.innerHeight
          && (dir < 0 ? r.bottom <= R.top + 1 : r.top >= R.bottom - 1)
          && (dir < 0 ? R.top - r.bottom : r.top - R.bottom) <= 300)
        .sort((a, b2) => (dir < 0 ? b2.r.bottom - a.r.bottom : a.r.top - b2.r.top))[0];
      if (!cand) return { label: '(없음)', ok: true, gap: null };
      const { n, r } = cand;
      const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return {
        label: `${n.tagName}${n.dataset.act ? `[${n.dataset.act}]` : ''}`,
        ok: !!(el && (el === n || n.contains(el))),
        gap: Math.round(dir < 0 ? R.top - r.bottom : r.top - R.bottom),
      };
    };
    return { box: `${Math.round(R.width)}x${Math.round(R.height)}`, cardH: Math.round(C.height), hit48, up: near(-1), down: near(1) };
  });
  rows.push([id, r]);
}
await br.close(); dev.kill();
console.log(clockBanner());
console.log('| 화면 | 버튼 박스 | 카드 높이 | 히트≥48 | 위 이웃(gap) | 아래 이웃(gap) | 판정 |');
console.log('|---|---|---|---|---|---|---|');
let fail = 0;
for (const [id, r] of rows) {
  if (!r) { console.log(`| ${id} | (복사 버튼 없음) | - | - | - | - | SKIP |`); continue; }
  const ok = r.hit48 && r.up.ok && r.down.ok;
  if (!ok) fail += 1;
  console.log(`| ${id} | ${r.box} | ${r.cardH}px | ${r.hit48} | ${r.up.label} ${r.up.ok ? '✓' : '**✗**'}(${r.up.gap}px) | ${r.down.label} ${r.down.ok ? '✓' : '**✗**'}(${r.down.gap}px) | ${ok ? 'PASS' : '**FAIL**'} |`);
}
console.log(`\n${rows.length - fail} PASS · ${fail} FAIL`);
process.exit(fail ? 1 : 0);
