#!/usr/bin/env node
/**
 * **2급 점수 후보 대조기** — 07장의 판단에서 0~100 궁합 점수를 어떻게 유도할까.
 * (지시 `0194` 조건 3 · ⛔**제안용 측정이다 · `engine/` 에 구현 0**)
 *
 * ── ★왜 「제안」인가 ────────────────────────────────────────────────────
 *   헌법 제8조가 점수를 **2급**으로 강등했다. 지금 화면이 쓰는 0~100 은 `relationship.js` 의
 *   **시드 난수 + 오행 가중**이고 용신을 본 적이 없다(`0193`: 새 방향과 ρ = 0.023).
 *   ⇒ 새 판단에서 점수를 다시 유도해야 하는데, **어느 재료로 만드느냐가 결정 사항**이라 감독 자리다.
 *
 * ── ⚠️이 자가 **안 보는 것** ───────────────────────────────────────────
 *   · 「어느 후보가 맞는가」 — 1차 출처가 없다. 재는 것은 **분포 · 상관 · 규약 충족** 셋뿐이다.
 *   · 사용자가 그 수를 어떻게 읽는가(표현층 · 13장).
 *   · 실사용 표본 — A·B 를 서로 무관하게 뽑았다(아는 사람끼리는 다를 수 있다).
 *
 * 사용: `node tools/relation-score-candidates.mjs [--pairs=1000] [--date=YYYY-MM-DD]`
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { sajuProfile } from '../../engine/saju.js';
import { strengthOf } from '../../engine/strength.js';
import { judge } from '../../engine/yongshin.js';
import { relationJudgment, pairScore } from '../../engine/relation-judgment.js';
import { generatePairwise } from '../../engine/relationship.js';

const arg = (k, d) => { const m = process.argv.find((a) => a.startsWith(`--${k}=`)); return m ? m.slice(k.length + 3) : d; };
const PAIRS = Number(arg('pairs', '1000'));
const DATE = arg('date', '2026-09-07');
const OUT = arg('out', '_workspace/0194');

/** ★`0192` 조건 3 과 **같은 시드·같은 뽑기**다 — 두 측정이 같은 쌍을 본다(비교 가능). */
let seed = 20260907;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const fx = JSON.parse(readFileSync('tests/fixtures/external/kasi-ilju-1940-2030.json', 'utf8'));
const HOURS = [undefined, 0, 3, 6, 9, 12, 15, 18, 21, 23];
const draw = (i) => {
  const row = fx.days[Math.floor(rnd() * fx.days.length)];
  const hour = HOURS[Math.floor(rnd() * HOURS.length)];
  const [y, m, d] = row.date.split('-').map(Number);
  const natal = sajuProfile(row.date, hour);
  return {
    natal,
    judgment: judge(natal, strengthOf(natal, { y, m, d, hour })),
    person: { id: `p:${row.date}:n${i}`, nickname: `n${i}`, birth: row.date, ...(hour != null ? { birthHour: hour } : {}) },
  };
};

/**
 * ★후보 넷 — **전부 순수 함수**(트레이스만 읽는다 · 난수 0 · 액션 0).
 * 이름이 곧 「무엇을 재는가」다.
 */
const CANDIDATES = Object.freeze({
  /** ⓐ 원국 채움 — 「서로의 판에 상대가 필요한 것이 얼마나 있나」. 날짜와 무관(관계의 바탕). */
  natalFill: (r) => (100 * (r.natal.aToB.count + r.natal.bToA.count))
    / (r.natal.aToB.total + r.natal.bToA.total),
  /** ⓑ 방향 합 — 「서로의 일주가 서로에게 얼마나 유리한가」. −8..+8 → 0..100. */
  directionalSum: (r) => (100 * (r.directional.aToB.value + r.directional.bToA.value + 8)) / 16,
  /** ⓒ 섞기 — ⓐ·ⓑ 반반. ⚠️가중치 0.5 는 **초안**이다(§8 이 정할 수). */
  mixed: (r) => 0.5 * CANDIDATES.natalFill(r) + 0.5 * CANDIDATES.directionalSum(r),
  /** ⓓ 약한 쪽 — 「관계는 **덜 좋은 쪽**이 정한다」. −4..+4 → 0..100. 방향 비대칭(0193)을 정면으로 쓴다. */
  weakerSide: (r) => (100 * (Math.min(r.directional.aToB.value, r.directional.bToA.value) + 4)) / 8,
});
const KEYS = Object.keys(CANDIDATES);

function spearman(xs, ys) {
  const rank = (arr) => {
    const idx = arr.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]);
    const r = new Array(arr.length);
    for (let i = 0; i < idx.length;) {
      let j = i;
      while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++;
      const avg = (i + j) / 2 + 1;
      for (let k = i; k <= j; k++) r[idx[k][1]] = avg;
      i = j + 1;
    }
    return r;
  };
  const a = rank(xs); const b = rank(ys); const n = a.length;
  const ma = a.reduce((s, v) => s + v, 0) / n; const mb = b.reduce((s, v) => s + v, 0) / n;
  let num = 0; let da = 0; let db = 0;
  for (let i = 0; i < n; i++) { const x = a[i] - ma; const y = b[i] - mb; num += x * y; da += x * x; db += y * y; }
  return num / Math.sqrt(da * db);
}

