#!/usr/bin/env node
/**
 * **감독 문서를 읽는 시험의 전수 목록** (`0340 §3 L3` · 보고 0339 §5-8).
 *
 * ★왜 — `0338 §10-2` 는 감독 문서를 읽는 시험을 **다섯 파일만** 찾고 「다섯 밖은 전수로 세지 않았다」고 적었다.
 *   「문서 diff = 시험 무관」은 이 저장소에서 거짓이다(시험이 `.Lumi_doc/supervisor/*.md` 를 **산 채로** 읽는다).
 *   그러니 어느 문서 편집이 어느 시험을 울리는지를 **지금 값으로** 모른 채 push 판정을 했다.
 *   ⇒ 이 자는 읽는 시험을 이름·개수로 낸다. 짝 시험(`supervisor-readers.test.mjs`)이 그 목록을 지금 값으로 단언한다 —
 *   **새 독자가 생기면 빨개진다**(조용히 다섯 밖이 늘지 않게).
 *
 * ★무엇을 「읽는다」로 세나 — **하는 줄**만 센다(말하는 줄은 안 센다 · 메모리 `scanners-confuse-doing-with-talking`).
 *   파일을 글자 단위로 토큰화해 **주석·문자열·코드**를 가른다(줄 단위 어림이 아니라 자리 · 템플릿 `${}` 중첩 처리).
 *   ① 직접 독자 = 문자열 리터럴 안에 `supervisor` 가 있고, 그 줄(앞 2줄 포함)의 **코드 자리**에
 *      경로 조립(`join(`·`resolve(`)/읽기 호출/`const X =`/`roots:` 가 있고, 파일 코드 자리에 읽기 호출(fs·git)이 있다.
 *      주석에 적힌 경로 · `{ file_path: '…supervisor…' }` 같은 **자료로 넘기는 문자열**은 안 센다.
 *   ② 간접 독자 = 직접 독자 모듈을 (정적 `import`/`from`/`import()`/`require`) 전이적으로 끌어오는 시험.
 *      ⚠️끌어온다 ≠ 부른다 — 간접은 **상한**이다(import 한 모듈의 읽는 함수를 실제로 부르는지는 안 본다).
 *
 * ⚠️이 자가 **못 보는 것**(출력에도 찍는다 · `NOT_SEEN`):
 *   · 정규식 리터럴 안의 따옴표(토큰화가 문자열로 오인할 수 있다 → 끝 상태가 코드가 아니면 「못 해석」으로 센다).
 *   · 경로를 조각 변수로 조립해 `supervisor` 글자가 한 문자열에 안 든 경우 · `eval`·동적 specifier.
 *   · 시험이 `node tools/x.mjs` 를 **자식 프로세스로** 불러 읽게 하는 경우(import 그래프에 안 잡힌다).
 *   · 시험 파일 목록은 `npm test` 가 돌리는 것(`suiteFiles`)뿐 — `.claude/` 아래 셀프테스트 등은 목록 밖이다.
 *
 *   node tools/supervisor-readers.mjs
 */
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, posix } from 'node:path';
import { isMain } from './_is-main.mjs';
import { suiteFiles } from './_suite-files.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

export const NOT_SEEN = Object.freeze([
  '정규식 리터럴 안의 따옴표(끝 상태가 코드가 아니면 「못 해석」으로 센다)',
  '경로를 변수 조각으로 조립해 supervisor 글자가 한 문자열에 안 든 경우 · eval · 동적 specifier',
  '시험이 자식 프로세스로 도구를 불러 읽게 하는 경우(import 그래프에 안 잡힘)',
  '간접 독자는 import 한 모듈의 읽는 함수를 실제로 부르는지 안 본다(상한)',
  '시험 목록은 npm test 가 돌리는 파일뿐(.claude/ 아래 셀프테스트는 목록 밖)',
]);

/**
 * 글자 단위 토큰화 — 자리마다 `c`(코드) `s`(문자열) `m`(주석) 표지를 준다.
 * @returns {{mask:string, endState:string}} mask 는 src 와 길이가 같다(개행은 항상 `c` 가 아니라 이웃 표지를 따른다).
 */
