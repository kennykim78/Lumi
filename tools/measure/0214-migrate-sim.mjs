/**
 * 0214 조건 4 — **이식 시뮬**(쓰기 0). ⓐ 셀이 **어느 새 키 행**으로 가는가.
 *
 * ★입력 둘: `_workspace/0212/cell-map.json`(v4 · ⓐ 판정) + 09장 §2·§2-d 의 선언된 자리 수(`0214-copy-budget`).
 * ★출력: 「행별 옛 셀 수 ↔ 새 자리 수」 표 + **풀 깊이 · 진짜 충돌 · 빈 키**.
 *
 * ── ⚠️★「충돌」을 두 가지로 가른다 (이게 이 자의 요점이다) ─────────────
 *   ⓐ **풀 깊이** — 옛 셀이 새 자리보다 많은 것. ⛔이건 **충돌이 아니다**:
 *      골든 규칙이 한 자리에 여러 벌을 둔다(예산은 「자리 수」이지 「문장 수」가 아니다 · `0213` 머리말).
 *      실측하면 `{revealed}` 처럼 **셀 245 : 자리 9** 인 행이 나온다 — 그건 풀이 깊은 것이지 결함이 아니다.
 *   ⓑ **진짜 충돌** — **서로 다른 팩**의 셀이 같은 행으로 오는 것. 뜻이 다른 문장이 한 자리를 다툰다.
 *      (`0214` 조건 2 가 찾은 「리추얼 `name` 22 ↔ 타로 upright」이 그 부류인데 그건 ⓒ 라 여기 분모 밖이다.)
 *
 * ⚠️안 보는 것: **어느 셀이 어느 자리 번호로** 가는가(그건 09/13장이 조건을 더 적어야 정해진다 —
 *   지금 정하면 그것이 추론이다) · 문장 품질 · vi · ⓑ/ⓒ/ⓓ 셀(이 표는 **ⓐ 전용**).
 *
 * 실행: node tools/measure/0214-migrate-sim.mjs [--out=_workspace/0214]
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { rowsOf, tarotSplit } from './0214-copy-budget.mjs';
import { audit as ritualAudit } from './0212-ritual-read.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');
const OUT = arg('out', '_workspace/0214');
const MAP = join(ROOT, '_workspace', '0212', 'cell-map.json');

/** cell-map 의 `slot` 문자열 → 09장 §2 행의 슬롯 이름(첫 슬롯으로 대표). */
const SLOT_TO_ROW = Object.freeze({
  '{final}': '{final}',
  '{revealed}': '{revealed}',
  '{signal} / {interp}': '{signal}',
  '{cardName} / {interp}': '(타로 갈래)',
});

export function simulate() {
  if (!existsSync(MAP)) throw new Error('0214-migrate-sim: `_workspace/0212/cell-map.json` 이 없다 — `node tools/measure/0212-cell-map.mjs` 를 먼저 돌려라');
  const cells = JSON.parse(readFileSync(MAP, 'utf8')).filter((r) => r.verdict === 'A');
  const { step } = rowsOf();
  const cap = new Map(step.map((r) => [r.slots[0], r.n]));

  /* 걸음 계열 ⓐ — 타로 줄(`a-tarot`)은 따로 센다. */
  const stepCells = cells.filter((r) => r.rule !== 'a-tarot');
  const byRow = new Map();
  for (const c of stepCells) {
    const row = SLOT_TO_ROW[c.slot];
    if (!row || row === '(타로 갈래)') continue;
    if (!byRow.has(row)) byRow.set(row, { cells: 0, packs: new Set() });
    const e = byRow.get(row);
    e.cells += 1;
    e.packs.add(c.file);
  }

  const rows = [...byRow.entries()].map(([row, e]) => ({
    row,
    cells: e.cells,
    packs: [...e.packs].sort(),
    places: cap.get(row) ?? null,
  })).sort((a, b) => b.cells - a.cells);

  /* 자리가 있는데 ⓐ 셀이 0 인 행 = 빈 키(써야 하는 것). */
  const empty = step.filter((r) => r.n > 0 && !byRow.has(r.slots[0]))
    .map((r) => ({ row: r.slots[0], places: r.n }));

  const t = tarotSplit();
  const ritual = ritualAudit('ko');
  return {
    rows,
    empty,
    stepCells: stepCells.length,
    tarotA: t.a,
    ritualA: ritual.orthodox.length,
    emptyPlaces: empty.reduce((n, r) => n + r.places, 0),
    poolRows: rows.filter((r) => r.places !== null && r.cells > r.places),
    clashRows: rows.filter((r) => r.packs.length > 1),
  };
}

