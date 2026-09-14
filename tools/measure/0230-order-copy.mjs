/**
 * 0230 조건 1-a — ★**발주 §2 의 감독 문구 62 를 파싱한다**(⛔옮겨 적지 않는다).
 *
 * ★**왜 파싱인가** — 손으로 옮기면 **사본이 썩는다**(`0220`·`0222`·`0226` 이 같은 규약으로 갔다).
 *   발주가 정본이고 팩은 그 **사본**이다 ⇒ 사본은 **기계가 만든다**. ⛔**한 글자도 안 고친다.**
 *
 * ★**먼저 값으로 낼 것**(발주 1-a 가 시킨 것):
 *   · 세 표의 **행 수와 합**(62 여야 한다)
 *   · ★**절 제목의 수(18·24·20)와 갈리는지** — 감독이 **「표를 세라」**고 적었다.
 *     ⇒ 갈리면 **표가 맞다**(그 사실을 값으로 적는다).
 *   · 발주 키 62 가 뼈대의 ⓑ 62 와 ★**집합으로** 같은지(⛔수로 말고 집합).
 *
 * ⚠️★**이 자가 못 보는 것**: 문장이 **좋은가**(감독 자리) · 오탈자(⛔고치지 말고 **값으로 묻는다**) ·
 *   `vi`(뼈대 없음). 그리고 **표 밖의 문장**은 안 읽는다(§2 의 세 표만).
 *
 * 실행: node tools/measure/0230-order-copy.mjs
 */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { tablesOf } from './0226-table-cells.mjs';
import { bKeys } from './0228-tarot-material.mjs';
import { isMain } from '../_is-main.mjs';
import { offConventionOf, offConventionLine } from '../_round-naming.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const SUP = join(ROOT, '.Lumi_doc', 'supervisor');

/** ⛔발주 파일을 **이름으로 찾는다**(회차 번호로 · 손 경로 0). 못 찾거나 둘이면 던진다. */
export function orderPath(seq = '0230') {
  const hits = readdirSync(SUP).filter((f) => f.startsWith(`${seq}-order-`) && f.endsWith('.md'));
  if (hits.length !== 1) throw new Error(`0230-order-copy: 발주 ${seq} 를 하나로 못 찾았다 — ${hits.length} 개`);
  return join(SUP, hits[0]);
}

const KEY_RE = /^`(tarot\.[a-z_]+\.(?:up|rev)\.(?:core|love|work|self))`$/;

/**
 * ★§2 의 **문구 표**만 고른다 — 헤더가 「키 · 문장」인 표.
 * ⛔절 제목을 안 믿는다(감독이 **어림으로 적었다**고 스스로 말했다) — **표를 센다**.
 */
export function copyTables(md = readFileSync(orderPath(), 'utf8')) {
  const strip = (s) => String(s).replace(/[*★⛔⚠️]/g, '').trim();
  const out = [];
  for (const t of tablesOf(md).tables) {
    if (strip(t.header[0]) !== '키' || strip(t.header[1]) !== '문장') continue;
    const rows = [];
    for (const r of t.rows.slice(2)) {
      const k = String(r.cells[0]).trim();
      const m = k.match(KEY_RE);
      if (!m) throw new Error(`0230-order-copy: 키 꼴이 아니다 — ${k}(줄 ${r.line})`);
      const text = String(r.cells[1]).trim();
      if (!text) throw new Error(`0230-order-copy: 문장이 비었다 — ${m[1]}`);
      rows.push({ key: m[1], text, line: r.line });
    }
    out.push({ at: t.at, rows });
  }
  if (!out.length) throw new Error('0230-order-copy: 발주 §2 에서 문구 표를 못 찾았다');
  return out;
}

/**
 * ★**절 제목이 적은 수** — 「### 2-a … (18)」 꼴. 감독이 **어림으로 적었다**고 밝혔으므로
 *   이 자는 그것을 **믿지 않고 견준다**(갈리는 것이 값이다).
 */
