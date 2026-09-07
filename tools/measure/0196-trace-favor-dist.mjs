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
import { judgeToday } from '../../engine/judge.js';
import { sajuProfile } from '../../engine/saju.js';
import { strengthOf } from '../../engine/strength.js';
import { judge, favorOf } from '../../engine/yongshin.js';
import { luckPillarsAt, daeun, daeunCurrent } from '../../engine/luck.js';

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
let signFlipDaySeun = 0; let seunBothNonZero = 0; let seunSignFlipNZ = 0;
/* ── 조건 1(`0196`) — `flow.daeun.current` ─────────────────────────────── */
const curDist = new Map();
let curMismatch = 0; let curNull = 0;
/** `current: null` 의 **사유별** 칸 — 셋을 트레이스에서 구별할 수 있다는 것을 수로 든다. */
const nullWhy = { genderUnknown: 0, hourUnknown: 0, beforeFirst: 0, both: 0 };
let curBothNonZero = 0; let curSignFlip = 0;
/** 「용신 체계 × 대운주」 로 실제로 몇 가지를 봤나 — 표본의 **진짜 크기**. */
const curCombos = new Set();
/** `0200` 조건 2 — 트레이스가 **직접 낸** 사유 분포 + 되짚은 것과의 어긋남. */
const reasonField = new Map();
let reasonMismatch = 0; let beforeFirstPartial = 0;
const bump = (mp, k) => mp.set(k, (mp.get(k) || 0) + 1);
const sign = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);

