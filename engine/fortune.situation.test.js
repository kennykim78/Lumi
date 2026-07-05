/**
 * engine/fortune — situation full-diverge tests (WAVE A).
 * Contract: situation absent -> byte-identical legacy (freeze). Named situation ->
 * seed salt divergence + SITUATION_WEIGHT domain weighting. Pure/deterministic.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateDaily, situationDelta } from './fortune.js';

const DOMAINS = ['overall', 'work', 'money', 'love', 'health'];

// Inline dummy pack (mirrors content shape, token values). Persona 'general' pools >=5.
function dummyPack() {
  const fragments = [];
  for (const d of DOMAINS) {
    for (const band of ['good', 'mid', 'caution']) {
      for (let i = 0; i < 5; i++) {
        fragments.push({ id: `f_${d}_${band}_${i}`, domain: d, band, persona: 'general', text: `frag-${d}-${band}-${i}` });
      }
    }
  }
  const actions = DOMAINS.map((d) => ({ id: `a_${d}`, domain: d, persona: 'general', text: `act-${d}`, timeHint: 'noon' }));
  return { fragments, actions, lucky: { colors: ['c1', 'c2'], numbers: [3, 7], menus: ['m1', 'm2'] } };
}

const user = {
  id: 'user-123', country: 'KR', language: 'ko', mode: 'general',
  birth: '1999-03-15', ageVerified13plus: true, createdAt: '2026-01-01',
};
const DATE = '2026-07-05';

test('neutral == legacy: absent/undefined situation is byte-identical (freeze)', () => {
  const pack = dummyPack();
  const legacy = generateDaily(user, DATE, pack);
  assert.deepEqual(generateDaily(user, DATE, pack, undefined, undefined), legacy);
  assert.deepEqual(generateDaily(user, DATE, pack, undefined, null), legacy);
  assert.deepEqual(generateDaily(user, DATE, pack, undefined, ''), legacy);
  assert.equal(legacy.situation, undefined); // field absent on legacy path
});

test('result.situation: set only when situation truthy', () => {
  const pack = dummyPack();
  assert.equal(generateDaily(user, DATE, pack).situation, undefined);
  assert.equal(generateDaily(user, DATE, pack, undefined, 'work').situation, 'work');
  assert.equal(generateDaily(user, DATE, pack, undefined, 'date').situation, 'date');
});

test('divergence: work vs date produce different fortunes', () => {
  const pack = dummyPack();
  const work = generateDaily(user, DATE, pack, undefined, 'work');
  const date = generateDaily(user, DATE, pack, undefined, 'date');
  assert.notEqual(work.seed, date.seed); // seed salt diverged
  // Overall/domain scores differ (seed + weighting) — at least one axis.
  assert.notDeepEqual(work.scores, date.scores);
});

test('divergence from legacy: named situation != absent', () => {
  const pack = dummyPack();
  const legacy = generateDaily(user, DATE, pack);
  const work = generateDaily(user, DATE, pack, undefined, 'work');
  assert.notEqual(work.seed, legacy.seed);
  assert.notDeepEqual(work.scores, legacy.scores);
});

test('determinism: same (user,date,situation) -> deepEqual (100x)', () => {
  const pack = dummyPack();
  const first = generateDaily(user, DATE, pack, undefined, 'date');
  for (let i = 0; i < 100; i++) {
    assert.deepEqual(generateDaily({ ...user }, DATE, pack, undefined, 'date'), first);
  }
});

test('semantic: situationDelta pure arithmetic matches SITUATION_WEIGHT', () => {
  // work -> work+8, money+5, others 0.
  assert.equal(situationDelta('work', 'work'), 8);
  assert.equal(situationDelta('work', 'money'), 5);
  assert.equal(situationDelta('work', 'love'), 0);
  // date -> love+8, overall+3, work 0.
  assert.equal(situationDelta('date', 'love'), 8);
  assert.equal(situationDelta('date', 'overall'), 3);
  assert.equal(situationDelta('date', 'work'), 0);
  // absent/unknown -> 0 (freeze).
  assert.equal(situationDelta(undefined, 'work'), 0);
  assert.equal(situationDelta('nope', 'work'), 0);
  // work weights work higher than date does; date weights love higher than work does.
  assert.ok(situationDelta('work', 'work') > situationDelta('date', 'work'));
  assert.ok(situationDelta('date', 'love') > situationDelta('work', 'love'));
});
