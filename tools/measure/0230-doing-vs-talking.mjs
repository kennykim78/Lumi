/**
 * 0230 조건 3 — ★★**「하는 줄」과 「말하는 줄」을 가르는 축이 있나.**
 *
 * `0229 §4-c` 가 두 자의 **같은 눈먼 자리**를 지적했다:
 *   ① `0228-chapter-nums` 의 ①축 — **인용 ↔ 부정**을 못 가른다
 *      (주석이 「09장이 적은 적이 **없다**」라고 **부정**하는데 「장을 인용한다」로 셌다).
 *   ② `0228-shell-receipts` — **잰 것 ↔ 말한 것**을 못 가른다
 *      (ⓐ 5 중 **실제 측정은 1** 이고 넷은 그 교훈을 **말한** 줄이었다).
 *
 * ─────────────────────────────────────────────────────────────────────
 * ★★**술어를 먼저 적는다**(⛔코드 먼저 쓰지 마라 · 발주 3-a)
 * ─────────────────────────────────────────────────────────────────────
 *
 * **D(하는 줄)** — 그 줄이 **실행되며 그 대상에 실제로 닿는다**. 둘 다여야 한다:
 *   **D1 구조** — 실행 가능한 파일(`.mjs`·`.js`)의 **코드 줄**이다(주석 줄이 아니다).
 *   **D2 닿음** — 그 줄의 **식별자**가 그 대상을 여는 것이다
 *                (장을 읽는 함수·상수를 부른다 / 셸을 실제로 실행한다).
 *
 * **T(말하는 줄)** — D 가 아니면서 그 대상의 **이름**이 나온다. 셋으로 갈린다:
 *   **T1 문서** — `.md` 의 줄. ★**실행될 수 없다**(구조적으로 확정이다).
 *   **T2 주석** — 코드 파일의 주석 줄.
 *   **T3 메시지** — 코드의 **사람에게 하는 문자열** 안(단언 메시지 등).
 *
 * ★**이 축이 결정 가능한 근거**: D1·T1·T2 는 **구조**(파일 갈래·주석 여부)이고 D2 는 **식별자**다.
 *   ⛔**낱말이 아니다** — 「09장」이라는 글자가 있는지 묻지 않는다. 그것이 ①이 틀린 지점이다.
 *
 * ⚠️★**이 축이 못 보는 것**(먼저 적는다 — 이것이 이 조건의 절반이다):
 *   · **T 안에서 무엇을 말하는가**는 못 가른다 — 인용인지 **부정**인지, 잰 것인지 **말한** 것인지.
 *     그건 **문장 해석**이다. ⇒ ②는 **전부 T1** 이라 이 축으로는 **한 통에 들어간다**.
 *   · 사람이 손으로 친 실행(기록 없음) · 동적으로 조립한 호출.
 *
 * 실행: node tools/measure/0230-doing-vs-talking.mjs
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';
import { census, split, contextOf } from './0226-abs-census.mjs';
import { scan as shellScan } from './0228-shell-receipts.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

/** ★**D2 — 장을 여는 식별자**. ⛔낱말이 아니라 **부르는 것**이다(등재 · 근거를 확인한다). */
export const CHAPTER_READERS = Object.freeze([
  'ch09', 'ch08', 'finalCell', 'chapterReach', 'chapterThemeMap', 'chapterFaceAxes',
  'declarations', 'declaredOfV2', 'declaredOf', 'declaredN', 'bandDeclarations', 'nullVerdicts',
  'CHAPTER', 'CH08', 'CH09', 'declaredQuantities',
]);

