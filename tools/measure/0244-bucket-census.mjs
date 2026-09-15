#!/usr/bin/env node
/**
 * 0244 조건 2 — ★**첫 통을 고를 분모**(⛔고르지 마라 · **재기만**).
 *
 * ★**고르는 것은 감독이고 재는 것은 자다.** 이 자가 내는 것은 넷이다:
 *   **2-a** 파일 22 를 한 줄씩 · **2-b** ★**파일끼리 슬롯을 공유하나**(= 따로 못 가는 덩어리) ·
 *   **2-c** 가장 작은 독립 덩어리 · **2-d** ⛔**NOT BUILD v2 를 뺀 진짜 분모**.
 *
 * ★★**2-b 가 이 회차가 사는 이유다** — 덩어리가 **하나**면 「통 단위로 나눈다」가 **불가능**하고
 *   배선 계획을 처음부터 다시 짜야 한다.
 *
 * ── ★단위(상수 ④ 확장) ────────────────────────────────────────────────
 *   · **파일** 하나 = `content/ko/*.json` 한 개.
 *   · **셀** 하나 = 그 안의 **한글이 든 리프 문자열** 한 개.
 *   · **슬롯** 하나 = 09장 §2 의 **자리 이름** 한 개(`{signal}` 꼴).
 *   · **걸음 키** 하나 = `content/ko/_v2/step.json` 의 **키** 한 개.
 *   · ★**덩어리** 하나 = 슬롯을 공유해 **따로 못 가는 파일 집합** 한 개.
 *
 * ⚠️**못 보는 것**: 어느 파일부터 갈지(⛔**감독 자리**) · 셀 내용 · `vi` ·
 *   ★**「같은 슬롯을 가리킨다」가 곧 「같이 고쳐야 한다」인가** — 그것은 **판단**이고 이 자는 **형태만** 본다.
 *
 * 실행: node tools/measure/0244-bucket-census.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { rows } from './0198-cell-map.mjs';
import { material, screenRows } from './0234-step-material.mjs';
import { packKeys } from './0242-wiring-denominator.mjs';
import { keysOf } from './0214-copy-budget.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const die = (msg) => { throw new Error(`0244-bucket-census: ${msg}`); };

/**
 * ★**NOT BUILD v2** — 09장 §2-b 의 「처분」 칸이 그렇게 적은 화면.
 * ⛔손으로 안 적는다 — **장에서 읽는다**(그 표가 바뀌면 이 수도 따라 바뀐다).
 */
export function notBuildScreens(sr = screenRows()) {
  return sr.filter((r) => /NOT BUILD/.test(String(r.disposal))).map((r) => r.screen.trim());
}

/**
 * 규칙 id → NOT BUILD 인가. ⛔화면 이름과 규칙 id 가 **다른 말**이라 다리를 놓는다.
 * ★다리는 **목록**이고, 목록에 없는 것은 **아니라고** 말한다(⛔조용한 폴백 0).
 */
export const NOT_BUILD_RULES = Object.freeze({
  'd-timeline': '시간대(아침~밤)',
  'd-numerology': '수비학 · 별자리',
  'd-starsign': '수비학 · 별자리',
  'd-lucky': '럭키 · 파티 intro/outro',
  'd-party': '럭키 · 파티 intro/outro',
});

/** 셀에서 슬롯 이름들을 뽑는다 — `'{a} / {b}'` 꼴을 가른다. */
const slotsIn = (s) => String(s || '').split('/').map((x) => x.trim()).filter((x) => /^\{.+\}$/.test(x));

