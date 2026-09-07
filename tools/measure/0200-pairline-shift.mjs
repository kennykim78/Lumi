#!/usr/bin/env node
/**
 * **2인 라인 전후 대조** — 「모임 1등」 문장이 2인 화면에서 사라졌나. (지시 `0200` 조건 1)
 *
 * ── ★이 자가 재는 것 ────────────────────────────────────────────────────
 *   ① 2인 경로 1,000 쌍의 **라인 분포**(실팩 `content/ko`) + **최상급 키워드에 걸리는 출력 수**.
 *   ② `score`·`seed`·`band` 가 **안 움직였나**(라인만 바뀌어야 한다).
 *   ③ **보드 경로 해시** — 보드는 이 함수를 안 쓰지만 「안 쓴다」를 **값으로** 든다.
 *
 * ── ⚠️전후 대조를 하려면 ────────────────────────────────────────────────
 *   「전」은 **옛 트리**가 대상이다: `git worktree add <경로> golden-pre-0200` 에서 같은 자를 돌린다
 *   (이 파일을 그 워크트리에 복사하고 import 를 `./engine/` 로 바꿔서). `README` 의 `band-snapshot` 과 같은 부류다.
 *
 * ⚠️안 보는 것: 문장 품질 · vi(ko 만 잰다 · 목록의 vi 적용은 `relationship.js` 주석에 근거를 적었다) ·
 *   「7 이 충분한가」(모자란다는 것은 이미 안다 — 감독 문구 회차 `0202`).
 *
 * 사용: `node tools/measure/0200-pairline-shift.mjs [--pairs=1000]`
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { generatePairwise } from '../../engine/relationship.js';
import { generateBoard } from '../../engine/board.js';

const arg = (k, d) => { const m = process.argv.find((a) => a.startsWith(`--${k}=`)); return m ? m.slice(k.length + 3) : d; };
const PAIRS = Number(arg('pairs', '1000'));
const OUT = arg('out', '_workspace/0200');

/** ★최상급 표지 — `0198-chemline-map.mjs` 와 **같은 목록**이어야 두 자가 같은 것을 잰다. */
const SUPERLATIVE = ['제일', '1등', '일등', '최고', '최고봉', '가장', '골든', '오늘의 짝', '베스트', '탑'];

const pack = { chemistry: JSON.parse(readFileSync('content/ko/chemistry.json', 'utf8')) };
const fx = JSON.parse(readFileSync('tests/fixtures/external/kasi-ilju-1940-2030.json', 'utf8'));
let seed = 20260907;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const person = (i) => {
  const row = fx.days[Math.floor(rnd() * fx.days.length)];
  return { id: `p:${row.date}:n${i}`, nickname: `n${i}`, birth: row.date };
};

/* ── ① 라인 분포 ───────────────────────────────────────────────────── */
/**
 * ★출력 라인을 **어느 셀에서 왔는지**로 되짚는다 — 닉네임이 매번 달라 문자열 그대로는 1,000 가지가 된다.
 * ⚠️구현을 베끼지 않는다(인덱스 계산을 다시 하지 않는다) — 템플릿을 정규식으로 바꿔 **구조로** 맞춘다.
 *   `{A}`·`{B}` 만 `.+?` 로 열고 나머지는 전부 이스케이프한다.
 * ⚠️맞는 템플릿이 **정확히 하나**가 아니면 `AMBIGUOUS` 로 센다(조용한 폴백 0).
 */
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const MATCHERS = pack.chemistry.map((c) => ({
  id: c.id,
  re: new RegExp(`^${c.template.split(/\{A\}|\{B\}/).map(esc).join('.+?')}$`),
}));
const idOf = (line) => {
  const hits = MATCHERS.filter((m) => m.re.test(line)).map((m) => m.id);
  return hits.length === 1 ? hits[0] : `AMBIGUOUS(${hits.length})`;
};

