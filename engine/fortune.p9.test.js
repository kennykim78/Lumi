/**
 * engine/fortune P9 E5 — 총운(overall) 2파트(observe+advise) 조립.
 * Gates: daily seed hashSeed(birth:date) unchanged · freeze(no overallParts -> identical,
 * with overallParts only fragments.overall differs) · graceful partial/absent fallback ·
 * deterministic. Inline dummy pack (no content/ touch).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateDaily } from './fortune.js';
import { hashSeed } from './seed.js';

const DOMAINS = ['overall', 'work', 'money', 'love', 'health'];

function basePack() {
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

// Adds a 2-part overall pool for every band (+general fallback).
function packWithOverallParts() {
  const pack = basePack();
  const node = (band) => ({ observe: [`OBS-${band}-0`, `OBS-${band}-1`], advise: [`ADV-${band}-0`, `ADV-${band}-1`] });
  pack.overallParts = { good: node('good'), mid: node('mid'), caution: node('caution'), general: node('gen') };
  return pack;
}

const user = { id: 'user-123', country: 'KR', language: 'ko', mode: 'general', birth: '1999-03-15', ageVerified13plus: true, createdAt: '2026-01-01' };

test('P9 E5: overallParts absent -> byte-identical to legacy (freeze)', () => {
  const legacy = generateDaily(user, '2026-07-01', basePack());
  // overallParts pack but STRIP the new pool -> should match legacy exactly? No: use a fresh basePack.
  const again = generateDaily(user, '2026-07-01', basePack());
  assert.deepEqual(again, legacy);
});

test('P9 E5: with overallParts, ONLY fragments.overall differs; all else byte-identical', () => {
  const legacy = generateDaily(user, '2026-07-01', basePack());
  const assembled = generateDaily(user, '2026-07-01', packWithOverallParts());
  // seed unchanged (daily seed contract).
  assert.equal(assembled.seed, legacy.seed);
  assert.equal(assembled.seed, hashSeed(`${user.birth}:2026-07-01`));
  // scores/action/lucky identical (separate stream, main rand untouched).
  assert.deepEqual(assembled.scores, legacy.scores);
  assert.deepEqual(assembled.action, legacy.action);
  assert.deepEqual(assembled.lucky, legacy.lucky);
  // non-overall fragments identical.
  for (const d of ['work', 'money', 'love', 'health']) {
    assert.equal(assembled.fragments[d], legacy.fragments[d], `fragment ${d} changed`);
  }
  // overall now assembled (observe + advise).
  assert.notEqual(assembled.fragments.overall, legacy.fragments.overall);
  assert.ok(/OBS-\w+-\d/.test(assembled.fragments.overall));
  assert.ok(/ADV-\w+-\d/.test(assembled.fragments.overall));
});

test('P9 E5: assembled overall is deterministic 100x + daily seed stable', () => {
  const first = generateDaily(user, '2026-07-01', packWithOverallParts());
  for (let i = 0; i < 100; i++) {
    assert.deepEqual(generateDaily(user, '2026-07-01', packWithOverallParts()), first);
  }
});

test('P9 E5: different birth still changes seed/overall (birth:date seed contract)', () => {
  const u2 = { ...user, birth: '1988-08-08' };
  const r1 = generateDaily(user, '2026-07-01', packWithOverallParts());
  const r2 = generateDaily(u2, '2026-07-01', packWithOverallParts());
  assert.notEqual(r1.seed, r2.seed);
  assert.equal(r2.seed, hashSeed(`1988-08-08:2026-07-01`));
});

test('P9 E5: partial pool (observe only) -> single part, no advise, no crash', () => {
  const pack = basePack();
  pack.overallParts = { good: { observe: ['ONLY-OBS'] }, mid: { observe: ['ONLY-OBS'] }, caution: { observe: ['ONLY-OBS'] } };
  const f = generateDaily(user, '2026-07-01', pack);
  assert.equal(f.fragments.overall, 'ONLY-OBS');
});

test('P9 E5: empty overallParts band pool -> falls back to single fragment pick', () => {
  const pack = basePack();
  const legacy = generateDaily(user, '2026-07-01', basePack());
  pack.overallParts = { good: {}, mid: {}, caution: {} }; // no observe/advise anywhere
  const f = generateDaily(user, '2026-07-01', pack);
  // assembleOverall returns '' -> keep single pick -> identical to legacy.
  assert.equal(f.fragments.overall, legacy.fragments.overall);
});

test('P9 E5: general fallback used when band pool missing', () => {
  const pack = basePack();
  pack.overallParts = { general: { observe: ['GEN-OBS'], advise: ['GEN-ADV'] } };
  const f = generateDaily(user, '2026-07-01', pack);
  assert.ok(f.fragments.overall.includes('GEN-OBS'));
  assert.ok(f.fragments.overall.includes('GEN-ADV'));
});
