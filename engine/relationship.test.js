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

/* ★2026-09-05(`0180` 조건 2) — 기준축이 **연간 → 일간**으로 옮겨져 두 사람의 오행이 바뀌었다.
 *   옛 주석: alice=earth(1999=기) · bob=fire(1986=병) — **연간** 기준이었다.
 *   지금: 일간 기준(`dayIndex` 로 60갑자 위상 교정 · 1차 출처 대조). */
const a = { id: 'alice', nickname: 'A', birth: '1999-03-15' }; // day stem 병 → fire
const b = { id: 'bob', nickname: 'B', birth: '1986-06-06' }; // day stem 신 → metal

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

test('element relation reflected: fire-metal = control (axis moved · 0180)', () => {
  const pack = dummyPack();
  const pw = generatePairwise(a, b, 'room1', pack);
  // ★옛 골든은 `'generate'`(earth-fire)였다 — 축이 옮겨져 fire 가 metal 을 剋한다.
  assert.equal(pw.elementRelation, 'control'); // fire controls metal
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
  /* ★`0180` 축 이동 — 옛 골든은 earth-fire = `generate` 였다(연간 기준).
   *   지금은 fire-metal = `control` 이고, `relation()` 은 **무방향**이라 양쪽이 같다.
   *   ⚠️「양방향이 같다」는 성질 자체는 안 바뀌었다 — 바뀐 것은 **값**뿐이다. */
  assert.equal(r.element.aToB, 'control');
  assert.equal(r.element.bToA, 'control');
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

/* ── reasons (P4 B3 — 순수 가산·5축 R근거) ────────────────────────── */

/** reportPack + reasons 심층 풀(모든 축×키 present, {A}{B} 토큰). */
function reasonPack() {
  const line = (t) => [`${t} reason for {A} and {B}`];
  return {
    ...reportPack(),
    report: {
      ...reportPack().report,
      reasons: {
        zodiac: {
          samhap: line('samhap'), yukhap: line('yukhap'), chung: line('chung'),
          hyung: line('hyung'), hae: line('hae'), none: line('none'),
        },
        element: {
          aFeedsB: line('aFeedsB'), bFeedsA: line('bFeedsA'),
          aControlsB: line('aControlsB'), bControlsA: line('bControlsA'),
          same: line('elSame'), neutral: line('elNeutral'),
        },
        saju: {
          complement: line('complement'), partialComplement: line('partial'),
          amplify: line('amplify'), neutral: line('sajuNeutral'),
        },
        star: {
          same: line('starSame'), synergy: line('synergy'),
          tension: line('tension'), neutral: line('starNeutral'),
        },
        tarot: { upright: line('upright'), reversed: line('reversed') },
      },
    },
  };
}

test('generateReport: reasons 5 axes non-empty + {A}{B} filled when reasons pack given', () => {
  const r = generateReport(a, b, 'report', reasonPack());
  assert.deepEqual(r.reasons.map((x) => x.axis), ['zodiac', 'element', 'saju', 'star', 'tarot']);
  for (const rs of r.reasons) {
    assert.ok(rs.text.length > 0, `empty reason ${rs.axis}`);
    assert.ok(!rs.text.includes('{A}') && !rs.text.includes('{B}'));
    assert.ok(rs.text.includes('A') && rs.text.includes('B'));
  }
  const tarot = r.reasons.find((x) => x.axis === 'tarot');
  assert.equal(typeof tarot.card, 'string');
  assert.equal(typeof tarot.reversed, 'boolean');
});

test('generateReport: reasons symmetric (a,b)==(b,a)', () => {
  assert.deepEqual(
    generateReport(a, b, 'report', reasonPack()).reasons,
    generateReport(b, a, 'report', reasonPack()).reasons
  );
});

test('generateReport: reasons deterministic 100x', () => {
  const first = generateReport(a, b, 'report', reasonPack()).reasons;
  for (let i = 0; i < 100; i++) {
    assert.deepEqual(generateReport(a, b, 'report', reasonPack()).reasons, first);
  }
});

test('generateReport: no reasons pool -> reasons:[] (graceful)', () => {
  // reportPack has sections but no report.reasons.
  assert.deepEqual(generateReport(a, b, 'report', reportPack()).reasons, []);
  // no pack at all.
  assert.deepEqual(generateReport(a, b, 'report').reasons, []);
});

test('generateReport: missing single axis pool -> that axis text="" others intact', () => {
  const pack = reasonPack();
  delete pack.report.reasons.saju;
  const r = generateReport(a, b, 'report', pack);
  const saju = r.reasons.find((x) => x.axis === 'saju');
  assert.equal(saju.text, '');
  assert.equal(typeof saju.key, 'string'); // key still computed
  const zodiac = r.reasons.find((x) => x.axis === 'zodiac');
  assert.notEqual(zodiac.text, ''); // others unaffected
});

test('generateReport: FREEZE — reasons addition does NOT alter sections text', () => {
  // Same seed/ctx, one pack with reasons, one without. sections must be byte-identical.
  const withReasons = generateReport(a, b, 'report', reasonPack());
  const withoutReasons = generateReport(a, b, 'report', reportPack());
  assert.deepEqual(withReasons.sections, withoutReasons.sections);
  assert.equal(withReasons.score, withoutReasons.score);
  assert.equal(withReasons.band, withoutReasons.band);
  assert.deepEqual(withReasons.element, withoutReasons.element);
  // reasons present only in the first.
  assert.equal(withReasons.reasons.length, 5);
  assert.equal(withoutReasons.reasons.length, 0);
});

test('generateReport: reasons axis/key match relationAxisKeys (contract with content pool)', async () => {
  const { relationAxisKeys } = await import('./relationAxes.js');
  const r = generateReport(a, b, 'report', reasonPack());
  const keys = relationAxisKeys(a, b, 'report');
  assert.deepEqual(
    r.reasons.map((x) => ({ axis: x.axis, key: x.key })),
    keys.map((k) => ({ axis: k.axis, key: k.key }))
  );
});
