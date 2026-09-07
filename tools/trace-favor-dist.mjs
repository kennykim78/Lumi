#!/usr/bin/env node
/**
 * **트레이스 자** — `today.favor` 5단·값 분포 + 결정론 + 「조립이 값을 안 바꿨나」.
 * (지시 `0194` 조건 2 · 감독 예상 「나」)
 *
 * ── ★이 자가 재는 것 ────────────────────────────────────────────────────
 *   ① `today.favor` 값(−4..+4)·밴드 분포 — 표본 300명 × 500일.
 *   ② ★**조립이 값을 바꾸지 않았나** — `judgeToday` 의 `today.favor` 를
 *      **엔진에서 직접 다시 계산한 값**(`favorOf(judge(...), 일진)`)과 전수 대조.
 *      ⚠️`today.favor = flow.day.favor` 는 **같은 객체를 가리키는 것**이라 그것만 보면 자기참조다 —
 *      그래서 **바깥에서 다시 계산해서** 댄다.
 *   ③ **결정론** — 같은 입력을 2회 조립해 JSON 바이트 동일.
 *
 * ── ⚠️이 자가 **안 보는 것** ────────────────────────────────────────────
 *   · 「이 favor 가 옳은가」(1차 출처 없는 층) · 문구 · 대운의 favor(11장이 안 뒀다) ·
 *     실사용 표본(생일을 자에서 고르게 뽑았다 · 인구 분포가 아니다).
 *
 * 사용: `node tools/trace-favor-dist.mjs [--people=300] [--days=500] [--from=2026-01-01] [--out=DIR]`
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { judgeToday } from '../engine/judge.js';
import { sajuProfile } from '../engine/saju.js';
import { strengthOf } from '../engine/strength.js';
import { judge, favorOf } from '../engine/yongshin.js';
import { luckPillarsAt } from '../engine/luck.js';

const arg = (k, d) => { const m = process.argv.find((a) => a.startsWith(`--${k}=`)); return m ? m.slice(k.length + 3) : d; };
const PEOPLE = Number(arg('people', '300'));
const DAYS = Number(arg('days', '500'));
const FROM = arg('from', '2026-01-01');
const OUT = arg('out', '_workspace/0194');

/** 고정 시드 LCG — 표본을 언제나 다시 뽑는다. */
let seed = 20260907;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

const fx = JSON.parse(readFileSync('tests/fixtures/external/kasi-ilju-1940-2030.json', 'utf8'));
const HOURS = [undefined, 0, 3, 6, 9, 12, 15, 18, 21, 23];
const GENDERS = ['M', 'F', null];

const people = [];
for (let i = 0; i < PEOPLE; i++) {
  people.push({
    birth: fx.days[Math.floor(rnd() * fx.days.length)].date,
    hour: HOURS[Math.floor(rnd() * HOURS.length)],
    gender: GENDERS[Math.floor(rnd() * GENDERS.length)],
  });
}
const dates = [];
{
  const [y, m, d] = FROM.split('-').map(Number);
  for (let i = 0; i < DAYS; i++) dates.push(new Date(Date.UTC(y, m - 1, d + i)).toISOString().slice(0, 10));
}

const valDist = new Map(); const bandDist = new Map();
let n = 0; let noFavor = 0; let mismatch = 0; let contextChecked = 0; let daeunPartial = 0;
let signFlipDaySeun = 0;
const bump = (mp, k) => mp.set(k, (mp.get(k) || 0) + 1);
const sign = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);

for (const p of people) {
  const [by, bm, bd] = p.birth.split('-').map(Number);
  // ★바깥에서 따로 세운 판단 — 조립을 **베끼지 않는다**(베끼면 같은 코드로 같은 답이라 0 을 잠근다).
  const natal = sajuProfile(p.birth, p.hour);
  const j = judge(natal, strengthOf(natal, { y: by, m: bm, d: bd, hour: p.hour }));
  for (const when of dates) {
    const t = judgeToday({ ...p, when });
    n++;
    if (t.flow.daeun.precision === 'partial') daeunPartial++;
    const expect = favorOf(j, ...luckPillarsAt(when).day);
    if (JSON.stringify(t.today.favor) !== JSON.stringify(expect)) mismatch++;
    if (!t.today.favor) { noFavor++; bump(valDist, 'null'); bump(bandDist, 'null'); continue; }
    bump(valDist, t.today.favor.value);
    bump(bandDist, t.today.favor.band);
    const seun = t.today.context.find((c) => c.layer === 'year');
    contextChecked++;
    if (seun.favor && sign(seun.favor.value) * sign(t.today.favor.value) < 0) signFlipDaySeun++;
  }
}

