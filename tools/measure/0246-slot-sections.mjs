#!/usr/bin/env node
/**
 * 0246 조건 4-c — ★**절반짜리 자**: 「**한 장 안에서 같은 슬롯 이름이 두 절 이상에 나오는 자리**」를 **후보로만** 낸다.
 *
 * ★**왜 절반인가**(감독 `0246 §1-ⓖ`) — 말을 보는 자는 오탐이 사람의 읽는 비용을 먹는다. 그래서 **판정은 안 한다.**
 *   ⇒ 자가 할 수 있는 절반(**같은 이름이 두 절에 나온다**)만 하고, **읽는 것은 감독**이다(`README §8-b 10` ①).
 *   ⛔수를 안 본다 · ⛔고치지 않는다 · ⛔자동 판정 금지.
 *
 * ── ★단위(상수 ④) ─────────────────────────────────────────────────────
 *   · **슬롯 이름** 하나 = 09장 §2 표 첫 칸(범위 펼침 포함)과 §2-d 표 첫 칸에서 읽은 `{…}` 토큰 한 개
 *     — ⛔손 목록 0. **펼치기 전 토큰**(`{q_couple1..4}` · `{r_*}`)도 같이 센다(장이 그 꼴로 쓰기 때문이다).
 *   · **절** 하나 = `## ` 또는 `### ` 로 시작하는 줄부터 다음 그런 줄 앞까지.
 *   · ★**후보** 하나 = **(장 · 슬롯 이름) 한 쌍**이 **서로 다른 절 둘 이상**에 나온 것.
 *
 * ── ⚠️★**이 잣대가 못 보는 꼴**(산출에 같이 찍는다) ──────────────────────
 *   · ★★**산문끼리의 반박** — 슬롯 **이름 없이** 말이 갈리는 자리(07장 §1 ↔ §4 는 `{…}` 이 아니라 **`aToB` 라는 필드 이름**과
 *     「주는 것」이라는 **말**이 갈렸다). 이 자는 그 쌍을 **원리적으로 못 문다**.
 *   · 「두 절에 나온다」 ≠ 「두 절이 다른 말을 한다」 — **대부분은 같은 말을 되풀이하는 것**이다. 후보는 **읽을 자리**이지 결함이 아니다.
 *   · 장 **밖**(보고서·도구 주석)의 반박 · 슬롯이 아닌 이름(필드 `today.favor` · 층 `natal`)의 반박.
 *
 * 실행: node tools/measure/0246-slot-sections.mjs
 */
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { mdTable, expandSlots } from '../ds-bundle.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const SPEC = join(ROOT, '.Lumi_doc/spec-v2');
const die = (msg) => { throw new Error(`0246-slot-sections: ${msg}`); };

/** ★슬롯 이름 — 09장 §2·§2-d 표 첫 칸에서 **읽는다**. 펼친 이름 + 펼치기 전 토큰. */
export function slotNames(md = readFileSync(join(SPEC, '09-domain-experience-projection.md'), 'utf8')) {
  const cells = [...mdTable(md, '## 2. 슬롯').body, ...mdTable(md, '## 2-d.').body].map((r) => String(r[0]));
  const expanded = cells.flatMap((c) => expandSlots(c));
  const raw = cells.flatMap((c) => c.match(/\{[^}]+\}/g) || []);
  const names = [...new Set([...expanded, ...raw])].sort();
  if (names.length < 20) die(`슬롯 이름이 ${names.length} 뿐이다 — 표를 못 읽고 있다`);
  return names;
}

