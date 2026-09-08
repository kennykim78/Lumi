/**
 * 08장 §2~§5 — T1(자리) · T2(정역) · T3(조합) · T4·T5(면 축) 잠금.
 *
 * ★**값으로 잠근다.** 조합 규칙은 원소 배정에서 **다른 방향으로** 다시 계산해 대조하고(구현을
 *   베끼면 「같은 코드로 같은 답」이라 0 을 잠근다), 정역은 **실제 불린 값**을 박는다 —
 *   시드 문자열을 한 글자만 바꿔도 빨개져야 한다.
 *
 * ★안 보는 것: 「이 해석이 맞는가」(08장 §0 미지 · 1차 출처 없음) · 골든던 배정의 옳음.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAJOR_IDS, cardOf } from './ontology.js';
import {
  drawSpread, SPREADS, TODAY_POSITIONS, PAIR_POSITIONS, SPECIAL_PAIRS, elementSignal,
  directionOf, polarityPairOf, specialOf, isReversed, themeFor, finalComboOf, ELEMENT_SIGN, METHOD,
} from './spread.js';

const WHEN = '2026-09-08';

test('T1-1 — spreads and their positions are fixed by the face, not the user', () => {
  assert.deepEqual(Object.keys(SPREADS).sort(), ['pair-2', 'today-3']);
  assert.deepEqual([...TODAY_POSITIONS], ['now', 'motion', 'next']);
  assert.deepEqual([...PAIR_POSITIONS], ['aToB', 'bToA']);
  // the id -> positions wiring itself (read by value, not by a literal key index)
  assert.deepEqual(Object.values(SPREADS).map((a) => [...a]), [[...TODAY_POSITIONS], [...PAIR_POSITIONS]]);
});

test('T1-2 — no replacement, exact length, known cards only', () => {
  const bad = (picks, spread = 'today-3') => assert.throws(
    () => drawSpread({ spread, picks, when: WHEN, personId: 'p' }), TypeError,
  );
  bad(['fool', 'fool', 'sun']);          // same card twice
  bad(['fool', 'sun']);                  // too few for today-3
  bad(['fool', 'sun', 'moon', 'star']);  // too many
  bad(['fool', 'not_a_card']  , 'pair-2');
  assert.throws(() => drawSpread({ spread: 'nope', picks: [], when: WHEN, personId: 'p' }), TypeError);
  // the engine never reads the clock
  assert.throws(() => drawSpread({ spread: 'pair-2', picks: ['fool', 'sun'], personId: 'p' }), TypeError);
});

test('T2-1 — orientation is a fact, locked to concrete values', () => {
  // ⚠️these are the actual outputs; a change to the seed string must turn this red
  assert.equal(isReversed('fool', 'now', WHEN, 'p9'), false);
  assert.equal(isReversed('tower', 'motion', WHEN, 'p9'), false);
  assert.equal(isReversed('sun', 'next', WHEN, 'p9'), true);
  assert.equal(isReversed('moon', 'aToB', WHEN, 'p9'), false);
});

test('T2-2 — orientation depends on card, position, day and person (all four)', () => {
  /* ⚠️one probe per axis is not enough — the first draft picked four neighbours that all landed on
   *   the same value and the lock read as broken. Each axis is swept instead, and each must flip
   *   at least once; a seed that quietly drops an axis then turns this red. */
  const flips = { card: 0, position: 0, day: 0, person: 0 };
  for (const id of MAJOR_IDS) {
    const base = isReversed(id, 'now', WHEN, 'p9');
    if (isReversed('sun', 'now', WHEN, 'p9') !== isReversed(id, 'now', WHEN, 'p9')) flips.card++;
    for (const pos of TODAY_POSITIONS) if (isReversed(id, pos, WHEN, 'p9') !== base) flips.position++;
    for (const d of ['2026-09-09', '2026-09-10']) if (isReversed(id, 'now', d, 'p9') !== base) flips.day++;
    for (const p of ['p8', 'zz']) if (isReversed(id, 'now', WHEN, p) !== base) flips.person++;
  }
  for (const [axis, n] of Object.entries(flips)) assert.ok(n > 0, `axis \`${axis}\` never moved the orientation`);
  // same input twice -> same fact (re-reading a report never flips a card)
  assert.equal(isReversed('sun', 'next', WHEN, 'p9'), isReversed('sun', 'next', WHEN, 'p9'));
});

