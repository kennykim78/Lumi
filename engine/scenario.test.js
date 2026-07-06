/**
 * engine/scenario unit tests (P11 W1 - category scenario blocks).
 * Determinism (repeat-stable) - ranges (index 0..poolSize-1, index 1..100) -
 * direction key set (5) - ELEMENT_DIRECTION mapping - graceful defense
 * (missing birth / poolSize 0 / bad input) - isolation from existing engine
 * outputs (freeze - no rng-stream consumption).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ELEMENT_DIRECTION,
  luckyPlace,
  goodDirection,
  personToMeet,
  mindsetHint,
  workTasks,
  bossForecast,
  coworkerIndex,
  workLuckIndex,
} from './scenario.js';
import { yukhapPartner } from './zodiacHarmony.js';
import { elementFeeder } from './element.js';

const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];
const DIRECTIONS = ['east', 'west', 'south', 'north', 'center'];
const DATE = '2026-07-06';

/** Minimal Person with explicit zodiac/element. */
function person(zodiac, element, id = 'p1', birth = '1999-04-01') {
  return { id, birth, zodiac, element };
}

/* ---------------- ELEMENT_DIRECTION mapping ---------------- */

test('ELEMENT_DIRECTION: 5 elements map to 5 distinct directions', () => {
  const keys = Object.keys(ELEMENT_DIRECTION);
  assert.deepStrictEqual(keys.sort(), [...ELEMENTS].sort());
  const dirs = new Set(Object.values(ELEMENT_DIRECTION));
  assert.equal(dirs.size, 5);
  for (const d of dirs) assert.ok(DIRECTIONS.includes(d));
  // classic 五行方位
  assert.equal(ELEMENT_DIRECTION.wood, 'east');
  assert.equal(ELEMENT_DIRECTION.fire, 'south');
  assert.equal(ELEMENT_DIRECTION.earth, 'center');
  assert.equal(ELEMENT_DIRECTION.metal, 'west');
  assert.equal(ELEMENT_DIRECTION.water, 'north');
});

/* ---------------- Determinism (all blocks) ---------------- */

test('determinism: every block is repeat-stable (same input 100x)', () => {
  const p = person(3, 'fire');
  const snap = {
    luckyPlace: luckyPlace(p, DATE, 6),
    goodDirection: goodDirection(p, DATE),
    personToMeet: personToMeet(p, DATE),
    mindsetHint: mindsetHint(p, DATE, 6),
    workTasks: workTasks(p, DATE, 6, 6),
    bossForecast: bossForecast(p, DATE, 6),
    coworkerIndex: coworkerIndex(p, DATE),
    workLuckIndex: workLuckIndex(p, DATE),
  };
  for (let i = 0; i < 100; i++) {
    assert.equal(luckyPlace(p, DATE, 6), snap.luckyPlace);
    assert.equal(goodDirection(p, DATE), snap.goodDirection);
    assert.deepStrictEqual(personToMeet(p, DATE), snap.personToMeet);
    assert.equal(mindsetHint(p, DATE, 6), snap.mindsetHint);
    assert.deepStrictEqual(workTasks(p, DATE, 6, 6), snap.workTasks);
    assert.deepStrictEqual(bossForecast(p, DATE, 6), snap.bossForecast);
    assert.equal(coworkerIndex(p, DATE), snap.coworkerIndex);
    assert.equal(workLuckIndex(p, DATE), snap.workLuckIndex);
  }
});

/* ---------------- luckyPlace ---------------- */

test('luckyPlace: index within 0..poolSize-1 for every element/zodiac', () => {
  for (let z = 0; z < 12; z++) {
    for (const el of ELEMENTS) {
      for (const size of [1, 3, 6, 20]) {
        const idx = luckyPlace(person(z, el), DATE, size);
        assert.ok(Number.isInteger(idx) && idx >= 0 && idx < size, `${el} ${z} size${size} -> ${idx}`);
      }
    }
  }
});

