#!/usr/bin/env node
/**
 * 0244 조건 1 — ★★**규칙표를 감독이 읽을 수 있는 꼴로 편다**(⛔고치지 · 넓히지 · 확정하지 마라).
 *
 * ★**이 자의 산출은 「감독이 다음 회차에 도장을 찍을 표」 하나다.**
 *   ⛔**2,290 셀을 손으로 대응시키지 않는다** — 규칙을 **확정하는 것이 감독**이고 **돌리는 것이 자**다.
 *
 * ★**규칙표를 베끼지 않는다** — `0198-cell-map` 을 **수입해서** 읽는다(사본이 썩는 것을 막는 유일한 길).
 *   그 자를 **수입 가능하게 열었고**(쓰기만 `isMain` 으로 감쌌다) **산출 바이트 동일**을 대조군으로 확인했다.
 *
 * ── ★상수 ④ 확장(발주 `0244`) — **단위 이름이 이미 두 뜻이면 한 줄을 붙인다** ─────
 *   · **규칙** 하나 = 셀을 슬롯에 붙일 때 쓰는 **판정 한 개**.
 *   · **셀** 하나 = `content/ko/*.json` 의 **한글이 든 리프 문자열 한 개**.
 *   · **슬롯** 하나 = 09장 §2 의 **자리 이름 한 개**(`{signal}` 꼴).
 *   ⇒ ⛔「자리」라는 말을 안 쓴다 — 이 저장소에서 그 말은 **셀과 슬롯 둘 다**를 가리킨 적이 있다.
 *
 * ── ⚠️**이 자가 못 보는 것**(먼저 적는다) ───────────────────────────────
 *   · **규칙이 옳은가** — ⛔**감독 자리**다. 이 자는 「어떤 규칙이 무엇을 먹었나」만 낸다.
 *   · 셀 **내용** — 경로와 축으로만 가른다.
 *   · `vi` — `ko` 만 센다.
 *
 * 실행: node tools/measure/0244-rule-table.mjs
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { RULES, rows, unmatched } from './0198-cell-map.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const die = (msg) => { throw new Error(`0244-rule-table: ${msg}`); };

/** 규칙의 **근거**가 장의 어느 줄인가 — ⛔없으면 **「없다」로 적는다**(그것이 감독이 볼 자리다). */
export const CHAPTERS = Object.freeze([
  '.Lumi_doc/spec-v2/09-domain-experience-projection.md',
  '.Lumi_doc/spec-v2/08-tarot-situation-model.md',
  '.Lumi_doc/spec-v2/07-interaction-model.md',
  '.Lumi_doc/spec-v2/11-reason-trace.md',
  '.Lumi_doc/spec-v2/16-not-build.md',
]);

/**
 * ★**근거 찾기** — 규칙이 가리킨 **슬롯 이름**이 장에 글자로 있나.
 * ⛔「있다」를 **규칙이 옳다**로 읽지 않는다 — **그 슬롯이 장에 존재한다**까지만 말한다.
 */
/**
 * ★**규칙이 실제로 낸 슬롯** — ⛔`String(rule.slot)` 로 묻지 않는다.
 * ⚠️★**첫 판이 `b-chem-board` 를 「슬롯 없음」으로 조용히 접었다** — 그 규칙의 `slot` 은
 *   **셀마다 값을 내는 함수**라 `String()` 이 `[Function: slot]` 을 준다(`{…}` 꼴이 아니다).
 *   ⇒ 문법은 성공하고 **분류가 틀렸다**. ★함수면 **자가 실제로 찍은 값**(`rows`)에서 읽는다.
 */
export function slotsOf(rule, observed = rows) {
  if (typeof rule.slot === 'function') {
    const seen = [...new Set(observed.filter((r) => r.rule === rule.id).map((r) => r.slot).filter(Boolean))];
    return { list: seen.flatMap((s) => String(s).split('/').map((x) => x.trim())), computed: true };
  }
  return { list: String(rule.slot || '').split('/').map((s) => s.trim()), computed: false };
}

