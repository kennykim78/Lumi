#!/usr/bin/env node
/**
 * 0242 조건 2 — ★★**배선의 분모를 낸다**(⛔짓지 마라 · **재기만**).
 *
 * ★**왜 이 자가 먼저인가** — 감독이 적었다: 「**내 네 번의 분모 결함이 전부 「세기 전에 시작한 것」이었다**」.
 *   배선은 이 프로젝트에서 가장 큰 손이므로 **이 회차는 한 줄도 안 짓는다.**
 *
 * ★**통을 갈라서 센다**(상수 ①·④) — 「자리 수」 하나로 답하면 **또 섞인다**:
 *   ⓐ **옛 스트림**(`content/ko/*.json` · 팩 아님) — 자 `0198-cell-map` 을 **돌려서** 읽는다(사본 0).
 *   ⓑ **`i18n`** — UI 문자열 키.
 *   ⓒ **코드 안 문자열** — 제품 코드의 한글 리터럴(⚠️**상한**이다 · 아래).
 *   ⓓ **새 팩** `content/ko/_v2/` — 416(`0253` 뒤 415 · ★수는 박지 않고 디스크에서 읽는다).
 *   ⛔**미상** — 못 센 통은 **「못 셌다」로 적는다**(조건 2-e).
 *
 * ⚠️★**이 자가 못 보는 것**(먼저 적는다):
 *   · **칸 단위 대응표가 없다** — 13장이 아직 「어느 옛 셀이 어느 새 키로 가나」를 **한 칸씩** 안 적었다.
 *     ⇒ 2-c 의 「다투는 자리」는 **슬롯 단위**로만 셀 수 있다(칸 단위는 **못 센다** · 그 사실이 값이다).
 *   · **화면 렌더** — 소스만 본다.
 *   · `vi` — `ko` 만 센다.
 *
 * 실행: node tools/measure/0242-wiring-denominator.mjs
 */
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';
import { keysOf } from './0214-copy-budget.mjs';
import { material, screenRows } from './0234-step-material.mjs';
/* ★슬롯 팩의 정의는 **한 곳**에서 온다(⛔두 벌로 적으면 조용히 갈린다). */
import { SLOT_PREFIXES } from './0255-budget-units.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const die = (msg) => { throw new Error(`0242-wiring-denominator: ${msg}`); };

/** ⓒ 의 범위 — 제품 코드. ⛔미러·시험은 뺀다(뺀 수를 찍는다). */
export const PRODUCT_ROOTS = Object.freeze(['web', 'public']);

/**
 * ★**옛 스트림** — `0198-cell-map` 을 **돌려서** 읽는다.
 * ⛔규칙표를 **베끼지 않는다**(사본이 썩는다 · 메모리 `run-unknown-tools-in-a-worktree`).
 * ★그 자는 **0.24초**에 돌고 **산출이 바이트 동일**이다(결정론).
 */
export function oldStream(tmp = join(ROOT, '_workspace/0242/_cellmap')) {
  const out = join(tmp, 'cell-map.json');
  try {
    execFileSync(process.execPath, [join(ROOT, 'tools/measure/0198-cell-map.mjs'), `--out=${tmp}`],
      { cwd: ROOT, stdio: 'ignore' });
  } catch (e) { die(`\`0198-cell-map\` 이 안 돈다 — ${e.message}`); }
  if (!existsSync(out)) die('`0198-cell-map` 이 산출을 안 냈다');
  const rows = JSON.parse(readFileSync(out, 'utf8'));
  if (!Array.isArray(rows) || !rows.length) die('셀 맵이 비었다');
  const files = new Set(rows.map((r) => r.file));
  const byVerdict = {};
  for (const r of rows) byVerdict[r.verdict] = (byVerdict[r.verdict] || 0) + 1;
  const inScope = rows.filter((r) => r.verdict !== 'X');
  /* ★**슬롯이 있는 셀** = ⓐ(그대로) + ⓑ(조건 바꿔) — ⛔ⓒ·ⓓ 는 **새 키가 없다**. */
  const withSlot = inScope.filter((r) => r.verdict === 'A' || r.verdict === 'B');
  const slots = [...new Set(withSlot.flatMap((r) => String(r.slot).split('/').map((s) => s.trim())))]
    .filter((s) => /^\{.+\}$/.test(s)).sort();
  return { rows: rows.length, files: files.size, byVerdict, inScope: inScope.length, withSlot: withSlot.length, slots, tmp };
}

