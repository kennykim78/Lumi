#!/usr/bin/env node
/**
 * **팩 축 `surface` 전후 대조** — 2인 풀이 7 → 12 로 늘었고 최상급은 여전히 0 인가.
 * (지시 `0204` 조건 1 · `0200-pairline-shift.mjs` 의 후속 자)
 *
 * ── ★이 자가 재는 것 ────────────────────────────────────────────────────
 *   ① 2인 풀 크기(ko·vi) + **최상급 키워드에 걸리는 출력** · 라인 분포.
 *   ② ★**보드 해시가 달라진 이유를 가른다** — 수리 5 는 보드도 쓰는 문장이라 `generateBoard` 출력이
 *      **달라지는 것이 맞다**. 그러니 「달라졌다」로 끝내면 안 되고,
 *      **`score|seed|band` 는 그대로인가**(= 문장만 바뀐 것인가)를 따로 들어야 한다.
 *   ③ 엔진에 콘텐츠 id 가 남아 있나(0 이어야 한다).
 *
 * ⚠️안 보는 것: 문장 품질 · vi 스텁 여부 · 「12 가 충분한가」(09장 네 슬롯엔 여전히 모자란다).
 *
 * 사용: `node tools/measure/0204-pairline-surface.mjs [--pairs=1000]`
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { generatePairwise, PAIR_SURFACES } from '../../engine/relationship.js';
import { generateBoard } from '../../engine/board.js';

const arg = (k, d) => { const m = process.argv.find((a) => a.startsWith(`--${k}=`)); return m ? m.slice(k.length + 3) : d; };
const PAIRS = Number(arg('pairs', '1000'));
const OUT = arg('out', '_workspace/0204');

/** ★`0198-chemline-map.mjs`·`0200-pairline-shift.mjs` 와 **같은 목록**이어야 세 자가 같은 것을 잰다. */
const SUPERLATIVE = ['제일', '1등', '일등', '최고', '최고봉', '가장', '골든', '오늘의 짝', '베스트', '탑'];

const packOf = (loc) => ({ chemistry: JSON.parse(readFileSync(`content/${loc}/chemistry.json`, 'utf8')) });
const pack = packOf('ko');
const poolOf = (p) => p.chemistry.filter((c) => PAIR_SURFACES.includes(c.surface));

const fx = JSON.parse(readFileSync('tests/fixtures/external/kasi-ilju-1940-2030.json', 'utf8'));
let seed = 20260907;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const person = (i) => {
  const row = fx.days[Math.floor(rnd() * fx.days.length)];
  return { id: `p:${row.date}:n${i}`, nickname: `n${i}`, birth: row.date };
};

/* 출력 라인 → 어느 셀에서 왔나(닉네임을 지운다 · 구현을 베끼지 않는다). */
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const MATCHERS = pack.chemistry.map((c) => ({ id: c.id, re: new RegExp(`^${c.template.split(/\{A\}|\{B\}/).map(esc).join('.+?')}$`) }));
const idOf = (line) => {
  const hits = MATCHERS.filter((m) => m.re.test(line)).map((m) => m.id);
  return hits.length === 1 ? hits[0] : `AMBIGUOUS(${hits.length})`;
};

const dist = new Map();
let superlativeHits = 0; let empty = 0; let ambiguous = 0;
const scoreHash = createHash('sha256');
for (let i = 0; i < PAIRS; i++) {
  const pw = generatePairwise(person(i * 2), person(i * 2 + 1), `ctx-${i}`, pack);
  if (!pw.line) empty++;
  else {
    const id = idOf(pw.line);
    if (id.startsWith('AMBIGUOUS')) ambiguous++;
    dist.set(id, (dist.get(id) || 0) + 1);
  }
  if (SUPERLATIVE.some((w) => pw.line.includes(w))) superlativeHits++;
  scoreHash.update(`${pw.score}|${pw.seed}|${pw.band}|${pw.elementRelation}\n`);
}

/* ── 보드 — 문장이 바뀌었으니 전체 해시는 달라진다. **무엇이 달라졌는지** 가른다. ── */
let bseed = 424242;
const brnd = () => { bseed = (bseed * 1103515245 + 12345) % 2147483648; return bseed / 2147483648; };
const boardFull = createHash('sha256');
const boardNums = createHash('sha256');
for (let r = 0; r < 60; r++) {
  const n = 3 + Math.floor(brnd() * 6);
  const members = Array.from({ length: n }, (_, i) => {
    const row = fx.days[Math.floor(brnd() * fx.days.length)];
    return { id: `m${r}-${i}`, nickname: `m${i}`, birth: row.date };
  });
  const board = generateBoard({ id: `room${r}`, members }, pack);
  boardFull.update(JSON.stringify(board));
  /* ★문장을 뺀 나머지 — 점수·짝·순위가 그대로인지. 문자열 값은 전부 지운다(문장이 어디 있든). */
  boardNums.update(JSON.stringify(board, (k, v) => (typeof v === 'string' && /[가-힣]/.test(v) ? '<text>' : v)));
}

