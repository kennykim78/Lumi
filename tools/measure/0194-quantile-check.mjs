/** §8 예측(30.0:40.4:29.6)과 실측(29.76:40.59:29.53)의 0.2pp 차 — 반올림 탓인가 확인한다. */
import { readFileSync } from 'node:fs';
import { sajuProfile } from '../../engine/saju.js';
import { strengthOf } from '../../engine/strength.js';
const fx = JSON.parse(readFileSync('tests/fixtures/external/kasi-ilju-1940-2030.json', 'utf8'));
const CASES = [undefined, 0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22];
const scores = []; let n = 0; let unc = 0;
for (const row of fx.days) {
  const [y, m, d] = row.date.split('-').map(Number);
  for (const hour of CASES) {
    const s = strengthOf(sajuProfile(row.date, hour), { y, m, d, hour });
    n++; if (s.band === 'uncertain') { unc++; continue; }
    scores.push(s.score);
  }
}
scores.sort((a, b) => a - b);
const q = (p) => scores[Math.floor(scores.length * p)];
const lo = q(0.30); const hi = q(0.70);
const split = (a, b) => {
  let w = 0; let m = 0; let s = 0;
  for (const x of scores) { if (x < a) w++; else if (x < b) m++; else s++; }
  return [s, m, w].map((c) => ((c / n) * 100).toFixed(2));
};
console.log(`분위수 그대로: 30% = ${lo.toFixed(4)} · 70% = ${hi.toFixed(4)}`);
console.log(`  그 값으로 자르면 s:b:w = ${split(lo, hi).join(' : ')}`);
console.log(`반올림한 코드 상수 43.3 / 60.8 로 자르면 = ${split(43.3, 60.8).join(' : ')}`);
console.log(`(uncertain ${unc} 은 분모 n=${n} 에 포함 · 어느 밴드도 아니다)`);
const near = (t, w) => scores.filter((x) => Math.abs(x - t) <= w).length;
console.log(`문턱 근처 밀도: |score−43.3| ≤ 0.05 → ${near(43.3, 0.05)} 명식 · |score−60.8| ≤ 0.05 → ${near(60.8, 0.05)}`);
