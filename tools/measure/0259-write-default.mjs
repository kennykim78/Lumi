#!/usr/bin/env node
/**
 * 0259 §6-b — ★★**제품에 쓰는 자는 기본이 쓰기면 안 된다.**
 *
 * ★**왜** — `0258` 회차에 내가 `0226-pack-skeleton` 을 **재는 자로 알고** 돌렸고, 그 자는
 *   `rmSync(DIR)` 뒤 다시 쓰는 **생성기**였다. `content/ko/_v2/` 세 파일이 덮어써졌다
 *   (소유자 자가 어긋남 3 으로 울어 즉시 복원 · `0258 §A-6`).
 *   ⇒ 감독 판정(`0259 §6-b`): ⛔**제품(`content/`·`web/`·`engine/`)에 쓰는 자는 기본이 쓰기면 안 된다** —
 *   `--write` 를 줘야 쓰고 **기본은 `--check`/`--dry`**. `_workspace/` 전용은 이 규칙 **밖**이다(거긴 스크래치다).
 *
 * ★**이 자가 재는 것**: 자마다 ⓐ **제품에 쓰나** ⓑ **기본(인자 없이)으로 쓰기에 닿나**.
 *   둘 다 참인 자가 **결함**이다. ⛔고치지 않는다 — **센다**(고치는 것은 회차의 손이다).
 *
 * ⚠️★**이 자가 못 보는 것 · 잘못 셀 수 있는 것**(먼저 적는다):
 *   · **정적 텍스트만 본다** — 진입 블록을 글자로 읽는다. 동적으로 조립한 경로(`join(ROOT, v)`)는 **못 본다**.
 *   · **`DIR` 수입은 사슬 끝까지** 따라간다(고리가 있으면 멈추고 「모름」 · ⛔0 으로 안 뭉갠다).
 *     ⚠️첫 판은 **한 다리**만 봐서 여덟이 「모름」으로 떴다 — ★**「모름」이 자가 짧다는 신호였다.**
 *   · **실행하지 않는다** — 부작용을 실물로 확인하지 않는다(그건 `0228-cli-sweep` 이 사본에서 한다).
 *   · ★**범위가 기존 상수 둘과 다르다** — `0242-position-note` 는 `web·engine·api·public`,
 *     `0242-wiring-denominator` 는 `web·public` 이다. 감독이 준 범위는 **`content`·`web`·`engine`** 이라
 *     ⛔셋째 사본이 아니라 **다른 축**이다(쓰기 금지 범위 ↔ 제품 코드 범위). 그 사실을 여기 적는다.
 *
 * 실행: node tools/measure/0259-write-default.mjs
 */
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

/**
 * ★**감독이 준 쓰기 금지 범위**(`0259 §6-b`) — ⛔기존 `PRODUCT_ROOTS` 둘과 **다른 축**이다.
 * 저것들은 「제품 코드를 훑는 범위」이고 이것은 「**기계가 쓰면 안 되는 자리**」다.
 */
export const NO_WRITE_ROOTS = Object.freeze(['content', 'web', 'engine']);

/** 훑는 자리 — `tools/` 와 `tools/measure/` 의 자(⛔시험·조각은 자가 아니다). */
export function toolFiles(root = ROOT) {
  const out = [];
  for (const rel of ['tools', 'tools/measure']) {
    const dir = join(root, rel);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir)) {
      if (!name.endsWith('.mjs')) continue;
      if (name.endsWith('.test.mjs') || name.endsWith('.selftest.mjs')) continue;
      if (name.startsWith('_')) continue;
      out.push(rel + '/' + name);
    }
  }
  return out.sort();
}

/** 진입 블록(있으면) — `isMain(...)` 또는 옛 꼴 `process.argv[1]` 가드 뒤 전부. */
export function cliBlock(src) {
  const byIsMain = src.lastIndexOf('isMain(import.meta.url)');
  const byArgv = src.lastIndexOf('process.argv[1] &&');
  const at = Math.max(byIsMain, byArgv);
  return at < 0 ? '' : src.slice(at);
}

/**
 * `DIR` 상수가 제품을 가리키나 — ★**수입 사슬을 끝까지** 따라간다.
 * ⚠️첫 판은 **한 다리**만 봐서 여덟이 「모름」으로 떴다(`0222`→`0220`→`0216` 처럼 사슬이 길다)
 *   — ⇒ ★**「모름」은 자가 짧다는 신호였지 자리가 없다는 뜻이 아니었다**(상수 ③ 의 같은 얼굴).
 * ⛔고리가 있으면 멈춘다(본 파일을 다시 안 연다).
 */
