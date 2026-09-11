/**
 * 0208 조건 1 — **이음매 검증**(메모리 `claude-design-live-comp-reimport` ⑦).
 *
 * ★바이트 일치는 이음매 검증이 **아니다** — 조립기가 자기 규칙으로 붙인 것을 자기 규칙으로 다시 잰 것이라
 *   한 줄 겹침/누락이 총 바이트에서 상쇄될 수 있다. 그래서 **경계를 가로지르는 창**을 따로 받아
 *   조립본과 **줄 단위**로 대조한다.
 *
 * 실행: node tools/measure/0208-canon-seam.mjs <overlap.txt> <assembled.dc.html>
 */
import { readFileSync } from 'node:fs';

const [, , overlapFile, assembled] = process.argv;

/* ★★**인자가 없으면 「무엇이 없는지」 말하고 멈춘다**(`0230` 조건 2-b).
 *   ⚠️옛 판은 `readFileSync(undefined)` 로 떨어져 **무엇이 없는지 안 말했다**.
 *   ★**「모르면 터진다」는 말하고 터지는 것이다.** */
const MISSING = [['overlap.txt', overlapFile], ['assembled.dc.html', assembled]]
  .filter(([, v]) => v === undefined).map(([n]) => n);
if (MISSING.length) {
  console.error(`0208-canon-seam: 인자가 없다 — **${MISSING.join(' · ')}**`);
  console.error('사용: node tools/measure/0208-canon-seam.mjs <overlap.txt> <assembled.dc.html>');
  console.error('  overlap.txt  경계를 **가로지르는** 창 파일(머리에 `lines="A-B"` 가 있어야 한다)');
  console.error('  assembled.dc.html  조립기가 낸 정본 후보');
  process.exit(2);
}

const raw = readFileSync(overlapFile, 'utf8').split('\n');
const head = raw[0];
const range = head.match(/lines="(\d+)-(\d+)"/);
if (!range) throw new Error('창 파일에 lines= 가 없다');
const from = Number(range[1]);
const to = Number(range[2]);
const close = raw.lastIndexOf('</untrusted-project-content>');
const body = raw.slice(1, close);
if (body.length === to - from + 2 && body[body.length - 1] === '') body.pop();
if (body.length !== to - from + 1) throw new Error(`창 본문 ${body.length}줄 ≠ ${to - from + 1}`);

const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const want = body.map(decode);
const have = readFileSync(assembled, 'utf8').split('\n').slice(from - 1, to);

let bad = 0;
const first = [];
for (let i = 0; i < want.length; i++) {
  if (want[i] !== have[i]) {
    bad++;
    if (first.length < 5) first.push(`  ${from + i}: 창="${(want[i] || '').slice(0, 70)}" ≠ 조립="${(have[i] || '').slice(0, 70)}"`);
  }
}
console.log(`겹침창 ${from}-${to} (${want.length}줄) · 조립본 같은 구간 ${have.length}줄`);
console.log(`불일치 ${bad}`);
if (first.length) console.log(first.join('\n'));
process.exit(bad === 0 && want.length === have.length ? 0 : 1);
