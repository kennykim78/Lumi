/**
 * engine/relationship unit tests (lumi-plan-v2 section 3.4 — symmetry, weighting, clamp).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generatePairwise, allPairs, fillTemplate, generateReport, PAIR_SURFACES } from './relationship.js';

function dummyPack() {
  return {
    chemistry: [
      /* ★2인 경로가 고를 수 있는 것은 **팩이 `surface` 로 표시한 셀**뿐이다(`0204` 조건 1).
       *   ⚠️`0200` 은 엔진에 id 목록을 박았었다 — 이제 팩이 스스로 말한다. */
      { id: 'c_pair_ok', kind: 'bestMatch', surface: 'both', tone: 'positive', template: '{A} <3 {B}' },
      // ⛔표기 없는 셀은 **보드 전용**이다(기본값이 안전한 쪽) — 2인 화면에 나오면 안 된다.
      { id: 'c_bestMatch_pos_02', kind: 'bestMatch', tone: 'positive', template: 'NO1 {A} {B}' },
      // ⛔`surface:'board'` 도 마찬가지.
      { id: 'c_board_only', kind: 'bestMatch', surface: 'board', tone: 'positive', template: 'BOARD {A} {B}' },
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
    assert.ok(Number.isInteger(pw.score), `score is not an integer: ${pw.score}`);
  }
});

test('line template filled with nicknames', () => {
  const pack = dummyPack();
  const pw = generatePairwise(a, b, 'room1', pack);
  assert.ok(pw.line.includes('A') && pw.line.includes('B'));
});

test('★the two-person line NEVER comes from a superlative cell (order 0200 · art.4)', () => {
  /* 「오늘 제일 잘 맞는 짝」류는 **보드에서 1등을 뽑을 때** 쓰라고 쓴 문장이다.
   * 2인 화면에는 비교할 집단이 없으므로 그 문장은 **참이 아닌 판단**이다(헌법 제4조).
   * ⇒ 목록 밖 id 는 **어떤 ctx 로도** 안 뽑힌다는 것을 값으로 든다. */
  const pack = dummyPack();
  let picked = 0;
  for (let i = 0; i < 300; i++) {
    const line = generatePairwise(a, b, `ctx-${i}`, pack).line;
    assert.equal(line.includes('NO1'), false, `ctx-${i} picked a superlative cell`);
    if (line) picked++;
  }
  assert.equal(picked, 300, 'and the allowed one is always available');

  // ⛔풀이 비면 **폴백하지 않는다** — 빈 라인이 틀린 라인보다 낫다(제3·4조).
  const onlyBad = { chemistry: [{ id: 'c_bestMatch_pos_02', kind: 'bestMatch', tone: 'positive', template: 'NO1 {A} {B}' }] };
  assert.equal(generatePairwise(a, b, 'room1', onlyBad).line, '');
  // 옛 폴백(`tone==='positive'` → 전체)이 살아 있으면 위 단언이 깨진다.
  const otherKinds = { chemistry: [{ id: 'c_mvp_pos_01', kind: 'mvp', tone: 'positive', template: 'MVP {A}' }] };
  assert.equal(generatePairwise(a, b, 'room1', otherKinds).line, '');

  // ★축 자체를 값으로 — 엔진은 **콘텐츠 id 를 모른다**(그게 이 회차의 이동이다).
  assert.deepEqual([...PAIR_SURFACES], ['pair', 'both']);
  assert.ok(Object.isFrozen(PAIR_SURFACES));
  /* ⚠️주석에는 이동 사유로 id 가 적혀 있다 — **코드에만** 없어야 한다(주석은 떼고 본다). */
  const src = readFileSync(new URL('./relationship.js', import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .split('\n').map((l) => l.replace(/(^|[^:])\/\/.*$/, '$1')).join('\n');
  assert.equal(/c_bestMatch_pos_/.test(src), false, 'a content cell id is still hard-coded in the engine');
});

test('★score and seed are untouched by the pool change (only `line` moves)', () => {
  /* 풀 크기가 바뀌면 **고르는 문장**이 바뀌지만 `rand()` 호출 수는 그대로다(끝에 한 번).
   * ⇒ `score`·`seed`·`band`·`elementRelation` 은 팩과 **무관**해야 한다 — 값으로 든다. */
  const withPack = generatePairwise(a, b, 'room1', dummyPack());
  const noPack = generatePairwise(a, b, 'room1');
  for (const k of ['score', 'seed', 'band', 'elementRelation']) {
    assert.deepEqual(withPack[k], noPack[k], `${k} must not depend on the line pool`);
  }
  assert.equal(noPack.line, '', 'no pack -> no line');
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
  for (const pw of pairs) assert.ok(Number.isInteger(pw.score), `score is not an integer: ${pw.score}`);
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
  assert.ok(Number.isInteger(r.score), `report score is not an integer: ${r.score}`);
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
