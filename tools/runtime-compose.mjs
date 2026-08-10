/**
 * **런타임 조립 전수** — 화면에 나가는 문자열이 두 조각 이상에서 조립되는 **모든 경로**(2026-08-07 신설).
 *
 * ★왜 다시 세는가 — 직전 전수(2026-08-06)는 **7곳 · 다른 조합 패턴 0** 이라고 보고했다.
 *   그런데 조사 결합(`별자리가 먼저`)은 명백한 런타임 조립인데 그 0 에 안 들어갔다.
 *   **원인은 정의였다** — 옛 스캔이 센 것은 "템플릿 리터럴 안에서 `t()` 두 개가 인접"하는
 *   **하나의 형태**뿐이다. 조립이 **함수 호출 안으로 숨으면**(`t(key, {n})` · `resolveParticles()` ·
 *   `fillSlots()`) 호출부는 단일 표현식으로 보이고 concat 패턴 검색에 안 잡힌다.
 *   → **"0" 이 "없다"로 읽혔다.** 관측 대상이 검사 대상보다 좁았던 또 한 사례.
 *
 * ⚠️ 보는 것 = 정적 소스 패턴. 안 보는 것 = 실행 시 실제 결합 결과(렌더 DOM).
 *   미러(`*.static.js`)·테스트는 제외한다(제품 경로가 아니다).
 *
 *   node tools/runtime-compose.mjs          # 카테고리별 개수
 *   node tools/runtime-compose.mjs --list   # 위치까지
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative, sep } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

function sources(dir = join(ROOT, 'web'), acc = []) {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) { sources(p, acc); continue; }
    if (!e.endsWith('.js')) continue;
    if (e.includes('.static.') || e.includes('.test.')) continue;
    acc.push(p);
  }
  return acc;
}

/** 카테고리 — **결합이 어디서 일어나는가**로 가른다(무엇을 붙이는가가 아니라). */
export const CATEGORIES = [
  { key: 'A1 인접 t()',      re: /\$\{t\([^)]*\)\}[^`${]{0,12}\$\{t\(/g,
    note: '템플릿 리터럴 안 t() 두 개 — **옛 전수가 본 유일한 형태**' },
  { key: 'A2 t()+리터럴',    re: /\$\{t\([^)]*\)\}[^`${]*[가-힣()·][^`${]*(?!\$\{)/g,
    note: 't() 옆에 한글·기호 리터럴이 붙는다' },
  { key: 'B 파라미터 치환',  re: /\bt\(\s*['"][\w.]+['"]\s*,\s*\{/g,
    note: 'i18n 값 안의 {n}·{name} 자리 — **호출은 하나로 보인다**' },
  { key: 'C 조사 결합',      re: /\bresolveParticles\s*\(/g,
    note: '한글 받침 이/가·을/를 — locale/ko/particles.js' },
  { key: 'D 슬롯 치환',      re: /\b(fillSlots|fillTemplate|resolveSlots)\s*\(/g,
    note: '콘텐츠 팩 슬롯 → 표시 문자열' },
  { key: 'E 날짜·숫자 포맷', re: /\b(toLocaleDateString|toLocaleString|fullDateLabel|weekdayLabel)\s*\(/g,
    note: '로케일 포맷 — 원문에 없는 문자열이 생긴다' },
];

export function scan() {
  const files = sources();
  const out = CATEGORIES.map((c) => ({ ...c, hits: [] }));
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    const lines = src.split('\n');
    for (const c of out) {
      c.re.lastIndex = 0;
      for (let i = 0; i < lines.length; i += 1) {
        const m = lines[i].match(new RegExp(c.re.source, 'g'));
        if (m) c.hits.push({ file: relative(ROOT, f).replaceAll(sep, '/'), line: i + 1, n: m.length });
      }
    }
  }
  return { files: files.length, cats: out };
}

if (process.argv[1] && import.meta.url === `file:///${process.argv[1].replaceAll(sep, '/')}`) {
  const { files, cats } = scan();
  const list = process.argv.includes('--list');
  let total = 0;
  console.log(`제품 소스 ${files}개(미러·테스트 제외)\n`);
  for (const c of cats) {
    const n = c.hits.reduce((a, h) => a + h.n, 0);
    total += n;
    console.log(`  ${c.key.padEnd(16)} ${String(n).padStart(3)}곳  ${c.note}`);
    if (list) for (const h of c.hits) console.log(`      ${h.file}:${h.line}${h.n > 1 ? ` ×${h.n}` : ''}`);
  }
  // ★ 카테고리는 **겹친다**(`${t(a)} · ${t(b)}` 는 A1 이자 A2). 합으로 적으면 중복이다.
  //   "예외는 세고 적는다" — 겹침을 세서 같이 찍는다.
  const uniq = new Set();
  for (const c of cats) for (const h of c.hits) uniq.add(`${h.file}:${h.line}`);
  const key = (c) => new Set(c.hits.map((h) => `${h.file}:${h.line}`));
  const a1 = key(cats[0]); const a2 = key(cats[1]);
  const both = [...a1].filter((k) => a2.has(k)).length;
  console.log(`\n  카테고리 합 ${total}(중복 포함) · **서로 다른 줄 ${uniq.size}** · 카테고리 ${cats.length}`);
  console.log(`  겹침 실측 — A1 ∩ A2 = ${both}줄(구분자 있는 인접 t() 는 양쪽에 잡힌다)`);
  console.log('\n★ 옛 전수 "7곳 · 다른 패턴 0" 은 A1 계열 한 형태만 센 것이다.');
  console.log('  조립이 함수 호출 안으로 숨으면(B·C·D·E) 호출부가 단일 표현식이라 concat 검색에 안 잡힌다.');
}