/** ★**2-a — 파일 한 줄씩.** */
export function perFile() {
  const table = material(400).table;
  const stepKeysArr = packKeys().filter((k) => k.startsWith('step.'));
  /* ★`0253` — 박아 둔 230 이 `{attract}` 5 → 4 에 낡았다 ⇒ **장이 선언한 걸음 수**와 견준다(재료표도 같은 장이다). */
  const declaredStep = keysOf().filter((k) => k.startsWith('step.')).length;
  if (stepKeysArr.length !== declaredStep || table.length !== declaredStep) {
    die(`걸음 키 ${stepKeysArr.length} · 재료표 ${table.length} 가 09장 선언 ${declaredStep} 과 다르다`);
  }
  const sr = screenRows();
  const nb = new Set(notBuildScreens(sr));

  const byFile = new Map();
  for (const r of rows) {
    if (!byFile.has(r.file)) byFile.set(r.file, { file: r.file, cells: 0, inScope: 0, slots: new Set(), rules: new Set(), faces: new Set(), verdicts: {} });
    const b = byFile.get(r.file);
    b.cells += 1;
    b.verdicts[r.verdict] = (b.verdicts[r.verdict] || 0) + 1;
    if (r.verdict !== 'X') b.inScope += 1;
    b.rules.add(r.rule);
    if (r.face) b.faces.add(r.face);
    for (const s of slotsIn(r.slot)) b.slots.add(s);
  }
  /* ★각 파일이 **다투는 걸음 키** — 그 파일이 가리킨 슬롯을 쓰는 걸음 행. */
  for (const b of byFile.values()) {
    b.stepKeys = table.reduce((n, row) => n + (b.slots.has(row.slot) ? 1 : 0), 0);
    b.notBuild = [...b.rules].some((id) => id in NOT_BUILD_RULES);
    b.screens = [...new Set([...b.rules].map((id) => NOT_BUILD_RULES[id]).filter(Boolean))];
  }
  return [...byFile.values()].sort((a, b) => b.inScope - a.inScope);
}

/**
 * ★★**2-b — 덩어리.** 두 파일이 **같은 슬롯**을 가리키면 **따로 못 간다** ⇒ 같은 덩어리.
 * ⛔슬롯을 안 가리키는 파일(ⓒ·ⓓ·⛔만 있는 파일)은 **혼자 선다** — 그것도 덩어리 하나로 센다(세서 적는다).
 */
export function clusters(files = perFile()) {
  const parent = new Map(files.map((f) => [f.file, f.file]));
  const find = (x) => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x); } return x; };
  const union = (a, b) => { const ra = find(a); const rb = find(b); if (ra !== rb) parent.set(ra, rb); };
  const bySlot = new Map();
  for (const f of files) for (const s of f.slots) { if (!bySlot.has(s)) bySlot.set(s, []); bySlot.get(s).push(f.file); }
  const shared = [];
  for (const [s, fs] of bySlot) { if (fs.length > 1) { shared.push({ slot: s, files: [...fs].sort() }); for (let i = 1; i < fs.length; i += 1) union(fs[0], fs[i]); } }
  const groups = new Map();
  for (const f of files) {
    const root = find(f.file);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(f);
  }
  const list = [...groups.values()].map((g) => ({
    files: g.map((f) => f.file).sort(),
    fileCount: g.length,
    cells: g.reduce((n, f) => n + f.inScope, 0),
    slots: [...new Set(g.flatMap((f) => [...f.slots]))].sort(),
    stepKeys: 0,
    allNotBuild: g.every((f) => f.notBuild),
  })).sort((a, b) => a.cells - b.cells);
  const table = material(400).table;
  for (const c of list) { const set = new Set(c.slots); c.stepKeys = table.reduce((n, row) => n + (set.has(row.slot) ? 1 : 0), 0); }
  return { list, shared: shared.sort((a, b) => b.files.length - a.files.length), sharedCount: shared.length };
}

