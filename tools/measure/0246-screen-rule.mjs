#!/usr/bin/env node
/**
 * 0246 조건 1 — ★★**도장 결과를 자에 앉히고 분모를 다시 센다**.
 *
 * ★**이 자가 드는 것은 넷이다**:
 *   **1-b** ★「09장 §2-b 의 「슬롯 있나」 칸 ↔ `0198-cell-map` 의 규칙 판정」이 어긋나면 **빨개진다**.
 *        ⛔손 목록 금지 — 칸 값(✅/⛔)은 **장에서 읽는다**. 그러면 다음에 §2-b 가 고쳐질 때 **자가 먼저 운다**.
 *   **1-c** `d-scenario-curious` 88 — 「`{signal0}` 모양으로」가 **모양**인가 **슬롯**인가, 장의 글자만으로 갈리나.
 *        ⛔고치지 않는다 — **잰다**.
 *   **1-d** 분모 셋 — 걷어낼 것 · 갈아 끼울 것 · NOT BUILD. ⛔감독 수를 옮기지 않는다 —
 *        `0244-bucket-census` 를 **수입해** 다시 센다(사본 0).
 *   **1-e** 등재 — `c-chem-fiat` 은 §2-b 의 어느 행에도 없다(장이 처분을 안 적은 셀).
 *
 * ── ★단위(상수 ④) ─────────────────────────────────────────────────────
 *   · **행** 하나 = 09장 §2-b 표의 **화면 한 줄**.
 *   · **규칙** 하나 = `0198-cell-map` `RULES` 의 **판정 한 개**.
 *   · **셀** 하나 = `content/ko/*.json` 의 **한글이 든 리프 문자열 한 개**.
 *   · ★**어긋난 자리** 하나 = 다리로 이은 **(규칙 · 행) 한 쌍**에서 ✅/⛔ 칸과 판정(A·B ↔ C·D)이 **다른 것**.
 *
 * ── ⚠️★**못 보는 것**(먼저 적는다) ─────────────────────────────────────
 *   · ★**다리 자체가 옳은가** — 규칙 id ↔ 화면 이름은 **다른 말**이라 다리는 **목록**이다
 *     (`0244-bucket-census` `NOT_BUILD_RULES` 와 같은 처분). ⛔그래서 **조용히 틀리지 않게** 둘을 잰다:
 *     행의 `셀` 칸이 **수**이면 다리로 모은 셀 합과 **같아야** 하고, 행 이름 괄호에 **팩 파일**이 적혀 있으면
 *     그 **파일 집합과 같아야** 한다. `셀` 칸이 `—` 인 행(궁합 2인 · 보드)은 ⛔**검산을 못 받는다** — 세서 적는다.
 *   · §2-b 에 **행이 없는** 규칙은 이 잣대 **밖**이다 — ⛔「어긋남 0」에 안 든다. **세서 적는다**(상수 ⑥).
 *   · 규칙이 **옳은가**(축 B) — ⛔감독 도장(`0246 §1-ⓑ`)이 든다. 이 자는 「칸과 판정이 같은 말을 하나」까지다.
 *
 * 실행: node tools/measure/0246-screen-rule.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { RULES, rows } from './0198-cell-map.mjs';
import { screenRows } from './0234-step-material.mjs';
import { realDenominator } from './0244-bucket-census.mjs';
import { mdTable } from '../ds-bundle.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const die = (msg) => { throw new Error(`0246-screen-rule: ${msg}`); };
const MD09 = join(ROOT, '.Lumi_doc/spec-v2/09-domain-experience-projection.md');
const md09 = () => readFileSync(MD09, 'utf8');

/** 이 회차가 시작한 커밋(`읽은시각` 기입) — `0198-cell-map` 은 이 뒤에 **한 규칙만** 움직인다. */
export const BASE = '7e9bf26';

/**
 * ★**다리** — 규칙 id → §2-b 행 이름 안의 **글자 조각**(정확히 한 행에만 걸려야 한다 · 아니면 던진다).
 * ⛔손으로 적은 것은 **다리뿐**이다. ✅/⛔ 칸 · 셀 수 · 괄호 안 파일은 전부 **장에서 읽는다**.
 * ★궁합 행에는 `couple`·`board` 면의 B 규칙 셋을 이었다(`0198` 이 그 셋에 07장 `relation` 필드를 적었다).
 */
