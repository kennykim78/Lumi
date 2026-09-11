/**
 * 0230 조건 2-a — ★**`wordbreak-sweep` 을 누가 부르나.** ⛔**고치지 않는다 — 센다.**
 *
 * ★**왜 세고 나서 정하나**(감독 판정 `0230 §1-ⓐ`) — 그 자는 **한 달 동안 파싱도 안 됐다**
 *   (`f88d4a6` 2026-08-11 부터 `SyntaxError`). 그것은 ★**아무도 안 부른다**는 뜻일 수 있다.
 *   고치면 **아무도 안 쓰는 자를 조용히 되살리는 것**이다.
 *   ⇒ **0 이면 처분 대상**(살릴지 지울지는 감독) · **1 이상이면 그 부름이 지금 무엇을 놓치고 있나**가 값이다.
 *
 * ★**어디를 보나**(네 자리 · 갈래를 갈라 센다 — 뭉치면 「몇 군데서 어떻게 불리나」를 못 본다):
 *   ⓐ `package.json` 스크립트 · ⓑ `qa`·게이트·훅 · ⓒ 다른 **자**(`tools/`·`.claude/`) ·
 *   ⓓ **문서·발주·보고**의 인용(⚠️★**부르는 것이 아니라 말하는 것**이다 — `0229 §4-c` 의 그 눈먼 자리).
 *
 * ⚠️★**이 자가 못 보는 것**: 사람이 손으로 치는 것(기록이 없다) · 동적으로 조립한 경로 ·
 *   `.gitignore` 된 스크립트. ⇒ **0 은 「없다」가 아니라 「이 네 자리에 없다」**다.
 *
 * 실행: node tools/measure/0230-callers.mjs [--target=wordbreak-sweep]
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');

const SKIP_DIR = new Set(['node_modules', '.git', '_workspace', 'worktrees', 'dist', '.expo']);
const TEXT = /\.(mjs|js|json|md|sh|ya?ml|html|php)$/;

const walk = (dir, out = []) => {
  if (!existsSync(dir)) return out;
  for (const f of readdirSync(dir)) {
    if (SKIP_DIR.has(f)) continue;
    const p = join(dir, f);
    if (statSync(p).isDirectory()) { walk(p, out); continue; }
    if (TEXT.test(f)) out.push(p);
  }
  return out;
};

/** ★네 자리로 **갈라** 센다. `null` = 셈에서 뺀다(자기 자신). */
export function bucketOf(rel, target) {
  if (rel === `tools/${target}.mjs`) return null;                 // ⛔자기 자신
  if (rel === `tools/measure/0230-callers.mjs`) return null;      // ⛔이 자(여덟 번째 자기 참조)
  if (rel === 'package.json') return 'ⓐ package.json 스크립트';
  if (/^\.claude\//.test(rel) || /qa-gate|contract\.mjs|hooks?\//.test(rel)) return 'ⓑ 게이트·훅';
  if (/^tools\//.test(rel)) return 'ⓒ 다른 자';
  if (/^\.Lumi_doc\/|^docs\/|\.md$/.test(rel)) return 'ⓓ 문서·발주·보고(★말하는 줄)';
  return 'ⓔ 그 밖';
}

export function callers(target = 'wordbreak-sweep') {
  const needle = new RegExp(target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const rows = [];
  for (const p of walk(ROOT)) {
    const rel = relative(ROOT, p).replace(/\\/g, '/');
    const bucket = bucketOf(rel, target);
    if (bucket === null) continue;
    const lines = readFileSync(p, 'utf8').split('\n');
    lines.forEach((l, i) => {
      if (!needle.test(l)) return;
      rows.push({ file: rel, line: i + 1, bucket, text: l.trim().slice(0, 110) });
    });
  }
  return rows;
}

export const BUCKETS = Object.freeze([
  'ⓐ package.json 스크립트', 'ⓑ 게이트·훅', 'ⓒ 다른 자', 'ⓓ 문서·발주·보고(★말하는 줄)', 'ⓔ 그 밖',
]);

/** ★**부르는 것**만 센다 — ⓓ 는 **말하는 줄**이라 부름이 아니다(`0229 §4-c` 의 그 구분). */
export function invocations(rows) {
  return rows.filter((r) => !r.bucket.startsWith('ⓓ'));
}

if (isMain(import.meta.url)) {
  const target = arg('target', 'wordbreak-sweep');
  const rows = callers(target);
  const by = Object.fromEntries(BUCKETS.map((b) => [b, rows.filter((r) => r.bucket === b)]));
  const say = (k, v) => console.log(`${String(k).padEnd(34)} ${v}`);

  say('대상', `tools/${target}.mjs`);
  say('이름이 나오는 줄', rows.length);
  for (const b of BUCKETS) say(`  ${b}`, by[b].length);
  console.log('');
  say('★부름(ⓓ 를 뺀 것)', `${invocations(rows).length} ← **이 수가 판정이다**`);
  console.log('');
  if (rows.length) {
    console.log('| 갈래 | 파일:줄 | 줄 |');
    console.log('|---|---|---|');
    for (const r of rows) console.log(`| ${r.bucket} | ${r.file}:${r.line} | ${r.text.replace(/\|/g, '\\|')} |`);
    console.log('');
  }
  const n = invocations(rows).length;
  if (n === 0) {
    console.log('★**부름 0** — 「아무도 안 부른다」가 값이다. ⛔**처분은 감독이 정한다**(살릴지 지울지).');
    console.log('   ⚠️그리고 ⓓ 가 있다면 그것이 바로 ★**말하는 줄**이다 — 부름이 아니다.');
  } else {
    console.log(`★**부름 ${n}** — 그 부름이 **지금 무엇을 놓치고 있나**가 값이다(한 달 동안 안 돌았다).`);
  }
  console.log('');
  console.log('⚠️ 안 본 것: 사람이 **손으로 치는 것**(기록이 없다) · 동적으로 조립한 경로 · `.gitignore` 된 스크립트.');
  console.log('   ⇒ ★**0 은 「없다」가 아니라 「이 네 자리에 없다」**다.');
  console.log('');
  console.log('PASS');
}