test('T3-1 — element signal recomputed from the element sets, not from the code', () => {
  // the 4x4 table written out again, straight from 08 ch. §4
  const table = {
    fire: { fire: 'reinforce', air: 'support', water: 'tension', earth: 'neutral' },
    air: { air: 'reinforce', fire: 'support', earth: 'tension', water: 'neutral' },
    water: { water: 'reinforce', earth: 'support', fire: 'tension', air: 'neutral' },
    earth: { earth: 'reinforce', water: 'support', air: 'tension', fire: 'neutral' },
  };
  for (const a of Object.keys(table)) {
    for (const b of Object.keys(table[a])) assert.equal(elementSignal(a, b), table[a][b], `${a}+${b}`);
  }
  assert.deepEqual(ELEMENT_SIGN, { reinforce: 1, support: 1, tension: -1, neutral: 0 });
});

test('T3-2 — every one of the 231 unordered pairs gets all three signals', () => {
  const tally = { reinforce: 0, support: 0, tension: 0, neutral: 0 };
  let pairs = 0;
  let special = 0;
  for (let i = 0; i < MAJOR_IDS.length; i++) {
    for (let j = i + 1; j < MAJOR_IDS.length; j++) {
      const a = cardOf(MAJOR_IDS[i]);
      const b = cardOf(MAJOR_IDS[j]);
      const el = elementSignal(a.element, b.element);
      assert.ok(el in tally);
      assert.ok(['forward', 'return', 'stay'].includes(directionOf(a, b)));
      assert.ok(['push', 'hold', 'balance'].includes(polarityPairOf(a, b)));
      tally[el]++;
      if (specialOf(a, b)) special++;
      pairs++;
    }
  }
  assert.equal(pairs, 231);
  // structural counts: C(7,2)+3*C(5,2)=51 · 7*5+5*5=60 each for support/tension/neutral
  assert.deepEqual(tally, { reinforce: 51, support: 60, tension: 60, neutral: 60 });
  assert.equal(special, 12);
});

test('T3-3 — same act wins over the number direction (otherwise `stay` never happens)', () => {
  const c = (id) => cardOf(id);
  assert.equal(directionOf(c('tower'), c('sun')), 'stay');      // 16 -> 19, both `whole`
  assert.equal(directionOf(c('sun'), c('tower')), 'stay');      // symmetric
  assert.equal(directionOf(c('fool'), c('tower')), 'forward');  // self -> whole
  assert.equal(directionOf(c('tower'), c('fool')), 'return');
  assert.equal(polarityPairOf(c('fool'), c('tower')), 'push');       // air + fire
  assert.equal(polarityPairOf(c('moon'), c('world')), 'hold');       // water + earth
  assert.equal(polarityPairOf(c('fool'), c('moon')), 'balance');     // air + water
});

test('T3-4 — special pair keys are number-ordered and cover the table of 12', () => {
  assert.equal(SPECIAL_PAIRS.length, 12);
  assert.equal(new Set(SPECIAL_PAIRS).size, 12);
  assert.equal(specialOf(cardOf('sun'), cardOf('moon')), 'combo.moon-sun');   // 18 before 19
  assert.equal(specialOf(cardOf('moon'), cardOf('sun')), 'combo.moon-sun');   // order-free
  assert.equal(specialOf(cardOf('devil'), cardOf('lovers')), 'combo.lovers-devil');
  assert.equal(specialOf(cardOf('fool'), cardOf('tower')), null);
});