export const SCREEN_BRIDGE = Object.freeze({
  'b-fortune': '오늘(',
  'b-actions': '오늘(',
  'b-relationship': '궁합 2인',
  'b-relation-axes': '궁합 2인',
  'b-chem-board': '궁합 2인',
  'd-report': '최종 리포트',
  'd-timeline': '시간대',
  'd-numerology': '수비학',
  'd-starsign': '수비학',
  'd-scenario-curious': '그 사람, 궁금해',
  'd-chem-nonslot': '보드 자리배치',
  'd-lucky': '럭키',
  'd-party': '럭키',
});

/**
 * ✅/⛔ 칸 → 참/거짓. ⛔**둘 다 있거나 둘 다 없으면 던진다**(모르면 터진다).
 * ★★**괄호 안은 칸 값이 아니라 주석이다**(2026-09-15 · `0248` 조건 1-b 실측) — 감독이 「그 사람, 궁금해」 칸을
 *   「★✅**있다 — `{signal0}`**(⛔**면**은 아니다 …)」로 고치자 첫 판은 ✅·⛔ 를 둘 다 보고 **터졌다**.
 *   빨개지긴 했지만 **어긋남이 아니라 파서 실패로** 울었다(⇒ 잠금이 **반쪽**이었다).
 *   ⇒ 괄호(`(…)`)를 **안쪽부터 벗긴 뒤** 남은 표시를 읽는다. 괄호 **밖에** 둘 다 있으면 여전히 던진다.
 */
export function hasSlotOf(cell) {
  let s = String(cell);
  for (let prev = ''; prev !== s;) { prev = s; s = s.replace(/\([^()]*\)/g, ''); }
  const yes = s.includes('✅');
  const no = s.includes('⛔');
  if (yes === no) die(`「슬롯 있나」 칸을 못 읽었다 — ${s}`);
  return yes;
}

/** 판정 → 슬롯이 있다는 말인가. ⛔대상 아님(X)은 이 잣대 밖이다(던진다). */
export function slotByVerdict(v) {
  if (v === 'A' || v === 'B') return true;
  if (v === 'C' || v === 'D') return false;
  return die(`판정 ${v} 는 이 잣대 밖이다`);
}

/** 다리 조각 → 행. **정확히 하나**에 걸려야 한다. */
export function rowOf(needle, sr) {
  const hit = sr.filter((r) => String(r.screen).includes(needle));
  if (hit.length !== 1) die(`다리 「${needle}」 가 §2-b 행 ${hit.length} 개에 걸린다(하나여야 한다)`);
  return hit[0];
}

/** 행 이름 괄호 안의 **팩 파일** — `오늘(fortune · actions)` → `['actions','fortune']`. 없으면 `null`. */
export function parenFiles(screen) {
  const m = /\(([a-z][a-z-]*(?:\s*·\s*[a-z][a-z-]*)*)\)/.exec(String(screen));
  return m ? m[1].split('·').map((s) => s.trim()).sort() : null;
}

/** `셀` 칸 → 수(서식을 벗기고 **숫자만** 남으면). `—` 이면 `null`. */
export function cellCount(cell) {
  const s = String(cell).replace(/[*★,\s]/g, '');
  return /^[0-9]+$/.test(s) ? Number(s) : null;
}

/**
 * ★★**1-b — §2-b ↔ 규칙표.**
 * @param {Array} sr `screenRows()`(장에서 읽은 행) — 시험은 **합성 행**을 먹여 뮤테이션한다.
 */