const cols = Object.fromEntries(KEYS.map((k) => [k, []]));
const old = [];
const engineScores = [];
let n = 0; let excluded = 0; let engineMismatch = 0;
for (let i = 0; n < PAIRS && i < PAIRS * 4; i++) {
  const A = draw(i * 2); const B = draw(i * 2 + 1);
  if (!A.judgment || !B.judgment) { excluded++; continue; }
  const r = relationJudgment(A, B, { date: DATE });
  n++;
  for (const k of KEYS) cols[k].push(CANDIDATES[k](r));
  old.push(generatePairwise(A.person, B.person, DATE, {}).score);
  /* ★엔진의 `pairScore`(감독 채택 ⓒ)와 **이 자가 따로 세운 ⓒ** 를 전수 대조한다.
   * ⚠️두 식을 각각 적었으니 「같은 코드로 같은 답」이 아니다 — 여기서 갈리면 배선이 틀린 것이다. */
  const engine = pairScore(r);
  engineScores.push(engine.value);
  if (Math.abs(engine.value - CANDIDATES.mixed(r)) > 1e-9) engineMismatch++;
  if (engine.why.weakerSide.value !== Math.min(r.directional.aToB.value, r.directional.bToA.value)) engineMismatch++;
}

const stat = (a) => {
  const s = [...a].sort((x, y) => x - y);
  const mean = a.reduce((t, v) => t + v, 0) / a.length;
  const sd = Math.sqrt(a.reduce((t, v) => t + (v - mean) ** 2, 0) / a.length);
  const q = (p) => s[Math.floor(s.length * p)];
  return { mean, sd, min: s[0], p10: q(0.1), med: q(0.5), p90: q(0.9), max: s[s.length - 1] };
};

const L = [];
L.push(`# 2급 점수 후보 — ${n.toLocaleString()} 쌍 × ${DATE} (\`0194\` 조건 3 · ⛔구현 0)`);
L.push('');
L.push('도구 `tools/relation-score-candidates.mjs` · 표본은 `0192` 조건 3 과 **같은 시드·같은 쌍**이다.');
L.push(`⚠️제외 ${excluded} 쌍(한쪽이라도 밴드 미정).`);
L.push('');
L.push('## 후보 넷 — 전부 **순수 함수**(트레이스만 읽는다 · 난수 0 · 액션 0)');
L.push('');
L.push('| 후보 | 무엇을 재나 | 재료 | 날짜 의존 |');
L.push('|---|---|---|---|');
L.push('| ⓐ `natalFill` | 서로의 판에 상대가 필요한 것이 얼마나 있나 | `natal` 두 방향 개수 | ⛔없음(관계의 바탕) |');
L.push('| ⓑ `directionalSum` | 서로의 **일주**가 서로에게 얼마나 유리한가 | `directional` 두 방향 값 | ⛔없음(원국 일주) |');
L.push('| ⓒ `mixed` | ⓐ·ⓑ 반반 ⚠️가중치 0.5 는 **초안** | 둘 다 | ⛔없음 |');
L.push('| ⓓ `weakerSide` | ★관계는 **덜 좋은 쪽**이 정한다 | `directional` 의 min | ⛔없음 |');
L.push('');
L.push('## 분포');
L.push('');
L.push('| 후보 | 평균 | 표준편차 | 최소 | p10 | 중앙 | p90 | 최대 |');
L.push('|---|---|---|---|---|---|---|---|');
for (const k of KEYS) {
  const s = stat(cols[k]);
  L.push(`| ${k} | ${s.mean.toFixed(1)} | ${s.sd.toFixed(1)} | ${s.min.toFixed(1)} | ${s.p10.toFixed(1)} | ${s.med.toFixed(1)} | ${s.p90.toFixed(1)} | ${s.max.toFixed(1)} |`);
}
L.push('');
L.push('## 옛 점수(`relationship.js`)와의 스피어만');
L.push('');
L.push('| 후보 | ρ |');
L.push('|---|---|');
for (const k of KEYS) L.push(`| ${k} | **${spearman(old, cols[k]).toFixed(4)}** |`);
L.push('');
L.push('## 후보끼리의 스피어만 (같은 재료를 쓰면 높아야 한다)');
L.push('');
L.push(`| | ${KEYS.join(' | ')} |`);
L.push(`|---|${KEYS.map(() => '---').join('|')}|`);
for (const a of KEYS) {
  L.push(`| ${a} | ${KEYS.map((b) => (a === b ? '—' : spearman(cols[a], cols[b]).toFixed(3))).join(' | ')} |`);
}
/* ── 채택본(`engine/relation-judgment.js: pairScore`) — `0196` 조건 2 ────── */
const es = stat(engineScores);
L.push('');
L.push('## ★채택본 `pairScore` (감독 판정 ⓒ · `0196` 조건 2)');
L.push('');
L.push(`엔진 값 vs 이 자가 **따로 세운** ⓒ — **어긋남 ${engineMismatch} / ${n.toLocaleString()}**`);
L.push('  (두 식을 각각 적었으니 「같은 코드로 같은 답」이 아니다 · `weakerSide` 표지도 같이 댄다)');
L.push('');
L.push(`평균 **${es.mean.toFixed(1)}** · 표준편차 ${es.sd.toFixed(1)} · 최소 ${es.min.toFixed(1)} · 중앙 ${es.med.toFixed(1)} · **최대 ${es.max.toFixed(1)}**`);
L.push(`옛 점수와 스피어만 **${spearman(old, engineScores).toFixed(4)}**`);
L.push('');
L.push('⚠️★**정규화하지 않는다**(감독 판정) — `natalFill` 의 최대가 78.6 이라 `value` 는 100 에 잘 안 닿는다.');
L.push('  「100 이 없는 점수」는 결함이 아니라 **사실**이고, 화면은 밴드로만 말한다(헌법 제8조 · 09장 `{score}`).');
mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/score-candidates.md`, `${L.join('\n')}\n`, 'utf8');
console.log(L.join('\n'));
