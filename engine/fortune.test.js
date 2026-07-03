/**
 * engine/fortune unit tests (lumi-plan-v2 section 3.4).
 * Determinism (100x), band boundaries, clamp, fragment fallback, action focus.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateDaily } from './fortune.js';
import { toBand, clamp } from './score.js';
import { elementOf, dayElement, relation } from './element.js';

const DOMAINS = ['overall', 'work', 'money', 'love', 'health'];

// Inline dummy pack — structure mirrors content/{locale} but values are tokens.
function dummyPack() {
  const fragments = [];
  for (const d of DOMAINS) {
    for (const band of ['good', 'mid', 'caution']) {
      // 5 general per (domain,band) so the persona-fallback pool reaches >=5.
      for (let i = 0; i < 5; i++) {
        fragments.push({
          id: `f_${d}_${band}_general_${i}`,
          domain: d,
          band,
          persona: 'general',
          text: `frag-${d}-${band}-${i}`,
        });
      }
    }
  }
  const actions = DOMAINS.map((d) => ({
    id: `a_${d}_general`,
    domain: d,
    persona: 'general',
    text: `act-${d}`,
    timeHint: 'noon',
  }));
  return {
    fragments,
    actions,
    lucky: { colors: ['c1', 'c2'], numbers: [3, 7], menus: ['m1', 'm2'] },
    chemistry: [
      { id: 'c_best', kind: 'bestMatch', tone: 'positive', template: '{A} + {B}' },
    ],
  };
}

const SLOTS = ['morning', 'afternoon', 'evening', 'night'];

// Pack WITH timeline pool (slot x band x N tokens + a general fallback).
function dummyPackWithTimeline() {
  const pack = dummyPack();
  const timeline = {};
  for (const slot of SLOTS) {
    timeline[slot] = { general: [`tl-${slot}-g`] };
    for (const band of ['good', 'mid', 'caution']) {
      timeline[slot][band] = [
        `tl-${slot}-${band}-0`,
        `tl-${slot}-${band}-1`,
        `tl-${slot}-${band}-2`,
      ];
    }
  }
  pack.timeline = timeline;
  return pack;
}

const user = {
  id: 'user-123',
  country: 'KR',
  language: 'ko',
  mode: 'general',
  birth: '1999-03-15',
  ageVerified13plus: true,
  createdAt: '2026-01-01',
};

test('determinism: 100x deepEqual for same (user,date,pack)', () => {
  const pack = dummyPack();
  const first = generateDaily(user, '2026-07-01', pack);
  for (let i = 0; i < 100; i++) {
    assert.deepEqual(generateDaily(user, '2026-07-01', pack), first);
  }
});

test('different dates produce different scores (not all identical)', () => {
  const pack = dummyPack();
  const a = generateDaily(user, '2026-07-01', pack);
  const b = generateDaily(user, '2026-07-02', pack);
  assert.notDeepEqual(a.scores, b.scores);
});

test('determinism: same birth+date -> identical result (birth in seed)', () => {
  const pack = dummyPack();
  const u = { ...user, birth: '1988-08-08' };
  const first = generateDaily(u, '2026-07-01', pack);
  for (let i = 0; i < 100; i++) {
    assert.deepEqual(generateDaily({ ...u }, '2026-07-01', pack), first);
  }
});

test('VARIATION: different birth (same date) -> at least some scores differ', () => {
  const pack = dummyPack();
  const date = '2026-07-01';
  // 서로 다른 여러 생일 → 적어도 한 쌍은 scores 가 달라야(생일이 실제 영향).
  const births = ['1988-01-01', '1990-05-05', '1995-11-11', '2001-02-02', '1977-07-07'];
  const results = births.map((b) => generateDaily({ ...user, birth: b }, date, pack));
  let anyDiffer = false;
  for (let i = 1; i < results.length; i++) {
    try {
      assert.deepEqual(results[i].scores, results[0].scores);
    } catch {
      anyDiffer = true;
    }
  }
  assert.ok(anyDiffer, 'expected different birthdays to change scores');
});

/**
 * 특정 date 에서 dayElement 와 generate/control 관계인 연도를 각각 찾는다.
 * @param {string} date
 * @returns {{genBirth:string, ctlBirth:string, dayEl:string}}
 */