export function agreement(sr = screenRows(), rules = RULES, bridge = SCREEN_BRIDGE, observed = rows) {
  const byId = new Map(rules.map((r) => [r.id, r]));
  const cells = {};
  const files = {};
  for (const r of observed) {
    cells[r.rule] = (cells[r.rule] || 0) + 1;
    if (!files[r.rule]) files[r.rule] = new Set();
    files[r.rule].add(r.file);
  }
  const pairs = Object.entries(bridge).map(([id, needle]) => {
    const rule = byId.get(id) || die(`다리가 없는 규칙을 가리킨다 — ${id}`);
    const row = rowOf(needle, sr);
    const has = hasSlotOf(row.has);
    const slot = slotByVerdict(rule.verdict);
    return { id, verdict: rule.verdict, screen: row.screen, has, slot, agree: has === slot, cells: cells[id] || 0 };
  });
  const covered = new Set(pairs.map((p) => p.screen));
  const sums = sr.map((row) => {
    const ids = pairs.filter((p) => p.screen === row.screen).map((p) => p.id);
    const want = cellCount(row.cells);
    const got = ids.reduce((n, id) => n + (cells[id] || 0), 0);
    const paren = parenFiles(row.screen);
    const gotFiles = [...new Set(ids.flatMap((id) => [...(files[id] || [])]))].sort();
    return {
      screen: row.screen,
      ids,
      want,
      got,
      sumOk: want === null ? null : want === got,
      paren,
      gotFiles,
      filesOk: paren === null ? null : paren.join(',') === gotFiles.join(','),
    };
  });
  const unbridged = rules
    .filter((r) => r.verdict !== 'X' && !(r.id in bridge))
    .map((r) => ({ id: r.id, verdict: r.verdict, cells: cells[r.id] || 0, slot: slotByVerdict(r.verdict) }));
  return {
    rowsScanned: sr.length,
    pairs,
    mismatches: pairs.filter((p) => !p.agree),
    uncoveredRows: sr.filter((r) => !covered.has(r.screen)).map((r) => r.screen),
    sums,
    sumBad: sums.filter((s) => s.sumOk === false),
    filesBad: sums.filter((s) => s.filesOk === false),
    unchecked: sums.filter((s) => s.sumOk === null && s.filesOk === null).map((s) => s.screen),
    unbridged,
  };
}

/* ══ 1-e ═══════════════════════════════════════════════════════════════ */

/** ★**등재** — 사유 · 무엇에 걸려 있나 · **내려갈 조건**. 셋이 다 있어야 등재가 산다. */
export const CHEM_FIAT_NOTE = Object.freeze({
  id: '`c-chem-fiat` 64 는 09장 §2-b 의 어느 행에도 없다 — 장이 처분을 안 적은 셀이다',
  what: '`chemistry` 의 `whoPays`·`mvp`·`game`·`leader` 셀. 판정 ⓒ(문장이 판단을 만든다 · 제4조)라 **슬롯이 없고**, '
    + '§2-b 는 보드 셀 중 **자리배치·미션 54**(`d-chem-nonslot`)만 행으로 적었다.',
  soWhat: '⇒ ★**화면에서 걷어낼 셀인데, 걷어낸 뒤 무엇이 오는지 장이 안 말한다.** '
    + '「걷어낼 것」 분모에는 들고 「갈아 끼울 것」 분모에는 안 든다.',
  retireWhen: '★**§2-b 에 이 셀들의 처분 행이 생기면** 내린다 — 행이 생기면 이 자의 `uncoveredRows` 가 **먼저 운다**'
    + '(행이 생겼는데 다리가 없다) ⇒ 다리를 이으면 `noRowNoSlot` 에서 빠지고 **이 등재의 잠금이 운다**(내려라).',
});

/** §2-b 에 **행이 없고 슬롯도 없는** 규칙 — 처분이 어디에도 안 적힌 셀. */
export function noRowNoSlot(a = agreement()) {
  return a.unbridged.filter((u) => !u.slot);
}

/* ══ 1-c ═══════════════════════════════════════════════════════════════ */

const bare = (s) => String(s).replace(/[*★⚠️⛔]/g, '').trim();

/**
 * ★**1-c** — 「그 사람, 궁금해」 88 이 `{signal0}` **모양**인가 **슬롯**인가.
 * ⛔고치지 않는다. **장의 글자** 세 조각만 본다:
 *   ① §2-b 그 행의 처분 칸 — 「상대 보기」·`{signal0}`·「모양」·「슬롯」 이 있나
 *   ② §2 표에서 첫 칸이 `{signal0}` 인 행의 **면**·**비고** 칸 — 「상대 보기」·「같은 슬롯」 이 있나
 *   ③ §2-b 그 행의 「슬롯 있나」 칸
 * ⇒ ①만으로 갈리나 · ①+② 로 이으면 갈리나 · 이었을 때 ③과 같은 말을 하나 — **셋을 따로** 낸다.
 */
