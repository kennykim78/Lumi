#!/usr/bin/env node
/**
 * **골든 트레이스 셋 제안** — 09장 슬롯과 그 조건을 **전부 한 번씩** 채우는 최소 트레이스 셋.
 * (지시 `0198` 조건 4 · ⛔픽스처 파일은 안 만든다 · 제안 표만)
 *
 * ── ★무엇을 덮으려 하나(관측 대상을 먼저 적는다) ────────────────────────
 *   슬롯 43 자체가 아니라 **슬롯이 갈라지는 조건**이다. 슬롯은 필드를 가리킬 뿐이고,
 *   골든이 잡아야 하는 것은 **필드가 취하는 값의 갈래**다(밴드 5 · 방향 부호 · partial · null 사유 …).
 *   ⇒ 아래 `AXES` 가 그 목록이고, **덮이지 않은 축은 이유와 함께 출력한다**(그게 발견이다).
 *
 * ── 방법 ────────────────────────────────────────────────────────────────
 *   후보 입력(생일 × 생시 × 성별 × 날짜)을 표본으로 뽑고 **탐욕 집합 덮기**.
 *   ⚠️탐욕은 **최소를 보장하지 않는다** — 「이보다 작을 수 있다」를 출력에 적는다.
 *
 * 사용: `node tools/measure/0198-golden-set.mjs [--cands=4000]`
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { judgeToday } from '../../engine/judge.js';

const arg = (k, d) => { const m = process.argv.find((a) => a.startsWith(`--${k}=`)); return m ? m.slice(k.length + 3) : d; };
const CANDS = Number(arg('cands', '4000'));
const OUT = arg('out', '_workspace/0198');

let seed = 20260907;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const fx = JSON.parse(readFileSync('tests/fixtures/external/kasi-ilju-1940-2030.json', 'utf8'));
const HOURS = [undefined, 0, 3, 6, 9, 12, 15, 18, 21, 23];
const GENDERS = ['M', 'F', null];
const DATES = ['2026-09-07', '2026-01-15', '2026-04-02', '2026-06-21', '2026-11-30'];

/**
 * 덮어야 할 축 — ★**한 사람 트레이스로 덮을 수 있는 것만** 여기 넣는다.
 * 쌍·방이 필요한 것은 아래 `PAIR_AXES` 에 따로 적는다(한 사람으론 원리적으로 못 덮는다).
 */
const AXES = {
  'today.favor.band': (t) => (t.today.favor ? `band:${t.today.favor.band}` : 'band:null'),
  'today.favor.sign': (t) => (t.today.favor ? `sign:${Math.sign(t.today.favor.value)}` : 'sign:null'),
  'strength.band': (t) => `str:${t.judgment.strength.band}`,
  'yongshin.method': (t) => `ys:${t.judgment.yongshin ? t.judgment.yongshin.method : 'null'}`,
  'calendar.precision.month': (t) => `pm:${t.calendar.precision.month}`,
  'calendar.precision.day': (t) => `pd:${t.calendar.precision.day}`,
  'confidence.birthTime': (t) => `bt:${t.input.confidence.birthTime}`,
  'confidence.gender': (t) => `cg:${t.input.confidence.gender}`,
  'daeun.current': (t) => {
    const d = t.flow.daeun;
    if (d.current) return 'cur:present';
    if (Array.isArray(d.direction)) return 'cur:gender-unknown';
    if (d.age === null) return 'cur:hour-unknown';
    return 'cur:before-first';
  },
  'daeun.direction': (t) => `dir:${Array.isArray(t.flow.daeun.direction) ? 'both' : t.flow.daeun.direction}`,
  'context.daeun.sign': (t) => {
    const c = t.today.context.find((x) => x.layer === 'daeun');
    return `ctx:${c.favor ? Math.sign(c.favor.value) : 'null'}`;
  },
  'hourPillar': (t) => `hp:${'hour' in t.calendar.pillars}`,
};

/** ★한 사람 트레이스로는 **원리적으로 못 덮는** 축 — 이유와 함께 적는다. */
const PAIR_AXES = [
  ['relation.directional 밴드 5 × 두 방향', '쌍 트레이스(`judgePair`) 필요 · 두 방향이 독립이라 5×5 조합', '쌍'],
  ['relation.natal 개수 0~8 양방향', '같음', '쌍'],
  ['pairScore.why.weakerSide.side a/b', '두 방향이 갈려야 side 가 정해진다', '쌍'],
  ['{boardPair} · {boardRole} · {boardWatch}', '09장 §4 순위 = **3인 이상 방**이라야 쌍이 둘 이상', '방 n≥3'],
  ['{p1}…{p5}', '방 구성원 이름 슬롯', '방 n≥5'],
  ['{position} · {cardName}', '★`tarot` 층이 **트레이스에 아직 없다**(08장 뒤) — 지금은 어떤 입력으로도 못 덮는다', '⛔불가(08장 전)'],
  ['{precisionNote} calendar=partial', '음력 + 윤달 `null` 입력이 필요한데 **`judgeToday` 가 음력 변환을 안 한다**(03장 §2 는 그 밖) — 지금은 `input.calendar` 를 직접 넣어야 한다', '⚠️입력 조작 필요'],
];