/** ⓑ `i18n` — 리프 키 수. */
export function i18nBucket() {
  const leaves = (o, pre = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object'
    ? leaves(v, `${pre}${k}.`) : [`${pre}${k}`]));
  const files = readdirSync(join(ROOT, 'i18n')).filter((f) => f.endsWith('.json'));
  const ko = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
  return { files: files.length, keys: leaves(ko).length };
}

/**
 * ⓒ **코드 안 문자열** — 제품 코드의 **한글이 든 리터럴**.
 * ⚠️★**이 수는 상한이다** — 주석·`aria-label`·로그·`t()` 인자가 아닌 것도 섞인다.
 *   ⛔그래서 「자리」로 안 부르고 **「한글 리터럴」**로 부른다(이름이 곧 잣대다).
 */
export function codeBucket(roots = PRODUCT_ROOTS) {
  const files = [];
  const skipped = [];
  const walk = (d) => {
    for (const e of readdirSync(d)) {
      if (e === 'node_modules' || e === '.git') continue;
      const p = join(d, e);
      if (statSync(p).isDirectory()) { walk(p); continue; }
      if (!/\.(js|mjs)$/.test(e)) continue;
      const rel = relative(ROOT, p).replace(/\\/g, '/');
      if (/\.static\.js$/.test(e) || /\.test\.(js|mjs)$/.test(e)) { skipped.push(rel); continue; }
      files.push(rel);
    }
  };
  for (const r of roots) { try { walk(join(ROOT, r)); } catch { /* 없는 뿌리 */ } }
  let literals = 0;
  let comments = 0;
  const hit = new Set();
  for (const f of files) {
    for (const line of readFileSync(join(ROOT, f), 'utf8').split('\n')) {
      if (!/[가-힣]/.test(line)) continue;
      if (/^\s*(\/\/|\*|\/\*)/.test(line)) { comments += 1; continue; }
      const m = line.match(/(['"`])(?:(?!\1)[\s\S])*?[가-힣](?:(?!\1)[\s\S])*?\1/g);
      if (!m) continue;
      literals += m.length;
      hit.add(f);
    }
  }
  return { files: files.length, skipped: skipped.length, literals, comments, withHangul: hit.size };
}

/**
 * ★**2-b — 09장 §2-b 가 화면을 준 키가 몇인가.**
 * ⛔「읽어야 한다」를 코드가 정하지 않는다 — **장이 그 자리에 화면을 적었는가**로 가른다.
 */
/**
 * ★**분모는 「디스크의 팩」이다** — 배선이 읽을 것은 **파일**이지 예산 선언이 아니다.
 * ⚠️★**둘이 다르다**: 선언 `keysOf()` **406** · 팩 **416**. ⛔0 으로 안 뭉개고 **갈라 센다**.
 */
/**
 * 팩 키 — ★**슬롯 팩만**(`step.`·`report.`·`tarot.`).
 *
 * ⚠️★**모든 `_v2` 팩이 슬롯 팩은 아니다**(2026-09-22 · `0286` 뒤): `ganji`(04장 **이름** 22) ·
 *   `board`(09장 §4 **문구** 1)는 09장 §2 가 세는 **자리**가 아니다 ⇒ 폴더를 통째로 세면
 *   「분류 밖 키」가 조용히 23 이 된다. ⇒ 접두로 가르고 **나머지는 `nonSlotKeys()` 가 수로 든다**.
 *   ⛔자를 넓힌 게 아니라 **단위가 둘인 것을 갈랐다**(`0255-budget-units` 와 **같은 가름**).
 */
export function packKeys() {
  return allPackKeys().filter((k) => SLOT_PREFIXES.some((p) => k.startsWith(p))).sort();
}

/** ★슬롯 밖 팩 키 — **세지 않으면 안 보인다**(0 으로 뭉개지 않는다). */
export function nonSlotKeys() {
  return allPackKeys().filter((k) => !SLOT_PREFIXES.some((p) => k.startsWith(p))).sort();
}

function allPackKeys() {
  const dir = join(ROOT, 'content/ko/_v2');
  const out = [];
  for (const f of readdirSync(dir)) {
    if (!f.endsWith('.json')) continue;
    for (const k of Object.keys(JSON.parse(readFileSync(join(dir, f), 'utf8')))) out.push(k);
  }
  return out.sort();
}

/** 선언과 팩의 **차이** — 수만이 아니라 **이름**으로 갈라 센다(수가 같아도 이름이 다를 수 있다). */
export function declaredGap() {
  const declared = new Set(keysOf());
  const pack = packKeys();
  const packSet = new Set(pack);
  return {
    declared: declared.size,
    pack: pack.length,
    packOnly: pack.filter((k) => !declared.has(k)),
    declaredOnly: [...declared].filter((k) => !packSet.has(k)).sort(),
  };
}

export function screenSplit() {
  const keys = packKeys();
  /* ★`0253` — 박아 둔 416·230 이 `{attract}` 5 → 4 에 낡았다 ⇒ **수가 아니라 관계**로 든다:
   *   걸음 키 = 09장이 선언한 걸음 수 = 재료표 행 수 · 팩 = 걸음 + 리포트 + 타로(통 밖 0 은 아래 `other` 가 든다). */
  const declaredStep = keysOf().filter((k) => k.startsWith('step.')).length;
  const table = material(400).table;
  const rows = screenRows();
  /* ★화면이 「✅ 슬롯 있나」인 행만 — 그 화면에만 슬롯이 산다(장이 그렇게 적었다). */
  const liveScreens = new Set(rows.filter((r) => String(r.has).includes('✅')).map((r) => r.screen.trim()));
  const step = keys.filter((k) => k.startsWith('step.'));
  if (step.length !== declaredStep || table.length !== declaredStep) {
    die(`\`step.*\` ${step.length} · 재료표 ${table.length} 가 09장 선언 ${declaredStep} 과 다르다`);
  }
  const withScreen = [];
  const noScreen = [];
  step.forEach((k, i) => {
    const names = String(table[i].screen).split('/').map((s) => s.trim());
    (names.some((n) => liveScreens.has(n)) ? withScreen : noScreen).push(k);
  });
  const report = keys.filter((k) => k.startsWith('report.'));
  const tarot = keys.filter((k) => k.startsWith('tarot.'));
  const other = keys.filter((k) => !k.startsWith('step.') && !k.startsWith('report.') && !k.startsWith('tarot.'));
  /* ★★**리포트 행을 장에서 읽는다**(2026-09-15 · 지시 `0244` 조건 3-d).
   *   ⚠️첫 판은 `report.*` 를 **꼴로** M 에 넣었다 — 그때 §2-b 의 리포트 칸이 **⛔없다**였기 때문이다.
   *   ★**그 칸이 낡은 것이었고**(§2-d 가 이미 슬롯 12·갈래 36 을 세웠다) 감독이 `0244` 에서 고쳤다.
   *   ⇒ ⛔**꼴로 박아 두지 않는다** — **장이 ✅ 라고 말하면 N 으로 간다**(장이 바뀌면 수도 따라 바뀐다). */
  const reportLive = rows.some((r) => /리포트/.test(String(r.screen)) && String(r.has).includes('✅'));
  /* ★타로는 이 표에 **행이 없는 것이 맞다** — 08장 축이라 §2-a 규약 4 가 걸음 축에서 뺐다. */
  const tarotRow = rows.some((r) => /타로/.test(String(r.screen)));
  const N = withScreen.length + (reportLive ? report.length : 0);
  const M = noScreen.length + (reportLive ? 0 : report.length) + tarot.length + other.length;
  return {
    total: keys.length,
    liveScreens: [...liveScreens].sort(),
    step: { withScreen: withScreen.length, noScreen: noScreen.length, noScreenKeys: noScreen },
    report: report.length,
    reportLive,
    tarot: tarot.length,
    tarotRow,
    other: other.length,
    N,
    M,
  };
}

/**
 * ★★**2-c — 다투는 자리.** 옛 값이 있고 **새 키도 있는** 곳.
 * ⛔**칸 단위로는 못 센다**(13장이 아직 칸 대응표를 안 적었다) ⇒ ★**슬롯 단위**로 세고 그 사실을 적는다.
 */
export function contention(old = oldStream()) {
  const table = material(400).table;
  const keys = packKeys().filter((k) => k.startsWith('step.'));
  const claimed = new Set(old.slots);
  const rows = table.map((r, i) => ({ key: keys[i], slot: r.slot, contested: claimed.has(r.slot) }));
  const contested = rows.filter((r) => r.contested);
  const bySlot = {};
  for (const r of contested) bySlot[r.slot] = (bySlot[r.slot] || 0) + 1;
  /* ★★**걸음 표에 행이 없는 슬롯** — 0 으로 안 뭉갠다.
   *   `{cardName}` 이 그 실물이다: 09장 §2 에 있지만 **갈래를 타로 축에서 센다**(`0238` 이 「다른 축에서 셈」으로 적었다)
   *   ⇒ 그 슬롯을 가리킨 옛 셀은 **걸음이 아니라 `tarot.*` 키와 다툰다**. ★**다른 통이다.** */
  const noStepRow = old.slots.filter((s) => !table.some((r) => r.slot === s));
  const tarotKeys = packKeys().filter((k) => k.startsWith('tarot.')).length;
  return {
    slotsClaimed: old.slots.length,
    noStepRow,
    tarotKeys,
    keys: contested.length,
    free: rows.length - contested.length,
    bySlot,
    oldCells: old.withSlot,
  };
}

/** ★**2-d** — `contract` 가 `_v2/` 를 보게 하려면 무엇이 필요한가. ⛔**목록만**(열지 않는다). */
export const CONTRACT_TODO = Object.freeze([
  '① `_v2/` 를 **스키마 대상**으로 등재 — 지금 `contract.mjs` 에 `_v2` 가 **한 번도 안 나온다**(`grep -c` = 0).',
  '② 팩 **모양**을 적는다 — 옛 팩은 `{kind,tone,situation}` 축의 **풀**인데 `_v2` 는 **키 → 한 문장**이다(다른 스키마).',
  '③ `vi` 뼈대 — 지금 **없다**. `parity` 축이 그 자리에서 **분모 0** 이 된다(⛔0 을 「맞다」로 읽으면 안 된다).',
  '④ `_todo-manifest` 규약 — `[VI-TODO]` 셀을 `_v2` 에서 어떻게 표시할지.',
  '⑤ `_versions.json` — `_v2` 판올림 축을 둘지.',
  '⑥ 13장 §6-1 의 「아직 안 본다」 문장을 **내리는 것** — ⛔그것은 감독 자리다.',
]);

/** ★**2-e** — 못 센 통. ⛔「없다」가 아니라 **「못 셌다」**로 적는다. */
export const UNMEASURED = Object.freeze([
  Object.freeze({
    id: '칸 단위 대응(옛 셀 ↔ 새 키)',
    why: '13장이 아직 **한 칸씩** 안 적었다 — `0198-cell-map` 은 **셀 → 슬롯**까지만 간다. '
      + '⇒ 2-c 를 **슬롯 단위**로만 셌고, **칸 단위 수는 이 회차가 못 낸다**.',
    next: '13장이 칸 대응표를 적으면 그때 센다 — ★**그것이 다음 발주의 분모다**.',
  }),
  Object.freeze({
    id: '코드 안 문자열 중 **화면에 서는 것**',
    why: '한글 리터럴은 **상한**이다 — 주석·`aria-label`·로그가 섞인다. '
      + '⛔「자리」라고 부르지 않고 **「한글 리터럴」**로 부른 이유다.',
    next: '`qa` 의 `screen literal` 축이 **화면 모듈**만 보는데, 그 축의 분모를 이 표에 붙이면 갈린다.',
  }),
]);

export function report() {
  const old = oldStream();
  const i18n = i18nBucket();
  const code = codeBucket();
  const ss = screenSplit();
  const c = contention(old);
  const L = [];
  L.push('# 배선의 분모 (생성물 · `0242` 조건 2)');
  L.push('');
  L.push('> `node tools/measure/0242-wiring-denominator.mjs` 가 만든 **생성물**입니다.');
  L.push('> ⛔**재기만 했습니다 — 배선을 한 줄도 안 지었습니다.**');
  L.push('');
  L.push('## 2-a ★지금 문구가 사는 **통**');
  L.push('');
  L.push('| 통 | 파일 | 자리 | 무엇을 세나 |');
  L.push('|---|---|---|---|');
  L.push(`| ⓐ **옛 스트림**(\`content/ko/*.json\`) | ${old.files} | ★**${old.inScope}** | 한글이 든 리프 문자열(**셀**) · ⛔대상 아님 ${old.byVerdict.X || 0} 뺌 |`);
  L.push(`| ⓑ \`i18n\` | ${i18n.files} | **${i18n.keys}** | \`ko.json\` 리프 키 |`);
  L.push(`| ⓒ 코드 안 문자열 | ${code.withHangul} / ${code.files} | **${code.literals}** | ⚠️**한글 리터럴**(상한 · 주석 ${code.comments} 줄은 뺐다) |`);
  L.push(`| ⓓ **새 팩** \`_v2/\` | 4 | **${ss.total}** | 키(값이 다 찼다) |`);
  L.push('');
  L.push(`★**가장 큰 통은 ⓐ 옛 스트림 ${old.inScope}** 이다.`);
  L.push('');
  L.push('| 옛 스트림 판정 | 셀 |');
  L.push('|---|---|');
  for (const [v, label] of [['A', 'ⓐ 그대로 이식'], ['B', 'ⓑ 조건 바꿔 이식'], ['C', 'ⓒ 이식 불가'], ['D', 'ⓓ 슬롯 없음']]) {
    L.push(`| ${label} | ${old.byVerdict[v] || 0} |`);
  }
  L.push('');
  const gap = declaredGap();
  L.push('### ⚠️★**선언과 팩이 다르다** — 분모를 팩으로 잡은 이유');
  L.push('');
  L.push(`\`0214-copy-budget.keysOf()\` 의 **선언 ${gap.declared}** 과 디스크의 **팩 ${gap.pack}** 이 다르다.`);
  L.push(`수만 10 다른 것이 아니라 **이름이 다르다** — 팩에만 있는 키 **${gap.packOnly.length}** · 선언에만 있는 키 **${gap.declaredOnly.length}**`);
  L.push('(전부 `tarot.*` · 뼈대가 뜻 자리를 **다른 모양으로** 세웠다).');
  L.push(`⇒ ★**배선이 읽을 것은 「선언」이 아니라 「파일」**이라 분모를 **팩 ${gap.pack}** 으로 잡았다.`);
  L.push('⛔**이 회차는 안 고친다** — 어느 쪽이 정본인지는 감독 자리다(`0243 §7`).');
  L.push('');
  L.push('## 2-b ★09장 §2-b 가 **화면을 준 키**');
  L.push('');
  L.push('⛔「읽어야 한다」를 코드가 정하지 않았다 — **장이 그 자리에 화면을 적었는가**로 갈랐다.');
  L.push(`★**✅ 슬롯이 산다고 적힌 화면**: ${ss.liveScreens.map((s) => `\`${s}\``).join(' · ')}`);
  L.push('');
  L.push('| 무엇 | 키 |');
  L.push('|---|---|');
  L.push(`| ★**N — 화면이 있는 키** | ★**${ss.N}** |`);
  L.push(`| M — 화면이 없는 키 | **${ss.M}** = 걸음 ${ss.step.noScreen}${ss.reportLive ? '' : ` + 리포트 ${ss.report}`} + 타로 ${ss.tarot}${ss.other ? ` + 그 밖 ${ss.other}` : ''} |`);
  L.push(`| 합 | ${ss.N + ss.M} / ${ss.total} ${ss.N + ss.M === ss.total ? '**닫힌다**' : '⛔**안 닫힌다**'} |`);
  L.push('');
  L.push(`★**리포트 ${ss.report}** — §2-b 의 리포트 칸이 **${ss.reportLive ? '✅ 있다' : '⛔없다'}** 라서 **${ss.reportLive ? 'N' : 'M'}** 에 든다.`);
  L.push('⚠️★★**첫 판(`0243`)은 이 36 을 M 에 넣었다** — 그때 그 칸이 ⛔없다였기 때문이다.');
  L.push('★**그 칸이 낡은 것이었고**(§2-d 가 이미 슬롯 12·갈래 36 을 세웠다) 감독이 `0244` 에서 고쳤다.');
  L.push('⇒ ⛔**꼴로 박아 두지 않는다** — **장이 말하면 수가 따라 움직인다**.');
  L.push('');
  L.push(`★**타로 ${ss.tarot} 은 이 표에 행이 ${ss.tarotRow ? '있다' : '**없다**'}** — 타로는 **08장 축**이고 §2-a 규약 4 가 걸음 축에서 뺐다.`);
  L.push('⇒ ★**배선 밖이 아니라 「다른 통이고 다른 장이 든다」**(감독 `0244 §1-ⓓ`).');
  L.push('');
  L.push('## 2-c ★★**다투는 자리** — 옛 값도 있고 새 키도 있는 곳');
  L.push('');
  L.push('⚠️★★**칸 단위로는 못 센다** — 13장이 아직 「어느 옛 셀이 어느 새 키로 가나」를 **한 칸씩** 안 적었다.');
  L.push('⇒ ★**슬롯 단위**로 셌다. 그 사실이 값이고, 칸 단위는 **다음 발주의 분모**다(§2-e).');
  L.push('');
  L.push('| 무엇 | 값 |');
  L.push('|---|---|');
  L.push(`| 옛 셀이 **슬롯을 가리킨 것**(ⓐ+ⓑ) | **${c.oldCells}** 셀 |`);
  L.push(`| 그 셀들이 가리킨 **슬롯** | **${c.slotsClaimed}** |`);
  L.push(`| ★**다투는 걸음 키** | ★**${c.keys}** / ${c.keys + c.free} |`);
  L.push(`| 안 다투는 걸음 키 | ${c.free} |`);
  L.push(`| ⚠️**걸음 표에 행이 없는 슬롯** | ${c.noStepRow.join(' · ') || '없음'} |`);
  L.push('');
  if (c.noStepRow.length) {
    L.push('⚠️★★**그 슬롯은 「없는 것」이 아니라 「다른 통」이다** — `{cardName}` 은 09장 §2 에 있지만');
    L.push('**갈래를 타로 축에서 센다**(`0238` 이 「다른 축에서 셈」으로 적었다). ⇒ 그 슬롯을 가리킨 옛 셀은');
    L.push(`**걸음이 아니라 \`tarot.*\` 키 ${c.tarotKeys} 과 다툰다**. ⛔0 으로 뭉개면 그 셀들이 사라진다.`);
    L.push('');
  }
  L.push('### 다투는 슬롯별 키 수');
  L.push('');
  L.push('| 슬롯 | 키 |');
  L.push('|---|---|');
  for (const [s, n] of Object.entries(c.bySlot).sort((a, b) => b[1] - a[1])) L.push(`| \`${s}\` | ${n} |`);
  L.push('');
  L.push(`⇒ ★**배선의 크기는 「새 키 ${ss.total} 을 붙이는 일」이 아니라 「옛 셀 `
    + `${c.oldCells} 을 걷어내며 키 ${c.keys} 을 갈아 끼우는 일」**이다.`);
  L.push('');
  L.push('## 2-d `contract` 를 여는 데 필요한 것 (⛔목록만 · 열지 않았다)');
  L.push('');
  for (const t of CONTRACT_TODO) L.push(`- ${t}`);
  L.push('');
  L.push('## 2-e ⛔**못 센 통**');
  L.push('');
  for (const u of UNMEASURED) {
    L.push(`### ${u.id}`);
    L.push('');
    L.push(`- **왜 못 셌나** — ${u.why}`);
    L.push(`- **언제 세나** — ${u.next}`);
    L.push('');
  }
  L.push('## ⚠️안 본 것');
  L.push('');
  L.push('- **화면 렌더** — 소스만 본다.');
  L.push('- `vi` — `ko` 만 센다(뼈대가 없다).');
  L.push('- **문장의 품질** — 골든·L7 이 본다.');
  L.push('- ★**이 매핑이 옳은가** — `0198-cell-map` 의 규칙표는 **코드 트랙의 제안**이고 감독이 확정한다.');
  return { L: L.join('\n'), old, i18n, code, ss, c };
}