test('luckyPlace: poolSize 0 / negative / NaN -> 0 (defensive)', () => {
  const p = person(3, 'fire');
  assert.equal(luckyPlace(p, DATE, 0), 0);
  assert.equal(luckyPlace(p, DATE, -5), 0);
  assert.equal(luckyPlace(p, DATE, NaN), 0);
});

/* ---------------- goodDirection ---------------- */

test('goodDirection: always one of 5 direction keys', () => {
  for (let z = 0; z < 12; z++) {
    for (const el of ELEMENTS) {
      const d = goodDirection(person(z, el), DATE);
      assert.ok(DIRECTIONS.includes(d), `${el} -> ${d}`);
    }
  }
});

test('goodDirection: varies across dates (date-aware)', () => {
  const p = person(3, 'fire');
  const seen = new Set();
  for (let d = 1; d <= 28; d++) {
    seen.add(goodDirection(p, `2026-01-${String(d).padStart(2, '0')}`));
  }
  assert.ok(seen.size >= 2, `expected >=2 distinct directions across month, got ${seen.size}`);
});

/* ---------------- personToMeet ---------------- */

test('personToMeet: {zodiac 0..11, valid element} = bestChemistryType', () => {
  for (let z = 0; z < 12; z++) {
    for (const el of ELEMENTS) {
      const out = personToMeet(person(z, el), DATE);
      assert.ok(Number.isInteger(out.zodiac) && out.zodiac >= 0 && out.zodiac <= 11);
      assert.ok(ELEMENTS.includes(out.element));
      assert.equal(out.zodiac, yukhapPartner(z));
      assert.equal(out.element, elementFeeder(el));
    }
  }
});

test('personToMeet: no id / birth leak (type only)', () => {
  const out = personToMeet(person(3, 'fire', 'secret-id', '1999-04-01'), DATE);
  assert.deepStrictEqual(Object.keys(out).sort(), ['element', 'zodiac']);
});

/* ---------------- mindsetHint ---------------- */

test('mindsetHint: index within 0..poolSize-1; poolSize 0 -> 0', () => {
  for (const el of ELEMENTS) {
    for (const size of [1, 4, 10]) {
      const idx = mindsetHint(person(0, el), DATE, size);
      assert.ok(Number.isInteger(idx) && idx >= 0 && idx < size);
    }
  }
  assert.equal(mindsetHint(person(0, 'wood'), DATE, 0), 0);
});

/* ---------------- workTasks ---------------- */

test('workTasks: doIndex/avoidIndex within respective pools', () => {
  for (const el of ELEMENTS) {
    const out = workTasks(person(0, el), DATE, 5, 7);
    assert.ok(out.doIndex >= 0 && out.doIndex < 5);
    assert.ok(out.avoidIndex >= 0 && out.avoidIndex < 7);
  }
});

test('workTasks: do and avoid use distinct salts (not lockstep)', () => {
  // Across many people, do/avoid should not be identical every time.
  let differ = 0;
  for (let i = 0; i < 30; i++) {
    const out = workTasks(person(i % 12, ELEMENTS[i % 5], 'u' + i), DATE, 8, 8);
    if (out.doIndex !== out.avoidIndex) differ++;
  }
  assert.ok(differ > 0, 'do/avoid indices should differ for at least some inputs');
});

test('workTasks: poolSize 0 -> index 0 (defensive)', () => {
  const out = workTasks(person(0, 'wood'), DATE, 0, 0);
  assert.deepStrictEqual(out, { doIndex: 0, avoidIndex: 0 });
});

/* ---------------- bossForecast ---------------- */

test('bossForecast: rel is a Relation key, index within pool', () => {
  const RELS = ['generate', 'control', 'same', 'neutral'];
  for (const el of ELEMENTS) {
    const out = bossForecast(person(0, el), DATE, 6);
    assert.ok(RELS.includes(out.rel), `rel=${out.rel}`);
    assert.ok(out.index >= 0 && out.index < 6);
  }
  assert.equal(bossForecast(person(0, 'wood'), DATE, 0).index, 0);
});

/* ---------------- coworkerIndex / workLuckIndex ---------------- */