/* ── 후보 생성 ─────────────────────────────────────────────────────── */
const cands = [];
const seen = new Set();
for (let i = 0; i < CANDS; i++) {
  const c = {
    birth: fx.days[Math.floor(rnd() * fx.days.length)].date,
    hour: HOURS[Math.floor(rnd() * HOURS.length)],
    gender: GENDERS[Math.floor(rnd() * GENDERS.length)],
    when: DATES[Math.floor(rnd() * DATES.length)],
  };
  const k = `${c.birth}|${c.hour}|${c.gender}|${c.when}`;
  if (seen.has(k)) continue;
  seen.add(k);
  const t = judgeToday(c);
  c.cover = new Set(Object.values(AXES).map((f) => f(t)));
  cands.push(c);
}
/* ★「첫 대운 전」은 어린 명식이라야 나온다 — 표본에 없으면 **일부러** 넣는다(없는 축은 못 덮는다). */
for (const extra of [{ birth: '2024-07-07', hour: 7, gender: 'M', when: '2026-09-07' },
  { birth: '1940-01-06', hour: undefined, gender: 'F', when: '2026-09-07' }]) {
  const t = judgeToday(extra);
  extra.cover = new Set(Object.values(AXES).map((f) => f(t)));
  extra.forced = true;
  cands.push(extra);
}

const universe = new Set();
for (const c of cands) for (const v of c.cover) universe.add(v);

/* ── 탐욕 집합 덮기 ────────────────────────────────────────────────── */
const need = new Set(universe);
const chosen = [];
while (need.size) {
  let best = null; let gain = 0;
  for (const c of cands) {
    const g = [...c.cover].filter((v) => need.has(v)).length;
    if (g > gain) { gain = g; best = c; }
  }
  if (!best) break;
  chosen.push({ ...best, gained: [...best.cover].filter((v) => need.has(v)) });
  for (const v of best.cover) need.delete(v);
}

const L = [];
L.push('# 골든 트레이스 셋 제안 (`0198` 조건 4 · ⛔픽스처 파일 0)');
L.push('');
L.push(`자 \`tools/measure/0198-golden-set.mjs\` · 후보 ${cands.length.toLocaleString()}(고정 시드) · 탐욕 집합 덮기.`);
L.push('');
L.push('## 덮으려는 것 — ★슬롯이 아니라 **슬롯이 갈라지는 조건**');
L.push('');
L.push(`축 ${Object.keys(AXES).length} 개 · 그 축이 실제로 취하는 값 **${universe.size} 가지**(표본에서 관측된 것).`);
L.push('');
L.push(`| 축 | 관측된 값 |`);
L.push('|---|---|');
for (const [name, f] of Object.entries(AXES)) {
  const vals = [...new Set(cands.map((c) => [...c.cover].find((v) => v.startsWith(`${f(judgeToday(cands[0])).split(':')[0]}:`))))];
  const pre = f(judgeToday(cands[0])).split(':')[0];
  const got = [...universe].filter((v) => v.startsWith(`${pre}:`)).map((v) => v.split(':').slice(1).join(':'));
  L.push(`| \`${name}\` | ${got.sort().join(' · ')} |`);
  void vals;
}
L.push('');
L.push(`## ★최소 셋 — **트레이스 ${chosen.length} 개**`);
L.push('');
L.push('| # | 생일 | 생시 | 성별 | 날짜 | 이 하나가 새로 덮는 것 |');
L.push('|---|---|---|---|---|---|');
chosen.forEach((c, i) => {
  L.push(`| ${i + 1} | ${c.birth} | ${c.hour ?? '모름'} | ${c.gender ?? '모름'} | ${c.when} | ${c.gained.join(' · ')}${c.forced ? ' ★일부러 넣은 명식' : ''} |`);
});
L.push('');
L.push('⚠️★**탐욕은 최소를 보장하지 않는다** — 이보다 작은 셋이 있을 수 있다. 「이 자가 찾은 것」이다.');
L.push(`⚠️★**표본에 없는 값은 못 덮는다** — 「첫 대운 전」·「밴드 미정」은 어린 명식·절입일 명식이라야 나와서`);
L.push('   **일부러 두 개를 후보에 넣었다**(`2024-07-07` · `1940-01-06`). 안 넣었으면 그 축이 조용히 빠진다.');
L.push('');
L.push('## ⛔한 사람 트레이스로는 못 덮는 축');
L.push('');
L.push('| 축 | 왜 | 무엇이 필요한가 |');
L.push('|---|---|---|');
for (const [a, why, need2] of PAIR_AXES) L.push(`| ${a} | ${why} | ${need2} |`);
L.push('');
L.push('⇒ ★**골든 셋은 세 벌이다**: 사람 하나(위) · **쌍 몇** · **방 하나(n≥5)**.');
L.push('   그리고 ⛔`tarot` 축은 **08장이 서기 전까지 어떤 입력으로도 못 덮는다** — 그 사실을 골든이 들어야 한다');
L.push('   (안 들면 다음 사람이 「타로 슬롯도 초록」으로 읽는다).');

mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/golden-set.md`, `${L.join('\n')}\n`, 'utf8');
console.log(L.join('\n'));
