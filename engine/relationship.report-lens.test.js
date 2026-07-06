/**
 * engine/relationship 카테고리 렌즈 — generateReport 6번째 optional situation.
 * 본문(sections/reasons/score/band/element/전 P9 섹션)을 바꾸지 않고 위에 얹는 프레이밍.
 * 게이트: situation 부재 → lens 미세팅(부재 경로 deep-equal freeze) · 존재 → focus 매핑·
 * 결정론·대칭·본문 불변 · 팩 부재 graceful. 더미 팩 인라인(content/ 무접촉).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateReport } from './relationship.js';

const a = { id: 'alice', nickname: 'A', birth: '1999-03-15', birthHour: 9 };
const b = { id: 'bob', nickname: 'B', birth: '1986-06-06' };

const BANDS = ['good', 'mid', 'caution'];
const p3 = (tag) => ({ intro: [`${tag}I {A}`], core: [`${tag}C`], action: [`${tag}A {B}`] });
const byBand3 = (tag) => Object.fromEntries(BANDS.map((bd) => [bd, p3(`${tag}_${bd}`)]));

/** 레거시 + P9 신규 + lens(bond/date/work) 전체 키. */
function fullReport() {
  const line = (t) => [`${t} {A} {B}`];
  const byBand = (tag) => Object.fromEntries(BANDS.map((bd) => [bd, [`${tag}_${bd} {A}&{B}`]]));
  return {
    summary: { good: ['{A}&{B} sg'], mid: ['{A}&{B} sm'], caution: ['{A}&{B} sc'] },
    strengths: { good: ['{A} stg'], mid: ['{A} stm'], caution: ['{A} stc'] },
    frictions: { good: ['{B} frg'], mid: ['{B} frm'], caution: ['{B} frc'] },
    advice: { good: ['{A}>{B} adg'], mid: ['{A}>{B} adm'], caution: ['{A}>{B} adc'] },
    reasons: {
      zodiac: { samhap: line('z1'), yukhap: line('z2'), chung: line('z3'), hyung: line('z4'), hae: line('z5'), none: line('z6') },
      element: { aFeedsB: line('e1'), bFeedsA: line('e2'), aControlsB: line('e3'), bControlsA: line('e4'), same: line('e5'), neutral: line('e6') },
      saju: { complement: line('s1'), partialComplement: line('s2'), amplify: line('s3'), neutral: line('s4') },
      star: { same: line('t1'), synergy: line('t2'), tension: line('t3'), neutral: line('t4') },
      tarot: { upright: line('u1'), reversed: line('u2') },
    },
    breakdown: { lead: ['LEAD {A}'], synth: ['SYNTH {B}'] },
    hero: byBand3('hero'),
    phases: { love: byBand3('love'), friend: byBand3('friend'), work: byBand3('work') },
    dialog: { recommend: byBand3('rec'), avoid: byBand3('avo') },
    forecast: { week: Object.fromEntries(BANDS.map((bd) => [bd, { observe: [`w_${bd} {A}`], advise: [`w2_${bd} {B}`] }])), month: Object.fromEntries(BANDS.map((bd) => [bd, { observe: [`m_${bd}`], advise: [`m2_${bd}`] }])) },
    hourHabit: { wood: p3('hw'), fire: p3('hf'), earth: p3('he'), metal: p3('hm'), water: p3('hwt') },
    numPair: { resonance: p3('nr'), harmony: p3('nh'), tension: p3('nt'), master: p3('nm') },
    lens: {
      bond: byBand('bond'),
      date: byBand('date'),
      work: byBand('work'),
    },
  };
}

const fullPack = () => ({ report: fullReport() });
/** lens 없는 팩(graceful 검증). */
function noLensPack() {
  const p = fullPack();
  delete p.report.lens;
  return p;
}

/* ── FREEZE: situation 부재 → lens 미세팅 · 본문 바이트 동일 ─────────────── */

test('LENS FREEZE: no situation deep-equals explicit undefined, no lens field', () => {
  const base = generateReport(a, b, 'report', fullPack());
  const explicit = generateReport(a, b, 'report', fullPack(), undefined, undefined);
  assert.deepEqual(explicit, base);
  assert.equal('lens' in base, false);
  assert.equal(base.lens, undefined);
});