test('coworkerIndex: within 1..100 for every element/date', () => {
  for (const el of ELEMENTS) {
    for (let d = 1; d <= 12; d++) {
      const v = coworkerIndex(person(0, el), `2026-${String(d).padStart(2, '0')}-15`);
      assert.ok(Number.isInteger(v) && v >= 1 && v <= 100, `${el} m${d} -> ${v}`);
    }
  }
});

test('workLuckIndex: within 1..100 for every element/date', () => {
  for (const el of ELEMENTS) {
    for (let d = 1; d <= 12; d++) {
      const v = workLuckIndex(person(0, el), `2026-${String(d).padStart(2, '0')}-15`);
      assert.ok(Number.isInteger(v) && v >= 1 && v <= 100, `${el} m${d} -> ${v}`);
    }
  }
});

test('indices: coworker and workLuck use distinct streams (not always equal)', () => {
  let differ = 0;
  for (let i = 0; i < 30; i++) {
    const p = person(i % 12, ELEMENTS[i % 5], 'u' + i);
    if (coworkerIndex(p, DATE) !== workLuckIndex(p, DATE)) differ++;
  }
  assert.ok(differ > 0, 'coworker/workLuck should differ for some inputs');
});

/* ---------------- Graceful defense (bad / missing input) ---------------- */

test('graceful: birth-only person (no zodiac/element) derives without crash', () => {
  const raw = { id: 'r1', birth: '1988-08-08' };
  assert.ok(DIRECTIONS.includes(goodDirection(raw, DATE)));
  const meet = personToMeet(raw, DATE);
  assert.ok(Number.isInteger(meet.zodiac) && ELEMENTS.includes(meet.element));
  assert.ok(coworkerIndex(raw, DATE) >= 1 && coworkerIndex(raw, DATE) <= 100);
});

test('graceful: missing birth + missing element -> neutral fallback, no crash', () => {
  const broken = { id: 'x' };
  assert.doesNotThrow(() => {
    luckyPlace(broken, DATE, 5);
    goodDirection(broken, DATE);
    personToMeet(broken, DATE);
    mindsetHint(broken, DATE, 5);
    workTasks(broken, DATE, 5, 5);
    bossForecast(broken, DATE, 5);
    coworkerIndex(broken, DATE);
    workLuckIndex(broken, DATE);
  });
  const d = goodDirection(broken, DATE);
  assert.ok(DIRECTIONS.includes(d));
});

test('graceful: null person does not crash', () => {
  assert.doesNotThrow(() => {
    luckyPlace(null, DATE, 3);
    goodDirection(null, DATE);
    coworkerIndex(null, DATE);
  });
});

/* ---------------- Isolation from existing engine outputs (freeze) ---------------- */

test('isolation: scenario calls do not perturb generateDaily output (byte-identical)', async () => {
  const { generateDaily } = await import('./fortune.js');
  const user = { id: 'iso1', country: 'KR', language: 'ko', mode: 'general', birth: '1990-05-05' };
  const before = generateDaily(user, DATE, {});
  // Exercise every scenario block against the same identity/date.
  const p = person(0, 'wood', 'iso1', '1990-05-05');
  luckyPlace(p, DATE, 6);
  goodDirection(p, DATE);
  personToMeet(p, DATE);
  mindsetHint(p, DATE, 6);
  workTasks(p, DATE, 6, 6);
  bossForecast(p, DATE, 6);
  coworkerIndex(p, DATE);
  workLuckIndex(p, DATE);
  const after = generateDaily(user, DATE, {});
  assert.deepStrictEqual(after, before);
});

test('isolation: scenario calls do not perturb generatePairwise output', async () => {
  const { generatePairwise } = await import('./relationship.js');
  const a = person(3, 'fire', 'a', '1999-04-01');
  const b = person(7, 'water', 'b', '1995-02-02');
  const before = generatePairwise(a, b, DATE, {});
  workLuckIndex(a, DATE);
  coworkerIndex(b, DATE);
  const after = generatePairwise(a, b, DATE, {});
  assert.deepStrictEqual(after, before);
});
