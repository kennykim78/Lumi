/**
 * 0238 조건 2 — ★**발주 §2 의 감독 문구 115 를 파싱한다**(⛔옮겨 적지 않는다).
 *
 * ★**무엇이 115 인가** — 걸음 230 을 반으로 갈랐다: **오늘 면 105 + 층(규약 8 ⓒ) 10**.
 *   나머지 115(궁합 77 + 보드 38)는 다음 회차다.
 *
 * ★★**115 는 「쓸 문장」의 수가 아니다** — 「무엇을 하는 자리인가」로 셋이다:
 *   **문장 100** · **질문 6** · ★**라벨 9**(기둥 넷 · 카드 자리 다섯 — ⛔문장이 아니다 · 잣대 면제).
 *   ⇒ 표의 **머리 셋째 칸**(`문장`/`질문`/`라벨`)이 그 갈래다 — ⛔손으로 나누지 않는다.
 *
 * ★**번호 `#` 는 재료표(`step-230.md`)의 전역 행 번호**다. 그 번호가 곧 팩 키로 간다:
 *   `0214-copy-budget.keysOf()` 의 `step.*` 키가 **같은 차례**로 230 개다(자가 확인한다).
 *
 * ⚠️★**이 자가 못 보는 것**: 문장이 **좋은가**(감독 자리) · 오탈자(⛔고치지 말고 **값으로 묻는다**) ·
 *   `vi`(뼈대 없음) · 표 **밖**의 문장.
 *
 * 실행: node tools/measure/0238-order-copy.mjs
 */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { tablesOf } from './0226-table-cells.mjs';
import { keysOf } from './0214-copy-budget.mjs';
import { material } from './0234-step-material.mjs';
import { CHAPTER09_BEFORE_0253 } from './0253-chapter-pin.mjs';
import { offConventionOf, offConventionLine } from '../_round-naming.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const SUP = join(ROOT, '.Lumi_doc', 'supervisor');

const die = (msg) => { throw new Error(`0238-order-copy: ${msg}`); };

/** ⛔발주 파일을 **이름으로 찾는다**(회차 번호로 · 손 경로 0). */
export function orderPath(seq = '0238', dir = SUP) {
  const hits = readdirSync(dir).filter((f) => f.startsWith(`${seq}-order-`) && f.endsWith('.md'));
  if (hits.length !== 1) die(`발주 ${seq} 를 하나로 못 찾았다 — ${hits.length} 개`);
  return join(dir, hits[0]);
}

/** 「무엇을 하는 자리인가」 — 표의 **머리 셋째 칸**이 정한다. */
export const KINDS = Object.freeze(['문장', '질문', '라벨']);

/**
 * §2 의 문구 표 — 머리가 `# · 갈래… · (문장|질문|라벨)` 인 표.
 * ⛔절 제목을 안 믿는다 — **표를 센다**.
 */
export function copyTables(md = readFileSync(orderPath(), 'utf8')) {
  const strip = (s) => String(s).replace(/[*★⛔⚠️]/g, '').trim();
  const out = [];
  for (const t of tablesOf(md).tables) {
    if (strip(t.header[0]) !== '#') continue;
    if (!/^갈래/.test(strip(t.header[1]))) continue;
    const kind = strip(t.header[2]);
    if (!KINDS.includes(kind)) continue;
    const rows = [];
    for (const r of t.rows.slice(2)) {
      const n = Number(String(r.cells[0]).trim());
      if (!Number.isInteger(n) || n < 1 || n > 230) die(`번호가 1..230 이 아니다 — ${r.cells[0]}(줄 ${r.line})`);
      const branch = String(r.cells[1]).trim();
      const text = String(r.cells[2]).trim();
      if (!text) die(`문구가 비었다 — #${n}`);
      rows.push({ n, branch, text, kind, line: r.line });
    }
    out.push({ at: t.at, kind, rows });
  }
  if (!out.length) die('발주 §2 에서 문구 표를 못 찾았다');
  return out;
}

export function copy(md = readFileSync(orderPath(), 'utf8')) {
  const tables = copyTables(md);
  const rows = tables.flatMap((t) => t.rows);
  const byN = new Map();
  for (const r of rows) {
    if (byN.has(r.n)) die(`번호가 두 번 나온다 — #${r.n}`);
    byN.set(r.n, r);
  }
  const byKind = Object.fromEntries(KINDS.map((k) => [k, rows.filter((r) => r.kind === k)]));
  return { tables, rows, byN, byKind };
}