/** 절 — `## `·`### ` 줄. 첫 절 앞은 `(머리)`. */
export function sectionsOf(body) {
  const out = [];
  body.split('\n').forEach((line, i) => {
    const m = /^(#{2,3})\s+(.+)$/.exec(line);
    if (m) out.push({ line: i + 1, title: m[2].trim() });
  });
  return out;
}

const sectionAt = (secs, line) => {
  let cur = '(머리)';
  for (const s of secs) { if (s.line <= line) cur = s.title; else break; }
  return cur;
};

/**
 * ★**한 장**을 훑는다 — 순수(시험이 합성 장을 먹인다).
 * @returns {{hits:number, cands:Array<{slot:string, sections:string[], lines:number[]}>}}
 */
export function scanChapter(body, names) {
  const secs = sectionsOf(body);
  const bySlot = new Map();
  let hits = 0;
  body.split('\n').forEach((line, i) => {
    for (const n of names) {
      if (!line.includes(n)) continue;
      hits += 1;
      if (!bySlot.has(n)) bySlot.set(n, new Map());
      const sec = sectionAt(secs, i + 1);
      const m = bySlot.get(n);
      if (!m.has(sec)) m.set(sec, []);
      m.get(sec).push(i + 1);
    }
  });
  const cands = [...bySlot.entries()]
    .filter(([, m]) => m.size >= 2)
    .map(([slot, m]) => ({ slot, sections: [...m.keys()], lines: [...m.values()].map((ls) => ls[0]) }));
  return { hits, slotsSeen: bySlot.size, cands };
}

export function scanAll(names = slotNames()) {
  const files = readdirSync(SPEC).filter((f) => f.endsWith('.md')).sort();
  const out = [];
  let hits = 0;
  const seen = new Set();
  for (const f of files) {
    const body = readFileSync(join(SPEC, f), 'utf8');
    const r = scanChapter(body, names);
    hits += r.hits;
    for (const c of r.cands) out.push({ file: f, ...c });
    for (const n of names) if (body.includes(n)) seen.add(n);
  }
  return { files: files.length, names: names.length, namesSeen: seen.size, namesNeverSeen: names.filter((n) => !seen.has(n)), hits, cands: out };
}

/** ★**뮤테이션** — 합성 장에서 두 절에 나오면 **문다**, 한 절이면 **안 문다**. */
export function selfTest() {
  const names = ['{fake_a}', '{fake_b}'];
  const two = ['## 1. 앞', '`{fake_a}` 는 셋', '## 2. 뒤', '`{fake_a}` 는 다섯', '`{fake_b}` 는 하나'].join('\n');
  const one = ['## 1. 앞', '`{fake_a}` 는 셋', '`{fake_a}` 는 또 셋'].join('\n');
  const a = scanChapter(two, names);
  const b = scanChapter(one, names);
  return { bitesTwo: a.cands.length === 1 && a.cands[0].slot === '{fake_a}', silentOne: b.cands.length === 0 };
}

/**
 * ★**4-b** — `README §8-b` 에 **10번**이 들었나(⛔감독이 넣었다고 믿지 않고 **읽는다** · `0245` 가 한 그대로).
 * 절 = `### 8-b.` 줄 다음부터 다음 `##`/`###` 앞까지 · 번호 줄 = `N. ` 로 시작하는 줄.
 */
export function ruleTen(md = readFileSync(join(ROOT, '.Lumi_doc/supervisor/README.md'), 'utf8')) {
  const lines = md.split('\n');
  const start = lines.findIndex((l) => /^###\s+8-b\./.test(l));
  if (start < 0) die('README 에서 `### 8-b.` 절을 못 찾았다');
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i += 1) { if (/^#{2,3}\s/.test(lines[i])) { end = i; break; } }
  const body = lines.slice(start + 1, end).map((l, i) => ({ l, line: start + 2 + i }));
  const numbered = body.filter((x) => /^[0-9]+\.\s/.test(x.l));
  const ten = numbered.filter((x) => /^10\.\s/.test(x.l));
  return {
    count: ten.length,
    line: ten.length ? ten[0].line : null,
    numbers: numbered.map((x) => Number(x.l.split('.')[0])),
    saysBoth: ten.length === 1 && ten[0].l.includes('같은 것을 말하는') && ten[0].l.includes('읽는 자'),
  };
}

export const BLIND = Object.freeze([
  '★★**산문끼리의 반박** — 슬롯 이름 없이 말이 갈리는 자리(07장 §1↔§4 = 필드 이름 `aToB` 와 「주는 것」이라는 **말**) — ⛔원리적으로 못 문다',
  '「두 절에 나온다」 ≠ 「두 절이 다른 말을 한다」 — 대부분은 되풀이다 · **후보이지 결함이 아니다**',
  '장 밖(보고서·도구 주석) · 슬롯이 아닌 이름(필드·층)의 반박',
]);

export function report(s = scanAll(), st = selfTest()) {
  const L = [];
  L.push('# 한 장 안에서 같은 슬롯 이름이 두 절 이상에 나오는 자리 (생성물 · `0246` 조건 4-c)');
  L.push('');
  L.push('> `node tools/measure/0246-slot-sections.mjs` 가 만든 **생성물**입니다.');
  L.push('> ⛔**후보만** — 수를 안 봤고 · 고치지 않았고 · 판정하지 않았습니다. **읽는 것은 감독**입니다.');
  L.push('');
  L.push('## ⚠️★이 잣대가 **못 보는 꼴**');
  L.push('');
  for (const b of BLIND) L.push(`- ${b}`);
  L.push('');
  L.push('## 분모');
  L.push('');
  L.push('| 무엇 | 값 |');
  L.push('|---|---|');
  L.push(`| 훑은 장 | **${s.files}** |`);
  L.push(`| 슬롯 이름(09장 §2·§2-d 에서 읽음 · 펼친 것 + 펼치기 전 토큰) | **${s.names}** |`);
  L.push(`| 장에 한 번이라도 나온 이름 | ${s.namesSeen} · ⚠️한 번도 안 나온 것 ${s.namesNeverSeen.length}(${s.namesNeverSeen.join(' ') || '없음'}) |`);
  L.push(`| 이름이 나온 줄(겹쳐 셈) | ${s.hits} |`);
  L.push(`| ★**후보**(장 · 슬롯 쌍) | ★**${s.cands.length}** |`);
  L.push(`| 잣대가 살아 있나 | 두 절 → ${st.bitesTwo ? '문다' : '⛔안 문다'} · 한 절 → ${st.silentOne ? '안 문다' : '⛔문다'} |`);
  L.push('');
  L.push('## ★후보');
  L.push('');
  L.push('| 장 | 슬롯 | 절 수 | 절(첫 줄) |');
  L.push('|---|---|---|---|');
  for (const c of s.cands) {
    L.push(`| \`${c.file}\` | \`${c.slot}\` | ${c.sections.length} | ${c.sections.map((t, i) => `${t.replace(/\|/g, '\\|')} :${c.lines[i]}`).join(' · ')} |`);
  }
  return L.join('\n');
}

if (isMain(import.meta.url)) {
  const s = scanAll();
  const st = selfTest();
  const say = (k, v) => console.log(`${String(k).padEnd(34)} ${v}`);
  mkdirSync(join(ROOT, '_workspace/0246'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0246/slot-sections.md'), `${report(s, st)}\n`, 'utf8');
  console.log('');
  console.log('  ⛔후보만 — 수를 안 봤고 · 고치지 않았고 · 판정하지 않았다.');
  for (const b of BLIND) console.log(`  ⚠️못 보는 꼴: ${b}`);
  console.log('');
  say('훑은 장', s.files);
  say('슬롯 이름', `${s.names}  (장에 나온 것 ${s.namesSeen} · 안 나온 것 ${s.namesNeverSeen.length})`);
  say('이름이 나온 줄', s.hits);
  say('★후보(장 · 슬롯)', s.cands.length);
  const byFile = s.cands.reduce((b, c) => { b[c.file] = (b[c.file] || 0) + 1; return b; }, {});
  for (const [f, n] of Object.entries(byFile)) console.log(`     · ${f} ${n}`);
  say('잣대가 살아 있나', `${st.bitesTwo ? '두 절을 문다' : '⛔두 절을 못 문다'} · ${st.silentOne ? '한 절은 안 문다' : '⛔한 절도 문다'}`);
  say('산출', '_workspace/0246/slot-sections.md');
  console.log('');
  console.log(st.bitesTwo && st.silentOne ? 'PASS' : '⛔FAIL — 잣대가 죽었다');
  process.exit(st.bitesTwo && st.silentOne ? 0 : 1);
}