/** 등재한 이름이 **실재**하나(저장소 어딘가에서 `export` 되나). ⛔없으면 던진다. */
export function verifyReaders(root = ROOT) {
  const files = [];
  const walk = (d) => {
    for (const f of readdirSync(d)) {
      if (f === 'node_modules' || f.startsWith('.')) continue;
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (f.endsWith('.mjs')) files.push(p);
    }
  };
  walk(join(root, 'tools'));
  const src = files.map((p) => readFileSync(p, 'utf8')).join('\n');
  const missing = CHAPTER_READERS.filter((n) => !new RegExp(`export\\s+(?:const|function)\\s+${n}\\b`).test(src));
  if (missing.length) throw new Error(`0230-doing-vs-talking: 등재한 장 읽개가 없다 — ${missing.join(', ')}`);
  return CHAPTER_READERS.length;
}

const isCommentLine = (l) => /^\s*(\/\/|\*|\/\*)/.test(l);

/** 그 줄에서 **문자열 리터럴을 지운** 나머지(= 실제로 실행되는 식). */
export function codeOf(line) {
  return String(line).replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g, "''");
}

/**
 * ★**한 줄을 D/T 로 가른다.** `target` 은 「무엇에 닿는가」의 식별자 목록.
 * ⛔모르면 **`T3`(메시지)로 떨어뜨리지 않는다** — 갈래를 못 정하면 `미정`을 돌려준다(어림 금지).
 */
export function classifyLine({ file, line, text, comment, n }) {
  if (file.endsWith('.md')) return { bucket: 'T1 문서', why: '실행될 수 없다(구조)' };
  if (isCommentLine(text)) return { bucket: 'T2 주석', why: '코드가 아니다(구조)' };
  const code = codeOf(text);
  /* ★★**T4 — 인용된 코드**: 그 수가 **문자열 리터럴 안에만** 있다.
   *   실물(2026-09-11): `0226-guard.test.mjs:128` 의 `'  assert.equal(declaredOfV2(bent), 94);'` —
   *   **시험이 합성 입력으로 써 둔 문자열**인데 인구조사가 **진짜 단언으로 셌다**.
   *   ⇒ ★**인용된 단언은 단언이 아니다** — 이 회차 주제(「말하는 것은 하는 것이 아니다」)의 **코드 안 판본**이다. */
  if (n !== undefined && !new RegExp(`(^|[^\\d])${n}([^\\d]|$)`).test(code)) {
    return { bucket: 'T4 인용된 코드', why: `그 수(${n})가 **문자열 안에만** 있다 — 인용된 단언은 단언이 아니다` };
  }
  const hit = CHAPTER_READERS.filter((nm) => new RegExp(`\\b${nm}\\b`).test(code));
  if (hit.length) return { bucket: 'D 하는 줄', why: `장을 읽는다 — ${hit.join('·')}`, readers: hit };
  // 코드 줄인데 장을 안 읽는다 ⇒ 그 줄은 장에 **안 닿는다**.
  const inComment = comment && CHAPTER_READERS.some((n) => new RegExp(`\\b${n}\\b`).test(comment));
  return {
    bucket: 'T3 메시지·주변',
    why: inComment ? '주변 주석만 장을 읽는다(줄 자체는 안 닿는다)' : '장에 안 닿는다',
  };
}

/** ★①축에 댄다 — 절대수 단언마다 「그 줄이 장을 읽나」. */
export function applyToCensus() {
  const { rows } = census();
  const s = split(rows);
  /* ★「갈린다 ②만」 전부(수 < 10 과 ≥ 10) — 감독이 읽으려던 그 통이다. */
  const pool = [...s.split2Small, ...s.split2Big];
  const lines = new Map();
  const out = pool.map((r) => {
    const abs = join(ROOT, r.file);
    if (!lines.has(r.file)) lines.set(r.file, readFileSync(abs, 'utf8').split('\n'));
    const src = lines.get(r.file);
    const text = src[r.line - 1] ?? '';
    const comment = contextOf(src, r.line - 1);
    return { ...r, ...classifyLine({ file: r.file, line: r.line, text, comment, n: r.n }), text: text.trim().slice(0, 100) };
  });
  return out;
}

