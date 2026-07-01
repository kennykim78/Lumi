/**
 * engine/relationship unit tests (lumi-plan-v2 section 3.4 — symmetry, weighting, clamp).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { generatePairwise, allPairs, fillTemplate, generateReport } from './relationship.js';

function dummyPack() {
  return {
    chemistry: [
      { id: 'c_best', kind: 'bestMatch', tone: 'positive', template: '{A} <3 {B}' },
    ],
  };
}

const a = { id: 'alice', nickname: 'A', birth: '1999-03-15' }; // earth
const b = { id: 'bob', nickname: 'B', birth: '1986-06-06' }; // fire

test('symmetry: generatePairwise(a,b)==(b,a)', () => {
  const pack = dummyPack();
  const ab = generatePairwise(a, b, 'room1', pack);
  const ba = generatePairwise(b, a, 'room1', pack);
  assert.deepEqual(ab, ba);
});

test('determinism: same inputs -> identical 100x', () => {
  const pack = dummyPack();
  const first = generatePairwise(a, b, 'room1', pack);
  for (let i = 0; i < 100; i++) {
    assert.deepEqual(generatePairwise(a, b, 'room1', pack), first);
  }
});

test('element relation reflected: earth-fire = generate', () => {
  const pack = dummyPack();
  const pw = generatePairwise(a, b, 'room1', pack);
  assert.equal(pw.elementRelation, 'generate'); // fire generates earth
});

test('score clamped [1,100] across many contexts', () => {
  const pack = dummyPack();
  for (let i = 0; i < 200; i++) {
    const pw = generatePairwise(a, b, `ctx-${i}`, pack);
    assert.ok(pw.score >= 1 && pw.score <= 100, `score=${pw.score}`);
  }
});

test('line template filled with nicknames', () => {
  const pack = dummyPack();
  const pw = generatePairwise(a, b, 'room1', pack);
  assert.ok(pw.line.includes('A') && pw.line.includes('B'));
});

test('fillTemplate replaces {A}/{B}', () => {
  const x = { id: 'x', nickname: 'Min' };
  const y = { id: 'y', nickname: 'Su' };
  assert.equal(fillTemplate('{A}-{B}-{A}', x, y), 'Min-Su-Min');
});

test('allPairs: n*(n-1)/2 unique pairs', () => {
  const pack = dummyPack();
  const people = [
    { id: 'a', birth: '1999-03-15' },
    { id: 'b', birth: '1986-06-06' },
    { id: 'c', birth: '1990-01-01' },
    { id: 'd', birth: '1992-12-31' },
  ];
  const pairs = allPairs(people, 'room1', pack);
  assert.equal(pairs.length, 6); // 4C2
  for (const pw of pairs) assert.ok(pw.score >= 1 && pw.score <= 100);
});

/* ── generateReport (Track C) ─────────────────────────────────── */

function reportPack() {
  return {
    ...dummyPack(),
    report: {
      summary: {
        good: ['{A} and {B} summary g1', '{A} + {B} summary g2'],
        mid: ['{A} and {B} summary m1', '{A} + {B} summary m2'],
        caution: ['{A} and {B} summary c1', '{A} + {B} summary c2'],
      },
      strengths: {
        good: ['{A} strength g1', '{A} strength g2'],
        mid: ['{A} strength m1'],
        caution: ['{A} strength c1'],
      },
      frictions: {
        good: ['{B} friction g1'],
        mid: ['{B} friction m1'],
        caution: ['{B} friction c1', '{B} friction c2'],
      },
      advice: {
        good: ['{A} to {B} advice g'],
        mid: ['{A} to {B} advice m'],
        caution: ['{A} to {B} advice c'],
      },
    },
  };
}

test('generateReport: symmetry (a,b)==(b,a)', () => {
  const pack = reportPack();
  const ab = generateReport(a, b, 'report', pack);
  const ba = generateReport(b, a, 'report', pack);
  assert.deepEqual(ab, ba);
});

test('generateReport: determinism 100x', () => {
  const pack = reportPack();
  const first = generateReport(a, b, 'report', pack);
  for (let i = 0; i < 100; i++) {
    assert.deepEqual(generateReport(a, b, 'report', pack), first);
  }
});

test('generateReport: different ctx -> different result (at least sometimes)', () => {
  const pack = reportPack();
  const r1 = generateReport(a, b, 'report', pack);
  const r2 = generateReport(a, b, 'other-ctx', pack);
  // score or section text should differ across contexts (seed differs).
  const differs =
    r1.score !== r2.score ||
    r1.sections.some((s, i) => s.text !== r2.sections[i].text);
  assert.ok(differs, 'expected some divergence across ctx');
});

test('generateReport: 4 sections in fixed order', () => {
  const pack = reportPack();
  const r = generateReport(a, b, 'report', pack);
  assert.deepEqual(
    r.sections.map((s) => s.id),
    ['summary', 'strengths', 'frictions', 'advice']
  );
});

test('generateReport: sections non-empty and {A}{B} filled when pack given', () => {
  const pack = reportPack();
  const r = generateReport(a, b, 'report', pack);
  for (const s of r.sections) assert.ok(s.text.length > 0, `empty ${s.id}`);
  // A/B nicknames substituted somewhere across the report.
  const joined = r.sections.map((s) => s.text).join(' ');
  assert.ok(joined.includes('A') && joined.includes('B'));
  assert.ok(!joined.includes('{A}') && !joined.includes('{B}'));
});

test('generateReport: no pack.report -> empty sections (backward compat)', () => {
  const r = generateReport(a, b, 'report', dummyPack()); // no .report
  assert.deepEqual(r.sections, []);
  const r2 = generateReport(a, b, 'report'); // no pack at all
  assert.deepEqual(r2.sections, []);
});

test('generateReport: element relations both directions + score/band consistent with pairwise', () => {
  const pack = reportPack();
  const r = generateReport(a, b, 'report', pack);
  const pw = generatePairwise(a, b, 'report', pack);
  assert.equal(r.score, pw.score);
  assert.equal(r.band, pw.band);
  // earth-fire are mutually generate (symmetric relation).
  assert.equal(r.element.aToB, 'generate');
  assert.equal(r.element.bToA, 'generate');
  assert.ok(r.score >= 1 && r.score <= 100);
});

test('generateReport: band pool empty -> general fallback', () => {
  const pw = generatePairwise(a, b, 'report'); // determine band
  const pack = {
    report: {
      summary: { general: ['{A} general summary'] },
      strengths: {},
      frictions: { general: ['{B} general friction'] },
      advice: { general: ['{A}->{B} general advice'] },
    },
  };
  const r = generateReport(a, b, 'report', pack);
  const summary = r.sections.find((s) => s.id === 'summary');
  assert.ok(summary.text.startsWith(a.nickname + ' general summary'));
  // strengths has neither band nor general pool -> ''
  const strengths = r.sections.find((s) => s.id === 'strengths');
  assert.equal(strengths.text, '');
});
