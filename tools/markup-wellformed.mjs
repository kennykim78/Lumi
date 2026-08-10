/**
 * 마크업 정합 검사 — web/screens 템플릿의 **닫는 태그 오배치** 검출 (2026-07-29 신설).
 *
 * ★왜 필요한가(실사고): `<span …>제목</button>` + `<button …>공유</span>` 처럼 닫는 태그가
 *   서로 바뀐 마크업을 기존 게이트가 **전부 통과시켰다.**
 *     · innerHTML 은 던지지 않는다 — 파서가 조용히 복구 → pageerror 0
 *     · wire('[data-act="share"]') 는 중첩돼도 querySelector 로 찾는다 → 기능 정상
 *     · 파일별 태그 **개수** 균형은 span↔button 이 서로 상쇄돼 통과(개수로는 원리적으로 불가)
 *     · flow-qa·retap-audit 은 어포던스 **개수**를 재고 배치를 안 본다
 *   결과는 조용한 레이아웃 회귀였다: 파서 복구로 공유 버튼이 제목 span 안에 중첩되어
 *   헤더 flex 직계 자식이 3 → 2 로 줄고 `justify-content:space-between` 이 깨졌다(3a·3b·3c·6d).
 *
 * ★방식 선택 근거 — "파서 왕복(innerHTML 넣고 다시 읽어 diff)"을 먼저 구현해 실측했으나
 *   **오탐 34건**이 나왔다(중첩 백틱으로 잘린 조각 · SVG `<rect/>` → `<rect></rect>` 정규화 ·
 *   `=>` → `=&gt;` 엔티티). 오탐이 진짜 4건을 덮으면 게이트로 못 쓴다.
 *   → **스택 기반 정합 검사**로 전환. 닫는 태그가 스택 top 과 다르면 그게 곧 오배치다.
 *     정규화 잡음이 원리적으로 없고, 브라우저도 필요 없어 qa-gate 정적 스캔에 그대로 들어간다.
 *
 * 판정: **mismatch(닫는 태그 ≠ 스택 top)만 FAIL.** 블록 밖에서 열린 태그를 닫는 stray close 와
 *   블록 끝의 미닫힘은 템플릿을 조각으로 쪼개 읽기 때문에 정상이라 세지 않는다.
 *
 *   node tools/markup-wellformed.mjs
 */
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from './_is-main.mjs';

export const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

const TAG_RE = /<(\/?)([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g;

/**
 * 한 마크업 문자열의 닫는 태그 오배치를 찾는다.
 * @param {string} html
 * @returns {Array<{close:string, expected:string, at:number}>}
 */
export function findMismatches(html) {
  const stack = [];
  const bad = [];
  for (const m of html.matchAll(TAG_RE)) {
    const [, slash, rawTag, , selfClose] = m;
    const tag = rawTag.toLowerCase();
    if (slash) {
      if (!stack.length) continue; // 조각 경계 — 블록 밖에서 열린 태그(정상)
      if (stack[stack.length - 1] === tag) stack.pop();
      else {
        // 스택 어딘가에 있으면 "그 사이 태그들을 안 닫은 것"이고, 없으면 순수 오배치다.
        const idx = stack.lastIndexOf(tag);
        bad.push({ close: tag, expected: stack[stack.length - 1], at: m.index });
        if (idx >= 0) stack.length = idx; // 복구해서 계속 스캔(연쇄 오탐 방지)
      }
      continue;
    }
    if (selfClose || VOID_TAGS.has(tag)) continue;
    stack.push(tag);
  }
  return bad;
}

/** 화면 모듈 소스에서 마크업이 든 백틱 블록을 뽑는다(중첩 백틱은 스캐너로 처리). */
export function extractMarkupBlocks(src) {
  const out = [];
  let i = 0;
  while (i < src.length) {
    if (src[i] !== '`') { i += 1; continue; }
    let j = i + 1, depth = 0;
    while (j < src.length) {
      const c = src[j];
      if (c === '\\') { j += 2; continue; }
      if (c === '$' && src[j + 1] === '{') { depth += 1; j += 2; continue; }
      if (c === '}' && depth > 0) { depth -= 1; j += 1; continue; }
      if (c === '`' && depth === 0) break;
      j += 1;
    }
    const body = src.slice(i + 1, j);
    if (/<[a-zA-Z][^>]*>/.test(body)) out.push({ body, offset: i });
    i = j + 1;
  }
  return out;
}

/** 소스 오프셋 → 줄 번호. */
const lineOf = (src, off) => src.slice(0, off).split('\n').length;

// `node -e` 로 import 되면 process.argv[1] 이 undefined 다 — 가드 없으면 **모듈 로드 자체가**
// 터진다(qa-gate 가 이 파일을 import 하므로 게이트까지 같이 죽는다). `isMain()` 이 그 경우를 거짓으로 받는다.
if (isMain(import.meta.url)) {
  const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
  const dir = join(ROOT, 'web', 'screens');
  const files = readdirSync(dir).filter((f) => /\.js$/.test(f) && !/\.static\.js$/.test(f) && !/\.test\./.test(f));
  let blocks = 0;
  const findings = [];
  for (const f of files) {
    const src = readFileSync(join(dir, f), 'utf8');
    for (const { body, offset } of extractMarkupBlocks(src)) {
      blocks += 1;
      for (const b of findMismatches(body)) {
        findings.push({ file: f, line: lineOf(src, offset + b.at), close: b.close, expected: b.expected });
      }
    }
  }
  console.log(`마크업 정합 검사 — ${files.length} 파일 · ${blocks} 템플릿 블록`);
  for (const x of findings) {
    console.log(`FAIL  ${x.file}:${x.line} — </${x.close}> 가 <${x.expected}> 를 닫는다(오배치)`);
  }
  console.log(findings.length ? `\n${findings.length} FAIL` : '오배치 0 ✓');
  process.exit(findings.length ? 1 : 0);
}
