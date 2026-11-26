/**
 * 0208 조건 4 — **「컴프가 정본」이라고 적힌 자리 세기** (⛔편집 0 · 목록만).
 *
 * ★왜 — 이 회차로 **공유 넷**(슬롯 43 · 걸음 순서 · 트레이스 층 · 컴포넌트 8종)의 정본이
 *   디자인 파일에서 **저장소 `design-system/` 번들**로 넘어갔다. 그러면 「컴프가 정본」이라고
 *   적힌 문장 중 **어떤 것은 여전히 참이고 어떤 것은 이제 거짓**이다:
 *     · v1·v2 `.dc.html` 자체 = **여전히 참**(그 파일은 디자인이 그린다)
 *     · 공유 넷 = **이 회차 뒤 거짓**(이제 저장소가 정본이고 디자인이 카드를 읽는다)
 *   ⇒ 세어서 **둘로 갈라 적는다**. 고치는 것은 감독이다.
 *
 * ★안 보는 것: 문장의 **뜻**을 판정하지 않는다 — 낱말이 걸린 자리를 **전부** 내고
 *   「대상이 무엇인가」를 사람이 읽게 한다(자동 분류는 조용한 오답을 만든다).
 *
 * 실행: node tools/measure/0208-ssot-mismatch.mjs
 */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

/** 걸리는 말 — 「정본」이 컴프/디자인 쪽을 가리키는 형태. */
const PATTERNS = [
  /컴프[^\n]{0,20}정본/,
  /정본[^\n]{0,20}컴프/,
  /디자인[^\n]{0,12}(파일|컴프)[^\n]{0,12}정본/,
  /컴프가?\s*마스터/,
  /컴프를?\s*(SSOT|마스터)/,
];

const targets = [];
const push = (p) => { if (existsSync(p) && statSync(p).isFile()) targets.push(p); };
push(join(ROOT, 'CLAUDE.md'));
const docs = join(ROOT, 'docs');
if (existsSync(docs)) for (const f of readdirSync(docs)) push(join(docs, f));
/* 2026-11-27 — CLAUDE.md 본문이 docs/rules/ 로 갈렸다. 대조표(CLAUDE_MD_MAP_*)는 그 줄의 인용이라 뺀다(1파일). */
const rules = join(docs, 'rules');
if (existsSync(rules)) for (const f of readdirSync(rules)) if (!f.startsWith('CLAUDE_MD_MAP_')) push(join(rules, f));
for (const f of readdirSync(join(ROOT, 'tools'))) {
  if (/^comp-.*\.mjs$/.test(f)) push(join(ROOT, 'tools', f));
}

const hits = [];
for (const p of targets) {
  const rel = relative(ROOT, p).replace(/\\/g, '/');
  readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
    if (PATTERNS.some((re) => re.test(line))) hits.push({ rel, line: i + 1, text: line.trim() });
  });
}

const byFile = {};
for (const h of hits) byFile[h.rel] = (byFile[h.rel] || 0) + 1;
console.log(`대상 파일 ${targets.length}(CLAUDE.md 1 · docs/ ${targets.filter((p) => p.includes('docs')).length} · tools/comp-* ${targets.filter((p) => /comp-.*\.mjs$/.test(p)).length})`);
console.log(`「컴프가 정본」 문장 ${hits.length}`);
for (const [f, n] of Object.entries(byFile).sort()) console.log(`  ${f.padEnd(34)} ${n}`);
console.log('');
for (const h of hits) console.log(`${h.rel}:${h.line}\n   ${h.text.slice(0, 190)}`);