export function evidenceOf(rule, chapters = CHAPTERS) {
  const { list, computed } = slotsOf(rule);
  const slots = [...new Set(list.filter((s) => /^\{.+\}$/.test(s)))];
  if (!slots.length) return { kind: '슬롯 없음', hits: [], why: '★이 규칙은 **슬롯을 안 가리킨다**(ⓒ·ⓓ·⛔대상 아님) — 장에서 찾을 것이 없다' };
  const hits = [];
  for (const f of chapters) {
    let body;
    try { body = readFileSync(join(ROOT, f), 'utf8'); } catch { continue; }
    body.split('\n').forEach((line, i) => {
      for (const s of slots) if (line.includes(s)) hits.push({ file: f, line: i + 1, slot: s });
    });
  }
  const found = [...new Set(hits.map((h) => h.slot))];
  const note = computed ? ' ⚠️(슬롯이 **셀마다 정해지는 함수**라 자가 **실제로 찍은 값**에서 읽었다)' : '';
  if (found.length === slots.length) return { kind: '장에 있다', hits, slots, computed, why: `가리킨 슬롯이 **전부** 장에 글자로 있다${note}` };
  if (found.length) return { kind: '일부만', hits, slots, computed, why: `가리킨 슬롯 ${slots.length} 중 **${found.length}** 만 장에 있다 — ⛔나머지는 코드 트랙 판단이다${note}` };
  return { kind: '★장에 없다', hits, slots, computed, why: `⛔**가리킨 슬롯이 장에 한 줄도 없다** — 이것이 코드 트랙 판단이고 **감독이 도장을 찍을 자리**다${note}` };
}

/**
 * ★**규칙이 틀렸을 때 어떻게 드러나나**(1-d) — ⛔**「모르겠다」도 답이다.**
 * 꼴로 가른다: ① 슬롯이 장에서 사라지면 ② 파일이 사라지면 ③ 축 이름이 바뀌면 ④ ⛔안 드러난다.
 */
export function breakageOf(rule, ev) {
  const src = String(rule.when);
  const byFile = /c\.file\s*===/.test(src);
  const byPath = /c\.path/.test(src);
  const parts = [];
  if (ev.kind === '장에 있다' || ev.kind === '일부만') parts.push('그 슬롯이 장에서 사라지면 **근거 찾기**가 「장에 없다」로 바뀐다');
  if (byFile) parts.push('그 팩 파일이 사라지면 **먹는 셀 수가 0** 이 된다(자가 그 줄을 0 으로 찍는다)');
  if (byPath) parts.push('팩의 **키 경로**가 바뀌면 그 셀들이 **다른 규칙으로 흘러간다**(겹침·미매치 수가 움직인다)');
  if (!parts.length) parts.push('⛔**안 드러난다** — 이 규칙은 **파일 이름 하나**로만 걸려서, 뜻이 틀려도 수가 안 움직인다');
  return parts.join(' · ');
}

/**
 * ★★**겹침을 센다**(1-b) — ⛔`0198` 은 `find` 라 **첫 규칙만** 쓴다.
 *   ⇒ 「두 규칙 이상에 걸린 셀」을 세려면 **전부 다시 대 봐야** 한다(`filter`).
 *   ★그 자가 안 보는 축이고, 이 자가 그 자리를 연다.
 */
export function overlap() {
  const SKIP = new Set(['_versions.json', '_todo-manifest.json']);
  const AXIS = ['kind', 'tone', 'situation', 'domain', 'band', 'persona', 'reason', 'rhythm'];
  const HANGUL = /[가-힣]/;
  const perRule = Object.fromEntries(RULES.map((r) => [r.id, 0]));
  let cells = 0;
  let multi = 0;
  let none = 0;
  const multiList = [];
  const noneList = [];
  const walk = (node, file, path, axes) => {
    if (typeof node === 'string') {
      if (!HANGUL.test(node)) return;
      cells += 1;
      const shape = `${file}:${path.map((p) => (typeof p === 'number' ? '#' : p)).join('.')}`;
      const ctx = { file, shape, path, axes };
      const hit = RULES.filter((r) => r.when(ctx));
      for (const r of hit) perRule[r.id] += 1;
      if (hit.length > 1) { multi += 1; if (multiList.length < 40) multiList.push({ shape, rules: hit.map((r) => r.id) }); }
      if (hit.length === 0) { none += 1; if (noneList.length < 40) noneList.push(shape); }
      return;
    }
    if (Array.isArray(node)) { node.forEach((v, i) => walk(v, file, [...path, i], axes)); return; }
    if (node && typeof node === 'object') {
      const next = { ...axes };
      for (const k of AXIS) if (typeof node[k] === 'string') next[k] = node[k];
      for (const [k, v] of Object.entries(node)) walk(v, file, [...path, k], next);
    }
  };
  for (const f of readdirSync(join(ROOT, 'content/ko'))) {
    if (!f.endsWith('.json') || SKIP.has(f)) continue;
    walk(JSON.parse(readFileSync(join(ROOT, 'content/ko', f), 'utf8')), f.replace('.json', ''), [], {});
  }
  return { cells, multi, none, multiList, noneList, perRule, single: cells - multi - none };
}