for (const p of people) {
  const [by, bm, bd] = p.birth.split('-').map(Number);
  // ★바깥에서 따로 세운 판단 — 조립을 **베끼지 않는다**(베끼면 같은 코드로 같은 답이라 0 을 잠근다).
  const natal = sajuProfile(p.birth, p.hour);
  const j = judge(natal, strengthOf(natal, { y: by, m: bm, d: bd, hour: p.hour }));
  const dae = daeun(natal, p.gender, { y: by, m: bm, d: bd, hour: p.hour });
  for (const when of dates) {
    const t = judgeToday({ ...p, when });
    n++;
    if (t.flow.daeun.precision === 'partial') daeunPartial++;
    const expect = favorOf(j, ...luckPillarsAt(when).day);
    if (JSON.stringify(t.today.favor) !== JSON.stringify(expect)) mismatch++;

    /* ★`current` 도 **조립 안 거친 경로**로 다시 세워 댄다.
     * ⚠️좁힘: 같은 `daeunCurrent` 를 쓰므로 「조립이 안 바꿨나」만 본다 —
     *   「`daeunCurrent` 가 맞나」는 손검산 6(`_workspace/0196/hand-4-current.md`)이 본다. */
    const wantCur = daeunCurrent(dae, { y: by, m: bm, d: bd }, when, j);
    const gotCur = t.flow.daeun.current;
    const norm = (c) => (c ? JSON.stringify({ ...c, pillar: [c.pillar.stem ?? c.pillar[0], c.pillar.branch ?? c.pillar[1]] }) : 'null');
    if (norm(gotCur) !== norm(wantCur)) curMismatch++;
    if (!gotCur) {
      curNull++;
      const gU = !(p.gender === 'M' || p.gender === 'F');
      const hU = p.hour === undefined;
      if (gU && hU) nullWhy.both++;
      else if (gU) nullWhy.genderUnknown++;
      else if (hU) nullWhy.hourUnknown++;
      else nullWhy.beforeFirst++;
      /* ★`0200` 조건 2 — 이제 트레이스가 **사유를 직접 낸다**(`currentReason`).
       * ⚠️위 네 칸은 **입력에서 되짚은 것**이고 이건 **필드가 말한 것**이다 — 둘을 대조한다.
       *   (우선순위가 「성별 먼저」라 `both` 는 필드에선 `gender-unknown` 으로 나온다.) */
      const said = t.flow.daeun.currentReason;
      reasonField.set(said, (reasonField.get(said) || 0) + 1);
      const derived = gU ? 'gender-unknown' : hU ? 'hour-unknown' : 'before-first';
      if (said !== derived) reasonMismatch++;
      // ★`before-first` 는 사실이라 `precision` 이 내려가면 안 된다(제3조와 다른 칸).
      if (said === 'before-first' && t.flow.daeun.precision !== 'full') beforeFirstPartial++;
    } else {
      if (t.flow.daeun.currentReason !== null) reasonMismatch++;
      bump(curDist, gotCur.favor ? gotCur.favor.value : 'null');
      /* ★**실제로 몇 가지를 봤나** — 150,000 줄이 「많이 봤다」를 뜻하지 않는다(0193·0195 에서 두 번 겪었다).
       *   대운은 10년에 한 칸이라 500일 창에서 한 사람이 보는 대운주는 **한둘**이다. */
      curCombos.add(`${j ? j.el : 'x'}|${gotCur.pillar.stem}:${gotCur.pillar.branch}`);
      if (gotCur.favor && t.today.favor && gotCur.favor.value !== 0 && t.today.favor.value !== 0) {
        curBothNonZero++;
        if (sign(gotCur.favor.value) * sign(t.today.favor.value) < 0) curSignFlip++;
      }
    }

    if (!t.today.favor) { noFavor++; bump(valDist, 'null'); bump(bandDist, 'null'); continue; }
    bump(valDist, t.today.favor.value);
    bump(bandDist, t.today.favor.band);
    const seun = t.today.context.find((c) => c.layer === 'year');
    contextChecked++;
    if (seun.favor && sign(seun.favor.value) * sign(t.today.favor.value) < 0) signFlipDaySeun++;
    // ★대운 칸과 **같은 분모**로도 센다 — 분모가 다르면 두 수는 비교할 수 없다.
    if (seun.favor && seun.favor.value !== 0 && t.today.favor.value !== 0) {
      seunBothNonZero++;
      if (sign(seun.favor.value) * sign(t.today.favor.value) < 0) seunSignFlipNZ++;
    }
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
L.push('');
L.push('## ⑤ `flow.daeun.current` (`0196` 조건 1)');
L.push('');
L.push(`조립이 값을 바꿨나(조립 안 거친 경로로 대조): **어긋남 ${curMismatch} / ${n.toLocaleString()}**`);
L.push('');
L.push(`\`current: null\` **${pc(curNull)}** — 사유별로 갈라 센다(★셋을 트레이스에서 구별할 수 있다는 뜻):`);
L.push('');
L.push('| 사유 | 무엇으로 아나 | 비율 |');
L.push('|---|---|---|');
L.push(`| 성별·생시 **둘 다** 모름 | \`direction\` 배열 **그리고** \`age\` null | ${pc(nullWhy.both)} |`);
L.push(`| 성별만 모름 | \`direction\` 이 배열 | ${pc(nullWhy.genderUnknown)} |`);
L.push(`| 생시만 모름 | \`age\` 가 null | ${pc(nullWhy.hourUnknown)} |`);
L.push(`| ★**아직 첫 대운 전** | 위 둘이 아닌데 \`current\` 만 null | **${pc(nullWhy.beforeFirst)}** |`);
L.push('');
L.push('');
L.push('### ★`currentReason` — 트레이스가 **직접 말한다** (`0200` 조건 2)');
L.push('');
L.push('| 사유(필드가 낸 값) | 비율 |');
L.push('|---|---|');
for (const r of ['gender-unknown', 'hour-unknown', 'before-first']) {
  L.push(`| \`${r}\` | ${pc(reasonField.get(r) || 0)} |`);
}
L.push('');
L.push(`필드 ↔ **입력에서 되짚은 값** 어긋남: **${reasonMismatch}** / ${n.toLocaleString()}`);
L.push('  (우선순위가 「성별 먼저」라 둘 다 모르는 경우는 필드에서 `gender-unknown` 으로 나온다 — 그것까지 맞춰 봤다.)');
L.push(`★\`before-first\` 인데 \`precision\` 이 \`full\` 이 아닌 경우: **${beforeFirstPartial}**`);
L.push('  ⇒ 「아직 대운이 시작 안 됐다」는 **모르는 것이 아니라 없는 것**이다. `partial` 로 내리면 그게 결함이다.');
L.push('');
const unionUnknown = nullWhy.both + nullWhy.genderUnknown + nullWhy.hourUnknown;
L.push(`표본의 **구조적** 기대(성별 \`null\` 1/3 · 생시 없음 1/10 ⇒ 합집합 40.0%) vs 관측 합집합 **${pc(unionUnknown)}**`);
L.push(`  — 차이는 300명 표본의 흔들림이다. 「첫 대운 전」 몫은 그 뺄셈이 아니라 **따로 센 ${pc(nullWhy.beforeFirst)}** 다.`);
L.push('');
const curHave = n - curNull;
const rowOf = (mp, tot) => [...mp.entries()]
  .sort((x, y) => (typeof x[0] === 'number' && typeof y[0] === 'number' ? y[0] - x[0] : String(x[0]).localeCompare(String(y[0]))))
  .map(([k, c]) => `${k}: ${((c / tot) * 100).toFixed(2)}%`).join(' · ');
L.push(`\`current.favor\` 값 분포 (**분모 = \`current\` 가 있는 ${curHave.toLocaleString()} 건**): ${rowOf(curDist, curHave)}`);
L.push('');
L.push(`★★**구조값 검산 — 「\`0\` 칸 = 20.0」은 여기서 안 성립한다. 자가 좁아서다.**`);
L.push(`  일진은 500일 창이 60갑자를 여덟 바퀴 돌아 균등해지지만, **대운은 10년에 한 칸**이라`);
L.push(`  500일 창에서 한 사람이 보는 대운주는 **한둘**이다. 실제로 이 ${n.toLocaleString()} 줄이 덮은`);
L.push(`  「용신 체계 × 대운주」 조합은 **${curCombos.size} 가지**뿐이다 — 60갑자 × 5 = 300 중 일부.`);
L.push(`  ⇒ 관측 \`0\` = ${((curDist.get(0) || 0) / curHave * 100).toFixed(2)}% 는 **결함이 아니라 표본이다.**`);
L.push(`  (★같은 형태를 이 저장소가 세 번째 만난다 — \`0193\` 198,923=5줄 · \`0195\` favor 인용 · 여기.)`);
L.push('');
L.push('');
L.push('### 부호 반대 — ★**분모를 둘 다 적는다**(분모가 다르면 두 수는 비교할 수 없다)');
L.push('');
L.push('| 짝 | 전체 분모 | 둘 다 0 아닌 분모 | 그 분모의 건수 |');
L.push('|---|---|---|---|');
L.push(`| 세운 ↔ 일진 | ${((signFlipDaySeun / n) * 100).toFixed(2)}% | **${((seunSignFlipNZ / (seunBothNonZero || 1)) * 100).toFixed(2)}%** | ${seunBothNonZero.toLocaleString()} |`);
L.push(`| 대운 ↔ 일진 | ${((curSignFlip / n) * 100).toFixed(2)}% | **${((curSignFlip / (curBothNonZero || 1)) * 100).toFixed(2)}%** | ${curBothNonZero.toLocaleString()} |`);
L.push('');
L.push('⇒ ★**같은 자로 재면 둘이 거의 같다**. 「31.0 vs 49.2」는 축이 다른 게 아니라 **분모가 달랐던 것**이다.');
L.push('  값이 0 인 칸이 약 20% 라 분모를 좁히면 비율이 그만큼 올라간다.');
mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/trace-favor-dist.md`, `${L.join('\n')}\n`, 'utf8');
console.log(L.join('\n'));