if (process.argv[1] && process.argv[1].endsWith('0214-migrate-sim.mjs')) {
  const s = simulate();
  const L = [];
  L.push('# 이식 시뮬 — ⓐ 셀이 어느 새 키 행으로 가나 (생성물 · ⛔쓰기 0)');
  L.push('');
  L.push('> `node tools/measure/0214-migrate-sim.mjs` 가 만든 **생성물**입니다.');
  L.push('> 입력: `_workspace/0212/cell-map.json`(v4 ⓐ 판정) + 09장 §2 선언 자리 수.');
  L.push('> ⚠️**어느 셀이 어느 자리 번호로** 가는지는 안 정합니다 — 지금 정하면 그것이 추론입니다.');
  L.push('');
  L.push('## 걸음 계열 ⓐ — 행별');
  L.push('');
  L.push('| 새 키 행 | 옛 ⓐ 셀 | 새 자리 | 셀/자리 | 옛 팩 |');
  L.push('|---|---|---|---|---|');
  for (const r of s.rows) {
    const ratio = r.places ? (r.cells / r.places).toFixed(1) : '—';
    L.push(`| \`${r.row}\` | ${r.cells} | ${r.places ?? '?'} | **${ratio}** | ${r.packs.join(' · ')} |`);
  }
  L.push('');
  L.push('## 타로 · 리추얼 ⓐ');
  L.push('');
  L.push('| 갈래 | 옛 ⓐ 셀 | 새 키 | 비고 |');
  L.push('|---|---|---|---|');
  L.push(`| 타로 ⓐ | ${s.tarotA} | \`tarot.<id>.<up\\|rev>.core\` **${s.tarotA}** | 1:1 — 그대로 옮긴다 |`);
  L.push(`| 리추얼 ⓐ(\`orthodox\`) | ${s.ritualA} | ⚠️**없다** | 카드 **이름** 키 공간이 아직 안 열렸다(13장 §4-2-2: \`name\`·\`keywords\` 는 「176 밖」) |`);
  L.push('');
  L.push('## 빈 키 — 자리는 있는데 ⓐ 셀이 0 인 행');
  L.push('');
  L.push('| 행 | 자리 |');
  L.push('|---|---|');
  for (const r of s.empty) L.push(`| \`${r.row}\` | ${r.places} |`);
  L.push(`| **합** | **${s.emptyPlaces}** |`);
  L.push('');
  L.push('## 판정');
  L.push('');
  L.push(`- **풀 깊이**(옛 셀 > 새 자리): 행 **${s.poolRows.length}** — ⛔충돌이 아니다. 예산은 「자리 수」이고`);
  L.push('  골든 규칙이 한 자리에 여러 벌을 둔다. 이 비율이 곧 **풀 깊이 목표**다.');
  L.push(`- **진짜 충돌**(서로 다른 팩이 같은 행): 행 **${s.clashRows.length}**`);
  for (const r of s.clashRows) L.push(`  - \`${r.row}\` ← ${r.packs.join(' · ')}`);
  L.push(`- **빈 키**: 자리 **${s.emptyPlaces}**(행 ${s.empty.length}) — 감독이 써야 하는 자리다.`);
  L.push('');
  L.push('### 항등 — 빈 키가 예산과 맞나');
  L.push('');
  const filled = s.rows.reduce((n, r) => n + (r.places || 0), 0);
  L.push(`걸음 예산 **${s.emptyPlaces + filled}** = 빈 키 **${s.emptyPlaces}** + ⓐ 셀이 닿는 행의 자리 **${filled}**`);
  L.push(`(\`{signal}\` ${s.rows.find((r) => r.row === '{signal}')?.places ?? 0} · \`{revealed}\` ${s.rows.find((r) => r.row === '{revealed}')?.places ?? 0} · \`{final}\` ${s.rows.find((r) => r.row === '{final}')?.places ?? 0}).`);
  L.push('⇒ ★**빈 키는 예산 전체가 아니다** — ⓐ 셀이 닿는 행에도 자리가 있고, 그 자리는');
  L.push('「쓸 필요가 없다」가 아니라 **「옛 문장을 다듬어 채운다」**다. 두 일은 분량이 다르다.');
  L.push('');
  mkdirSync(join(ROOT, OUT), { recursive: true });
  writeFileSync(join(ROOT, OUT, 'migrate-sim.md'), `${L.join('\n')}\n`, 'utf8');

  const say = (k, v) => console.log(`${k.padEnd(26)} ${v}`);
  say('ⓐ 걸음 셀', s.stepCells);
  say('  행에 붙은 셀', s.rows.reduce((n, r) => n + r.cells, 0));
  say('타로 ⓐ', s.tarotA);
  say('리추얼 ⓐ', `${s.ritualA} (갈 새 키 ★없다)`);
  say('★풀 깊이 행', s.poolRows.map((r) => `${r.row} ${r.cells}:${r.places}`).join(' · ') || '없음');
  say('★진짜 충돌 행', s.clashRows.map((r) => `${r.row}(${r.packs.join('+')})`).join(' · ') || '없음');
  say('★빈 키', `${s.emptyPlaces} 자리 (행 ${s.empty.length})`);
  say('산출', `${OUT}/migrate-sim.md`);
}