/** ★**슬롯을 가리키는 규칙과 아닌 규칙** — ⛔한 통으로 세면 「1,331」 같은 수가 두 뜻이 된다. */
export function table() {
  const byRule = {};
  for (const r of rows) byRule[r.rule] = (byRule[r.rule] || 0) + 1;
  const ov = overlap();
  const list = RULES.map((rule) => {
    const ev = evidenceOf(rule);
    return {
      id: rule.id,
      verdict: rule.verdict,
      picks: String(rule.when).replace(/\s+/g, ' ').replace(/^\(c\)\s*=>\s*/, '').slice(0, 150),
      cells: byRule[rule.id] || 0,
      cellsIfAlone: ov.perRule[rule.id] || 0,
      slot: typeof rule.slot === 'function' ? slotsOf(rule).list.join(' / ') : (rule.slot || null),
      slotComputed: typeof rule.slot === 'function',
      why: rule.why,
      evidence: ev,
      breakage: breakageOf(rule, ev),
    };
  });
  if (list.length !== RULES.length) die('규칙 수가 안 맞는다');
  const sumCells = list.reduce((n, r) => n + r.cells, 0);
  if (sumCells !== rows.length) die(`규칙별 셀 합이 ${sumCells} 인데 행은 ${rows.length}`);
  return { list, ov, total: rows.length, unmatched: unmatched.length };
}