export function curiousShapeOrSlot(md = md09()) {
  const sr = screenRows(md);
  const row = rowOf('그 사람, 궁금해', sr);
  const disp = String(row.disposal);
  const one = {
    other: disp.includes('상대 보기'),
    signal0: disp.includes('{signal0}'),
    shape: disp.includes('모양'),
    slot: disp.includes('슬롯'),
  };
  const t = mdTable(md, '## 2. 슬롯');
  const iFace = t.head.findIndex((h) => bare(h) === '면');
  const iNote = t.head.findIndex((h) => bare(h) === '비고');
  if (iFace < 0 || iNote < 0) die('§2 표 머리에서 「면」·「비고」 칸을 못 찾았다');
  const sig = t.body.filter((r) => String(r[0]).includes('{signal0}'));
  if (sig.length !== 1) die(`§2 에서 첫 칸이 \`{signal0}\` 인 행이 ${sig.length} 개다(하나여야 한다)`);
  const two = {
    faceOther: String(sig[0][iFace]).includes('상대 보기'),
    noteOther: String(sig[0][iNote]).includes('상대 보기'),
    noteSameSlot: String(sig[0][iNote]).includes('같은 슬롯'),
  };
  const hasSlot = hasSlotOf(row.has);
  const aloneDecides = one.slot !== one.shape;        // 「모양」과 「슬롯」 중 **하나만** 말하면 ①만으로 갈린다
  const aloneSays = aloneDecides ? (one.slot ? '슬롯' : '모양') : null;
  const linked = one.other && one.signal0 && (two.faceOther || two.noteOther) && two.noteSameSlot;
  return {
    screen: row.screen,
    one,
    two,
    hasSlot,
    aloneDecides,
    aloneSays,
    linked,
    /* ★①만으로 「모양」이라 하면 **「모양」이 슬롯을 뜻하는지는 ①이 안 말한다** ⇒ 「못 갈랐다」. */
    verdictAlone: aloneSays === '슬롯' ? '슬롯' : '못 갈랐다',
    verdictLinked: linked ? '슬롯' : '못 갈랐다',
    /* ★이으면 슬롯인데 ③이 ⛔ 이면 **한 장 안에서 두 절이 다른 말**을 한다(`README §8-b 10` ①의 꼴 · 산문끼리). */
    sectionsDisagree: linked && !hasSlot,
    lines: {
      row: row.screen,
      signal0Face: sig[0][iFace],
      signal0Note: sig[0][iNote],
    },
  };
}

/* ══ 1-d ═══════════════════════════════════════════════════════════════ */

/** ★**1-d** — 분모 셋을 **다시** 센다(`0244-bucket-census` 수입 · 사본 0). */
export function denominators() {
  const rd = realDenominator();
  const nb = new Set(rd.notBuildFiles);
  const report = rows.filter((r) => r.rule === 'd-report');
  const replaceNoReport = rows
    .filter((r) => (r.verdict === 'A' || r.verdict === 'B') && !nb.has(r.file) && r.rule !== 'd-report').length;
  return {
    all: rd.all,
    remove: rd.real,
    replace: rd.withSlotReal,
    notBuild: rd.notBuildCells,
    notBuildFiles: rd.notBuildFiles,
    reportCells: report.length,
    reportVerdicts: [...new Set(report.map((r) => r.verdict))].sort(),
    reportSlots: [...new Set(report.map((r) => r.slot))],
    replaceNoReport,
  };
}

/* ══ 1-a ═══════════════════════════════════════════════════════════════ */

/** 규칙 하나를 **비교 가능한 글자**로 — 함수는 원문으로. */
const serial = (r) => JSON.stringify(Object.fromEntries(Object.entries(r)
  .map(([k, v]) => [k, typeof v === 'function' ? String(v) : v])));

/** ★두 규칙표의 차이 — **순수**(시험이 합성 입력으로 뮤테이션한다). */
export function diffRules(before, after) {
  const a = new Map(before.map((r) => [r.id, serial(r)]));
  const b = new Map(after.map((r) => [r.id, serial(r)]));
  return {
    before: before.length,
    after: after.length,
    changed: [...b.keys()].filter((id) => a.has(id) && a.get(id) !== b.get(id)),
    added: [...b.keys()].filter((id) => !a.has(id)),
    removed: [...a.keys()].filter((id) => !b.has(id)),
  };
}

