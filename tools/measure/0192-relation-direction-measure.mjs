#!/usr/bin/env node
/**
 * **방향 비대칭 대조기** — 07장의 두 방향이 실제로 갈리는가, 그리고 **옛 점수와 다른 축인가**.
 * (지시 `0192` 조건 3 · spec-v2 07장)
 *
 * ── ★왜 도구로 고정하나 ─────────────────────────────────────────────────
 *   규율: 「대조기는 도구로 고정하고 일회성 스크립트로 두지 않는다」. 07장 값이 바뀔 때마다
 *   같은 자로 다시 재야 「움직였다」를 말할 수 있다.
 *
 * ── ⚠️이 자가 **안 보는 것** ───────────────────────────────────────────
 *   · 「이 판단이 맞는가」 — 1차 출처가 없는 층이다. 여기서 재는 건 **분포와 상관**뿐이다.
 *   · 문구·표현층 — 소비자가 0 이라 볼 것이 없다.
 *   · 「합산 점수」 — 엔진은 합치지 않는다. ②의 `dirSum` 은 **이 측정 안에서만** 만든 비교용 축이고
 *     `engine/` 어디에도 없다. 상관을 재려면 한 축이 하나의 수여야 해서 만든 것뿐이다.
 *
 * 사용: `node tools/relation-direction-measure.mjs [--pairs=1000] [--date=YYYY-MM-DD]`
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { sajuProfile, STEM_EL } from '../../engine/saju.js';
import { strengthOf } from '../../engine/strength.js';
import { judge } from '../../engine/yongshin.js';
import { relationJudgment } from '../../engine/relation-judgment.js';
import { generatePairwise } from '../../engine/relationship.js';

const arg = (k, d) => { const m = process.argv.find((a) => a.startsWith(`--${k}=`)); return m ? m.slice(k.length + 3) : d; };
const PAIRS = Number(arg('pairs', '1000'));
const DATE = arg('date', '2026-09-07');
const OUT = arg('out', '_workspace/0192');

/** 고정 시드 LCG — 같은 표본을 언제나 다시 뽑는다(재현성). */
let seed = 20260907;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

const fx = JSON.parse(readFileSync('tests/fixtures/external/kasi-ilju-1940-2030.json', 'utf8'));
const DAYS = fx.days;
const HOURS = [undefined, 0, 3, 6, 9, 12, 15, 18, 21, 23];

const draw = (i) => {
  const row = DAYS[Math.floor(rnd() * DAYS.length)];
  const hour = HOURS[Math.floor(rnd() * HOURS.length)];
  const [y, m, d] = row.date.split('-').map(Number);
  const natal = sajuProfile(row.date, hour);
  const judgment = judge(natal, strengthOf(natal, { y, m, d, hour }));
  return {
    natal,
    judgment,
    person: { id: `p:${row.date}:n${i}`, nickname: `n${i}`, birth: row.date, ...(hour != null ? { birthHour: hour } : {}) },
  };
};

/** 순위(동점 = 평균 순위) → 스피어만 = 순위의 피어슨. */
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

const bump = (m, k) => m.set(k, (m.get(k) || 0) + 1);
/** 두 값이 같은 분포에서 독립으로 뽑혔다면 다를 확률 — 「많다/적다」의 기준선. */
const expectedDiffer = (m, total) => 1 - [...m.values()].reduce((s, c) => s + (c / total) ** 2, 0);

let n = 0; let excluded = 0; let natalDiff = 0; let bandDiff = 0; let dirValDiff = 0;
const countDist = new Map(); const bandDist = new Map();
const oldScores = []; const dirSums = [];
const sameEl = { n: 0, dist: new Map(), diff: 0 };
const gaps = new Map();

for (let i = 0; n < PAIRS && i < PAIRS * 4; i++) {
  const A = draw(i * 2); const B = draw(i * 2 + 1);
  // ⛔밴드 미정(월지 후보 둘이 갈린 명식)은 판단이 없다 ⇒ 표본에서 뺀다. **세서 적는다**(규율 5).
  if (!A.judgment || !B.judgment) { excluded++; continue; }
  const r = relationJudgment(A, B, { date: DATE });
  n++;
  if (r.natal.aToB.count !== r.natal.bToA.count) natalDiff++;
  if (r.directional.aToB.band !== r.directional.bToA.band) bandDiff++;
  if (r.directional.aToB.value !== r.directional.bToA.value) dirValDiff++;
  bump(countDist, r.natal.aToB.count); bump(countDist, r.natal.bToA.count);
  bump(bandDist, r.directional.aToB.band); bump(bandDist, r.directional.bToA.band);
  bump(gaps, Math.abs(r.directional.aToB.value - r.directional.bToA.value));

  oldScores.push(generatePairwise(A.person, B.person, DATE, {}).score);
  dirSums.push(r.directional.aToB.value + r.directional.bToA.value);

  if (STEM_EL[A.natal.pillars.day[0]] === STEM_EL[B.natal.pillars.day[0]]) {
    sameEl.n++;
    bump(sameEl.dist, r.natal.aToB.count); bump(sameEl.dist, r.natal.bToA.count);
    if (r.natal.aToB.count !== r.natal.bToA.count) sameEl.diff++;
  }
}

