/**
 * 0236 조건 1-a — ★**발주 §2 의 감독 문구 20 을 파싱한다**(⛔옮겨 적지 않는다).
 *
 * ★**왜 파싱인가** — 손으로 옮기면 **사본이 썩는다**(`0220`·`0222`·`0226`·`0230` 이 같은 규약으로 갔다).
 *   발주가 정본이고 팩은 그 **사본**이다 ⇒ 사본은 **기계가 만든다**. ⛔**한 글자도 안 고친다.**
 *
 * ★★**이 회차에 하나 달랐다 — 발주 파일 이름이 규약 밖이다.**
 *   `0236-the-marker-was-A-not-B.md` 에는 **`-order-` 마디가 없다**. 저장소의 다른 **236 개**는 전부
 *   `NNNN-(order|report)-*.md` 다. ⇒ `0230-order-copy.orderPath()`(`startsWith('NNNN-order-')`) 도,
 *   `order-conflict.sweep()` 도, `bridge-round --audit` 도 **이 파일을 못 본다**(관측: `_workspace/0236/probe-0236.mjs`).
 *   ⛔**이름을 안 고쳤다** — 감독 소유이고 `deny-guard` 가 막는다(「필요하면 근거를 적고 감독에게 물어라」).
 *   ⇒ 이 자는 **찾는 규칙을 넓히되**(`^NNNN-`) **넓혔다는 사실과 무엇이 안 보이는지를 출력에 찍는다**.
 *   ★**「못 본 것」을 「없는 것」으로 적지 않기 위해서다.**
 *
 * ★**먼저 값으로 낼 것**(발주 1-a):
 *   · 두 표의 **행 수와 합**(8 / 12 = 20)
 *   · ★**절 제목의 수(8·12)와 갈리는지** — 감독이 「둘 다 세라」고 적었다(`0231` 에서 어림 둘이 **상쇄**됐다).
 *   · 키 20 이 `core` 44 의 **A 20 과 집합으로** 같은지(⛔수로 말고 **집합**).
 *
 * ⚠️★**이 자가 못 보는 것**: 문장이 **좋은가**(감독 자리) · 오탈자(⛔고치지 말고 **값으로 묻는다**) ·
 *   `vi`(뼈대 없음) · 표 **밖**의 문장.
 *
 * 실행: node tools/measure/0236-order-copy.mjs
 */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { tablesOf } from './0226-table-cells.mjs';
import { rows as coreRows } from './0234-core-voice.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const SUP = join(ROOT, '.Lumi_doc', 'supervisor');

/** 저장소의 회차 파일 이름 규약 — ★이 자가 **넓힌** 이유를 값으로 낸다. */
export function namingCensus(dir = SUP) {
  const all = readdirSync(dir).filter((f) => /^\d{4}-.*\.md$/.test(f));
  const strict = all.filter((f) => /^\d{4}-(order|report)-.*\.md$/.test(f));
  return { all: all.length, strict: strict.length, off: all.filter((f) => !strict.includes(f)) };
}

/**
 * ⛔발주 파일을 **이름으로 찾는다**(회차 번호로 · 손 경로 0).
 * ★`0230` 판과 달리 `-order-` 를 **요구하지 않는다** — 그 이유는 파일 머리에 적었다.
 */
export function orderPath(seq = '0236', dir = SUP) {
  const hits = readdirSync(dir).filter((f) => f.startsWith(`${seq}-`) && f.endsWith('.md'));
  if (hits.length !== 1) throw new Error(`0236-order-copy: 발주 ${seq} 를 하나로 못 찾았다 — ${hits.length} 개`);
  return join(dir, hits[0]);
}

const KEY_RE = /^`(tarot\.[a-z_]+\.(?:up|rev)\.(?:core|love|work|self))`$/;

/**
 * ★§2 의 **문구 표**만 고른다 — 머리 첫 칸이 「키」이고 둘째가 「새 문장」인 표.
 * ⛔절 제목을 안 믿는다 — **표를 센다**(감독이 「둘 다 세라」고 적었다).
 */
export function copyTables(md = readFileSync(orderPath(), 'utf8')) {
  const strip = (s) => String(s).replace(/[*★⛔⚠️]/g, '').trim();
  const out = [];
  for (const t of tablesOf(md).tables) {
    if (strip(t.header[0]) !== '키' || strip(t.header[1]) !== '새 문장') continue;
    const rows = [];
    for (const r of t.rows.slice(2)) {
      const k = String(r.cells[0]).trim();
      const m = k.match(KEY_RE);
      if (!m) throw new Error(`0236-order-copy: 키 꼴이 아니다 — ${k}(줄 ${r.line})`);
      const text = String(r.cells[1]).trim();
      if (!text) throw new Error(`0236-order-copy: 문장이 비었다 — ${m[1]}`);
      /* ★셋째 칸(「내 수리였나」)은 **있을 수도 없을 수도** 있다 — 표마다 열 수가 다르다. */
      const mine = r.cells.length > 2 ? String(r.cells[2]).trim() : '';
      rows.push({ key: m[1], text, line: r.line, repaired: /0216/.test(mine) });
    }
    out.push({ at: t.at, rows });
  }
  if (out.length !== 2) throw new Error(`0236-order-copy: 발주 §2 의 문구 표가 둘이 아니다 — ${out.length}`);
  return out;
}

