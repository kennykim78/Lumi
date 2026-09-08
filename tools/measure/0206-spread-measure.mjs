/**
 * 0206 조건 2 — T1·T2·T3 자.
 *
 * 세는 것
 *   ① **미판정 0** — 무순서 쌍 231 × 자리 순서 2 = **462 번** `drawSpread('pair-2')` 를 실제로 불러
 *      `element`·`direction`·`polarity` 세 칸이 다 찼는지(빈칸 개수).
 *   ② **원소 신호 분포**(무순서 231 쌍) — 08장 §8 배정에서 나오는 **구조값**이라
 *      `reinforce 51 · support 60 · tension 60 · neutral 60` 이 아니면 표를 옮겨 적다 틀린 것이다.
 *   ③ **특수 쌍** 걸린 수(231 중).
 *   ④ **정역 비율** — 22 카드 × 3 자리 × 366 일 × 사람 10 = 241,560 표본(구조값 50 근처).
 *   ⑤ **결정론** — 같은 입력 2회 `JSON.stringify` 바이트 동일.
 *
 * ★안 보는 것: 이 자는 **뜻이 옳은지**를 안 본다(문장 0 · 키만) · **정역 규칙이 옳은 규칙인지**도
 *   안 본다(08장 §3 이 규약) — 「적힌 대로 도는가」만 잰다.
 * ★안 고정한 것: 없다 — `when`·`personId`·카드가 전부 인자다(시계·난수 0).
 *
 * 실행: node tools/measure/0206-spread-measure.mjs
 */
import { MAJOR_IDS } from '../../engine/tarot2/ontology.js';
import { drawSpread, TODAY_POSITIONS, SPECIAL_PAIRS, isReversed } from '../../engine/tarot2/spread.js';

const fail = [];
const say = (k, v) => console.log(`${k.padEnd(30)} ${v}`);
const WHEN = '2026-09-08';

/* ① · ② · ③ — 231 쌍 × 순서 2 -------------------------------------------- */
let draws = 0;
let blanks = 0;
const elementTally = {};
let special = 0;
const specialSeen = new Set();
const orderFlips = { element: 0, direction: 0, polarity: 0, special: 0 };

for (let i = 0; i < MAJOR_IDS.length; i++) {
  for (let j = i + 1; j < MAJOR_IDS.length; j++) {
    const a = MAJOR_IDS[i];
    const b = MAJOR_IDS[j];
    const fwd = drawSpread({ spread: 'pair-2', picks: [a, b], when: WHEN, personId: 'p1' });
    const rev = drawSpread({ spread: 'pair-2', picks: [b, a], when: WHEN, personId: 'p1' });
    draws += 2;
    for (const t of [fwd, rev]) {
      const c = t.combos[0];
      if (t.combos.length !== 1) fail.push(`pair-2 combos ${t.combos.length} !== 1 (${a},${b})`);
      for (const ax of ['element', 'direction', 'polarity']) if (!c[ax]) blanks++;
    }
    // 무순서 쌍 하나로 센다(정방향 기준).
    const c = fwd.combos[0];
    elementTally[c.element] = (elementTally[c.element] || 0) + 1;
    if (c.special) {
      special++;
      specialSeen.add(c.special);
    }
    // ★자리 순서를 뒤집으면 무엇이 바뀌는가 — 「수의 방향」만 바뀌어야 한다(원소·극성·특수는 무순서).
    const r = rev.combos[0];
    if (c.element !== r.element) orderFlips.element++;
    if (c.direction !== r.direction) orderFlips.direction++;
    if (c.polarity !== r.polarity) orderFlips.polarity++;
    if ((c.special || null) !== (r.special || null)) orderFlips.special++;
  }
}

say('drawSpread 호출', draws);
say('미판정(빈칸)', blanks);
say('원소 신호', JSON.stringify(elementTally));
say('특수 쌍 걸림', `${special} / 231 (유일 ${specialSeen.size} / 표 ${SPECIAL_PAIRS.length})`);
say('순서 뒤집기 영향', JSON.stringify(orderFlips));

if (draws !== 462) fail.push(`draws ${draws} !== 462`);
if (blanks !== 0) fail.push(`blanks ${blanks} !== 0`);
const want = { reinforce: 51, support: 60, tension: 60, neutral: 60 };
for (const [k, v] of Object.entries(want)) {
  if (elementTally[k] !== v) fail.push(`element ${k} ${elementTally[k]} !== ${v} (structural)`);
}
if (special !== 12) fail.push(`special ${special} !== 12`);
if (specialSeen.size !== SPECIAL_PAIRS.length) fail.push(`special keys seen ${specialSeen.size} !== ${SPECIAL_PAIRS.length}`);
if (orderFlips.element || orderFlips.polarity || orderFlips.special) fail.push('order flipped an unordered axis');

/* ④ 정역 비율 ------------------------------------------------------------- */
const dayOf = (n) => {
  const d = new Date(Date.UTC(2024, 0, 1) + n * 86400000);
  return d.toISOString().slice(0, 10);
};
let rev = 0;
let n = 0;
for (let d = 0; d < 366; d++) {
  const when = dayOf(d);
  for (let p = 0; p < 10; p++) {
    const personId = `person-${p}`;
    for (const id of MAJOR_IDS) {
      for (const pos of TODAY_POSITIONS) {
        // 자리 하나만 보려고 스프레드를 통째로 굴리면 비복원 제약에 걸리므로 규칙을 직접 잰다.
        n++;
        if (reversedVia(id, pos, when, personId)) rev++;
      }
    }
  }
}
say('정역 표본', n);
say('역방향 비율', `${((rev / n) * 100).toFixed(3)} %`);
if (Math.abs((rev / n) * 100 - 50) > 0.5) fail.push('reversed ratio outside 50 +- 0.5');

/* ⑤ 결정론 --------------------------------------------------------------- */
const one = JSON.stringify(drawSpread({ spread: 'today-3', picks: ['fool', 'tower', 'sun'], when: WHEN, personId: 'p9' }));
const two = JSON.stringify(drawSpread({ spread: 'today-3', picks: ['fool', 'tower', 'sun'], when: WHEN, personId: 'p9' }));
say('결정론 2회', one === two ? `동일 (${one.length} B)` : 'DIFFERENT');
if (one !== two) fail.push('drawSpread is not deterministic');

/* 비복원 · 알 수 없는 카드 ------------------------------------------------- */
const throws = (fn) => {
  try {
    fn();
    return false;
  } catch {
    return true;
  }
};
const dup = throws(() => drawSpread({ spread: 'today-3', picks: ['fool', 'fool', 'sun'], when: WHEN, personId: 'p' }));
const unknown = throws(() => drawSpread({ spread: 'pair-2', picks: ['fool', 'nope'], when: WHEN, personId: 'p' }));
const short = throws(() => drawSpread({ spread: 'today-3', picks: ['fool', 'sun'], when: WHEN, personId: 'p' }));
say('입력 오류 거부', `dup ${dup} · unknown ${unknown} · length ${short}`);
if (!dup || !unknown || !short) fail.push('drawSpread accepted a bad input');

console.log('');
console.log(fail.length === 0 ? 'PASS' : `FAIL ${fail.length}\n  - ${fail.join('\n  - ')}`);
process.exit(fail.length === 0 ? 0 : 1);

/* 정역 규칙은 spread.js 가 export 한다 — 자가 규칙을 **다시 구현하지 않는다**. */
function reversedVia(id, pos, when, personId) {
  return isReversed(id, pos, when, personId);
}