/**
 * ★**1-a** — 이 회차 시작 판(`BASE`)의 규칙표를 **돌려서** 지금 것과 댄다.
 * ⛔손으로 「바뀐 규칙 1」이라 적지 않는다. ⚠️옛 판은 **글자로만** 꺼내 수입 줄 하나를 바꿔 부른다 —
 *   그 줄이 없으면 **던진다**(추측으로 채우지 않는다).
 */
export async function ruleDiff(base = BASE) {
  const src = execFileSync('git', ['show', `${base}:tools/measure/0198-cell-map.mjs`], { cwd: ROOT, encoding: 'utf8' });
  const needle = "from '../_is-main.mjs'";
  if (!src.includes(needle)) die('옛 판에서 `_is-main` 수입 줄을 못 찾았다 — 다른 방법으로 대라');
  const href = pathToFileURL(join(ROOT, 'tools/_is-main.mjs')).href;
  const old = await import(`data:text/javascript;base64,${Buffer.from(src.replace(needle, "from '" + href + "'")).toString('base64')}`);
  return { base, ...diffRules(old.RULES, RULES) };
}

/* ══ 산출 ══════════════════════════════════════════════════════════════ */

export function report(a = agreement(), c = curiousShapeOrSlot(), d = denominators(), rd = null) {
  const L = [];
  const mark = (v) => (v === null ? '—(검산 못 받음)' : v ? '같다' : '⛔**다르다**');
  L.push('# 도장 결과를 자에 앉힌다 (생성물 · `0246` 조건 1)');
  L.push('');
  L.push('> `node tools/measure/0246-screen-rule.mjs` 가 만든 **생성물**입니다.');
  L.push('> ⛔손으로 적은 것은 **다리**(규칙 id → §2-b 행)뿐입니다 — 칸 값 · 셀 수 · 괄호 파일은 **장에서 읽습니다**.');
  L.push('');
  if (rd) {
    L.push('## 1-a 바뀐 규칙');
    L.push('');
    L.push(`기준 \`${rd.base}\` → 지금 · 규칙 **${rd.before} → ${rd.after}** · ★**바뀐 규칙 ${rd.changed.length}**(${rd.changed.map((x) => `\`${x}\``).join(' · ') || '없음'}) · 더한 것 ${rd.added.length} · 뺀 것 ${rd.removed.length}`);
    L.push('');
  }
  L.push('## 1-b ★§2-b 「슬롯 있나」 ↔ 규칙 판정');
  L.push('');
  L.push(`§2-b 행 **${a.rowsScanned}** · 다리로 이은 쌍 **${a.pairs.length}** · ★**어긋난 자리 ${a.mismatches.length}** · 다리 없는 행 **${a.uncoveredRows.length}**`);
  L.push('');
  L.push('| 규칙 | 판정 | 행 | 칸 | 같은 말인가 | 셀 |');
  L.push('|---|---|---|---|---|---|');
  for (const p of a.pairs) L.push(`| \`${p.id}\` | ${p.verdict} | ${bare(p.screen)} | ${p.has ? '✅' : '⛔'} | ${p.agree ? '같다' : '⛔**다르다**'} | ${p.cells} |`);
  L.push('');
  L.push('### 다리 검산 — 수 · 파일');
  L.push('');
  L.push('| 행 | 셀 칸 | 다리로 모은 셀 | 수 | 괄호 파일 | 다리 파일 | 파일 |');
  L.push('|---|---|---|---|---|---|---|');
  for (const s of a.sums) L.push(`| ${bare(s.screen)} | ${s.want ?? '—'} | ${s.got} | ${mark(s.sumOk)} | ${s.paren ? s.paren.join(' · ') : '—'} | ${s.gotFiles.join(' · ') || '—'} | ${mark(s.filesOk)} |`);
  L.push('');
  L.push(`⚠️★**검산을 못 받는 행 ${a.unchecked.length}**(${a.unchecked.map(bare).join(' · ') || '없음'}) — 셀 칸이 \`—\` 이고 괄호 파일도 없다. ⛔그 행의 다리는 **목록이 옳다는 것만** 믿는다.`);
  L.push('');
  L.push(`### ★§2-b 에 **행이 없는** 규칙 ${a.unbridged.length} — ⛔이 잣대 밖(세서 적는다)`);
  L.push('');
  L.push('| 규칙 | 판정 | 셀 | 슬롯 |');
  L.push('|---|---|---|---|');
  for (const u of a.unbridged) L.push(`| \`${u.id}\` | ${u.verdict} | ${u.cells} | ${u.slot ? '있다' : '★**없다**'} |`);
  L.push('');
  L.push(`슬롯이 있는 것 **${a.unbridged.filter((u) => u.slot).length}**(셀 ${a.unbridged.filter((u) => u.slot).reduce((n, u) => n + u.cells, 0)}) — §2 정방향 표가 슬롯을 준다 · ★슬롯이 **없는** 것 **${noRowNoSlot(a).length}**(셀 ${noRowNoSlot(a).reduce((n, u) => n + u.cells, 0)}) — 처분이 어디에도 없다.`);
  L.push('');
  L.push('## 1-c `{signal0}` — 모양인가 슬롯인가');
  L.push('');
  L.push('| 조각 | 무엇이 있나 |');
  L.push('|---|---|');
  L.push(`| ① §2-b 처분 칸 | 「상대 보기」 ${c.one.other ? '있다' : '없다'} · \`{signal0}\` ${c.one.signal0 ? '있다' : '없다'} · 「모양」 ${c.one.shape ? '있다' : '없다'} · 「슬롯」 ${c.one.slot ? '있다' : '없다'} |`);
  L.push(`| ② §2 \`{signal0}\` 행 | 면에 「상대 보기」 ${c.two.faceOther ? '있다' : '없다'} · 비고에 「상대 보기」 ${c.two.noteOther ? '있다' : '없다'} · 비고에 「같은 슬롯」 ${c.two.noteSameSlot ? '있다' : '없다'} |`);
  L.push(`| ③ §2-b 「슬롯 있나」 | ${c.hasSlot ? '✅' : '⛔'} |`);
  L.push('');
  L.push(`★**①만으로**: **${c.verdictAlone}** · ★**①+② 로 이으면**: **${c.verdictLinked}** · ★**이은 답이 ③과 같은 말인가**: ${c.sectionsDisagree ? '⛔**아니다 — 두 절이 다른 말을 한다**' : '같다'}`);
  L.push('');
  L.push(`② 면 칸: ${c.lines.signal0Face}`);
  L.push(`② 비고 칸: ${c.lines.signal0Note}`);
  L.push('');
  L.push('## 1-d ★분모 셋 — 다시 셌다');
  L.push('');
  L.push('| 분모 | 무엇을 세나(하나가 무엇인가) | 셀 |');
  L.push('|---|---|---|');
  L.push(`| 걷어낼 것 | 옛 팩에서 NOT BUILD 파일을 뺀 **이식 대상 셀 전부**(ⓐ+ⓑ+ⓒ+ⓓ) — 셀 하나 = 한글 리프 문자열 | **${d.remove}** |`);
  L.push(`| ★갈아 끼울 것 | 그중 **판정이 A·B**(새 슬롯이 있는) 셀 | ★**${d.replace}** |`);
  L.push(`| NOT BUILD | 09장 §2-b 처분 칸이 **NOT BUILD v2** 라 적은 행에 다리로 이은 파일의 셀 | **${d.notBuild}**(${d.notBuildFiles.join(' · ')}) |`);
  L.push('');
  L.push(`★\`d-report\` 셀 **${d.reportCells}** · 판정 ${d.reportVerdicts.join('·')} · 슬롯 ${d.reportSlots.join('·')} ⇒ 갈아 끼울 것 = 리포트 뺀 **${d.replaceNoReport}** + 리포트 **${d.reportCells}** = ${d.replaceNoReport + d.reportCells}(한 셀은 한 규칙에만 걸리므로 겹침은 **구조적으로 0**).`);
  L.push('');
  L.push('## 1-e ★★등재');
  L.push('');
  L.push(`- **무엇** — ${CHEM_FIAT_NOTE.id}`);
  L.push(`- ${CHEM_FIAT_NOTE.what}`);
  L.push(`- **그래서** — ${CHEM_FIAT_NOTE.soWhat}`);
  L.push(`- **내려갈 때** — ${CHEM_FIAT_NOTE.retireWhen}`);
  L.push('');
  L.push('## ⚠️안 본 것');
  L.push('');
  L.push('- ★**다리가 옳은가** — 목록이다. 셀 칸이 수인 행 · 괄호 파일이 있는 행만 **검산**을 받는다.');
  L.push('- §2-b 에 **행이 없는** 규칙의 처분 — 이 잣대 밖(위에 세서 적었다).');
  L.push('- ★**규칙이 옳은가**(축 B) — 감독 도장이 든다.');
  return L.join('\n');
}