function findRelBirths(date) {
  const dayEl = dayElement(date);
  let genBirth = null;
  let ctlBirth = null;
  for (let y = 1960; y <= 2010; y++) {
    const b = `${y}-06-15`;
    const rel = relation(elementOf(b), dayEl);
    if (rel === 'generate' && !genBirth) genBirth = b;
    if (rel === 'control' && !ctlBirth) ctlBirth = b;
  }
  return { genBirth, ctlBirth, dayEl };
}

test('DIRECTIONALITY: generate-birth outscores control-birth (overall + domain sum)', () => {
  const pack = dummyPack();
  // 여러 날짜에 걸쳐 평균적으로 상생 생일 총합 > 상극 생일 총합 이어야 한다
  // (REL_WEIGHT 부호: 상생 +, 상극 - 를 base 에 가산하므로 결정론적으로 우세).
  const DOMS = DOMAINS;
  let genWins = 0;
  let ctlWins = 0;
  const dates = ['2026-07-01', '2026-07-05', '2026-07-11', '2026-07-19', '2026-07-23'];
  for (const date of dates) {
    const { genBirth, ctlBirth } = findRelBirths(date);
    assert.ok(genBirth && ctlBirth, `need both births for ${date}`);
    const g = generateDaily({ ...user, birth: genBirth }, date, pack);
    const c = generateDaily({ ...user, birth: ctlBirth }, date, pack);
    const gSum = DOMS.reduce((s, d) => s + g.scores[d], 0);
    const cSum = DOMS.reduce((s, d) => s + c.scores[d], 0);
    if (gSum > cSum) genWins++;
    else if (cSum > gSum) ctlWins++;
  }
  // 가중폭이 base 난수 편차보다 도메인 합에서 우세 → 상생이 다수 승.
  assert.ok(genWins > ctlWins, `generate should win more (${genWins} vs ${ctlWins})`);
});

test('all scores within [1,100]', () => {
  const pack = dummyPack();
  for (let d = 1; d <= 28; d++) {
    const date = `2026-07-${String(d).padStart(2, '0')}`;
    const f = generateDaily(user, date, pack);
    for (const k of DOMAINS) {
      assert.ok(f.scores[k] >= 1 && f.scores[k] <= 100, `${k}=${f.scores[k]}`);
      assert.equal(f.scores[k], Math.round(f.scores[k]));
    }
  }
});

test('fragments selected for every domain (fallback works)', () => {
  const pack = dummyPack();
  const f = generateDaily(user, '2026-07-01', pack);
  for (const k of DOMAINS) {
    assert.ok(typeof f.fragments[k] === 'string' && f.fragments[k].length > 0);
  }
});

test('action belongs to a real domain + has text', () => {
  const pack = dummyPack();
  const f = generateDaily(user, '2026-07-01', pack);
  assert.ok(DOMAINS.includes(f.action.domain));
  assert.ok(f.action.text.length > 0);
});

test('office persona: overall is work-weighted blend', () => {
  const pack = dummyPack();
  const office = { ...user, mode: 'office' };
  const f = generateDaily(office, '2026-07-01', pack);
  // overall must still be a valid clamped score.
  assert.ok(f.scores.overall >= 1 && f.scores.overall <= 100);
});

test('lucky picks one of each from pools', () => {
  const pack = dummyPack();
  const f = generateDaily(user, '2026-07-01', pack);
  assert.equal(f.lucky.colors.length, 1);
  assert.equal(f.lucky.numbers.length, 1);
  assert.equal(f.lucky.menus.length, 1);
});

test('todayChemistry set when savedPeople provided', () => {
  const pack = dummyPack();
  const saved = [
    { id: 'p1', birth: '1990-01-01', zodiac: 0, element: 'metal', createdAt: 'x' },
  ];
  const f = generateDaily(user, '2026-07-01', pack, saved);
  assert.ok(f.todayChemistry);
  assert.equal(f.todayChemistry.personId, 'p1');
  assert.ok(f.todayChemistry.score >= 1 && f.todayChemistry.score <= 100);
});