if (isMain(import.meta.url)) {
  const r = report();
  const say = (k, v) => console.log(`${String(k).padEnd(34)} ${v}`);
  mkdirSync(join(ROOT, '_workspace/0242'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0242/wiring-denominator.md'), `${r.L}\n`, 'utf8');
  rmSync(r.old.tmp, { recursive: true, force: true });        // 대조용 사본은 남기지 않는다

  console.log('');
  console.log('  ⛔**재기만 한다 — 배선을 한 줄도 안 짓는다.**');
  console.log('');
  say('2-a ⓐ 옛 스트림', `파일 ${r.old.files} · 자리 ${r.old.inScope}  (대상 아님 ${r.old.byVerdict.X || 0} 뺌)`);
  say('    ⓑ i18n', `파일 ${r.i18n.files} · 키 ${r.i18n.keys}`);
  say('    ⓒ 코드 안 문자열', `파일 ${r.code.withHangul}/${r.code.files} · ⚠️한글 리터럴 ${r.code.literals} (상한)`);
  say('    ⓓ 새 팩 _v2', `키 ${r.ss.total}`);
  say('    ★통 수', 4);
  const gap = declaredGap();
  say('⚠️선언 ↔ 팩', `선언 ${gap.declared} · 팩 ${gap.pack} · 팩에만 ${gap.packOnly.length} · 선언에만 ${gap.declaredOnly.length}  (⛔안 고친다 · 감독 자리)`);
  console.log('');
  say('2-b ★화면이 있는 키 N', r.ss.N);
  say('    화면이 있는 키 N 안', `걸음 ${r.ss.step.withScreen}${r.ss.reportLive ? ` + 리포트 ${r.ss.report}` : ''}`);
  say('    화면이 없는 키 M', `${r.ss.M}  (걸음 ${r.ss.step.noScreen}${r.ss.reportLive ? '' : ` + 리포트 ${r.ss.report}`} + 타로 ${r.ss.tarot})`);
  say('    N + M', `${r.ss.N + r.ss.M} / ${r.ss.total} ${r.ss.N + r.ss.M === r.ss.total ? '닫힌다' : '⛔안 닫힌다'}`);
  console.log('');
  say('2-c ★다투는 걸음 키', `${r.c.keys} / ${r.c.keys + r.c.free}`);
  say('    옛 셀(슬롯을 가리킨 것)', r.c.oldCells);
  say('    그 셀들이 가리킨 슬롯', r.c.slotsClaimed);
  say('    ⚠️걸음 표에 행이 없는 슬롯', `${r.c.noStepRow.join(' · ') || '없음'}  (⇒ tarot.* ${r.c.tarotKeys} 과 다툰다 · **다른 통**)`);
  console.log('    ⚠️★**칸 단위로는 못 센다** — 13장이 칸 대응표를 아직 안 적었다(§2-e).');
  console.log('');
  say('2-d contract 를 여는 데', `${CONTRACT_TODO.length} 항목 (⛔목록만)`);
  say('2-e ⛔못 센 통', UNMEASURED.length);
  for (const u of UNMEASURED) console.log(`     · ${u.id}`);
  say('산출', '_workspace/0242/wiring-denominator.md');
  console.log('');
  console.log('PASS');
}