const dist = new Map();
let superlativeHits = 0; let empty = 0; let ambiguous = 0;
const scoreHash = createHash('sha256');
for (let i = 0; i < PAIRS; i++) {
  const a = person(i * 2); const b = person(i * 2 + 1);
  const pw = generatePairwise(a, b, `ctx-${i}`, pack);
  if (!pw.line) { empty++; dist.set('(빈 라인)', (dist.get('(빈 라인)') || 0) + 1); } else {
    const id = idOf(pw.line);
    if (id.startsWith('AMBIGUOUS')) ambiguous++;
    dist.set(id, (dist.get(id) || 0) + 1);
  }
  if (SUPERLATIVE.some((w) => pw.line.includes(w))) superlativeHits++;
  scoreHash.update(`${pw.score}|${pw.seed}|${pw.band}|${pw.elementRelation}\n`);
}

/* ── ③ 보드 해시 — 「보드는 이 함수를 안 쓴다」를 값으로 ─────────────── */
let bseed = 424242;
const brnd = () => { bseed = (bseed * 1103515245 + 12345) % 2147483648; return bseed / 2147483648; };
const boardHash = createHash('sha256');
for (let r = 0; r < 60; r++) {
  const n = 3 + Math.floor(brnd() * 6);
  const members = Array.from({ length: n }, (_, i) => {
    const row = fx.days[Math.floor(brnd() * fx.days.length)];
    return { id: `m${r}-${i}`, nickname: `m${i}`, birth: row.date };
  });
  boardHash.update(JSON.stringify(generateBoard({ id: `room${r}`, members }, pack)));
}

const pc = (n) => `${((n / PAIRS) * 100).toFixed(1)}%`;
const L = [];
L.push(`# 2인 라인 전후 대조 — ${PAIRS.toLocaleString()} 쌍 (\`0200\` 조건 1)`);
L.push('');
L.push('자 `tools/measure/0200-pairline-shift.mjs` · 실팩 `content/ko/chemistry.json` · 고정 시드(20260907).');
L.push('');
L.push('## ① 최상급 문장이 2인 화면에 나오나');
L.push('');
L.push(`| 축 | 값 |`);
L.push('|---|---|');
L.push(`| ★**최상급 키워드에 걸린 출력** | **${superlativeHits}** / ${PAIRS.toLocaleString()} (${pc(superlativeHits)}) |`);
L.push(`| 빈 라인 | ${empty} |`);
L.push(`| 서로 다른 라인 | ${dist.size} |`);
L.push('');
L.push(`표지 목록(자 \`0198-chemline-map.mjs\` 와 **같은 목록**): ${SUPERLATIVE.map((w) => `\`${w}\``).join(' · ')}`);
L.push('');
L.push(`| 되짚기 실패(AMBIGUOUS) | ${ambiguous} |`);
L.push('');
L.push('## 라인 분포 — **셀 id 별**(닉네임을 지우고 되짚었다)');
L.push('');
L.push('| 셀 | 비율 | 최상급? |');
L.push('|---|---|---|');
const tplOf = (id) => (pack.chemistry.find((c) => c.id === id) || {}).template || '';
for (const [k, c] of [...dist].sort((x, y) => y[1] - x[1])) {
  const sup = SUPERLATIVE.filter((w) => tplOf(k).includes(w));
  L.push(`| \`${k}\` | ${pc(c)} | ${sup.length ? `⛔${sup.join('·')}` : '—'} |`);
}
L.push('');
L.push('## ② 라인만 움직였나');
L.push('');
L.push(`\`score|seed|band|elementRelation\` 전수 sha256 = **${scoreHash.digest('hex').slice(0, 16)}…**`);
L.push('  ⇒ 옛 트리에서 같은 자를 돌려 **이 해시가 같으면** 「라인만 바뀌었다」가 값으로 선다.');
L.push('');
L.push('## ③ 보드 경로');
L.push('');
L.push(`방 60 개(3~8인) \`generateBoard\` 출력 sha256 = **${boardHash.digest('hex').slice(0, 16)}…**`);
L.push('  ⇒ 보드는 `pickChemLine` 을 안 쓴다(호출부는 `generatePairwise` 하나뿐) — 그것을 **해시로** 든다.');
L.push('');
L.push('⚠️★「전」은 이 트리에서 못 잰다 — `git worktree add <경로> golden-pre-0200` 에서 같은 자를 돌린다.');

mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/pairline-shift.md`, `${L.join('\n')}\n`, 'utf8');
console.log(L.join('\n'));