if (isMain(import.meta.url)) {
  const a = agreement();
  const c = curiousShapeOrSlot();
  const d = denominators();
  /* ★기준 커밋은 **그 회차의 시작**이다 — `--base=` 로 준다(`0248` 은 `fb1e2ed`). 없으면 `BASE`(`0246` 시작). */
  const baseArg = process.argv.find((a) => a.startsWith('--base='));
  const rd = await ruleDiff(baseArg ? baseArg.slice('--base='.length) : BASE);
  const say = (k, v) => console.log(`${String(k).padEnd(34)} ${v}`);
  mkdirSync(join(ROOT, '_workspace/0246'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0246/screen-rule.md'), `${report(a, c, d, rd)}\n`, 'utf8');

  console.log('');
  say('1-a 기준 → 지금', `${rd.base} → HEAD 작업본`);
  say('    규칙 수', `${rd.before} → ${rd.after}`);
  say('    ★바뀐 규칙', `${rd.changed.length}  (${rd.changed.join(' · ') || '없음'})`);
  say('    더한 것 · 뺀 것', `${rd.added.length} · ${rd.removed.length}`);
  console.log('');
  say('1-b §2-b 행', a.rowsScanned);
  say('    다리로 이은 쌍', a.pairs.length);
  say('    ★어긋난 자리', a.mismatches.length);
  for (const m of a.mismatches) console.log(`     ⛔ ${m.id}(${m.verdict}) ↔ ${bare(m.screen)} ${m.has ? '✅' : '⛔'}`);
  say('    다리 없는 행', a.uncoveredRows.length);
  say('    검산 어긋남(수 · 파일)', `${a.sumBad.length} · ${a.filesBad.length}`);
  say('    ⚠️검산 못 받는 행', `${a.unchecked.length}  (${a.unchecked.map(bare).join(' · ')})`);
  say('    §2-b 에 행 없는 규칙', `${a.unbridged.length}  (슬롯 있음 ${a.unbridged.filter((u) => u.slot).length} · ★없음 ${noRowNoSlot(a).length})`);
  console.log('');
  say('1-c ①만으로', c.verdictAlone);
  say('    ①+② 로 이으면', c.verdictLinked);
  say('    ★이은 답 ↔ ③ 칸', c.sectionsDisagree ? '⛔두 절이 다른 말을 한다' : '같다');
  console.log('');
  say('1-d 걷어낼 것', d.remove);
  say('    ★갈아 끼울 것', `${d.replace}  (= 리포트 뺀 ${d.replaceNoReport} + 리포트 ${d.reportCells})`);
  say('    NOT BUILD', `${d.notBuild}  (${d.notBuildFiles.join(' · ')})`);
  console.log('');
  console.log(`⚠️★★**등재 — ${CHEM_FIAT_NOTE.id}**`);
  console.log(`   ${CHEM_FIAT_NOTE.soWhat}`);
  console.log(`   ${CHEM_FIAT_NOTE.retireWhen}`);
  console.log(`   (값: 행도 슬롯도 없는 규칙 = ${noRowNoSlot(a).map((u) => `${u.id} ${u.cells}`).join(' · ')})`);
  console.log('');
  say('산출', '_workspace/0246/screen-rule.md');
  console.log('');
  console.log(a.mismatches.length || a.uncoveredRows.length || a.sumBad.length || a.filesBad.length ? '⛔FAIL — 위 자리를 읽어라' : 'PASS');
  process.exit(a.mismatches.length || a.uncoveredRows.length || a.sumBad.length || a.filesBad.length ? 1 : 0);
}