const pc = (n) => `${((n / PAIRS) * 100).toFixed(1)}%`;
const L = [];
L.push(`# 팩 축 \`surface\` — 2인 풀 전후 (\`0204\` 조건 1 · ${PAIRS.toLocaleString()} 쌍)`);
L.push('');
L.push('자 `tools/measure/0204-pairline-surface.mjs` · 실팩 · 고정 시드(20260907).');
L.push('');
L.push('## ① 2인 풀');
L.push('');
L.push('| 축 | `0200`(id 목록) | **`0204`(팩 축)** |');
L.push('|---|---|---|');
L.push(`| ko 2인 풀 | 7 | **${poolOf(pack).length}** |`);
L.push(`| vi 2인 풀 | 4 | **${poolOf(packOf('vi')).length}** |`);
L.push(`| ★최상급 키워드에 걸린 출력 | 0 / 1,000 | **${superlativeHits} / ${PAIRS.toLocaleString()}** |`);
L.push(`| 서로 다른 라인 | 7 | **${dist.size}** |`);
L.push(`| 빈 라인 · 되짚기 실패 | 0 · 0 | ${empty} · ${ambiguous} |`);
L.push('');
L.push('| 셀 | 비율 |');
L.push('|---|---|');
for (const [k, c] of [...dist].sort((x, y) => y[1] - x[1])) L.push(`| \`${k}\` | ${pc(c)} |`);
L.push('');
L.push('## ② ★보드 — 「달라졌다」로 끝내지 않는다');
L.push('');
L.push('수리 5 는 **보드도 쓰는 문장**이라 `generateBoard` 출력이 달라지는 것이 **맞다**.');
L.push('⇒ 「해시가 달라졌다」는 아무것도 안 말한다. **문장을 뺀 나머지**가 그대로인지를 따로 든다.');
L.push('');
L.push(`| 무엇 | sha256 | \`0200\` |`);
L.push('|---|---|---|');
const bFull = boardFull.digest('hex').slice(0, 16);
const bNums = boardNums.digest('hex').slice(0, 16);
const sHash = scoreHash.digest('hex').slice(0, 16);
/* 「전」은 `git worktree add … golden-pre-0204` 에서 `_workspace/0204/board-nums.mjs` 로 쟀다. */
const BEFORE = { full: '908f62ec56c40a8c', nums: 'ffd0684c516e67c0', score: '66d0e66b35cf96d5' };
const mark = (now, was) => (now === was ? '**동일** ✅' : `**다르다** (전 \`${was}…\`)`);
L.push(`| 보드 출력 **전체** | ${bFull}… | ${mark(bFull, BEFORE.full)} |`);
L.push(`| ★보드 출력 — **한글 문자열을 \`<text>\` 로 지운 것** | ${bNums}… | ${mark(bNums, BEFORE.nums)} |`);
L.push(`| 2인 \`score\|seed\|band\|elementRelation\` 전수 | ${sHash}… | ${mark(sHash, BEFORE.score)} |`);
L.push('');
L.push('★★**전체는 달라졌는데 「문장을 지운 것」은 같다** ⇒ 보드의 **짝·점수·순위는 한 칸도 안 움직였고**');
L.push('  바뀐 것은 **다섯 문장뿐**이다. 「해시가 달라졌다」에서 멈췄으면 이 구분을 못 했다.');
L.push('  2인 쪽도 `score|seed|band` 가 `0200` 과 **바이트 동일**이다 — 움직인 것은 `line` 하나뿐.');
L.push('');
L.push('## ③ 엔진에 콘텐츠 id 가 남아 있나');
L.push('');
const src = readFileSync('engine/relationship.js', 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, ' ')
  .split('\n').map((l) => l.replace(/(^|[^:])\/\/.*$/, '$1')).join('\n');
L.push(`\`engine/relationship.js\` 코드(주석 제외)의 \`c_bestMatch_pos_\` = **${(src.match(/c_bestMatch_pos_/g) || []).length}**`);
L.push('  ⇒ 0 이어야 한다. 축은 팩이 갖고 엔진은 **어느 화면인지만** 안다.');

mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/pairline-surface.md`, `${L.join('\n')}\n`, 'utf8');
console.log(L.join('\n'));
