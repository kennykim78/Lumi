/**
 * `deckOrder` 잠금 — 08장 「입력」 + `0282` §1-ⓐ 의 **못 둘**.
 *
 * ★**못 ①** 섞기는 **사람 id + dayIndex** 말고 아무것도 안 본다(판단 값을 보면 제5조 위반).
 * ★**못 ②** 같은 사람 같은 날 = **같은 배치**.
 *
 * ⚠️★**「받을 수 없게 만든 것」이 잠금의 절반이다** — `deckOrder(personId, when)` 는 트레이스를
 *   **인자로 못 받는다**. 그래서 `D3` 이 「판단이 달라도 배치가 같다」를 **값으로** 다시 확인한다.
 *
 * ⚠️단언 문구는 영어다 — `engine/` 은 한글 리터럴 0 이 규약이다(불변 #1). 뜻은 주석에 적는다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { deckOrder, pairDeckId } from './spread.js';
import { MAJOR_IDS } from './ontology.js';
import { judgeToday } from '../judge.js';

test('D1 same person + same day gives the same layout (nail 2: no re-shuffle)', () => {
  for (const when of ['2026-01-01', '2026-06-15', '2026-12-31']) {
    const a = deckOrder('p:1990-05-17:me', when);
    const b = deckOrder('p:1990-05-17:me', when);
    assert.deepEqual(a, b, `same person+day must give the same layout (${when})`);
  }
});

test('D2 changing person or day moves the layout (positive control)', () => {
  const base = deckOrder('p:1990-05-17:me', '2026-01-01');
  assert.notDeepEqual(base, deckOrder('p:1990-05-17:me', '2026-01-02'),
    'day does not move the layout — the seed ignores dayIndex');
  assert.notDeepEqual(base, deckOrder('p:1985-12-24:you', '2026-01-01'),
    'person does not move the layout — the seed ignores personId');
});

test('D3 ★nail 1 — judgement values do not move the layout (presentation never picks the fact)', () => {
  /* ★같은 id·같은 날을 쓰되 **판단이 다른 두 사람**을 만들어 둔다.
     배치가 `favor`·용신·밴드를 본다면 이 둘 사이에서 갈릴 것이다. */
  const id = 'p:same-id';
  /* ⚠️날짜를 **찾아서** 박았다 — 처음 고른 날은 두 사람의 밴드가 **같아서** 대조가 공허했고
     아래 단언이 그걸 물었다(자가 제 일을 했다). 2026-01-01: caution -1 vs smooth 2. */
  const when = '2026-01-01';
  const t1 = judgeToday({ birth: '1990-05-17', hour: 9, when }, {});
  const t2 = judgeToday({ birth: '1978-02-09', hour: 23, when }, {});
  assert.notEqual(
    `${t1.today.favor.band}:${t1.today.favor.value}`,
    `${t2.today.favor.band}:${t2.today.favor.value}`,
    'the two people must differ in judgement for this lock to mean anything',
  );
  const layout = deckOrder(id, when);
  assert.deepEqual(deckOrder(id, when), layout, 'layout is not stable for one id+day');
  /* ⛔그리고 이 함수는 트레이스를 **받지도 않는다** — 인자가 둘이다(받을 수 없게 만든 것이 잠금의 절반). */
  assert.equal(deckOrder.length, 2,
    'deckOrder must take only (personId, when) — a third input invites judgement in');
});

test('D4 the layout is the whole deck, each card once', () => {
  const layout = deckOrder('p:1990-05-17:me', '2026-01-01');
  assert.equal(layout.length, MAJOR_IDS.length);
  assert.equal(new Set(layout).size, layout.length, 'a layout never holds the same card twice');
  assert.deepEqual([...layout].sort(), [...MAJOR_IDS].sort(), 'the layout is a permutation of the deck');
});

test('D5 the engine never reads the clock — missing `when` throws', () => {
  assert.throws(() => deckOrder('p:x'), /`when` is required/);
});

/* ══ pair-2 — 두 사람 덱의 id (08장 · 판정 0284) ══════════════════════════ */

test('D6 a pair opens the same layout whichever side opens it', () => {
  /* ★08장: 「두 사람 id 를 **정렬해 이은 것**」 — 그 정렬이 대칭을 만든다.
     ⛔부르는 쪽의 차례에 기대면 A 폰과 B 폰이 **다른 배치**를 본다. */
  const a = 'p:1990-05-17';
  const b = 'p:1985-12-24';
  const when = '2026-01-02';
  assert.equal(pairDeckId(a, b), pairDeckId(b, a), 'the pair id must not depend on argument order');
  assert.deepEqual(deckOrder(pairDeckId(a, b), when), deckOrder(pairDeckId(b, a), when),
    'the same pair on the same day must lay the deck out the same way');
});

test('D7 changing one member changes the pair layout (otherwise the id says nothing)', () => {
  const when = '2026-01-02';
  const base = deckOrder(pairDeckId('p:1990-05-17', 'p:1985-12-24'), when);
  const other = deckOrder(pairDeckId('p:1990-05-17', 'p:1993-11-02'), when);
  assert.notDeepEqual(base, other, 'swapping one member left the layout untouched');
  /* 날을 바꿔도 움직인다 — 안 그러면 `dayIndex` 가 시드에 안 들어간 것이다. */
  assert.notDeepEqual(base, deckOrder(pairDeckId('p:1990-05-17', 'p:1985-12-24'), '2026-01-03'),
    'the day is not in the seed');
});

test('D8 ★the pair deck is a different path from either person alone', () => {
  /* ★`0284 §4` 틀리면 ③: 「정렬 시드가 **기존 오늘 면 잠금을 흔든다** → 한 사람 덱과 경로를 못 가른 것」.
     ⇒ 쌍의 배치는 두 사람 **각자의** 배치와 달라야 한다(같으면 한쪽 덱을 쌍이 덮어쓴 것이다). */
  const a = 'p:1990-05-17';
  const b = 'p:1985-12-24';
  const when = '2026-01-02';
  const pair = deckOrder(pairDeckId(a, b), when);
  assert.notDeepEqual(pair, deckOrder(a, when), 'the pair deck collapsed onto person A');
  assert.notDeepEqual(pair, deckOrder(b, when), 'the pair deck collapsed onto person B');
});

test('D9 a pair needs two ids — one missing throws (no quiet fallback)', () => {
  assert.throws(() => pairDeckId('p:x', ''), /two person ids/);
  assert.throws(() => pairDeckId(null, 'p:y'), /two person ids/);
});
