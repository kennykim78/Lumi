/**
 * 0240 조건 2 — ★**발주 §2 의 감독 문구 115 를 파싱한다**(⛔옮겨 적지 않는다).
 *
 * ★**무엇이 115 인가** — 걸음 230 의 **뒤 절반**: **궁합 77 + 보드 38**.
 *   앞의 115(오늘 105 + 층 10)는 `0238` 이 앉혔다. ⇒ ★**이것으로 걸음이 다 찬다.**
 *
 * ★★**115 는 「쓸 문장」의 수가 아니다** — 「무엇을 하는 자리인가」로 셋이다:
 *   **문장 100** · **질문 10** · ★**배지 5**(`{score}` · ⛔숫자 금지 · 낱말).
 *   ⇒ 표의 **머리 셋째 칸**(`문장`/`질문`/`배지`)이 그 갈래다 — ⛔손으로 나누지 않는다.
 *   ⚠️★**이번엔 라벨이 없다**(앞 묶음의 라벨 9 는 이미 앉았다) — `0238` 과 **갈래 이름이 다르다**.
 *
 * ★**조건부다.** 방향을 타는 **30**(#76~90 · #123~137)은 `0240-direction` 의 판정이
 *   **`상대→나`** 일 때만 앉는다. 아니거나 **「못 읽었다」**면 ⛔**앉히지 않는다** —
 *   ★**거꾸로 된 문장을 디스크에 안 만든다**(발주 조건 2-b).
 *
 * ⚠️★**이 자가 못 보는 것**: 문장이 **좋은가**(감독 자리) · 오탈자(⛔고치지 말고 **값으로 묻는다**) ·
 *   `vi`(뼈대 없음) · 표 **밖**의 문장 · ★**보드 렌즈 셋의 이름**(09장이 안 준다 — §3-b 등재).
 *
 * 실행: node tools/measure/0240-order-copy.mjs
 */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { tablesOf } from './0226-table-cells.mjs';
import { orderPath, stepKeys, thisRound } from './0238-order-copy.mjs';
import { verdict } from './0240-direction.mjs';
import { offConventionOf, offConventionLine } from '../_round-naming.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const SUP = join(ROOT, '.Lumi_doc', 'supervisor');

const die = (msg) => { throw new Error(`0240-order-copy: ${msg}`); };

export { orderPath, stepKeys, thisRound };

/** 「무엇을 하는 자리인가」 — 표의 **머리 셋째 칸**이 정한다. ⛔`0238` 과 다르다(라벨 → 배지). */
export const KINDS = Object.freeze(['문장', '질문', '배지']);

/**
 * ★**방향을 타는 서른** — 발주 §2-b(끌림·긴장·흐름 15) + §2-e(같은 셋 15).
 * ⛔손으로 적은 목록이 **아니다**: 그 두 절의 **표에서 번호를 읽어** 만든다(자가 확인한다).
 */
export const DIRECTIONAL_SECTIONS = Object.freeze(['2-b', '2-e']);

/**
 * §2 의 문구 표 — 머리가 `# · 갈래… · (문장|질문|배지)` 인 표.
 * ⛔절 제목을 안 믿는다 — **표를 센다**. 단 **어느 절에 속한 표인지**는 같이 들고 온다
 * (방향을 타는 둘을 절로 가르기 위해 · ★그 사실을 값으로 확인한다).
 */
