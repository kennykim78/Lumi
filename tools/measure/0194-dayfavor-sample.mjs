/**
 * 문턱 이동이 **일진 favor 분포**를 얼마나 옮겼나 — 같은 자를 두 대상에 댄다.
 * ⚠️`judge.js` 를 안 쓴다(옛 태그엔 없다) — 두 워크트리에서 **같은 파일**이 돌게 하려고.
 */
import { readFileSync } from 'node:fs';
import { sajuProfile } from '../../engine/saju.js';
import { strengthOf } from '../../engine/strength.js';
import { judge, favorOf } from '../../engine/yongshin.js';
import { luckPillarsAt } from '../../engine/luck.js';
let seed = 20260907;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const fx = JSON.parse(readFileSync('tests/fixtures/external/kasi-ilju-1940-2030.json', 'utf8'));
const HOURS = [undefined, 0, 3, 6, 9, 12, 15, 18, 21, 23];
const GENDERS = ['M', 'F', null];
const people = [];
for (let i = 0; i < 300; i++) {
  people.push({ birth: fx.days[Math.floor(rnd() * fx.days.length)].date, hour: HOURS[Math.floor(rnd() * HOURS.length)], g: GENDERS[Math.floor(rnd() * GENDERS.length)] });
}
const dates = [];
for (let i = 0; i < 500; i++) dates.push(new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10));
const dist = new Map(); let n = 0; let nul = 0;
for (const p of people) {
  const [y, m, d] = p.birth.split('-').map(Number);
  const j = judge(sajuProfile(p.birth, p.hour), strengthOf(sajuProfile(p.birth, p.hour), { y, m, d, hour: p.hour }));
  for (const when of dates) {
    const f = favorOf(j, ...luckPillarsAt(when).day);
    n++;
    if (!f) { nul++; continue; }
    dist.set(f.value, (dist.get(f.value) || 0) + 1);
  }
}
const out = [...dist.entries()].sort((a, b) => b[0] - a[0]).map(([k, c]) => `${k}:${((c / n) * 100).toFixed(2)}`).join(' ');
console.log(`n=${n} null=${nul} | ${out}`);