export function report(t = table()) {
  const withSlot = t.list.filter((r) => r.slot);
  const noSlot = t.list.filter((r) => !r.slot);
  const byEv = (k) => t.list.filter((r) => r.evidence.kind === k);
  const L = [];
  L.push('# 규칙표 — **감독이 도장을 찍을 표** (생성물 · `0244` 조건 1)');
  L.push('');
  L.push('> `node tools/measure/0244-rule-table.mjs` 가 만든 **생성물**입니다.');
  L.push('> ⛔**고치지 · 넓히지 · 확정하지 않았습니다.** 규칙표는 `0198-cell-map` 에서 **수입**해 읽습니다(사본 0).');
  L.push('');
  L.push('## ★먼저 — 단위 (상수 ④ 확장)');
  L.push('');
  L.push('| 말 | 하나가 무엇인가 |');
  L.push('|---|---|');
  L.push('| **규칙** | 셀을 슬롯에 붙일 때 쓰는 **판정 한 개** |');
  L.push('| **셀** | `content/ko/*.json` 의 **한글이 든 리프 문자열 한 개** |');
  L.push('| **슬롯** | 09장 §2 의 **자리 이름 한 개**(`{signal}` 꼴) |');
  L.push('');
  L.push('⛔**「자리」라는 말을 안 씁니다** — 이 저장소에서 그 말은 **셀과 슬롯 둘 다**를 가리킨 적이 있습니다.');
  L.push('');
  L.push('## 1-b ★셀을 규칙으로 가른다');
  L.push('');
  L.push('| 무엇 | 셀 |');
  L.push('|---|---|');
  L.push(`| 훑은 셀(한글 리프) | **${t.ov.cells}** |`);
  L.push(`| ★한 규칙에만 걸린 셀 | **${t.ov.single}** |`);
  L.push(`| ★★**두 규칙 이상에 걸린 셀** | ★**${t.ov.multi}** |`);
  L.push(`| ★**어느 규칙에도 안 걸린 셀** | ★**${t.ov.none}** |`);
  L.push(`| 합 | ${t.ov.single + t.ov.multi + t.ov.none} / ${t.ov.cells} ${t.ov.single + t.ov.multi + t.ov.none === t.ov.cells ? '**닫힌다**' : '⛔**안 닫힌다**'} |`);
  L.push('');
  L.push('⚠️★★**`0198` 은 `find` 라 「첫 규칙」만 씁니다** — 그래서 그 자는 겹침을 **원리적으로 못 봅니다**.');
  L.push('이 표는 **전부 다시 대 봐서**(`filter`) 겹침을 셉니다. ⇒ ★**두 수는 다른 물음의 답입니다.**');
  L.push('');
  if (t.ov.multi) {
    L.push('### ★겹친 셀 — **첫 규칙이 이긴다**(⛔그 사실이 값이다)');
    L.push('');
    L.push('| 꼴 | 걸린 규칙(앞이 이긴다) |');
    L.push('|---|---|');
    for (const m of t.ov.multiList) L.push(`| \`${m.shape}\` | ${m.rules.join(' → ')} |`);
    L.push('');
  }
  L.push('## 1-c ★규칙의 **근거** — ★★**축이 둘이다**(상수 ②)');
  L.push('');
  L.push('| 축 | 무엇을 묻나 | 잴 수 있나 | 값 |');
  L.push('|---|---|---|---|');
  L.push(`| **A** | 규칙이 가리킨 **슬롯 이름**이 장에 있나 | ✅ 잰다 | **${byEv('장에 있다').length} / ${withSlot.length}** 이 「장에 있다」 |`);
  L.push(`| ★**B** | ★**이 셀들이 그 슬롯으로 간다는 근거**가 장에 있나 | ⛔**원리적으로 못 본다** | — |`);
  L.push('');
  L.push('⚠️★★**축 A 만 보고 「도장 찍을 것 0」이라고 적으면 거짓이다.**');
  L.push('축 A 는 「그 슬롯이 존재한다」까지만 말한다 — ⛔**「이 팩 파일의 이 셀들이 그 슬롯으로 간다」는 판단은 장 어디에도 없다.**');
  L.push('그 판단은 **`0198-cell-map` 의 `when` 조건과 `cond` 문장**이고, 그것이 **코드 트랙의 제안**이다(`0243 §8`).');
  L.push('');
  L.push(`⇒ ★★**감독이 도장 찍을 규칙은 ${withSlot.length} 전부다** — 축 B 를 **아무도 안 봤기** 때문이다.`);
  L.push('⛔**「장에 없다 0」을 「확정할 것이 없다」로 읽지 마라**(발주 §3 이 그 경우를 미리 적었다).');
  L.push('');
  L.push('### 축 A 의 통 — ⛔이것은 **도장 목록이 아니다**');
  L.push('');
  L.push('| 통 | 규칙 | 뜻 |');
  L.push('|---|---|---|');
  L.push(`| 장에 있다 | **${byEv('장에 있다').length}** | 가리킨 슬롯이 **전부** 장에 글자로 있다 |`);
  L.push(`| 일부만 | **${byEv('일부만').length}** | 일부는 코드 트랙 판단이다 |`);
  L.push(`| ★**장에 없다** | ★**${byEv('★장에 없다').length}** | ⛔**감독이 도장을 찍을 자리** |`);
  L.push(`| 슬롯 없음 | ${byEv('슬롯 없음').length} | 이 규칙은 슬롯을 안 가리킨다(ⓒ·ⓓ·⛔대상 아님) — 장에서 찾을 것이 없다 |`);
  L.push(`| 합 | ${t.list.length} | |`);
  L.push('');
  L.push('⚠️★**「슬롯 없음」은 축 A 의 대상이 아닙니다** — 그 규칙들은 **슬롯이 없다고 말하는 것**이 일이라 장에서 찾을 것이 없습니다.');
  L.push('⛔**그렇다고 도장 대상이 아닌 것도 아닙니다** — 「슬롯이 없다」는 것 자체가 **판단**입니다(축 B).');
  L.push('');
  L.push('## 1-a·1-d ★규칙 하나씩');
  L.push('');
  L.push(`슬롯을 가리키는 규칙 **${withSlot.length}** · 안 가리키는 규칙 **${noSlot.length}** · 합 **${t.list.length}**.`);
  L.push('');
  L.push('| # | 규칙 | 판정 | 무엇을 보고 고르나 | 먹는 셀 | (혼자 대면) | 슬롯 | 근거 | ★틀리면 어떻게 드러나나 |');
  L.push('|---|---|---|---|---|---|---|---|---|');
  t.list.forEach((r, i) => {
    const ev = r.evidence.kind === '장에 있다'
      ? `${r.evidence.hits.length} 줄`
      : (r.evidence.kind === '슬롯 없음' ? '—' : `★**${r.evidence.kind}**`);
    L.push(`| ${i + 1} | \`${r.id}\` | ${r.verdict} | \`${r.picks.replace(/\|/g, '\\|')}\` | **${r.cells}** | ${r.cellsIfAlone} | ${r.slot ? `\`${r.slot}\`` : '⛔없음'} | ${ev} | ${r.breakage.replace(/\|/g, '\\|')} |`);
  });
  L.push('');
  L.push('⚠️★**「먹는 셀」과 「혼자 대면」이 다르면 그 규칙은 앞 규칙에게 셀을 뺏기고 있습니다** — ⛔결함이 아니라 **차례의 결과**입니다.');
  L.push('');
  L.push('### ★근거가 「장에 없다」·「일부만」인 규칙 — **감독이 읽을 것**');
  L.push('');
  for (const r of t.list.filter((x) => x.evidence.kind === '★장에 없다' || x.evidence.kind === '일부만')) {
    L.push(`- **\`${r.id}\`**(판정 ${r.verdict} · 셀 ${r.cells} · 슬롯 ${r.slot ? `\`${r.slot}\`` : '⛔없음'})`);
    L.push(`  - 자가 적은 사유: ${r.why}`);
    L.push(`  - 근거: ${r.evidence.why}`);
    L.push(`  - 틀리면: ${r.breakage}`);
  }
  L.push('');
  L.push('## ⚠️안 본 것');
  L.push('');
  L.push('- ★**규칙이 옳은가** — ⛔**감독 자리**다. 이 자는 「어떤 규칙이 무엇을 먹었나」만 낸다.');
  L.push('- 셀 **내용** — 경로와 축으로만 가른다.');
  L.push('- ★**근거 찾기는 「슬롯 이름이 장에 있나」까지만** 본다 — 「그 슬롯이 이 셀에 맞나」는 **안 본다**.');
  L.push('- `vi` — `ko` 만 센다.');
  return L.join('\n');
}

if (isMain(import.meta.url)) {
  const t = table();
  const say = (k, v) => console.log(`${String(k).padEnd(32)} ${v}`);
  mkdirSync(join(ROOT, '_workspace/0244'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0244/rule-table.md'), `${report(t)}\n`, 'utf8');

  const byEv = (k) => t.list.filter((r) => r.evidence.kind === k).length;
  console.log('');
  console.log('  ⛔**고치지 · 넓히지 · 확정하지 않았다** — 규칙표는 `0198-cell-map` 에서 **수입**해 읽는다.');
  console.log('');
  say('1-a ★규칙 수', t.list.length);
  say('    슬롯을 가리키는 규칙', t.list.filter((r) => r.slot).length);
  console.log('');
  say('1-b 훑은 셀', t.ov.cells);
  say('    한 규칙에만', t.ov.single);
  say('    ★두 규칙 이상', `${t.ov.multi}  (⛔0198 은 find 라 이 축을 원리적으로 못 본다)`);
  say('    ★어느 규칙에도 안', t.ov.none);
  say('    합', `${t.ov.single + t.ov.multi + t.ov.none} / ${t.ov.cells} ${t.ov.single + t.ov.multi + t.ov.none === t.ov.cells ? '닫힌다' : '⛔안 닫힌다'}`);
  console.log('');
  say('1-c 장에 있다', byEv('장에 있다'));
  say('    일부만', byEv('일부만'));
  say('    ★장에 없다', byEv('★장에 없다'));
  say('    슬롯 없음(축 A 대상 아님)', byEv('슬롯 없음'));
  console.log('');
  console.log('    ⚠️★★**축 A 만 보고 「도장 찍을 것 0」이라고 적으면 거짓이다.**');
  console.log('       축 A = 슬롯 이름이 장에 있나(✅ 잰다) · ★축 B = **이 셀들이 그 슬롯으로 간다는 근거**(⛔원리적으로 못 본다)');
  say('    ★감독이 도장 찍을 규칙', `${t.list.filter((r) => r.slot).length}  (= 슬롯을 가리키는 규칙 **전부** · 축 B 를 아무도 안 봤다)`);
  console.log('');
  say('산출', '_workspace/0244/rule-table.md');
  console.log('');
  console.log('PASS');
}
