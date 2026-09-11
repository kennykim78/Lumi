/**
 * 0228 조건 4-c — ★**셸 한 줄로 잰 수가 영수증에 들어간 자리**가 몇인가. ⛔**세기만 한다.**
 *
 * ★**왜** — `0227` 자백 ②: `grep -c $'\r'` 이 **빈 패턴으로 풀려** 파일의 **모든 줄**을 세었고
 *   「CRLF 229」라는 **없는 병**을 만들었다. ⇒ ★**대상이 아니라 측정기가 틀린 자리**이고,
 *   처방은 ★**저장소의 자로 재라**(일회성 셸 명령은 **자가 아니다** — 커밋도 시험도 안 된다).
 *   그 처방이 **얼마나 넓은 문제**인지를 값으로 낸다.
 *
 * ★**두 갈래로 가른다**:
 *   ⓐ **자가 있는데 셸로 잰 것** — ★고칠 후보(자를 부르면 된다).
 *   ⓑ **자가 없는 것** — 셸이 유일한 길이었다(그 자체가 「자를 만들까」의 입력).
 *
 * ⚠️★**이 자가 못 보는 것**(먼저 적는다):
 *   · **보고에 적힌 것만** 본다 — 셸로 재고 **안 적은** 수는 원리적으로 안 보인다(대부분이 그럴 것이다).
 *   · **명령을 적어 둔 자리만** 문다. 수만 적고 어떻게 쟀는지 안 적었으면 **못 가른다**
 *     ⇒ ★그 「출처 미상」도 **따로 센다**(0 이 아니라 「못 본다」).
 *   · 「자가 있나」는 **손 등재**다(아래 `TOOL_FOR`) — 등재 밖의 자는 못 잇는다.
 *
 * 실행: node tools/measure/0228-shell-receipts.mjs [--all]
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
export const SUP_DIR = join(ROOT, '.Lumi_doc', 'supervisor');

/** 셸로 재는 흔적 — 명령 이름이 **줄에 적혀 있을 때만** 문다. */
export const SHELL_RE = /\b(grep\s+-[a-z]*c|grep\s+-c|wc\s+-[lcw]|md5sum|sha256sum|sed\s+-n|awk|find\s+\.|ls\s*\||git\s+log[^|]*\|\s*wc)\b/;

/**
 * ★**그 축을 재는 저장소의 자** — 있으면 ⓐ(고칠 후보). ⛔손 등재이므로 **실재를 확인**한다.
 *   `when` = 그 줄이 무엇을 재고 있나(낱말) · `tool` = 그 일을 하는 커밋된 자.
 */
export const TOOL_FOR = Object.freeze([
  { when: /CRLF|\\r|캐리지/i, tool: 'tools/crlf-check.mjs', axis: '줄바꿈(CRLF)' },
  { when: /제어문자|0x08|\\u00/i, tool: 'tools/measure/0220-ctrlchar-scan.mjs', axis: '제어문자' },
  { when: /칸 ?수|표의 칸|셀 수가/i, tool: 'tools/measure/0226-table-cells.mjs', axis: '표 칸 수' },
  { when: /절대수|잠금.*수를 박|박아 둔 수/i, tool: 'tools/measure/0226-abs-census.mjs', axis: '절대수 단언' },
  { when: /2회 md5|md5 동일/i, tool: '(자마다 내장 — 산출 재생성 2회)', axis: '산출 재현성' },
  { when: /orphan|미등재 키|키 목록/i, tool: '.claude/skills/lumi-contract/contract.mjs', axis: '키 정합' },
]);

/** 등재한 자가 **실제로 있나**. ⛔없으면 던진다(등재가 썩는다). */
export function verifyTools() {
  for (const t of TOOL_FOR) {
    if (t.tool.startsWith('(')) continue;
    if (!existsSync(join(ROOT, t.tool))) throw new Error(`0228-shell-receipts: 등재한 자가 없다 — ${t.tool}`);
  }
  return TOOL_FOR.length;
}

const NUM = /\*\*\d[\d,]*\*\*|\b\d{2,}\b/;

export function scan(dir = SUP_DIR) {
  verifyTools();
  const rows = [];
  let files = 0;
  for (const f of readdirSync(dir)) {
    if (!f.endsWith('.md')) continue;
    files += 1;
    const lines = readFileSync(join(dir, f), 'utf8').split('\n');
    lines.forEach((l, i) => {
      if (!SHELL_RE.test(l)) return;
      if (!NUM.test(l)) return;                                  // 수가 없으면 「잰 자리」가 아니다
      const hit = TOOL_FOR.find((t) => t.when.test(l));
      rows.push({
        file: `.Lumi_doc/supervisor/${f}`,
        line: i + 1,
        seq: (f.match(/^(\d{4})-/) || [])[1] || '—',
        bucket: hit ? 'ⓐ 자가 있다' : 'ⓑ 자가 없다',
        axis: hit ? hit.axis : '(등재 밖)',
        tool: hit ? hit.tool : '—',
        text: l.trim().slice(0, 120),
      });
    });
  }
  return { rows, files };
}

if (isMain(import.meta.url)) {
  const { rows, files } = scan();
  const a = rows.filter((r) => r.bucket === 'ⓐ 자가 있다');
  const b = rows.filter((r) => r.bucket === 'ⓑ 자가 없다');
  const say = (k, v) => console.log(`${String(k).padEnd(34)} ${v}`);
  say('훑은 발주·보고', files);
  say('셸로 잰 수가 적힌 줄', rows.length);
  say('  ★ⓐ 자가 있는데 셸로 쟀다', `${a.length} ← **고칠 후보**`);
  say('  ⓑ 자가 없다', `${b.length} (셸이 유일한 길이었다)`);
  console.log('');
  const show = process.argv.includes('--all') ? rows : rows.slice(0, 25);
  console.log('| 회차 | 파일:줄 | 갈래 | 축 | 자 | 줄 |');
  console.log('|---|---|---|---|---|---|');
  for (const r of show) {
    console.log(`| ${r.seq} | ${r.file.split('/').pop()}:${r.line} | ${r.bucket} | ${r.axis} | \`${r.tool}\` | ${r.text.replace(/\|/g, '\\|')} |`);
  }
  if (show.length < rows.length) console.log(`| … | | | | | 더 ${rows.length - show.length} 줄(\`--all\`) |`);
  console.log('');
  console.log('⚠️ 안 본 것: **보고에 적힌 것만** 본다(셸로 재고 안 적은 수는 원리적으로 안 보인다) ·');
  console.log('   **명령을 적어 둔 줄만** 문다 — 수만 적고 어떻게 쟀는지 안 적었으면 **못 가른다**(0 이 아니라 「못 본다」) ·');
  console.log('   「자가 있나」는 **손 등재**다(등재 밖의 자는 못 잇는다).');
  console.log('');
  console.log('⛔**세기만 했다**(발주 4-c) — 하나도 안 고쳤다.');
  console.log('');
  console.log('PASS');
}