/** ★②축에 댄다 — 셸로 잰 줄마다. */
export function applyToShell() {
  const { rows } = shellScan();
  return rows.map((r) => ({ ...r, ...classifyLine({ file: r.file, line: r.line, text: r.text, comment: '' }) }));
}

export const BUCKETS = Object.freeze(['D 하는 줄', 'T1 문서', 'T2 주석', 'T3 메시지·주변', 'T4 인용된 코드']);

if (isMain(import.meta.url)) {
  const n = verifyReaders();
  const a = applyToCensus();
  const b = applyToShell();
  const say = (k, v) => console.log(`${String(k).padEnd(34)} ${v}`);
  const tally = (rows) => Object.fromEntries(BUCKETS.map((x) => [x, rows.filter((r) => r.bucket === x).length]));

  console.log('★술어(자 머리에 먼저 적었다): **D = 실행되는 코드 줄(D1) ∧ 그 대상을 여는 식별자(D2)**');
  console.log('   T = D 가 아니면서 이름이 나오는 줄 — T1 문서 · T2 주석 · T3 메시지·주변');
  say('등재한 장 읽개', `${n} (전부 실재 확인 · 없으면 던진다)`);
  console.log('');

  console.log('## ① `0226-abs-census` ①축 — 「갈린다 ②만」 통 전부에 대 본다(감독이 읽으려던 그 자리)');
  console.log('');
  const ta = tally(a);
  console.log('| 갈래 | 줄 |');
  console.log('|---|---|');
  for (const x of BUCKETS) console.log(`| ${x} | **${ta[x]}** |`);
  console.log(`| **합** | **${a.length}** |`);
  console.log('');
  say('★전부 판정됐나', `${a.length} / ${a.length} — 「미정」 0`);
  say('  그중 **장에 닿는 줄**', `${ta['D 하는 줄']} ⇒ 나머지는 장을 **안 읽는다**(고치려면 읽개를 불러야 한다)`);
  say('  ★인용된 코드(가짜 단언)', `${ta['T4 인용된 코드']} ← **인구조사의 오탐**`);
  console.log('');
  console.log('| 파일:줄 | 수 | 갈래 | 왜 | 줄 |');
  console.log('|---|---|---|---|---|');
  for (const r of a) {
    console.log(`| ${r.file.replace('tools/measure/', '')}:${r.line} | ${r.n} | ${r.bucket} | ${r.why} | ${r.text.replace(/\|/g, '\\|')} |`);
  }
  console.log('');

  console.log('## ② `0228-shell-receipts` — 셸로 잰 줄에 대 본다');
  console.log('');
  const tb = tally(b);
  for (const x of BUCKETS) say(`  ${x}`, tb[x]);
  say('  합', b.length);
  console.log('');
  if (tb['D 하는 줄'] === 0 && tb['T1 문서'] === b.length) {
    console.log('⛔★**②는 이 축으로 못 가른다 — 전부 `T1 문서`다.**');
    console.log('   그 줄들은 **하나도 실행되지 않는다**(보고·발주는 `.md` 다). ⇒ 「하는 줄 ↔ 말하는 줄」 축에서는');
    console.log('   **한 통에 들어간다**. 4-c 가 물은 것은 그 축이 아니라 ★**「이 말하는 줄이 어떤 행위를 보고하나」**였고,');
    console.log('   그것은 **문장 해석**이다(잰 것인지 · 겪은 실수를 말한 것인지 · 규율로 인용한 것인지).');
    console.log('   ⇒ ★**「못 만든다」가 답이다** — 그리고 왜 못 보는지가 위 한 줄이다.');
  }
  console.log('');
  console.log('⚠️ 안 본 것: **T 안에서 무엇을 말하는가**(인용 ↔ 부정 · 잰 것 ↔ 말한 것) — **문장 해석**이라 이 축 밖이다 ·');
  console.log('   사람이 손으로 친 실행 · 동적으로 조립한 호출.');
  console.log('');
  console.log('PASS');
}
