#!/usr/bin/env node
/**
 * **월주 ↔ 절기월 대조기**(지시 `0184` 조건 2 · spec-v2 02장 §2).
 *
 * ★**기준을 우리 계산에서 만들지 않는다.** 월지는 **1차 출처(KASI 24절기)의 날짜**로 세우고,
 *   월간은 그 위에 五虎遁을 얹는다. `engine/solarterms.js` 는 여기서 **안 부른다** —
 *   부르면 「우리 식으로 만든 기준으로 우리 식을 검증」하는 자기 복사가 된다.
 *   (0182 의 대조가 옳게 한 것이 이것이고, 이 도구는 그 자를 **고정**한 것이다.)
 *
 * 창: 절기 픽스처가 답하는 2000~2028 ∩ 일주 픽스처 1940~2030.
 * ⚠️첫 입춘 **전**의 날들은 절기년 연간을 모른다 ⇒ **판정 불가**로 세서 **분모에서 뺀다**
 *   (0183 §B: 그걸 분모에 남기면 미측정이 「일치」로 읽힌다).
 *
 * 실행:
 *   node tools/term-month-verify.mjs
 *   node tools/term-month-verify.mjs --mutate=ipchun+1   # 입춘을 하루 밀어 자가 무는지 본다
 *   node tools/term-month-verify.mjs --mutate=stem+1     # 월간을 한 칸 밀어 본다
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { sajuProfile } from '../engine/saju.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutate=')) || '').slice(9);

/** 달을 여는 12 절(節) → 그 절이 여는 월지. 한글은 **픽스처의 값**이라 도구 쪽에 있다(엔진 아님). */
const JEOL = new Map([
  ['입춘', 2], ['경칩', 3], ['청명', 4], ['입하', 5], ['망종', 6], ['소서', 7],
  ['입추', 8], ['백로', 9], ['한로', 10], ['입동', 11], ['대설', 0], ['소한', 1],
]);
/** 五虎遁 — 연간 → 인월 천간. 1차 출처(음력 축)로 19,869/19,869 검증됨(`_workspace/0184/tiger-rule-check.txt`). */
const TIGER = [2, 4, 6, 8, 0, 2, 4, 6, 8, 0];

const terms = JSON.parse(readFileSync(join(ROOT, 'tests/fixtures/external/kasi-solarterms-2000-2028.json'), 'utf8'));
const ilju = JSON.parse(readFileSync(join(ROOT, 'tests/fixtures/external/kasi-ilju-1940-2030.json'), 'utf8'));

const iso = (n) => { const s = String(n); return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`; };
const shiftDay = (isoDate, days) => {
  const [y, m, d] = isoDate.split('-').map(Number);
  const t = Date.UTC(y, m - 1, d) + days * 86400000;
  const dt = new Date(t);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
};

const jeol = terms.terms
  .filter((t) => JEOL.has(String(t.dateName).trim()))
  .map((t) => {
    const name = String(t.dateName).trim();
    let date = iso(t.locdate);
    if (MUT === 'ipchun+1' && name === '입춘') date = shiftDay(date, 1);
    return { date, name, branch: JEOL.get(name) };
  })
  .sort((a, b) => (a.date < b.date ? -1 : 1));

const T0 = jeol[0].date; const T1 = jeol[jeol.length - 1].date;
const days = ilju.days.filter((d) => d.date >= T0 && d.date <= T1);

let ptr = 0; let curBranch = null; let curYearStem = null;
let evaluated = 0; let skipped = 0; let mismatch = 0; let stemMis = 0; let branchMis = 0;
const gaps = new Map(); const first = [];
const yearStemOf = (y) => (((y - 4) % 10) + 10) % 10;

for (const d of days) {
  while (ptr < jeol.length && jeol[ptr].date <= d.date) {
    curBranch = jeol[ptr].branch;
    if (jeol[ptr].name === '입춘') curYearStem = yearStemOf(Number(jeol[ptr].date.slice(0, 4)));
    ptr++;
  }
  if (curBranch === null || curYearStem === null) { skipped++; continue; }
  evaluated++;
  let refStem = (TIGER[curYearStem] + (((curBranch - 2) % 12) + 12) % 12) % 10;
  if (MUT === 'stem+1') refStem = (refStem + 1) % 10;
  const ours = sajuProfile(d.date).pillars.month;
  const sg = (((refStem - ours[0]) % 10) + 10) % 10;
  const bg = (((curBranch - ours[1]) % 12) + 12) % 12;
  if (sg || bg) {
    mismatch++;
    if (sg) stemMis++;
    if (bg) branchMis++;
    const k = `${sg}/${bg}`;
    gaps.set(k, (gaps.get(k) || 0) + 1);
    if (first.length < 6) first.push(`${d.date} 기준 [${refStem},${curBranch}] ↔ 우리 [${ours[0]},${ours[1]}] (${k})`);
  }
}

console.log(`★월주 ↔ 절기월 — 기준은 **1차 출처 절기 날짜**(우리 식 미사용)${MUT ? ` · ⚠️뮤테이션 \`${MUT}\`` : ''}`);
console.log(`   창 ${T0} ~ ${T1} · 창 안의 날 ${days.length}`);
console.log(`   판정 **${evaluated}일** · 판정 불가 **${skipped}**(첫 입춘 전 — 절기년 연간을 모른다 · 분모에서 뺐다)`);
console.log(`   ★불일치 **${mismatch} / ${evaluated} = ${((mismatch / evaluated) * 100).toFixed(2)}%** (월간 ${stemMis} · 월지 ${branchMis})`);
if (gaps.size) {
  console.log(`   어긋남 분포(천간/지지): ${[...gaps].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}(${((n / evaluated) * 100).toFixed(1)}%)`).join(' · ')}`);
  for (const f of first) console.log(`   · ${f}`);
}
console.log('');
console.log(`⇒ **${mismatch === 0 ? 'PASS — 0 불일치' : `FAIL — ${mismatch}건`}**`);
console.log('   ⚠️ 이 대조가 **안 보는 것**: 절입 **시각**(날짜 규칙으로만 비교한다 · 생시 없는 대조라 같은 자다) ·');
console.log('      1999 이전·2029 이후(절기 표가 없다) · ★**앵커(입춘)의 정당성**(표는 절기 날짜만 준다).');
process.exit(mismatch === 0 ? 0 : 1);