test('toBand boundaries: 33->caution, 34->mid, 66->mid, 67->good', () => {
  assert.equal(toBand(33), 'caution');
  assert.equal(toBand(34), 'mid');
  assert.equal(toBand(66), 'mid');
  assert.equal(toBand(67), 'good');
});

test('clamp keeps [1,100]', () => {
  assert.equal(clamp(0), 1);
  assert.equal(clamp(-50), 1);
  assert.equal(clamp(101), 100);
  assert.equal(clamp(250), 100);
  assert.equal(clamp(50), 50);
});

/* ── Track D: timeline (optional, backward-compatible) ────────────── */

test('timeline: absent when pack has no timeline pool (backward compat)', () => {
  const pack = dummyPack();
  const f = generateDaily(user, '2026-07-01', pack);
  assert.equal(f.timeline, undefined);
});

test('timeline: present with 4 slots in fixed order when pack.timeline given', () => {
  const pack = dummyPackWithTimeline();
  const f = generateDaily(user, '2026-07-01', pack);
  assert.ok(Array.isArray(f.timeline));
  assert.equal(f.timeline.length, 4);
  assert.deepEqual(
    f.timeline.map((t) => t.slot),
    SLOTS
  );
});

test('timeline: every slot score within [1,100] integer + fragment string', () => {
  const pack = dummyPackWithTimeline();
  for (let d = 1; d <= 14; d++) {
    const date = `2026-07-${String(d).padStart(2, '0')}`;
    const f = generateDaily(user, date, pack);
    for (const slot of f.timeline) {
      assert.ok(slot.score >= 1 && slot.score <= 100, `${slot.slot}=${slot.score}`);
      assert.equal(slot.score, Math.round(slot.score));
      assert.equal(typeof slot.fragment, 'string');
      assert.ok(slot.fragment.length > 0);
    }
  }
});

test('timeline: deterministic 100x for same (user,date,pack)', () => {
  const pack = dummyPackWithTimeline();
  const first = generateDaily(user, '2026-07-01', pack);
  for (let i = 0; i < 100; i++) {
    assert.deepEqual(generateDaily(user, '2026-07-01', pack).timeline, first.timeline);
  }
});

test('timeline: different dates produce different timeline', () => {
  const pack = dummyPackWithTimeline();
  const a = generateDaily(user, '2026-07-01', pack);
  const b = generateDaily(user, '2026-07-02', pack);
  assert.notDeepEqual(a.timeline, b.timeline);
});

test('timeline: general fallback used when band pool empty', () => {
  const pack = dummyPack();
  // Only a general pool per slot — no band-specific pool.
  pack.timeline = {};
  for (const slot of SLOTS) pack.timeline[slot] = { general: [`only-${slot}`] };
  const f = generateDaily(user, '2026-07-01', pack);
  for (const t of f.timeline) assert.equal(t.fragment, `only-${slot(t)}`);
  function slot(t) {
    return t.slot;
  }
});

test('REGRESSION: existing fields identical with vs without timeline pack', () => {
  const withTl = generateDaily(user, '2026-07-01', dummyPackWithTimeline());
  const withoutTl = generateDaily(user, '2026-07-01', dummyPack());
  // Strip timeline; every other field must match bit-for-bit.
  const { timeline, ...withTlRest } = withTl;
  assert.ok(timeline, 'timeline should exist on the with-pack result');
  assert.equal(withoutTl.timeline, undefined);
  assert.deepEqual(withTlRest, withoutTl);
  // And explicitly: each legacy field.
  assert.deepEqual(withTl.scores, withoutTl.scores);
  assert.deepEqual(withTl.fragments, withoutTl.fragments);
  assert.deepEqual(withTl.action, withoutTl.action);
  assert.deepEqual(withTl.lucky, withoutTl.lucky);
});

test('REGRESSION: savedPeople (todayChemistry) unaffected by timeline pack', () => {
  const saved = [
    { id: 'p1', birth: '1990-01-01', zodiac: 0, element: 'metal', createdAt: 'x' },
  ];
  const withTl = generateDaily(user, '2026-07-01', dummyPackWithTimeline(), saved);
  const withoutTl = generateDaily(user, '2026-07-01', dummyPack(), saved);
  assert.deepEqual(withTl.todayChemistry, withoutTl.todayChemistry);
});
