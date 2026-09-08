/**
 * 0206 조건 3 — T6 합류 자.
 *
 * 세는 것 (300 명 × 500 일 = **150,000**)
 *   ① `final.agree` 분포(`align`·`cross`·`open`) — 08장 §7 부호 규칙.
 *   ② `positions[].weight` 의 `strong` / `plain` 비(450,000 자리).
 *   ③ **`today` 바이트 동일** — 같은 사람·같은 날을 타로 **있이/없이** 두 번 불러
 *      `JSON.stringify(trace.today)` 가 다른 건수(0 이라야 한다).
 *   ④ **첫 선택 고정** — `previous` 를 준 채 다른 `picks` 로 다시 부르면 트레이스가 그대로인가.
 *   ⑤ 부호 재료 분포(사주 밴드 0 비율 · 원소 신호 0 비율) — ①이 왜 그 모양인지 되짚을 칸.
 *
 * 결정론 picks(자가 정한 규칙 · **적어 둔다 · 여기가 결과를 정한다**):
 *   `k = dayIndex(when) + personIndex` ·
 *   `motion·next` = **무순서 쌍 231 개를 번호순으로 늘어놓고 `k mod 231` 번째** ·
 *   `now` = `(k*7) mod 22` 에서 시작해 앞 둘과 겹치지 않는 첫 카드.
 *
 *   ⚠️★첫 판은 `[k, k+7, k+13] mod 22` 였다 — 그러면 `motion↔next` 의 번호 차가 **늘 6** 이라
 *   원소 신호가 `reinforce 68 %` 로 쏠렸고(구조값 22 %) `agree` 분포가 그 편향을 그대로 옮겼다.
 *   **자가 만든 편향을 엔진의 성질로 읽을 뻔했다** — 231 쌍을 고르게 훑는 규칙으로 바꿨다.
 *
 * ★안 보는 것: 이 자는 **`agree` 가 좋은 규칙인지**를 안 본다 — 분포가 구조값과 맞는지만 본다.
 *   그리고 **`0195` 바이트 동일**은 여기서 못 잰다(옛 엔진이 필요하다) —
 *   그건 `0206-trace-dump.mjs` + `git worktree` 가 따로 잰다.
 *
 * 실행: node tools/measure/0206-trace-tarot.mjs [--people=300] [--days=500]
 */
import { judgeToday } from '../../engine/judge.js';
import { dayIndex } from '../../engine/element.js';
import { MAJOR_IDS } from '../../engine/tarot2/ontology.js';

const arg = (k, d) => Number((process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d);
const PEOPLE = arg('people', 300);
const DAYS = arg('days', 500);

const iso = (n) => new Date(Date.UTC(1970, 0, 1) + n * 86400000).toISOString().slice(0, 10);
/** 사람 300 — 1960-01-01 부터 고정 간격(시드 없음 · 순수 산술). */
const person = (i) => ({ birth: iso(-3653 + i * 37), hour: i % 3 === 0 ? (i % 24) : undefined, personId: `p${i}` });
/** 날짜 500 — 2026-01-01 부터. */
const day = (d) => iso(20454 + d);

/** 무순서 쌍 231 — 번호순(0,1) (0,2) … (20,21). */
const PAIRS = [];
for (let i = 0; i < 22; i++) for (let j = i + 1; j < 22; j++) PAIRS.push([i, j]);

const picksFor = (when, i) => {
  const k = dayIndex(when) + i;
  const [m, x] = PAIRS[(((k % PAIRS.length) + PAIRS.length) % PAIRS.length)];
  let now = (((k * 7) % 22) + 22) % 22;
  while (now === m || now === x) now = (now + 1) % 22;
  return [MAJOR_IDS[now], MAJOR_IDS[m], MAJOR_IDS[x]];
};

const agree = { align: 0, cross: 0, open: 0 };
const weight = { strong: 0, plain: 0 };
const bandTally = {};
const signalTally = {};
let todayDiff = 0;
let n = 0;

for (let i = 0; i < PEOPLE; i++) {
  const p = person(i);
  for (let d = 0; d < DAYS; d++) {
    const when = day(d);
    const input = { birth: p.birth, hour: p.hour, when };
    const withT = judgeToday(input, { tarot: { spread: 'today-3', picks: picksFor(when, i), personId: p.personId } });
    const plain = judgeToday(input);
    if (JSON.stringify(withT.today) !== JSON.stringify(plain.today)) todayDiff++;
    agree[withT.final.agree]++;
    for (const pos of withT.tarot.positions) weight[pos.weight]++;
    const b = String(withT.final.sajuBand);
    bandTally[b] = (bandTally[b] || 0) + 1;
    const s = String(withT.final.tarotSignal);
    signalTally[s] = (signalTally[s] || 0) + 1;
    n++;
  }
}

const pct = (x, tot) => `${((x / tot) * 100).toFixed(2)} %`;
const say = (k, v) => console.log(`${k.padEnd(26)} ${v}`);

say('표본', `${n.toLocaleString()} (사람 ${PEOPLE} × 날 ${DAYS})`);
say('agree align', `${agree.align.toLocaleString()}  ${pct(agree.align, n)}`);
say('agree cross', `${agree.cross.toLocaleString()}  ${pct(agree.cross, n)}`);
say('agree open', `${agree.open.toLocaleString()}  ${pct(agree.open, n)}`);
const w = weight.strong + weight.plain;
say('weight strong', `${weight.strong.toLocaleString()}  ${pct(weight.strong, w)}`);
say('weight plain', `${weight.plain.toLocaleString()}  ${pct(weight.plain, w)}`);
say('today 바이트 다름', todayDiff);
say('사주 밴드', Object.entries(bandTally).map(([k, v]) => `${k} ${pct(v, n)}`).join(' · '));
say('원소 신호', Object.entries(signalTally).map(([k, v]) => `${k} ${pct(v, n)}`).join(' · '));

/* ④ 첫 선택 고정 -------------------------------------------------------- */
const base = { birth: '1990-05-05', hour: 9, when: '2026-03-03' };
const first = judgeToday(base, { tarot: { spread: 'today-3', picks: ['fool', 'tower', 'sun'], personId: 'lock' } });
const second = judgeToday(base, {
  tarot: { spread: 'today-3', picks: ['moon', 'death', 'world'], personId: 'lock', previous: first.tarot },
});
const locked = JSON.stringify(first.tarot) === JSON.stringify(second.tarot)
  && JSON.stringify(first.final) === JSON.stringify(second.final);
say('첫 선택 고정', `${locked ? 'locked' : 'BROKEN'} · picked.locked ${first.tarot.picked.locked}`);

/* 선택 없음 ------------------------------------------------------------- */
const none = judgeToday(base, { tarot: null });
say('선택 없음', `tarot ${none.tarot} · agree ${none.final.agree}`);
const legacy = judgeToday(base);
say('인자 하나 호출', `키 ${Object.keys(legacy).join(',')}`);

const fail = [];
if (todayDiff !== 0) fail.push(`today diff ${todayDiff} !== 0`);
if (!locked) fail.push('first pick is not locked');
if (none.tarot !== null || none.final.agree !== 'open') fail.push('empty selection must give tarot null / agree open');
if ('tarot' in legacy || 'final' in legacy) fail.push('one-arg call must keep the legacy six layers');
console.log('');
console.log(fail.length === 0 ? 'PASS' : `FAIL ${fail.length}\n  - ${fail.join('\n  - ')}`);
process.exit(fail.length === 0 ? 0 : 1);
