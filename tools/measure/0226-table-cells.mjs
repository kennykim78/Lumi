/**
 * 0226 조건 1 — ★★**표의 모든 행은 칸 수가 헤더와 같다**(감독 장 · 그리고 저장소 전수).
 *
 * ★**왜** — `0224` 도착본이 09장 §2 `{final}` 비고에 `` `align × caution|hard` `` 를 넣었고,
 *   그 `|` 둘이 한 칸을 셋으로 쪼개 그 행을 **칸 8**(헤더 6)로 만들었다.
 *   ⇒ **조건 축(index 4)은 앞이라 무사했지만**, **비고를 끝에서 읽는 `ds-bundle`** 이 **조각**을 집었다.
 *   ★**표 안에서 `|` 는 글자가 아니라 칸 경계다 — 백틱 안이어도 그렇다**(감독 규율 `0226 §0-①`).
 *
 * ★**목록을 손으로 적지 않는다**(발주 1-a) — `| … |` 로 시작·끝나는 **블록을 구조로** 잡는다:
 *   연속한 파이프 줄 뭉치 중 **둘째 줄이 구분선**(`---`)인 것만 표로 본다. 그 표의 **첫 줄이 헤더**다.
 *
 * ⚠️★**이 자가 못 보는 것**(먼저 적는다):
 *   · 이스케이프된 `\|` 는 **칸 경계가 아니다** — 그 규약을 **지키는 표**는 정상으로 본다.
 *   · 코드 펜스(``` ```) 안의 파이프 줄 — 표가 아니다(제외하고 **센다**).
 *   · 줄바꿈이 든 칸(HTML `<br>` 등)은 **줄 단위**라 원리적으로 못 본다.
 *
 * ⛔고치는 것은 **감독 장만**(발주·보고는 값만 · 지난 문서는 안 고친다).
 *
 * 실행: node tools/measure/0226-table-cells.mjs [--scope=spec|all]
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');

/** 감독 장 — **정본**. 여기가 깨지면 기계가 틀린 칸을 읽는다. */
export const SPEC_DIR = join(ROOT, '.Lumi_doc', 'spec-v2');
/** 그 밖 — 발주·보고. ⛔지난 문서는 안 고친다(세기만). */
export const DOC_DIRS = Object.freeze([join(ROOT, '.Lumi_doc', 'supervisor')]);

/**
 * 한 줄을 칸으로 쪼갠다 — ★**이스케이프된 `\|` 는 경계가 아니다**.
 * ⛔백틱 안의 `|` 는 **경계다**(그것이 이 회차의 규율 · 마크다운이 그렇게 읽는다).
 */
export function cellsOf(line) {
  const s = String(line).trim();
  if (!s.startsWith('|')) return null;
  const out = [];
  let cur = '';
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i];
    if (c === '\\' && s[i + 1] === '|') { cur += '|'; i += 1; continue; }   // 이스케이프는 글자다
    if (c === '|') { out.push(cur); cur = ''; continue; }
    cur += c;
  }
  out.push(cur);
  return out.slice(1, -1);                     // 양 끝 빈 칸을 뺀다
}

const isDivider = (line) => /^\s*\|[\s:|-]+\|\s*$/.test(String(line)) && /-/.test(String(line));

/** 문서에서 **표 블록**을 구조로 잡는다(코드 펜스는 제외하고 센다). */
export function tablesOf(src) {
  const lines = String(src).split('\n');
  const out = [];
  let fenced = false;
  let fencedLines = 0;
  let i = 0;
  while (i < lines.length) {
    if (/^\s*```/.test(lines[i])) { fenced = !fenced; i += 1; continue; }
    if (fenced) { if (/^\s*\|/.test(lines[i])) fencedLines += 1; i += 1; continue; }
    if (!/^\s*\|/.test(lines[i])) { i += 1; continue; }
    // 파이프 줄 뭉치
    let j = i;
    while (j < lines.length && /^\s*\|/.test(lines[j]) && !/^\s*```/.test(lines[j])) j += 1;
    const block = lines.slice(i, j);
    if (block.length >= 2 && isDivider(block[1])) {
      out.push({ at: i + 1, header: cellsOf(block[0]), rows: block.map((l, k) => ({ line: i + 1 + k, cells: cellsOf(l), text: l })) });
    }
    i = j;
  }
  return { tables: out, fencedLines };
}

/** 칸 수가 헤더와 다른 행. ⛔구분선은 뺀다(문법상 헤더와 같은 수지만 모양이 다르다). */
export function badRows(src, file) {
  const { tables, fencedLines } = tablesOf(src);
  const bad = [];
  for (const t of tables) {
    const want = t.header.length;
    for (const r of t.rows) {
      if (isDivider(r.text)) continue;
      if (r.cells.length === want) continue;
      bad.push({ file, line: r.line, got: r.cells.length, want, text: r.text.trim().slice(0, 120) });
    }
  }
  return { bad, tables: tables.length, fencedLines };
}

const walk = (dir) => {
  const out = [];
  const rec = (d) => {
    if (!existsSync(d)) return;
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) { rec(p); continue; }
      if (f.endsWith('.md')) out.push(p);
    }
  };
  rec(dir);
  return out;
};

export function scan(dirs) {
  const files = dirs.flatMap(walk);
  const bad = [];
  let tables = 0;
  let fenced = 0;
  for (const p of files) {
    const r = badRows(readFileSync(p, 'utf8'), relative(ROOT, p).replace(/\\/g, '/'));
    bad.push(...r.bad);
    tables += r.tables;
    fenced += r.fencedLines;
  }
  return { files: files.length, tables, fencedLines: fenced, bad };
}

if (isMain(import.meta.url)) {
  const scope = arg('scope', 'spec');
  const dirs = scope === 'all' ? [SPEC_DIR, ...DOC_DIRS] : [SPEC_DIR];
  const r = scan(dirs);
  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);
  say('범위', scope === 'all' ? '감독 장 + 발주·보고' : '감독 장(spec-v2)');
  say('훑은 파일', r.files);
  say('표', r.tables);
  say('코드 펜스 안 파이프 줄', `${r.fencedLines} (표가 아니라 제외 — **세고 적는다**)`);
  say('★칸 수가 헤더와 다른 행', r.bad.length);
  console.log('');
  if (r.bad.length) {
    console.log('| 파일:줄 | 칸 | 헤더 | 줄 |');
    console.log('|---|---|---|---|');
    for (const b of r.bad.slice(0, 40)) {
      console.log(`| ${b.file}:${b.line} | **${b.got}** | ${b.want} | ${b.text.replace(/\|/g, '\\|')} |`);
    }
    if (r.bad.length > 40) console.log(`| … | | | 더 ${r.bad.length - 40} 행 |`);
  } else {
    console.log('  ★**어긋난 행 0** — 모든 표의 모든 행이 헤더와 칸 수가 같다.');
  }
  console.log('');
  console.log('⚠️ 안 본 것: 이스케이프된 `\\|`(**글자**로 본다 · 규약을 지킨 표는 정상) ·');
  console.log('   코드 펜스 안 파이프 줄(표가 아니다) · 줄바꿈이 든 칸(줄 단위라 원리적으로 못 본다).');
  console.log('');
  console.log(r.bad.length ? 'FAIL' : 'PASS');
  process.exit(r.bad.length ? 1 : 0);
}