export function tokenize(src) {
  const n = src.length;
  const mask = new Array(n);
  // 컨텍스트 스택: 'code'(+중괄호 깊이) | 'tpl'
  const stack = [{ k: 'code', depth: 0 }];
  let st = 'code'; // code | line | block | sq | dq | tpl
  let lastSig = ''; // 코드 자리의 마지막 의미 글자(정규식 vs 나눗셈 판별)
  for (let i = 0; i < n; i += 1) {
    const c = src[i], d = src[i + 1];
    if (st === 'code') {
      if (c === '/' && d === '/') { st = 'line'; mask[i] = 'm'; continue; }
      if (c === '/' && d === '*') { st = 'block'; mask[i] = 'm'; mask[i + 1] = 'm'; i += 1; continue; }
      if (c === '/' && (/^[(,=:[!&|?{;>]$|^$/.test(lastSig)
          || /(?:^|[^\w$])(?:return|typeof|case|void|in|of|delete|throw|else)\s*$/.test(src.slice(Math.max(0, i - 10), i)))) {
        // 정규식 리터럴 — 같은 줄에서 닫는 `/` 까지(문자 클래스 `[...]` 안의 `/` 는 닫지 않는다). 못 닫으면 나눗셈으로 본다.
        let j = i + 1, cls = false, ok = false;
        for (; j < n && src[j] !== '\n'; j += 1) {
          if (src[j] === '\\') { j += 1; continue; }
          if (src[j] === '[') cls = true;
          else if (src[j] === ']') cls = false;
          else if (src[j] === '/' && !cls) { ok = true; break; }
        }
        if (ok) {
          for (let k = i; k <= j; k += 1) mask[k] = 'x';
          i = j; lastSig = ')';
          continue;
        }
      }
      if (c === "'") { st = 'sq'; mask[i] = 's'; lastSig = ')'; continue; }
      if (c === '"') { st = 'dq'; mask[i] = 's'; lastSig = ')'; continue; }
      if (c === '`') { st = 'tpl'; mask[i] = 's'; lastSig = ')'; continue; }
      if (!/\s/.test(c)) lastSig = c;
      if (c === '{') stack[stack.length - 1].depth += 1;
      if (c === '}') {
        const top = stack[stack.length - 1];
        if (top.depth === 0 && stack.length > 1) { stack.pop(); st = 'tpl'; mask[i] = 's'; continue; }
        top.depth = Math.max(0, top.depth - 1);
      }
      mask[i] = 'c';
    } else if (st === 'line') {
      if (c === '\n') { st = 'code'; mask[i] = 'c'; } else mask[i] = 'm';
    } else if (st === 'block') {
      mask[i] = 'm';
      if (c === '*' && d === '/') { mask[i + 1] = 'm'; i += 1; st = 'code'; }
    } else if (st === 'sq' || st === 'dq') {
      const q = st === 'sq' ? "'" : '"';
      mask[i] = 's';
      if (c === '\\') { if (i + 1 < n) mask[i + 1] = 's'; i += 1; continue; }
      if (c === q) st = 'code';
      else if (c === '\n') st = 'code'; // 닫히지 않은 한 줄 문자열 — 줄에서 끊는다(정규식 오인 방어)
    } else if (st === 'tpl') {
      mask[i] = 's';
      if (c === '\\') { if (i + 1 < n) mask[i + 1] = 's'; i += 1; continue; }
      if (c === '`') st = 'code';
      else if (c === '$' && d === '{') { mask[i + 1] = 's'; i += 1; stack.push({ k: 'code', depth: 0 }); st = 'code'; }
    }
  }
  return { mask: mask.join(''), endState: st === 'code' && stack.length === 1 ? 'code' : st };
}

/** 코드 자리만 남긴 글(주석·문자열은 공백, 개행은 유지). */
export function codeOnly(src, mask) {
  let out = '';
  for (let i = 0; i < src.length; i += 1) out += (mask[i] === 'c' || src[i] === '\n') ? src[i] : ' ';
  return out;
}

const READ_CALL = /\b(readFileSync|readdirSync|readdir|readFile|createReadStream|execFileSync|execSync|spawnSync)\b/;
const CALL_CTX = /\b(join|resolve|readFileSync|readdirSync|readdir|readFile|createReadStream|execFileSync|execSync|spawnSync)\s*\(/;   // 앞 2줄까지(여러 줄 join)
const SAME_CTX = /\b(const|let|var)\s+\w+\s*=\s*;?\s*$|\broots?\s*:/;   // 코드 자리만 본 줄이라 문자열은 공백이다 → 「= 뒤에 문자열뿐」 = 줄 끝   // 같은 줄만(앞줄의 const 가 자료 줄을 끌어들이지 않게)

/**
 * 한 파일 소스가 감독 폴더를 읽는 모듈인가.
 * @returns {{direct:boolean, evidence:Array<{line:number,text:string}>, unparsed:boolean}}
 */
export function scanDirect(src) {
  const { mask, endState } = tokenize(src);
  const code = codeOnly(src, mask);
  const codeLines = code.split('\n');
  const lines = src.split('\n');
  const hasRead = READ_CALL.test(code);
  const evidence = [];
  const re = /supervisor/g;
  let m;
  while ((m = re.exec(src))) {
    if (mask[m.index] !== 's') continue; // 주석·코드(정규식 등) 안은 말하는 줄
    const line = src.slice(0, m.index).split('\n').length; // 1-based
    const ctx = codeLines.slice(Math.max(0, line - 3), line).join('\n');
    // 앞줄 호출은 **이어지는 줄**(줄이 따옴표로 시작 = 인자 이어쓰기)일 때만 끌어온다 — `키: '…supervisor…'` 같은 자료 줄이
    // 앞줄의 무관한 `join(` 에 물려 직접 독자로 오인되는 것을 막는다(실측: bridge-round.test 253행).
    const continuation = /^\s*['"`]/.test(lines[line - 1]);
    const callCtx = continuation ? CALL_CTX.test(ctx) : CALL_CTX.test(codeLines[line - 1]);
    if (callCtx || SAME_CTX.test(codeLines[line - 1])) evidence.push({ line, text: lines[line - 1].trim().slice(0, 110) });
  }
  return { direct: hasRead && evidence.length > 0, evidence, unparsed: endState !== 'code' };
}

/** 정적 상대 import 지정자(코드 자리의 키워드만). */
export function importSpecs(src) {
  const { mask } = tokenize(src);
  const out = [];
  const re = /\b(?:from|import|require)\s*\(?\s*(['"])(\.{1,2}\/[^'"]+)\1/g;
  let m;
  while ((m = re.exec(src))) if (mask[m.index] === 'c') out.push(m[2]);
  return out;
}

/** 지정자 → 저장소 상대 경로(추적 파일 집합 안에서 확장자 후보를 시도). */
export function resolveSpec(fromFile, spec, tracked) {
  const base = posix.normalize(posix.join(posix.dirname(fromFile), spec));
  for (const c of [base, `${base}.mjs`, `${base}.js`, `${base}/index.js`, `${base}/index.mjs`]) if (tracked.has(c)) return c;
  return null;
}

/**
 * 전이 도달 — 시험별로 (직접 | 간접(경로)) 를 낸다.
 * @param {Map<string,string[]>} graph 파일 → 끌어오는 파일들
 * @param {Set<string>} direct 직접 독자 모듈
 * @param {string[]} tests
 */
export function reachReaders(graph, direct, tests) {
  const rows = [];
  for (const t of tests) {
    if (direct.has(t)) { rows.push({ test: t, kind: 'direct', via: [] }); continue; }
    const prev = new Map([[t, null]]);
    const q = [t];
    let hit = null;
    while (q.length && !hit) {
      const cur = q.shift();
      for (const nx of graph.get(cur) || []) {
        if (prev.has(nx)) continue;
        prev.set(nx, cur);
        if (direct.has(nx)) { hit = nx; break; }
        q.push(nx);
      }
    }
    if (hit) {
      const path = [];
      for (let p = hit; p; p = prev.get(p)) path.unshift(p);
      rows.push({ test: t, kind: 'indirect', via: path.slice(1) });
    }
  }
  return rows;
}

/**
 * ★검토해서 「직접 독자가 아니다」로 뺀 파일 — **예외는 세고 적는다**(CLAUDE.md 규칙 5). 이유가 없으면 넣지 않는다.
 * 스캐너가 직접으로 잡았는데 사람이 읽고 뺀 것만 여기 온다(스캐너가 잡지도 않은 파일은 여기 없다).
 */
export const REVIEWED_NOT_DIRECT = Object.freeze({
  'tools/measure/0334-untagged-commits.test.mjs':
    '감독 폴더의 git 글롭 패턴(`OLD`)을 상수로 두고 **임시 저장소**(mkdtemp)에서만 돈다 — 실제 .Lumi_doc/supervisor 를 읽지 않는다(도구는 import 하므로 간접으로 남는다)',
  'tools/measure/0372-workspace-prune.test.mjs':
    '지시서 상태 머리글을 임시 픽스처 저장소(mkdtemp)의 .Lumi_doc/supervisor 에 **써서** 도구에 먹일 뿐 실제 감독 문서를 읽지 않는다(readFileSync 는 도구 소스·명세 JSON·자기 소스뿐 · 도구는 import 하므로 간접으로 남는다)',
});

/** 저장소 전수 — 읽는 시험 목록. */
export function listReaders(root = ROOT) {
  const tracked = new Set(execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
    .split('\0').filter((f) => /\.(mjs|js|cjs)$/.test(f) && existsSync(join(root, f))));
  const { files: tests } = suiteFiles(root);
  const graph = new Map();
  const direct = new Set();
  const unparsed = [];
  const skipped = [];
  const evidence = new Map();
  for (const f of tracked) {
    const src = readFileSync(join(root, f), 'utf8');
    const r = scanDirect(src);
    if (r.unparsed) unparsed.push(f);
    if (r.direct && REVIEWED_NOT_DIRECT[f]) skipped.push(f);
    else if (r.direct) { direct.add(f); evidence.set(f, r.evidence); }
    graph.set(f, importSpecs(src).map((s) => resolveSpec(f, s, tracked)).filter(Boolean));
  }
  const rows = reachReaders(graph, direct, tests);
  return { rows, direct: [...direct].sort(), skipped: skipped.sort(), unparsed: unparsed.sort(), testCount: tests.length, scanned: tracked.size, evidence };
}

export function formatReport(r) {
  const lines = [];
  lines.push(`감독 문서를 읽는 시험 — 직접 ${r.rows.filter((x) => x.kind === 'direct').length} · 간접(상한) ${r.rows.filter((x) => x.kind === 'indirect').length} · 합 ${r.rows.length} / 시험 ${r.testCount}개 (스캔 ${r.scanned} 파일)`);
  for (const x of r.rows) lines.push(`  ${x.kind === 'direct' ? '직접' : '간접'}  ${x.test}${x.via.length ? `  ← ${x.via.join(' → ')}` : ''}`);
  lines.push(`직접 독자 모듈 ${r.direct.length}개(시험 아닌 것 포함): ${r.direct.join(' · ')}`);
  lines.push(`검토 후 직접에서 뺀 파일(예외) ${r.skipped.length}개${r.skipped.length ? `: ${r.skipped.map((f) => `${f} — ${REVIEWED_NOT_DIRECT[f]}`).join(' / ')}` : ''}`);
  lines.push(`못 해석한 파일(토큰화 끝 상태 ≠ 코드): ${r.unparsed.length}개${r.unparsed.length ? ` — ${r.unparsed.join(' · ')}` : ''}`);
  lines.push('못 보는 것:');
  for (const s of NOT_SEEN) lines.push(`  · ${s}`);
  return lines.join('\n');
}

if (isMain(import.meta.url)) console.log(formatReport(listReaders()));