test('T4/T5-1 — the face picks the theme axis and the strength label', () => {
  // `today` axes are flow+self: primary hit -> strong
  assert.deepEqual(themeFor(cardOf('fool'), 'today'), { theme: 'self', axis: 'self', weight: 'strong' });
  // secondary hit -> plain
  assert.deepEqual(themeFor(cardOf('magician'), 'today'), { theme: 'self', axis: 'self', weight: 'plain' });
  // neither hit -> flow, which reads the general (core) meaning
  assert.deepEqual(themeFor(cardOf('hierophant'), 'today'), { theme: 'flow', axis: 'core', weight: 'plain' });
  // a work face reads the work axis
  assert.deepEqual(themeFor(cardOf('hierophant'), 'work'), { theme: 'work', axis: 'work', weight: 'strong' });
  // friend and couple share the love axis (07 ch. Context only splits the copy key)
  assert.deepEqual(themeFor(cardOf('lovers'), 'friend'), themeFor(cardOf('lovers'), 'couple'));
});

test('T6-1 — the trace shape is locked, byte for byte, for one known draw', () => {
  const t = drawSpread({ spread: 'today-3', picks: ['fool', 'tower', 'sun'], when: WHEN, personId: 'p9' });
  assert.deepEqual(Object.keys(t), ['spread', 'face', 'question', 'positions', 'combos', 'method', 'picked']);
  assert.equal(t.method, METHOD);
  assert.deepEqual(t.picked, { by: 'user', at: null, locked: true });
  assert.deepEqual(t.positions.map((p) => [p.id, p.card.id, p.reversed, p.meaningKey, p.weight]), [
    ['now', 'fool', false, 'tarot.fool.up.self', 'strong'],
    ['motion', 'tower', false, 'tarot.tower.up.core', 'strong'],
    ['next', 'sun', true, 'tarot.sun.rev.self', 'strong'],
  ]);
  assert.deepEqual(t.combos, [
    { between: ['now', 'motion'], element: 'support', direction: 'forward', polarity: 'push' },
    { between: ['now', 'next'], element: 'support', direction: 'forward', polarity: 'push' },
    { between: ['motion', 'next'], element: 'reinforce', direction: 'stay', polarity: 'push' },
  ]);
  // the fact card never carries a judgement
  for (const p of t.positions) {
    assert.deepEqual(Object.keys(p.card), ['id', 'number', 'act', 'element', 'polarity']);
  }
  // two calls, one string
  const again = drawSpread({ spread: 'today-3', picks: ['fool', 'tower', 'sun'], when: WHEN, personId: 'p9' });
  assert.equal(JSON.stringify(t), JSON.stringify(again));
});

test('T6-2 — the special key rides along when the pair is on the table', () => {
  const t = drawSpread({ spread: 'pair-2', picks: ['hermit', 'sun'], when: WHEN, personId: 'p1' });
  assert.equal(t.combos.length, 1);
  assert.equal(t.combos[0].special, 'combo.hermit-sun');
  assert.equal(finalComboOf(t), t.combos[0]);
  const plain = drawSpread({ spread: 'pair-2', picks: ['fool', 'tower'], when: WHEN, personId: 'p1' });
  assert.equal('special' in plain.combos[0], false, 'no special key when the pair is not on the table');
  // the final combo of today-3 is motion<->next (08 ch. §7)
  const today = drawSpread({ spread: 'today-3', picks: ['fool', 'tower', 'sun'], when: WHEN, personId: 'p9' });
  assert.deepEqual(finalComboOf(today).between, ['motion', 'next']);
});

test('T6-3 — orientation does not touch the combo axes (the two rules never read each other)', () => {
  // same cards, different person -> orientations move, combos must not
  const a = drawSpread({ spread: 'today-3', picks: ['fool', 'tower', 'sun'], when: WHEN, personId: 'p9' });
  const b = drawSpread({ spread: 'today-3', picks: ['fool', 'tower', 'sun'], when: WHEN, personId: 'zz' });
  assert.deepEqual(a.combos, b.combos);
  const flipped = a.positions.map((p, i) => p.reversed !== b.positions[i].reversed);
  assert.ok(flipped.some(Boolean), 'the two people must not share every orientation (else this proves nothing)');
});
