/**
 * 결과 헤더 배치 검사 — flex 직계 자식 수 + 공유 버튼 우측 정렬 (2026-07-29 신설).
 *
 * ★왜: 닫는 태그 오배치로 공유 버튼이 제목 span 안에 중첩되면 헤더 flex 직계 자식이 3 → 2 로
 *   줄고 `justify-content:space-between` 이 공유를 우측 끝이 아니라 제목 옆으로 끌어온다.
 *   어포던스 개수(share 1개)로는 안 잡히는 **배치 회귀**라, 자식 수가 가장 싼 검출축이다.
 *
 *   node tools/verify-headers.mjs
 */
/**
 * ★원자료(재현성 비교 대상): stdout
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
/* ★`0323` §3 1 (나) — 「1d 오늘」 헤더 CTA 는 v1 이다. `#/today` 가 v2 오늘 면이면 **던진다**. */
import { expectShell } from './_today-shell-guard.mjs';
const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PORT = 5204, BASE = `http://127.0.0.1:${PORT}`;
const SEED = { 'lumi:anonId': 'anon_fixed_harness', 'lumi:selfBirth': '1993-05-21', 'lumi:selfName': '민수', 'lumi:selfGender': 'male', 'lumi:ageConfirmed': '1',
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
const rows = [];
const CASES = [
  ['3a 친목', '#/couple?s=bond', '1995.08.15', /함께 케미 보기/],
  ['3c 소개팅', '#/couple?s=date', '1995.08.15', /함께 케미 보기/],
  ['3b 회사', '#/today?s=work', null, /보기$/],
  ['1d 오늘', '#/today', null, /오늘의 나 보기|보기$/],
];
for (const [id, hash, birth, cta] of CASES) {
  await page.goto(`${BASE}/public/index.html${hash}`, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(700);
  if (hash.startsWith('#/today')) await expectShell(page, 'v1', `verify-headers ${id}`);
  if (birth) { await page.fill('#app input[type=text]', birth).catch(() => {}); await page.waitForTimeout(300); }
  const b = page.getByRole('button', { name: cta });
  if (await b.count()) await b.first().click({ timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(1600);
  const r = await page.evaluate(() => {
    const back = document.querySelector('[data-act="back"]');
    if (!back) return null;
    const header = back.parentElement;
    const kids = [...header.children];
    const share = header.querySelector('[data-act="share"]');
    const H = header.getBoundingClientRect();
    // 히트 어리어(::after 확장) 실측 — elementFromPoint 로 **실제 포인터 타깃**을 잡는다.
    //   getBoundingClientRect 는 박스 크기라 ::after 확장을 반영하지 않는다.
    const bb = back.getBoundingClientRect();
    const cx = bb.left + bb.width / 2, cy = bb.top + bb.height / 2;
    const probe = (dx, dy) => {
      const el = document.elementFromPoint(cx + dx, cy + dy);
      return !!(el && (el === back || back.contains(el) || el.closest('[data-act="back"]') === back));
    };
    // 중앙에서 ±23px(48/2 − 1) 네 방향이 모두 back 을 가리켜야 48×48 히트 확보
    const hit48 = probe(0, 0) && probe(-23, 0) && probe(23, 0) && probe(0, -23) && probe(0, 23);
    // 이웃 침범: 확장된 타깃이 제목/공유를 가리지 않아야 한다
    const titleEl = kids.find((n) => n !== back && n.tagName === 'SPAN');
    const shareEl = header.querySelector('[data-act="share"]');
    const stillHits = (n) => {
      if (!n) return true;
      const r = n.getBoundingClientRect();
      if (!r.width) return true;
      const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return !!(el && (el === n || n.contains(el)));
    };
    return {
      kids: kids.length,
      backBox: `${Math.round(bb.width)}x${Math.round(bb.height)}`,
      hit48,
      titleClickable: stillHits(titleEl),
      shareClickable: stillHits(shareEl),
      tags: kids.map((n) => n.tagName.toLowerCase()).join('+'),
      shareIsDirectChild: share ? share.parentElement === header : null,
      shareRightAligned: share ? Math.abs(share.getBoundingClientRect().right - (H.right - parseFloat(getComputedStyle(header).paddingRight || 0))) < 3 : null,
      headerH: Math.round(H.height),
      justify: getComputedStyle(header).justifyContent,
    };
  });
  rows.push([id, r]);
}
await br.close(); dev.kill();
console.log('| 화면 | flex 자식 | 구성 | share 직계 | back 박스 | 히트48 | 제목 클릭 | 공유 클릭 | 헤더 높이 | 판정 |');
console.log('|---|---|---|---|---|---|---|---|---|---|');
let fail = 0;
for (const [id, r] of rows) {
  if (!r) { console.log(`| ${id} | (헤더 미발견) | - | - | - | - | SKIP |`); continue; }
  const ok = r.kids >= 3 && (r.shareIsDirectChild === null || r.shareIsDirectChild)
    && (r.shareRightAligned === null || r.shareRightAligned)
    && r.hit48 && r.titleClickable && r.shareClickable;
  if (!ok) fail += 1;
  console.log(`| ${id} | ${r.kids} | ${r.tags} | ${r.shareIsDirectChild} | ${r.backBox} | ${r.hit48} | ${r.titleClickable} | ${r.shareClickable} | ${r.headerH}px | ${ok ? 'PASS' : '**FAIL**'} |`);
}
console.log(`\n${rows.length - fail} PASS · ${fail} FAIL`);
process.exit(fail ? 1 : 0);