const pc = (x) => `${(x * 100).toFixed(1)}%`;
const rho = spearman(oldScores, dirSums);
const expCount = expectedDiffer(countDist, n * 2);
const expBand = expectedDiffer(bandDist, n * 2);
const distRow = (m, tot) => [...m.entries()].sort((a, b) => a[0] - b[0])
  .map(([k, c]) => `${k}:${((c / tot) * 100).toFixed(1)}%`).join(' · ');
const distRowStr = (m, tot) => [...m.entries()].sort((a, b) => b[1] - a[1])
  .map(([k, c]) => `${k} ${((c / tot) * 100).toFixed(1)}%`).join(' · ');

const L = [];
const say = (t) => L.push(t);
say(`# 방향 비대칭 측정 — ${n.toLocaleString()} 쌍 × ${DATE} (\`0192\` 조건 3)`);
say('');
say('도구 `tools/relation-direction-measure.mjs` · 표본 고정 시드(20260907) · 생일은 KASI 일주 자(1940~2030) · 생시 10 갈래(무시주 포함).');
say(`⚠️**제외 ${excluded} 쌍** — 한쪽이라도 밴드 미정(\`uncertain\`)이면 판단이 없어 뺐다(규율 5: 예외는 세고 적는다).`);
say('');
say('## ① 방향이 갈리는 비율 — ★기대값 옆에 놓는다');
say('');
say('| 축 | 관측 | 같은 분포에서 독립이면 | 배수 |');
say('|---|---|---|---|');
say(`| \`natal.aToB ≠ bToA\` | **${pc(natalDiff / n)}** | ${pc(expCount)} | ${(natalDiff / n / expCount).toFixed(2)}× |`);
say(`| \`directional\` **밴드**가 다름 | **${pc(bandDiff / n)}** | ${pc(expBand)} | ${(bandDiff / n / expBand).toFixed(2)}× |`);
say(`| \`directional\` **값**이 다름 | ${pc(dirValDiff / n)} | — | |`);
say('');
say(`방향 값 차이 \`|aToB − bToA|\` 분포: ${distRow(gaps, n)}`);
say(`\`natal\` 개수 분포(양방향 ${(n * 2).toLocaleString()} 칸): ${distRow(countDist, n * 2)}`);
say(`\`directional\` 밴드 분포(양방향): ${distRowStr(bandDist, n * 2)}`);
say('');
say('★**배수 1.00× 를 어떻게 읽나** — 「대칭을 끌어당기는 힘이 없다」는 뜻이다.');
say('  두 방향이 같은 값일 확률이 **주변분포에서 독립으로 두 번 뽑은 것과 같다** ⇒ 한쪽을 알아도');
say('  다른 쪽을 못 맞힌다. 「비대칭이 조금 있다」가 아니라 **애초에 다른 값**이다.');
say('  ⚠️거꾸로 이 자가 못 보는 것: 표본의 A·B 를 서로 무관하게 뽑았으니 **구조적으로도** 독립에 가깝다.');
say('     실사용(아는 사람끼리)에서 같은 수가 나온다는 보장은 이 표에 없다.');
say('');
say('## ② 옛 점수와 같은 축인가 — 스피어만');
say('');
say('`relationship.js: generatePairwise().score` ↔ `directional.aToB.value + bToA.value`');
say('');
say(`**ρ = ${rho.toFixed(4)}** (n=${n})`);
say('');
say('⚠️`dirSum` 은 **이 측정 안에서만** 만든 축이다 — 엔진은 두 방향을 합치지 않는다(07장 §미지).');
say('   상관을 재려면 한 축이 하나의 수여야 해서 만들었고, `engine/` 에는 없다.');
say('');
say('## ③ 일간 오행이 같은 쌍의 `natal`');
say('');
say(`같은 일간 오행: **${sameEl.n} 쌍**(${pc(sameEl.n / n)} · 균등이면 20%)`);
say(`  개수 분포: ${distRow(sameEl.dist, sameEl.n * 2)}`);
say(`  그 안에서 \`aToB ≠ bToA\`: **${pc(sameEl.diff / (sameEl.n || 1))}** (전체 ${pc(natalDiff / n)})`);
mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/direction-measure.md`, `${L.join('\n')}\n`, 'utf8');
console.log(L.join('\n'));