function dirTarget(src, root, rel) {
  const seen = new Set();
  let text = src;
  let here = rel;
  for (let hop = 0; hop < 12; hop += 1) {
    for (const seg of NO_WRITE_ROOTS) {
      if (text.includes("const DIR = join(ROOT, '" + seg + "'")) return seg;
    }
    const imp = text.match(/import \{[^}]*\bDIR\b[^}]*\} from '\.\/([\w.-]+)'/);
    if (!imp) return null;
    const next = join(root, dirname(here), imp[1]);
    if (seen.has(next) || !existsSync(next)) return 'unknown';
    seen.add(next);
    text = readFileSync(next, 'utf8');
    here = dirname(here) + '/' + imp[1];
  }
  return 'unknown';
}

/** ⓐ 제품에 쓰나 — 쓰기 호출의 **인자**가 제품 자리인가. */
export function writesProduct(src, root, rel) {
  const hits = [...src.matchAll(/(?:writeFileSync|rmSync)\(([^;]{0,80})/g)].map((one) => one[1]);
  if (!hits.length) return null;
  const viaDir = hits.some((arg) => arg.includes('join(DIR') || arg.includes('rmSync(DIR') || arg.startsWith('DIR'));
  if (viaDir) {
    const seg = dirTarget(src, root, rel);
    return seg ? { root: seg, how: 'DIR' } : null;
  }
  for (const seg of NO_WRITE_ROOTS) {
    if (hits.some((arg) => arg.includes("join(ROOT, '" + seg + "'"))) return { root: seg, how: '직접' };
  }
  return null;
}

/** ⓑ 기본(인자 없이)으로 쓰기에 닿나 — `--write` 가 없고 검사 분기 **뒤에** 쓰기가 있으면 참. */
export function defaultWrites(cli) {
  if (!cli) return false;
  if (/includes\('--write'\)|includes\('--apply'\)/.test(cli)) return false;
  const exitAt = cli.indexOf('process.exit');
  const tail = exitAt >= 0 ? cli.slice(exitAt) : cli;
  return /writeFileSync|rmSync/.test(tail);
}

export function census(root = ROOT) {
  const rows = [];
  for (const rel of toolFiles(root)) {
    const src = readFileSync(join(root, rel), 'utf8');
    const target = writesProduct(src, root, rel);
    if (!target) continue;
    rows.push({ file: rel, root: target.root, how: target.how, byDefault: defaultWrites(cliBlock(src)) });
  }
  return {
    scanned: toolFiles(root).length,
    product: rows,
    offenders: rows.filter((row) => row.byDefault),
    unknown: rows.filter((row) => row.root === 'unknown'),
  };
}

export function report(m = census()) {
  const L = ['# 제품에 쓰는 자 — **기본이 쓰기면 결함** (생성물 · `0259 §6-b`)', ''];
  L.push('> ⛔`_workspace/` 전용은 이 규칙 **밖**이다(거긴 스크래치다).', '');
  L.push('훑은 자 **' + m.scanned + '** · 제품에 쓰는 자 **' + m.product.length + '**');
  L.push('⇒ ★**기본이 쓰기인 것 ' + m.offenders.length + '** · 모름 ' + m.unknown.length, '');
  if (m.product.length) {
    L.push('| 자 | 쓰는 자리 | 어떻게 | 기본이 쓰기인가 |', '|---|---|---|---|');
    for (const row of m.product) {
      L.push('| `' + row.file + '` | `' + row.root + '/` | ' + row.how + ' | ' + (row.byDefault ? '★**예**' : '아니오') + ' |');
    }
    L.push('');
  }
  L.push('### ⚠️이 자의 한계', '');
  L.push('- **정적 텍스트만** 본다 — 동적으로 조립한 경로는 못 본다.');
  L.push('- `DIR` 수입은 **사슬 끝까지**(12 다리) 따라간다 — 더 길거나 고리면 「모름」으로 든다(⛔0 으로 안 뭉갠다).');
  L.push('- **실행하지 않는다** — 부작용을 실물로 확인하지 않는다(`0228-cli-sweep` 이 사본에서 한다).');
  L.push('- ★범위가 기존 `PRODUCT_ROOTS` 둘과 **다른 축**이다(쓰기 금지 범위 ↔ 제품 코드 범위).');
  return L.join('\n');
}

if (isMain(import.meta.url)) {
  const m = census();
  const say = (k, v) => console.log(String(k).padEnd(28) + ' ' + v);
  mkdirSync(join(ROOT, '_workspace/0259'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0259/write-default.md'), report(m) + '\n', 'utf8');
  console.log('');
  say('훑은 자', m.scanned);
  say('제품에 쓰는 자', m.product.length);
  say('★기본이 쓰기인 것', m.offenders.length);
  for (const row of m.offenders) console.log('     ⛔ ' + row.file + '  →  ' + row.root + '/  (' + row.how + ')');
  say('모름', m.unknown.length);
  console.log('');
  console.log('⚠️이 자의 한계: 정적 텍스트만 · `DIR` 수입은 사슬 끝까지(12 다리 · 더 길거나 고리면 「모름」) · 실행 안 함 · 범위가 기존 상수와 다른 축');
  say('산출', '_workspace/0259/write-default.md');
  console.log('PASS(측정)');
}