/**
 * ★**절 제목이 적은 수** — 「### 2-a ⓐ 옛 꼴 **8** (A∧B)」 꼴.
 * ⛔제목의 수를 믿지 않고 **견준다**(갈리는 것이 값이다).
 */
export function headingCounts(md = readFileSync(orderPath(), 'utf8')) {
  return [...md.matchAll(/^### (2-[ab])[^\n]*?(\d+)[^\n]*$/gm)].map((m) => ({ section: m[1], said: Number(m[2]) }));
}

export function copy(md = readFileSync(orderPath(), 'utf8')) {
  const tables = copyTables(md);
  const rows = tables.flatMap((t) => t.rows);
  const byKey = new Map();
  for (const r of rows) {
    if (byKey.has(r.key)) throw new Error(`0236-order-copy: 키가 두 번 나온다 — ${r.key}`);
    byKey.set(r.key, r.text);
  }
  return { tables, rows, byKey };
}

/** ★발주 키 ↔ `core` 44 중 **A(명사구 종결)** — **집합으로** 견준다. */
export function setCheck(byKey = copy().byKey, list = coreRows()) {
  const want = new Set(list.filter((r) => r.A).map((r) => r.key));
  const got = new Set(byKey.keys());
  return {
    want,
    got,
    onlyOrder: [...got].filter((k) => !want.has(k)).sort(),
    onlyAxis: [...want].filter((k) => !got.has(k)).sort(),
    same: got.size === want.size && [...got].every((k) => want.has(k)),
  };
}

if (isMain(import.meta.url)) {
  const md = readFileSync(orderPath(), 'utf8');
  const c = copy(md);
  const heads = headingCounts(md);
  const s = setCheck(c.byKey);
  const n = namingCensus();
  const say = (k, v) => console.log(`${String(k).padEnd(32)} ${v}`);

  console.log('');
  console.log('=== ⚠️★먼저: 이 발주는 **이름 규약 밖**이라 도착 의례가 못 봤다 ===');
  say('회차 꼴 파일', `${n.all} · 규약대로 ${n.strict} · ★규약 밖 ${n.off.length}`);
  for (const f of n.off) console.log(`   ⛔ ${f} — \`-order-\` 마디가 없다`);
  console.log('   ⇒ `order-conflict.sweep()`·`bridge-round --audit` 의 거르개가 **건너뛴다**.');
  console.log('   ⇒ 그 둘의 「결함 0 · 안 물렸다 · 결번 없다」는 **「없다」가 아니라 「못 봤다」**다.');
  console.log('   ⛔이름은 **안 고쳤다**(감독 소유 · `deny-guard`) — 이 자만 찾는 규칙을 넓혔다.');
  console.log('');

  say('발주', orderPath().replace(ROOT, '').replace(/\\/g, '/'));
  say('문구 표', c.tables.length);
  console.log('');
  console.log('| 절 | 절 제목이 적은 수 | ★표를 센 수 | 갈리나 |');
  console.log('|---|---|---|---|');
  heads.forEach((h, i) => {
    const cnt = c.tables[i] ? c.tables[i].rows.length : 0;
    console.log(`| ${h.section} | ${h.said} | **${cnt}** | ${h.said === cnt ? '—' : '★**갈린다**'} |`);
  });
  const split = heads.filter((h, i) => c.tables[i] && h.said !== c.tables[i].rows.length);
  console.log('');
  say('★표 합', c.rows.length);
  say('절 제목 합', heads.reduce((x, h) => x + h.said, 0));
  say('★갈리는 절', `${split.length} — ${split.map((h) => h.section).join(' · ') || '없다'}`);
  say('★`0216` 수리 표시', `${c.rows.filter((r) => r.repaired).length}`);
  console.log('');
  say('`core` 44 중 A', s.want.size);
  say('발주 키', s.got.size);
  say('★집합이 같은가', s.same ? '**같다**' : '⛔**다르다**');
  if (!s.same) {
    if (s.onlyOrder.length) console.log(`   발주에만: ${s.onlyOrder.join(' · ')}`);
    if (s.onlyAxis.length) console.log(`   축에만: ${s.onlyAxis.join(' · ')}`);
  }
  console.log('');
  console.log('⚠️ 안 본 것: 문장이 **좋은가**(감독 자리) · 오탈자(⛔안 고친다 · 값으로 묻는다) · `vi` · 표 밖의 문장.');
  console.log('');
  const ok = s.same && c.rows.length === s.want.size && !split.length;
  console.log(ok ? 'PASS' : 'FAIL');
  process.exit(ok ? 0 : 1);
}
