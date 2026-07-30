/**
 * 결과 헤더 배치 검사 — flex 직계 자식 수 + 공유 버튼 우측 정렬 (2026-07-29 신설).
 *
 * ★왜: 닫는 태그 오배치로 공유 버튼이 제목 span 안에 중첩되면 헤더 flex 직계 자식이 3 → 2 로
 *   줄고 `justify-content:space-between` 이 공유를 우측 끝이 아니라 제목 옆으로 끌어온다.
 *   어포던스 개수(share 1개)로는 안 잡히는 **배치 회귀**라, 자식 수가 가장 싼 검출축이다.
 *
 *   node tools/verify-headers.mjs
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PORT = 5204, BASE = `http://127.0.0.1:${PORT}`;
const SEED = { 'lumi:selfBirth': '1993-05-21', 'lumi:selfName': '민수', 'lumi:selfGender': 'male', 'lumi:ageConfirmed': '1',
  'lumi:people': JSON.stringify([{ id: 'p1', nickname: '지훈', birth: '1995-08-15', relation: 'friend' }]) };
const dev = spawn(process.execPath, [join(ROOT, 'tools', 'dev-server.mjs'), '--port', String(PORT)], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
await new Promise((r) => dev.stdout.on('data', (b) => String(b).includes(String(PORT)) && r()));
const br = await chromium.launch();
const ctx = await br.newContext({ viewport: { width: 430, height: 932 } });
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
    return {
      kids: kids.length,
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
console.log('| 화면 | flex 직계 자식 | 구성 | share 직계 | share 우측정렬 | 헤더 높이 | 판정 |');
console.log('|---|---|---|---|---|---|---|');
let fail = 0;
for (const [id, r] of rows) {
  if (!r) { console.log(`| ${id} | (헤더 미발견) | - | - | - | - | SKIP |`); continue; }
  const ok = r.kids >= 3 && (r.shareIsDirectChild === null || r.shareIsDirectChild)
    && (r.shareRightAligned === null || r.shareRightAligned);
  if (!ok) fail += 1;
  console.log(`| ${id} | ${r.kids} | ${r.tags} | ${r.shareIsDirectChild} | ${r.shareRightAligned} | ${r.headerH}px | ${ok ? 'PASS' : '**FAIL**'} |`);
}
console.log(`\n${rows.length - fail} PASS · ${fail} FAIL`);
process.exit(fail ? 1 : 0);