/** ★**2-d — NOT BUILD v2 를 뺀 진짜 분모.** */
export function realDenominator(files = perFile()) {
  const nb = files.filter((f) => f.notBuild);
  const keep = files.filter((f) => !f.notBuild);
  /* ★★**「분모」도 단위가 둘이다**(상수 ④ 확장) — ⛔한 수로 답하면 또 섞인다:
   *   ① **셀 전부**(ⓐ+ⓑ+ⓒ+ⓓ) 에서 NOT BUILD 를 뺀 것
   *   ② ★**슬롯이 있는 셀**(ⓐ+ⓑ) 에서 NOT BUILD 를 뺀 것 — **갈아 끼울 것**이 이쪽이다.
   *   (ⓒ·ⓓ 는 **새 키가 없다** — 걷어내기는 해도 **갈아 끼울 자리가 없다**.) */
  const nbFiles = new Set(nb.map((f) => f.file));
  const withSlot = rows.filter((r) => r.verdict === 'A' || r.verdict === 'B');
  const withSlotKeep = withSlot.filter((r) => !nbFiles.has(r.file));
  return {
    all: files.reduce((n, f) => n + f.inScope, 0),
    notBuildCells: nb.reduce((n, f) => n + f.inScope, 0),
    notBuildFiles: nb.map((f) => f.file).sort(),
    real: keep.reduce((n, f) => n + f.inScope, 0),
    keepFiles: keep.length,
    withSlot: withSlot.length,
    withSlotReal: withSlotKeep.length,
  };
}