export function headingCounts(md = readFileSync(orderPath(), 'utf8')) {
  return [...md.matchAll(/^### (2-[a-c]) [^\n]*?\((\d+)\)\s*$/gm)].map((m) => ({ section: m[1], said: Number(m[2]) }));
}

export function copy(md = readFileSync(orderPath(), 'utf8')) {
  const tables = copyTables(md);
  const rows = tables.flatMap((t) => t.rows);
  const byKey = new Map();
  for (const r of rows) {
    if (byKey.has(r.key)) throw new Error(`0230-order-copy: 키가 두 번 나온다 — ${r.key}`);
    byKey.set(r.key, r.text);
  }
  return { tables, rows, byKey };
}

/** ★발주 키 ↔ 뼈대 ⓑ — **집합으로** 견준다(수가 같아도 다른 집합일 수 있다). */
export function setCheck(byKey = copy().byKey) {
  const want = new Set(bKeys());
  const got = new Set(byKey.keys());
  return {
    want,
    got,
    onlyOrder: [...got].filter((k) => !want.has(k)).sort(),
    onlySkeleton: [...want].filter((k) => !got.has(k)).sort(),
    same: got.size === want.size && [...got].every((k) => want.has(k)),
  };
}

if (isMain(import.meta.url)) {
  const md = readFileSync(orderPath(), 'utf8');
  const c = copy(md);
  const heads = headingCounts(md);
  const s = setCheck(c.byKey);
  const say = (k, v) => console.log(`${String(k).padEnd(32)} ${v}`);

  /* ★★**못 본 것을 먼저 말한다**(지시 `0238` 조건 1-b) — `orderPath` 의 거르개는
   *   `startsWith('NNNN-order-')` 라 그 꼴 밖의 발주는 **찾지도 못한다**(`0236` 이 그랬다).
   *   ⛔0 이어도 찍는다 — 안 찍는 것이 이번에 당한 그 형태다. */
  console.log(`  ${offConventionLine(offConventionOf(readdirSync(SUP))).replace(/\*\*/g, '')}`);
  console.log('');
  say('발주', orderPath().replace(ROOT, '').replace(/\\/g, '/'));
  say('문구 표', c.tables.length);
  console.log('');
  console.log('| 절 | 절 제목이 적은 수 | ★표를 센 수 | 갈리나 |');
  console.log('|---|---|---|---|');
  heads.forEach((h, i) => {
    const n = c.tables[i] ? c.tables[i].rows.length : 0;
    console.log(`| ${h.section} | ${h.said} | **${n}** | ${h.said === n ? '—' : '★**갈린다**'} |`);
  });
  const split = heads.filter((h, i) => c.tables[i] && h.said !== c.tables[i].rows.length);
  console.log('');
  say('★표 합', c.rows.length);
  say('절 제목 합', heads.reduce((n, h) => n + h.said, 0));
  say('★갈리는 절', `${split.length} — ${split.map((h) => h.section).join(' · ') || '없다'}`);
  console.log('   ★감독이 「절 제목의 수는 내 어림이다 — 표를 세라」라고 적었다. **표가 맞다**.');
  console.log('');
  say('뼈대 ⓑ', s.want.size);
  say('발주 키', s.got.size);
  say('★집합이 같은가', s.same ? '**같다**' : '⛔**다르다**');
  if (!s.same) {
    if (s.onlyOrder.length) console.log(`   발주에만: ${s.onlyOrder.join(' · ')}`);
    if (s.onlySkeleton.length) console.log(`   뼈대에만: ${s.onlySkeleton.join(' · ')}`);
  }
  console.log('');
  console.log('⚠️ 안 본 것: 문장이 **좋은가**(감독 자리) · 오탈자(⛔안 고친다 · 값으로 묻는다) · `vi` · 표 밖의 문장.');
  console.log('');
  console.log(s.same && c.rows.length === s.want.size ? 'PASS' : 'FAIL');
  process.exit(s.same && c.rows.length === s.want.size ? 0 : 1);
}