/**
 * ★**전역 번호 → 팩 키.** `keysOf()` 의 `step.*` 는 09장 §2 행 차례로 230 개이고,
 *   재료표(`material`)도 **같은 차례**다 ⇒ 같은 번호가 같은 자리를 가리킨다.
 *   ⛔그 전제를 **말로 두지 않고 자가 확인한다**(길이·슬롯 대조).
 */
export function stepKeys() {
  /* ★★`0253` — 발주의 `#` 는 **그 발주가 읽은 장**의 차례다 ⇒ **옛 장**으로 편다(`0253-chapter-pin`).
   *   ⚠️지금 장으로 읽으면 `{attract}` 5 → 4 뒤로 `#191` 부터 **한 칸씩 다른 자리**를 가리킨다. */
  const keys = keysOf({ md: CHAPTER09_BEFORE_0253 }).filter((k) => k.startsWith('step.'));
  if (keys.length !== 230) die(`\`step.*\` 키가 230 이 아니다 — ${keys.length}`);
  return keys;
}

/** 재료표에서 **이번 115**(오늘 면 + 층 ⓒ)의 전역 번호를 뽑는다. ★재료표도 **옛 장**(`0253`). */
export function thisRound(table = material(400, CHAPTER09_BEFORE_0253).table) {
  if (table.length !== 230) die(`재료표가 230 행이 아니다 — ${table.length}`);
  const today = [];
  const layer = [];
  const rest = [];
  table.forEach((r, i) => {
    const g = i + 1;
    if (r.rule8 && r.rule8.mark === 'ⓒ') { layer.push(g); return; }
    (r.faces.includes('today') ? today : rest).push(g);
  });
  return { today, layer, rest, mine: [...today, ...layer].sort((a, b) => a - b) };
}

/** ★발주 번호 ↔ 재료표의 이번 115 — **집합으로** 견준다(⛔수로 말고 집합). */
export function setCheck(byN = copy().byN, r = thisRound()) {
  const want = new Set(r.mine);
  const got = new Set(byN.keys());
  return {
    want,
    got,
    onlyOrder: [...got].filter((n) => !want.has(n)).sort((a, b) => a - b),
    onlyTable: [...want].filter((n) => !got.has(n)).sort((a, b) => a - b),
    same: got.size === want.size && [...got].every((n) => want.has(n)),
  };
}

if (isMain(import.meta.url)) {
  const md = readFileSync(orderPath(), 'utf8');
  const c = copy(md);
  const r = thisRound();
  const s = setCheck(c.byN, r);
  const keys = stepKeys();
  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);

  console.log('');
  console.log(`  ${offConventionLine(offConventionOf(readdirSync(SUP))).replace(/\*\*/g, '')}`);
  console.log('');
  say('발주', orderPath().replace(ROOT, '').replace(/\\/g, '/'));
  say('문구 표', c.tables.length);
  console.log('');
  console.log('| 무엇을 하는 자리 | 표 | 행 |');
  console.log('|---|---|---|');
  for (const k of KINDS) {
    console.log(`| ${k} | ${c.tables.filter((t) => t.kind === k).length} | **${c.byKind[k].length}** |`);
  }
  say('★합', c.rows.length);
  console.log('');
  say('재료표 오늘 면', r.today.length);
  say('재료표 층(규약 8 ⓒ)', r.layer.length);
  say('★이번 몫', r.mine.length);
  say('다음 몫(나머지)', r.rest.length);
  console.log('');
  say('★집합이 같은가', s.same ? '**같다**' : '⛔**다르다**');
  if (!s.same) {
    if (s.onlyOrder.length) console.log(`   발주에만: ${s.onlyOrder.join(' ')}`);
    if (s.onlyTable.length) console.log(`   재료표에만: ${s.onlyTable.join(' ')}`);
  }
  say('`step.*` 키', keys.length);
  console.log('');
  console.log('⚠️ 안 본 것: 문장이 **좋은가**(감독 자리) · 오탈자(⛔안 고친다 · 값으로 묻는다) · `vi` · 표 밖의 문장.');
  console.log('');
  const ok = s.same && c.rows.length === r.mine.length;
  console.log(ok ? 'PASS' : 'FAIL');
  process.exit(ok ? 0 : 1);
}