export function report() {
  const files = perFile();
  const cl = clusters(files);
  const rd = realDenominator(files);
  const sr = screenRows();
  const L = [];
  L.push('# 첫 통을 고를 분모 (생성물 · `0244` 조건 2)');
  L.push('');
  L.push('> `node tools/measure/0244-bucket-census.mjs` 가 만든 **생성물**입니다.');
  L.push('> ⛔**고르지 않았습니다 — 쟀습니다.** 고르는 것은 감독 자리입니다.');
  L.push('');
  L.push('## ★먼저 — 단위 (상수 ④ 확장)');
  L.push('');
  L.push('| 말 | 하나가 무엇인가 |');
  L.push('|---|---|');
  L.push('| **파일** | `content/ko/*.json` 한 개 |');
  L.push('| **셀** | 그 안의 **한글이 든 리프 문자열** 한 개 |');
  L.push('| **슬롯** | 09장 §2 의 **자리 이름** 한 개(`{signal}` 꼴) |');
  L.push('| **걸음 키** | `content/ko/_v2/step.json` 의 **키** 한 개 |');
  L.push('| ★**덩어리** | 슬롯을 공유해 **따로 못 가는 파일 집합** 한 개 |');
  L.push('');
  L.push(`## 2-a 파일 **${files.length}** — 한 줄씩`);
  L.push('');
  L.push('| 파일 | 셀(대상) | 셀(전부) | 슬롯 | 다투는 걸음 키 | 면 | NOT BUILD v2 |');
  L.push('|---|---|---|---|---|---|---|');
  for (const f of files) {
    L.push(`| \`${f.file}\` | **${f.inScope}** | ${f.cells} | ${f.slots.size ? [...f.slots].sort().join(' ') : '⛔없음'} `
      + `| ${f.stepKeys} | ${[...f.faces].sort().join('·') || '—'} | ${f.notBuild ? `★**그렇다**(${f.screens.join(' · ')})` : '아니다'} |`);
  }
  L.push(`| **합** | **${files.reduce((n, f) => n + f.inScope, 0)}** | ${files.reduce((n, f) => n + f.cells, 0)} | | | | |`);
  L.push('');
  L.push('## 2-b ★★**파일끼리 슬롯을 공유하나** — 따로 갈 수 있나');
  L.push('');
  L.push(`★**공유 슬롯 ${cl.sharedCount}** · ★★**덩어리 ${cl.list.length}**.`);
  L.push('');
  if (cl.list.length === 1) {
    L.push('⛔★★★**덩어리가 하나다 — 「통 단위로 나눈다」가 불가능하다.** 배선 계획을 처음부터 다시 짜야 한다.');
  } else {
    L.push(`⇒ ★**통 단위로 나눌 수 있다** — 덩어리 **${cl.list.length}** 개가 서로 **슬롯을 안 나눈다**.`);
  }
  L.push('');
  L.push('| # | 파일 | 파일 수 | 셀 | 슬롯 | 걸음 키 | 전부 NOT BUILD |');
  L.push('|---|---|---|---|---|---|---|');
  cl.list.forEach((c, i) => {
    L.push(`| ${i + 1} | ${c.files.map((f) => `\`${f}\``).join(' ')} | ${c.fileCount} | **${c.cells}** | ${c.slots.length} | ${c.stepKeys} | ${c.allNotBuild ? '★그렇다' : '아니다'} |`);
  });
  L.push('');
  L.push('### 공유 슬롯 — **어느 파일이 묶이나**');
  L.push('');
  L.push('| 슬롯 | 파일 |');
  L.push('|---|---|');
  for (const s of cl.shared) L.push(`| \`${s.slot}\` | ${s.files.map((f) => `\`${f}\``).join(' · ')} |`);
  L.push('');
  L.push('⚠️★**「같은 슬롯을 가리킨다」가 곧 「같이 고쳐야 한다」인가는 이 자가 안 본다** — 그것은 **판단**이고,');
  L.push('자는 **형태만** 본다. ⛔그래서 덩어리는 **상한**이다(실제로는 더 잘게 갈릴 수 있다).');
  L.push('');
  /* ★★**셀 0 인 덩어리를 빼고 센다** — 첫 판이 `legal`(대상 아님 · 셀 0)을 「가장 작은 것」으로 냈다.
   *   ⛔**배선할 것이 없는 덩어리는 「가장 작은 통」이 아니다.** 뺀 것을 **세서 적는다**. */
  const empty = cl.list.filter((c) => c.cells === 0);
  const candidates = cl.list.filter((c) => c.cells > 0 && !c.allNotBuild);
  const smallest = candidates[0];
  L.push('## 2-c ★가장 작은 **독립 덩어리**');
  L.push('');
  L.push(`⛔**뺀 것 둘을 세서 적는다**: 셀이 **0** 인 덩어리 **${empty.length}**(${empty.map((c) => `\`${c.files.join('+')}\``).join(' · ') || '없음'}) ·`);
  L.push(`**전부 NOT BUILD v2** 인 덩어리 **${cl.list.filter((c) => c.allNotBuild && c.cells > 0).length}**.`);
  L.push(`⇒ 남은 후보 덩어리 **${candidates.length}**.`);
  L.push('');
  if (!smallest) {
    L.push('⛔**NOT BUILD 가 아닌 덩어리가 없다.**');
  } else {
    L.push('| 무엇 | 값 |');
    L.push('|---|---|');
    L.push(`| 파일 | ${smallest.files.map((f) => `\`${f}\``).join(' · ')} |`);
    L.push(`| 파일 수 | **${smallest.fileCount}** |`);
    L.push(`| 셀 | **${smallest.cells}** |`);
    L.push(`| 슬롯 | **${smallest.slots.length}** (${smallest.slots.join(' ') || '⛔없음'}) |`);
    L.push(`| 걸음 키 | **${smallest.stepKeys}** |`);
    L.push('');
    L.push('⛔**추천이 아니다 — 값이다.** 고르는 것은 감독 자리다.');
  }
  L.push('');
  L.push('## 2-d ⛔**NOT BUILD v2 를 뺀 진짜 분모**');
  L.push('');
  L.push(`09장 §2-b 의 「처분」 칸이 **NOT BUILD v2** 라고 적은 화면: ${notBuildScreens(sr).map((s) => `\`${s}\``).join(' · ')}`);
  L.push('⛔손으로 안 적었다 — **장에서 읽었다**(그 표가 바뀌면 이 수도 따라 바뀐다).');
  L.push('');
  L.push('| 무엇 | 셀 |');
  L.push('|---|---|');
  L.push(`| 옛 스트림 대상 셀(전부) | ${rd.all} |`);
  L.push(`| ⛔NOT BUILD v2 | **${rd.notBuildCells}** (${rd.notBuildFiles.map((f) => `\`${f}\``).join(' · ')}) |`);
  L.push(`| ★**진짜 분모 ①**(셀 전부에서 뺌) | ★**${rd.real}** (파일 ${rd.keepFiles}) |`);
  L.push('');
  L.push('⚠️★★**「분모」도 단위가 둘이다** — ⛔한 수로 답하면 또 섞인다:');
  L.push('');
  L.push('| 읽기 | 무엇을 세나 | 값 |');
  L.push('|---|---|---|');
  L.push(`| ① **걷어낼 것** | 화면에서 **사라져야 할** 옛 셀(ⓐ+ⓑ+ⓒ+ⓓ) | **${rd.real}** |`);
  L.push(`| ★② **갈아 끼울 것** | 그중 **새 키가 있는 것**(ⓐ+ⓑ) | ★**${rd.withSlotReal}** |`);
  L.push('');
  L.push('★**ⓒ·ⓓ 는 새 키가 없다** — **걷어내기는 해도 갈아 끼울 자리가 없다**.');
  L.push(`(NOT BUILD 빼기 전 슬롯 있는 셀 ${rd.withSlot} · 뺀 뒤 ${rd.withSlotReal}.)`);
  L.push('');
  L.push('## ⚠️안 본 것');
  L.push('');
  L.push('- ★**어느 파일부터 갈지** — ⛔**감독 자리**다.');
  L.push('- ★**「같은 슬롯 = 같이 고쳐야 한다」인가** — **판단**이라 안 본다. ⇒ 덩어리는 **상한**이다.');
  L.push('- 셀 **내용** · `vi` · 화면 렌더.');
  L.push('- ★**NOT BUILD 다리는 목록이다** — 규칙 id ↔ 화면 이름이 **다른 말**이라 손으로 이었고, 목록에 없으면 **아니라고** 말한다.');
  return { L: L.join('\n'), files, cl, rd };
}

if (isMain(import.meta.url)) {
  const r = report();
  const say = (k, v) => console.log(`${String(k).padEnd(32)} ${v}`);
  mkdirSync(join(ROOT, '_workspace/0244'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0244/bucket-census.md'), `${r.L}\n`, 'utf8');

  console.log('');
  console.log('  ⛔**고르지 않았다 — 쟀다.** 고르는 것은 감독 자리다.');
  console.log('');
  say('2-a 파일', r.files.length);
  say('    대상 셀 합', r.files.reduce((n, f) => n + f.inScope, 0));
  console.log('');
  say('2-b ★공유 슬롯', r.cl.sharedCount);
  say('    ★★덩어리', `${r.cl.list.length}  ${r.cl.list.length === 1 ? '⛔**하나다 — 통 단위로 못 나눈다**' : '(따로 갈 수 있다)'}`);
  console.log('');
  const empty = r.cl.list.filter((c) => c.cells === 0);
  const candidates = r.cl.list.filter((c) => c.cells > 0 && !c.allNotBuild);
  const smallest = candidates[0];
  say('2-c ⛔뺀 덩어리', `셀 0 인 것 ${empty.length}(${empty.map((c) => c.files.join('+')).join(' · ') || '없음'}) · 전부 NOT BUILD ${r.cl.list.filter((c) => c.allNotBuild && c.cells > 0).length}`);
  say('    남은 후보 덩어리', candidates.length);
  if (smallest) {
    say('    ★가장 작은 것', `파일 ${smallest.fileCount} · 셀 ${smallest.cells} · 슬롯 ${smallest.slots.length} · 걸음 키 ${smallest.stepKeys}`);
    say('      그 파일', smallest.files.join(' · '));
  }
  console.log('');
  say('2-d 전부', r.rd.all);
  say('    ⛔NOT BUILD v2', `${r.rd.notBuildCells}  (${r.rd.notBuildFiles.join(' · ')})`);
  say('    ★진짜 분모 ① 걷어낼 것', r.rd.real);
  say('    ★진짜 분모 ② 갈아 끼울 것', `${r.rd.withSlotReal}  (슬롯 있는 셀만 · ⓒ·ⓓ 는 새 키가 없다)`);
  say('산출', '_workspace/0244/bucket-census.md');
  console.log('');
  console.log('PASS');
}