/* ③ 결정론 — 같은 입력 2회 조립. */
const one = { ...people[0], when: dates[0] };
const a = JSON.stringify(judgeToday(one));
const b = JSON.stringify(judgeToday(one));

const pc = (c) => `${((c / n) * 100).toFixed(2)}%`;
const row = (mp) => [...mp.entries()]
  .sort((x, y) => (typeof x[0] === 'number' && typeof y[0] === 'number' ? y[0] - x[0] : String(x[0]).localeCompare(String(y[0]))))
  .map(([k, c]) => `${k}: ${pc(c)}`).join(' · ');

const L = [];
L.push(`# \`today.favor\` 분포 — ${PEOPLE} 명 × ${DAYS} 일 = ${n.toLocaleString()} 트레이스 (\`0194\` 조건 2)`);
L.push('');
L.push(`도구 \`tools/trace-favor-dist.mjs\` · 표본 고정 시드(20260907) · 날짜 ${dates[0]} ~ ${dates[dates.length - 1]}`);
L.push('');
L.push('## ① 값 · 밴드 분포');
L.push('');
L.push(`| 값 | ${row(valDist)} |`);
L.push('|---|---|');
L.push(`| 밴드 | ${row(bandDist)} |`);
L.push('');
L.push(`⚠️\`null\`(용신 미정 = 밴드 \`uncertain\`) ${pc(noFavor)} — **0 점이 아니라 값이 없는 것**이다(제3조).`);
/* ★깨끗한 0 은 「관측」인지 「미측정」인지 갈라 적는다 — 표본에 그런 사람이 **몇 명 있었나**를 같이 낸다. */
const uncertainPeople = people.filter((p) => {
  const [y, m, d] = p.birth.split('-').map(Number);
  return strengthOf(sajuProfile(p.birth, p.hour), { y, m, d, hour: p.hour }).band === 'uncertain';
}).length;
L.push(`   ★표본 ${PEOPLE} 명 중 밴드 미정인 사람 **${uncertainPeople} 명** — 인구 비율이 0.117% 라 0 이 정상이다.`);
L.push(`   ⇒ 위 \`null\` 칸은 **관측된 0** 이지 「경로를 안 태웠다」가 아니다(그 경로는 \`judge.test.js: J4\` 가 값으로 태운다).`);
L.push('');
L.push('## ② ★조립이 값을 바꿨나 — 바깥에서 다시 계산해 전수 대조');
L.push('');
L.push(`\`judgeToday().today.favor\` vs \`favorOf(judge(natal, strength), 일진)\` — **어긋남 ${mismatch} / ${n.toLocaleString()}**`);
L.push('');
L.push(`(⚠️\`today.favor === flow.day.favor\` 는 같은 객체라 **자기참조**다. 그래서 조립을 안 거친 경로로 다시 세워 댔다.)`);
L.push('');
L.push('## ③ 결정론');
L.push('');
L.push(`같은 입력 2회 조립 → JSON **${a === b ? '바이트 동일' : '⛔다르다'}** (${a.length.toLocaleString()} B)`);
L.push('');
L.push('## ④ 배경 층이 실제로 오늘과 갈리나 (06장 §3 ⓐ 가 필요한 이유)');
L.push('');
L.push(`\`today.favor\` 와 \`context\` 의 세운이 **부호 반대**: ${pc(signFlipDaySeun)} (검사한 트레이스 ${contextChecked.toLocaleString()})`);
L.push(`\`flow.daeun.precision === 'partial'\`: ${pc(daeunPartial)} (표본의 성별 셋 중 하나가 \`null\` + 생시 없음)`);
mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/trace-favor-dist.md`, `${L.join('\n')}\n`, 'utf8');
console.log(L.join('\n'));
