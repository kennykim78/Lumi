/**
 * 3b 행 콜아웃 worst-case 실측 — **결정론 픽에 맡기지 않고 전 셀을 강제 주입**한다.
 *
 * ★왜(2026-07-29 교훈): 생일 4종 샘플은 최장 셀(16자)도 톤 이탈 2셀도 모두 놓쳤다.
 *   "샘플이 통과하는 것과 풀이 통과하는 것은 다르다" — vi 미확인과 같은 뿌리다.
 *   그래서 팩의 8셀을 하나씩 DOM 에 직접 밀어넣어 **전 셀**의 줄 수·카드 높이를 잰다.
 *
 *   node tools/verify-3b-worstcase.mjs
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PORT = 5218, BASE = `http://127.0.0.1:${PORT}`;
const SEED = { 'lumi:anonId': 'anon_fixed_harness', 'lumi:selfBirth': '1993-05-21', 'lumi:selfName': '민수', 'lumi:selfGender': 'male', 'lumi:ageConfirmed': '1' };
const pack = JSON.parse(readFileSync(join(ROOT, 'content', 'ko', 'scenario.json'), 'utf8'));
const cells = pack.work.ment.map((c) => c.copy);
const dev = spawn(process.execPath, [join(ROOT, 'tools', 'dev-server.mjs'), '--port', String(PORT)], {
    // 목 API 결정론 — 멤버 id 가 궁합 시드에 들어가 무작위면 측정값이 실행마다 달라진다(하네스 전용).
    env: { ...process.env, LUMI_MOCK_DETERMINISTIC: '1' }, cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
await new Promise((r) => dev.stdout.on('data', (b) => String(b).includes(String(PORT)) && r()));
const br = await chromium.launch();
const ctx = await br.newContext({ viewport: { width: 430, height: 932 } });
await ctx.addInitScript((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, SEED);
const page = await ctx.newPage();
await page.goto(`${BASE}/public/index.html#/today?s=work`, { waitUntil: 'networkidle', timeout: 30000 });
await page.waitForTimeout(700);
const cta = page.getByRole('button', { name: /보기$/ });
if (await cta.count()) await cta.first().click({ timeout: 5000 }).catch(() => {});
await page.waitForTimeout(1700);
console.log('| # | 셀 | 자수 | 줄 | 카드 높이 | 버튼 | 판정 |');
console.log('|---|---|---|---|---|---|---|');
let fail = 0;
for (const [i, text] of cells.entries()) {
  const r = await page.evaluate((t) => {
    const btn = document.querySelector('[data-act="copy"]');
    if (!btn) return null;
    const card = btn.parentElement, wrap = card.querySelector('div'), val = wrap.children[1];
    val.textContent = t;                                   // ★ 강제 주입
    const lh = parseFloat(getComputedStyle(val).lineHeight) || 24;
    const V = val.getBoundingClientRect(), C = card.getBoundingClientRect(), B = btn.getBoundingClientRect();
    return { lines: Math.round(V.height / lh), cardH: Math.round(C.height),
      btn: `${Math.round(B.width)}x${Math.round(B.height)}`,
      sameRow: B.top < V.bottom && B.bottom > V.top };
  }, text);
  if (!r) { console.log(`| ${i + 1} | (카드 없음) | - | - | - | - | SKIP |`); continue; }
  const ok = r.lines === 1 && r.sameRow;
  if (!ok) fail += 1;
  console.log(`| ${i + 1} | ${text} | ${text.length} | ${r.lines} | ${r.cardH}px | ${r.btn} | ${ok ? 'PASS' : '**FAIL**'} |`);
}
// 참고: 컴프보다 긴 가상의 셀에서 언제 2줄이 되는지(여유 확인)
const probe = await page.evaluate(() => {
  const btn = document.querySelector('[data-act="copy"]');
  const card = btn.parentElement, wrap = card.querySelector('div'), val = wrap.children[1];
  const lh = parseFloat(getComputedStyle(val).lineHeight) || 24;
  let n = 8, last = 0;
  for (; n <= 40; n += 1) {
    val.textContent = '가'.repeat(n);
    if (Math.round(val.getBoundingClientRect().height / lh) > 1) break;
    last = n;
  }
  return { oneLineMax: last };
});
console.log(`\n1줄 유지 상한(한글 기준): ${probe.oneLineMax}자 · 팩 최장 ${Math.max(...cells.map((c) => c.length))}자`);
console.log(`${cells.length - fail} PASS · ${fail} FAIL`);
await br.close(); dev.kill();
process.exit(fail ? 1 : 0);