export function copyTables(md = readFileSync(orderPath('0240'), 'utf8')) {
  const strip = (s) => String(s).replace(/[*★⛔⚠️]/g, '').trim();
  const lines = md.split('\n');
  /** 표가 놓인 줄보다 **앞**에 있는 마지막 `### 2-x` 절 제목. */
  const sectionAt = (line) => {
    for (let i = line - 1; i >= 0; i -= 1) {
      const m = /^###\s+2-([a-z])\b/.exec(lines[i] || '');
      if (m) return `2-${m[1]}`;
      if (/^##\s/.test(lines[i] || '')) return null;
    }
    return null;
  };
  const out = [];
  for (const t of tablesOf(md).tables) {
    if (strip(t.header[0]) !== '#') continue;
    if (!/^갈래/.test(strip(t.header[1]))) continue;
    const kind = strip(t.header[2]);
    if (!KINDS.includes(kind)) continue;
    const section = sectionAt(t.at);
    const rows = [];
    for (const r of t.rows.slice(2)) {
      const n = Number(String(r.cells[0]).trim());
      if (!Number.isInteger(n) || n < 1 || n > 230) die(`번호가 1..230 이 아니다 — ${r.cells[0]}(줄 ${r.line})`);
      const branch = String(r.cells[1]).trim();
      const text = String(r.cells[2]).trim();
      if (!text) die(`문구가 비었다 — #${n}`);
      rows.push({ n, branch, text, kind, section, line: r.line });
    }
    out.push({ at: t.at, kind, section, rows });
  }
  if (!out.length) die('발주 §2 에서 문구 표를 못 찾았다');
  return out;
}

export function copy(md = readFileSync(orderPath('0240'), 'utf8')) {
  const tables = copyTables(md);
  const rows = tables.flatMap((t) => t.rows);
  const byN = new Map();
  for (const r of rows) {
    if (byN.has(r.n)) die(`번호가 두 번 나온다 — #${r.n}`);
    byN.set(r.n, r);
  }
  const byKind = Object.fromEntries(KINDS.map((k) => [k, rows.filter((r) => r.kind === k)]));
  const directional = rows.filter((r) => DIRECTIONAL_SECTIONS.includes(r.section))
    .map((r) => r.n).sort((a, b) => a - b);
  if (!directional.length) die('★방향을 타는 절(2-b · 2-e)을 못 찾았다 — 절 제목을 못 읽는다');
  return { tables, rows, byN, byKind, directional };
}

/**
 * ★**조건부 앉히기 목록** — 방향 판정에 따라 갈린다(발주 조건 2-a·2-b).
 * @param {string} [word] `0240-direction` 의 한 낱말
 */
export function seatPlan(c = copy(), word = verdict().word) {
  const ok = word === '상대→나';
  const held = ok ? [] : c.directional;
  const heldSet = new Set(held);
  const seatN = [...c.byN.keys()].filter((n) => !heldSet.has(n)).sort((a, b) => a - b);
  return { word, ok, held, seatN, total: c.byN.size };
}

/**
 * ★★**같은 글자가 두 자리에 있다 — 등재한다**(⛔고치지 않는다 · 발주 금지: 「한 글자도 안 만든다」).
 *
 * 자가 물었고 **감독 문구가 실제로 같다.** ⛔**자를 넓혀 초록으로 만들지 않았다** —
 *   등재하고 **크게 찍는다**. ★그리고 **등재의 근거를 값으로** 적는다(말로 두지 않는다):
 *   면은 다른가 · 화면 이름은 같은가.
 *
 * ⚠️★**「면이 달라서 괜찮다」로 안 적는다** — 09장 §2-b 는 두 면에 **같은 화면 이름**을 준다
 *   (「궁합 2인 · 보드」). ⇒ **같은 화면에 같이 서는지는 장이 안 말한다** ⇒ **감독 자리**(`0241 §7`).
 */
export const DUP_REGISTERED = Object.freeze([
  Object.freeze({
    ns: Object.freeze([22, 214]),
    text: '알고 나면 무엇을 해 보고 싶어요?',
    why: '★`{q3}`(보드 렌즈 셋째)와 `{q_couple4}`(궁합 계열 넷째)가 **글자 그대로 같다**. '
      + '면은 다르지만(`board` ↔ `couple`) 09장 §2-b 가 두 면에 **같은 화면 이름**을 준다 '
      + '⇒ ⛔**같은 화면에 같이 서는지는 장이 안 말한다.** 고치는 것은 감독 자리다.',
  }),
]);

/**
 * 글자가 같은 자리 — 등재된 것과 등재 밖을 **갈라서** 센다(⛔한 통으로 0 을 만들지 않는다).
 * ⚠️등재가 **썩었는지**도 같이 본다: 등재해 둔 짝이 실제로 더는 안 겹치면 **지워야 한다**.
 */
export function dupOf(rows = copy().rows) {
  const byText = new Map();
  for (const r of rows) {
    if (!byText.has(r.text)) byText.set(r.text, []);
    byText.get(r.text).push(r.n);
  }
  const all = [...byText.entries()].filter(([, ns]) => ns.length > 1)
    .map(([text, ns]) => ({ text, ns: ns.sort((a, b) => a - b) }));
  const isRegistered = (d) => DUP_REGISTERED.some((x) => x.text === d.text
    && x.ns.length === d.ns.length && x.ns.every((n, i) => n === d.ns[i]));
  const stale = DUP_REGISTERED.filter((x) => !all.some((d) => d.text === x.text
    && d.ns.length === x.ns.length && d.ns.every((n, i) => n === x.ns[i])));
  return { all, registered: all.filter(isRegistered), off: all.filter((d) => !isRegistered(d)), stale };
}

/** ★발주 번호 ↔ 재료표의 **나머지 115** — 집합으로 견준다(⛔수로 말고 집합). */
export function setCheck(byN = copy().byN, r = thisRound()) {
  const want = new Set(r.rest);
  const got = new Set(byN.keys());
  return {
    want,
    got,
    onlyOrder: [...got].filter((n) => !want.has(n)).sort((a, b) => a - b),
    onlyTable: [...want].filter((n) => !got.has(n)).sort((a, b) => a - b),
    same: got.size === want.size && [...got].every((n) => want.has(n)),
  };
}

/** 면으로 가른다 — 궁합 · 보드(재료표가 정한다 · ⛔손으로 안 센다). */
export function byFace(ns, table) {
  const out = {};
  for (const n of ns) {
    const f = table[n - 1].faces.join('+');
    out[f] = (out[f] || 0) + 1;
  }
  return out;
}

if (isMain(import.meta.url)) {
  const c = copy();
  const r = thisRound();
  const s = setCheck(c.byN, r);
  const p = seatPlan(c);
  const keys = stepKeys();
  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);

  console.log('');
  console.log(`  ${offConventionLine(offConventionOf(readdirSync(SUP))).replace(/\*\*/g, '')}`);
  console.log('');
  say('발주', orderPath('0240').replace(ROOT, '').replace(/\\/g, '/'));
  say('문구 표', c.tables.length);
  console.log('');
  console.log('| 무엇을 하는 자리 | 표 | 행 |');
  console.log('|---|---|---|');
  for (const k of KINDS) {
    console.log(`| ${k} | ${c.tables.filter((t) => t.kind === k).length} | **${c.byKind[k].length}** |`);
  }
  say('★합', c.rows.length);
  console.log('');
  say('재료표 나머지', r.rest.length);
  say('★집합이 같은가', s.same ? '**같다**' : '⛔**다르다**');
  if (!s.same) {
    if (s.onlyOrder.length) console.log(`   발주에만: ${s.onlyOrder.join(' ')}`);
    if (s.onlyTable.length) console.log(`   재료표에만: ${s.onlyTable.join(' ')}`);
  }
  say('`step.*` 키', keys.length);
  console.log('');
  const d = dupOf(c.rows);
  console.log('');
  say('★글자가 같은 자리', `${d.all.length}  (등재 ${d.registered.length} · ⛔등재 밖 ${d.off.length})`);
  for (const x of d.registered) console.log(`   ⚠️★등재 — #${x.ns.join(' ↔ #')} 「${x.text}」  ⛔고치지 않았다(감독 자리)`);
  for (const x of d.off) console.log(`   ⛔★등재 밖 — #${x.ns.join(' ↔ #')} 「${x.text}」`);
  if (d.stale.length) console.log(`   ⚠️★썩은 등재 ${d.stale.length} — 더는 안 겹친다(지워라)`);
  console.log('');
  say('★방향 판정', `**${p.word}**`);
  say('  방향을 타는 행', `${c.directional.length}  (${DIRECTIONAL_SECTIONS.join(' · ')})`);
  say('★앉힐 것', `${p.seatN.length}${p.ok ? '  (전부)' : `  ⛔보류 ${p.held.length} — 거꾸로 된 문장을 디스크에 안 만든다`}`);
  console.log('');
  console.log('⚠️ 안 본 것: 문장이 **좋은가**(감독 자리) · 오탈자(⛔안 고친다 · 값으로 묻는다) · `vi` · 표 밖의 문장 · **보드 렌즈 이름**.');
  console.log('');
  const ok = s.same && c.rows.length === r.rest.length;
  console.log(ok ? 'PASS' : 'FAIL');
  process.exit(ok ? 0 : 1);
}
