/**
 * 「300명 × 500일」의 favor 분포는 **300명**이 아니라 **용신 5 체계의 섞임 비율**이 정한다.
 * ⇒ 5 체계를 인구 비율로 가중한 **정확값**을 내고, 표본 300명의 섞임 비율과 비교한다.
 */
import { readFileSync } from 'node:fs';
import { sajuProfile } from '../../engine/saju.js';
import { strengthOf } from '../../engine/strength.js';
import { judge, favorOf } from '../../engine/yongshin.js';
import { luckPillarsAt } from '../../engine/luck.js';
const fx = JSON.parse(readFileSync('tests/fixtures/external/kasi-ilju-1940-2030.json', 'utf8'));
const dates = [];
for (let i = 0; i < 500; i++) dates.push(new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10));
const dayPillars = dates.map((d) => luckPillarsAt(d).day);

/* ① 인구에서 용신 체계 비율 + 체계 표본 하나씩. */
const W = new Map(); const SYS = new Map(); let pop = 0;
for (const row of fx.days) {
  for (const hour of [undefined, 6, 12, 18]) {
    const [y, m, d] = row.date.split('-').map(Number);
    const n = sajuProfile(row.date, hour);
    const j = judge(n, strengthOf(n, { y, m, d, hour }));
    if (!j) continue;
    pop++; W.set(j.el, (W.get(j.el) || 0) + 1);
    if (!SYS.has(j.el)) SYS.set(j.el, j);
  }
}
const mix = (weights) => {
  const dist = new Map(); let tot = 0;
  for (const [el, w] of weights) {
    const j = SYS.get(el);
    for (const p of dayPillars) { const f = favorOf(j, ...p); dist.set(f.value, (dist.get(f.value) || 0) + w); tot += w; }
  }
  return [...dist.entries()].sort((a, b) => b[0] - a[0]).map(([k, c]) => `${k}:${((c / tot) * 100).toFixed(2)}`).join(' ');
};
console.log('인구 비율:', [...W].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${((v / pop) * 100).toFixed(1)}%`).join(' · '));
console.log('인구 가중 정확값 :', mix(W));

/* ② 표본 300명의 섞임 비율(같은 LCG). */
let seed = 20260907;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const HOURS = [undefined, 0, 3, 6, 9, 12, 15, 18, 21, 23];
const S = new Map();
for (let i = 0; i < 300; i++) {
  const birth = fx.days[Math.floor(rnd() * fx.days.length)].date;
  const hour = HOURS[Math.floor(rnd() * HOURS.length)];
  Math.floor(rnd() * 3);                                    // GENDERS 소비(스트림 정렬)
  const [y, m, d] = birth.split('-').map(Number);
  const n = sajuProfile(birth, hour);
  const j = judge(n, strengthOf(n, { y, m, d, hour }));
  if (j) S.set(j.el, (S.get(j.el) || 0) + 1);
}
console.log('표본 300 비율:', [...S].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${((v / 300) * 100).toFixed(1)}%`).join(' · '));
console.log('표본 가중 정확값 :', mix(S));
