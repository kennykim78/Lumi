/** 조건 4 용량 검산 — 트레이스를 통째로 저장하면 얼마인가. */
import { readFileSync } from 'node:fs';
import { judgeToday, judgePair } from '../../engine/judge.js';
import { pairScore } from '../../engine/relation-judgment.js';
const fx = JSON.parse(readFileSync('tests/fixtures/external/kasi-ilju-1940-2030.json', 'utf8'));
let seed = 20260907;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const HOURS = [undefined, 0, 6, 12, 18, 23];
const G = ['M', 'F', null];
const draw = () => ({ birth: fx.days[Math.floor(rnd() * fx.days.length)].date, hour: HOURS[Math.floor(rnd() * HOURS.length)], gender: G[Math.floor(rnd() * G.length)] });
const one = []; const two = [];
for (let i = 0; i < 500; i++) {
  const a = draw(); const b = draw();
  one.push(JSON.stringify(judgeToday({ ...a, when: '2026-09-07' })).length);
  const p = judgePair(a, b, '2026-09-07');
  two.push(JSON.stringify({ ...p, pairScore: pairScore(p.relation) }).length);
}
const st = (a) => { const s = [...a].sort((x, y) => x - y); return { min: s[0], med: s[250], max: s[499], mean: a.reduce((t, v) => t + v, 0) / a.length }; };
const o = st(one); const t = st(two);
const kb = (b) => (b / 1024).toFixed(2);
console.log(`한 사람  : 평균 ${kb(o.mean)} KB · 중앙 ${kb(o.med)} · 최소 ${kb(o.min)} · 최대 ${kb(o.max)}`);
console.log(`두 사람+관계+점수: 평균 ${kb(t.mean)} KB · 중앙 ${kb(t.med)} · 최소 ${kb(t.min)} · 최대 ${kb(t.max)}`);
const LIMIT = 5 * 1024 * 1024;
console.log(`localStorage 5 MB 기준 → 두 사람 리포트 **${Math.floor(LIMIT / t.mean).toLocaleString()} 건** (최대 크기로도 ${Math.floor(LIMIT / t.max).toLocaleString()} 건)`);
console.log(`⚠️localStorage 는 UTF-16 로 세는 브라우저가 있다 ⇒ 보수적으로 절반: **${Math.floor(LIMIT / 2 / t.mean).toLocaleString()} 건**`);