test('LENS FREEZE: body (score/sections/reasons/phases...) identical with or without situation', () => {
  const base = generateReport(a, b, 'report', fullPack());
  const withSit = generateReport(a, b, 'report', fullPack(), undefined, 'bond');
  assert.equal(withSit.score, base.score);
  assert.equal(withSit.band, base.band);
  assert.deepEqual(withSit.element, base.element);
  assert.deepEqual(withSit.sections, base.sections);
  assert.deepEqual(withSit.reasons, base.reasons);
  assert.deepEqual(withSit.phases, base.phases);
  assert.deepEqual(withSit.hero, base.hero);
  assert.deepEqual(withSit.dialog, base.dialog);
  assert.deepEqual(withSit.forecast, base.forecast);
  assert.deepEqual(withSit.numPair, base.numPair);
  assert.deepEqual(withSit.hourHabit, base.hourHabit);
  // 렌즈만 추가.
  assert.ok(withSit.lens);
});

/* ── 렌즈 존재 · focus 매핑 ──────────────────────────────────────────── */

test('LENS: situation=bond sets lens {situation:bond, focus:friend, text non-empty}', () => {
  const r = generateReport(a, b, 'report', fullPack(), undefined, 'bond');
  assert.equal(r.lens.situation, 'bond');
  assert.equal(r.lens.focus, 'friend');
  assert.ok(r.lens.text.length > 0);
  // {A}{B} 치환 완료(토큰 미잔존).
  assert.equal(r.lens.text.includes('{A}'), false);
  assert.equal(r.lens.text.includes('{B}'), false);
});

test('LENS: focus mapping date->love, work->work', () => {
  const d = generateReport(a, b, 'report', fullPack(), undefined, 'date');
  assert.equal(d.lens.focus, 'love');
  const w = generateReport(a, b, 'report', fullPack(), undefined, 'work');
  assert.equal(w.lens.focus, 'work');
});

test('LENS: focus is always a real phases key (love/friend/work)', () => {
  for (const sit of ['bond', 'date', 'work']) {
    const r = generateReport(a, b, 'report', fullPack(), undefined, sit);
    assert.ok(['love', 'friend', 'work'].includes(r.lens.focus));
  }
});

/* ── 결정론 · 대칭 ──────────────────────────────────────────────────── */

test('LENS: deterministic — same (a,b,ctx,situation) twice deep-equal', () => {
  const r1 = generateReport(a, b, 'report', fullPack(), undefined, 'bond');
  const r2 = generateReport(a, b, 'report', fullPack(), undefined, 'bond');
  assert.deepEqual(r1.lens, r2.lens);
});

test('LENS: symmetric — (a,b) and (b,a) same lens', () => {
  const r1 = generateReport(a, b, 'report', fullPack(), undefined, 'date');
  const r2 = generateReport(b, a, 'report', fullPack(), undefined, 'date');
  assert.deepEqual(r1.lens, r2.lens);
});

/* ── graceful: 팩에 lens 없음 · 미지원 상황 ─────────────────────────── */

test('LENS graceful: no pack.report.lens -> lens unset even with situation', () => {
  const r = generateReport(a, b, 'report', noLensPack(), undefined, 'bond');
  assert.equal('lens' in r, false);
  assert.equal(r.lens, undefined);
});

test('LENS graceful: no pack.report at all -> lens unset even with situation', () => {
  const r = generateReport(a, b, 'report', undefined, undefined, 'bond');
  assert.equal('lens' in r, false);
});

test('LENS graceful: situation absent from lens (bored/party) -> lens unset', () => {
  const r = generateReport(a, b, 'report', fullPack(), undefined, 'party');
  assert.equal('lens' in r, false);
});

/* ── 격리 스트림: 렌즈가 본문 rng 순서에 미영향(다른 situation 도 본문 동일) ── */

test('LENS isolation: bond vs date share identical body, only lens differs', () => {
  const bond = generateReport(a, b, 'report', fullPack(), undefined, 'bond');
  const date = generateReport(a, b, 'report', fullPack(), undefined, 'date');
  assert.deepEqual(bond.sections, date.sections);
  assert.deepEqual(bond.reasons, date.reasons);
  assert.equal(bond.score, date.score);
  assert.notDeepEqual(bond.lens, date.lens);
});
