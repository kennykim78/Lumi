/**
 * engine/relationship P9 — 유료 리포트 신구조(신규 섹션 조립·facts·breakdown·hourHabit·
 * numPair·forecast). 핵심 게이트: 레거시 4섹션+reasons 바이트 동결 + 신규 섹션 결정론·
 * 대칭·graceful·조립 파트 독립·시주 조건부·forecast 주키 격리·facts 한글 0.
 * 더미 팩 인라인(content/ 무접촉).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateReport } from './relationship.js';
import { relationAxisKeys } from './relationAxes.js';

// alice < bob → 정렬상 first=alice. hourHabit(self=first) 검증 위해 alice 에 birthHour.
const a = { id: 'alice', nickname: 'A', birth: '1999-03-15', birthHour: 9 };
const b = { id: 'bob', nickname: 'B', birth: '1986-06-06' };
// 생시 없는 페어(hourHabit 부재 검증용).
const a2 = { id: 'alice', nickname: 'A', birth: '1999-03-15' };

const BANDS = ['good', 'mid', 'caution'];
const p3 = (tag) => ({
  intro: [`${tag}INTRO {A}`, `${tag}INTRO2 {A}`],
  core: [`${tag}CORE`, `${tag}CORE2`],
  action: [`${tag}ACTION {B}`, `${tag}ACTION2 {B}`],
});
const p2 = (tag) => ({ observe: [`${tag}OBS {A}`], advise: [`${tag}ADV {B}`] });
const byBand3 = (tag) => Object.fromEntries(BANDS.map((bd) => [bd, p3(`${tag}_${bd}`)]));
const byBand2 = (tag) => Object.fromEntries(BANDS.map((bd) => [bd, p2(`${tag}_${bd}`)]));

/** 레거시 report(4섹션 + reasons) — P9 신규 키 없음. */
function legacyReport() {
  const line = (t) => [`${t} for {A} and {B}`];
  return {
    summary: { good: ['{A}&{B} sg'], mid: ['{A}&{B} sm'], caution: ['{A}&{B} sc'] },
    strengths: { good: ['{A} stg'], mid: ['{A} stm'], caution: ['{A} stc'] },
    frictions: { good: ['{B} frg'], mid: ['{B} frm'], caution: ['{B} frc'] },
    advice: { good: ['{A}>{B} adg'], mid: ['{A}>{B} adm'], caution: ['{A}>{B} adc'] },
    reasons: {
      zodiac: { samhap: line('z_samhap'), yukhap: line('z_yukhap'), chung: line('z_chung'), hyung: line('z_hyung'), hae: line('z_hae'), none: line('z_none') },
      element: { aFeedsB: line('e_aFeedsB'), bFeedsA: line('e_bFeedsA'), aControlsB: line('e_aCtl'), bControlsA: line('e_bCtl'), same: line('e_same'), neutral: line('e_neu') },
      saju: { complement: line('s_comp'), partialComplement: line('s_part'), amplify: line('s_amp'), neutral: line('s_neu') },
      star: { same: line('st_same'), synergy: line('st_syn'), tension: line('st_ten'), neutral: line('st_neu') },
      tarot: { upright: line('t_up'), reversed: line('t_rev') },
    },
  };
}

/** 레거시 + P9 신규 전체 키. */
function fullReport() {
  return {
    ...legacyReport(),
    breakdown: { lead: ['LEAD {A}'], synth: ['SYNTH {B}'] },
    hero: byBand3('hero'),
    phases: { love: byBand3('love'), friend: byBand3('friend'), work: byBand3('work') },
    dialog: { recommend: byBand3('rec'), avoid: byBand3('avo') },
    forecast: { week: byBand2('week'), month: byBand2('month') },
    hourHabit: {
      wood: p3('h_wood'), fire: p3('h_fire'), earth: p3('h_earth'), metal: p3('h_metal'), water: p3('h_water'),
    },
    numPair: { resonance: p3('n_res'), harmony: p3('n_harm'), tension: p3('n_ten'), master: p3('n_mas') },
  };
}

const legacyPack = () => ({ report: legacyReport() });
const fullPack = () => ({ report: fullReport() });

/* ── FREEZE: 레거시 출력 바이트 동결(신규 팩 유무 불문) ─────────────────── */

test('P9 FREEZE: legacy sections/reasons/score/band/element byte-identical (legacy vs full pack)', () => {
  const legacy = generateReport(a, b, 'report', legacyPack());
  const full = generateReport(a, b, 'report', fullPack());
  assert.deepEqual(full.sections, legacy.sections);
  assert.deepEqual(full.reasons, legacy.reasons);
  assert.equal(full.score, legacy.score);
  assert.equal(full.band, legacy.band);
  assert.deepEqual(full.element, legacy.element);
});

test('P9 FREEZE: forecast asOf does NOT alter legacy sections/reasons nor other new sections', () => {
  const r1 = generateReport(a, b, 'report', fullPack(), '2026-07-01');
  const r2 = generateReport(a, b, 'report', fullPack(), '2026-11-20');
  // asOf 는 forecast 스트림 키에만 영향.
  assert.deepEqual(r1.sections, r2.sections);
  assert.deepEqual(r1.reasons, r2.reasons);
  assert.equal(r1.hero, r2.hero);
  assert.deepEqual(r1.phases, r2.phases);
  assert.deepEqual(r1.dialog, r2.dialog);
  assert.equal(r1.numPair, r2.numPair);
  assert.equal(r1.hourHabit, r2.hourHabit);
});

/* ── 신규 섹션 결정론·대칭 ─────────────────────────────────────────── */

test('P9: new sections deterministic 100x (with asOf)', () => {
  const first = generateReport(a, b, 'report', fullPack(), '2026-07-01');
  for (let i = 0; i < 100; i++) {
    assert.deepEqual(generateReport(a, b, 'report', fullPack(), '2026-07-01'), first);
  }
});

test('P9: full report symmetric (a,b)==(b,a)', () => {
  assert.deepEqual(
    generateReport(a, b, 'report', fullPack(), '2026-07-01'),
    generateReport(b, a, 'report', fullPack(), '2026-07-01')
  );
});

/* ── graceful: 신규 팩 부재 → 신규 섹션 필드 생략 ───────────────────────── */

test('P9 graceful: legacy pack -> hero/phases/dialog/forecast/hourHabit/numPair/header omitted', () => {
  const r = generateReport(a, b, 'report', legacyPack());
  for (const k of ['hero', 'phases', 'dialog', 'forecast', 'hourHabit', 'numPair', 'header']) {
    assert.equal(k in r, false, `${k} should be omitted`);
  }
  // facts/breakdown 는 pack.report 있으면 present(순수 데이터).
  assert.ok(r.facts && typeof r.facts.zodiacA === 'number');
  assert.ok(Array.isArray(r.breakdown) && r.breakdown.length === 5);
});

test('P9 graceful: no pack at all -> only legacy fields, all P9 fields omitted', () => {
  const r = generateReport(a, b, 'report');
  for (const k of ['facts', 'breakdown', 'header', 'hero', 'phases', 'dialog', 'forecast', 'hourHabit', 'numPair']) {
    assert.equal(k in r, false, `${k} should be omitted without pack`);
  }
  assert.deepEqual(r.sections, []);
  assert.deepEqual(r.reasons, []);
});

test('P9 graceful: partial pack (only hero) -> hero present, others omitted', () => {
  const r = generateReport(a, b, 'report', { report: { ...legacyReport(), hero: byBand3('hero') } });
  assert.equal(typeof r.hero, 'string');
  assert.ok(r.hero.length > 0);
  assert.equal('phases' in r, false);
  assert.equal('numPair' in r, false);
});

/* ── 조립 파트 독립성(레버 2) ─────────────────────────────────────── */

test('P9: assembled section joins intro+core+action from their own pools', () => {
  const r = generateReport(a, b, 'report', fullPack());
  const band = r.band;
  // hero 는 hero_<band>INTRO/CORE/ACTION 마커를 각 파트에서 하나씩 포함.
  assert.ok(r.hero.includes(`hero_${band}INTRO`), r.hero);
  assert.ok(r.hero.includes(`hero_${band}CORE`), r.hero);
  assert.ok(r.hero.includes(`hero_${band}ACTION`), r.hero);
  // {A}{B} 치환 완료(잔여 토큰 0).
  assert.ok(!r.hero.includes('{A}') && !r.hero.includes('{B}'));
  assert.ok(r.hero.includes('A') && r.hero.includes('B'));
});

test('P9: missing one part pool -> that part skipped, others intact', () => {
  const pack = fullPack();
  // 모든 band 의 hero.core 제거 → core 마커 없어야, intro/action 은 유지.
  for (const bd of BANDS) delete pack.report.hero[bd].core;
  const r = generateReport(a, b, 'report', pack);
  assert.ok(r.hero.includes('INTRO'));
  assert.ok(r.hero.includes('ACTION'));
  assert.ok(!r.hero.includes('CORE'));
});

test('P9: dialog has recommend + avoid assembled from single stream', () => {
  const r = generateReport(a, b, 'report', fullPack());
  const band = r.band;
  assert.ok(r.dialog.recommend.includes(`rec_${band}`));
  assert.ok(r.dialog.avoid.includes(`avo_${band}`));
  assert.notEqual(r.dialog.recommend, r.dialog.avoid);
});

test('P9: phases has love/friend/work independently assembled', () => {
  const r = generateReport(a, b, 'report', fullPack());
  const band = r.band;
  assert.ok(r.phases.love.includes(`love_${band}`));
  assert.ok(r.phases.friend.includes(`friend_${band}`));
  assert.ok(r.phases.work.includes(`work_${band}`));
});

/* ── 시주(hourHabit) 조건부 ───────────────────────────────────────── */

test('P9 hourHabit: emitted only when self(first) has birthHour (pillarCount===4)', () => {
  const withHour = generateReport(a, b, 'report', fullPack()); // alice has birthHour:9
  assert.equal(typeof withHour.hourHabit, 'string');
  assert.ok(withHour.hourHabit.length > 0);
  // 시주 오행 키 중 하나의 마커(h_<element>) 포함.
  assert.ok(/h_(wood|fire|earth|metal|water)/.test(withHour.hourHabit), withHour.hourHabit);

  const noHour = generateReport(a2, b, 'report', fullPack()); // no birthHour on first
  assert.equal('hourHabit' in noHour, false);
});

/* ── forecast 주키 격리 ───────────────────────────────────────────── */

test('P9 forecast: deterministic per asOf; different asOf may change forecast only', () => {
  const w1 = generateReport(a, b, 'report', fullPack(), '2026-07-01').forecast;
  const w1b = generateReport(a, b, 'report', fullPack(), '2026-07-01').forecast;
  assert.deepEqual(w1, w1b); // 같은 asOf → 동일
  // 다른 주/월 → 스트림 키 변동(콘텐츠 존재). 마커는 여전히 week/month 프리픽스.
  const w2 = generateReport(a, b, 'report', fullPack(), '2026-09-15').forecast;
  const band = generateReport(a, b, 'report', fullPack()).band;
  assert.ok(w1.week.includes(`week_${band}`) && w2.week.includes(`week_${band}`));
  assert.ok(w1.month.includes(`month_${band}`));
});

test('P9 forecast: no asOf -> fixed (non-temporal) but present + deterministic', () => {
  const r1 = generateReport(a, b, 'report', fullPack());
  const r2 = generateReport(a, b, 'report', fullPack());
  assert.deepEqual(r1.forecast, r2.forecast);
  assert.equal(typeof r1.forecast.week, 'string');
  assert.equal(typeof r1.forecast.month, 'string');
});

/* ── facts / breakdown (레버 6·7) ─────────────────────────────────── */

test('P9 facts: pure indices/keys, symmetric, Hangul-free across whole report', () => {
  const r = generateReport(a, b, 'report', fullPack(), '2026-07-01');
  const f = r.facts;
  assert.equal(typeof f.zodiacA, 'number');
  assert.equal(typeof f.zodiacB, 'number');
  assert.ok(['wood', 'fire', 'earth', 'metal', 'water'].includes(f.elementA));
  assert.equal(typeof f.starA, 'string');
  assert.equal(typeof f.lifePathA, 'number');
  // symmetric: (a,b)==(b,a) facts identical.
  assert.deepEqual(f, generateReport(b, a, 'report', fullPack(), '2026-07-01').facts);
  // Dummy pack is ASCII-only, so any Hangul in engine output would be engine-injected (forbidden).
  const dump = JSON.stringify(r);
  const hasHangul = [...dump].some((ch) => {
    const c = ch.charCodeAt(0);
    return (c >= 0xac00 && c <= 0xd7a3) || (c >= 0x1100 && c <= 0x11ff) || (c >= 0x3130 && c <= 0x318f);
  });
  assert.ok(!hasHangul, 'engine must not emit Hangul');
});

test('P9 breakdown: 5 axes with valid direction, matches relationAxisKeys order', () => {
  const r = generateReport(a, b, 'report', fullPack());
  const keys = relationAxisKeys(a, b, 'report');
  assert.equal(r.breakdown.length, 5);
  assert.deepEqual(r.breakdown.map((x) => x.axis), keys.map((k) => k.axis));
  for (const item of r.breakdown) {
    assert.ok(['up', 'flat', 'down'].includes(item.direction));
    assert.equal(typeof item.key, 'string');
  }
});

test('P9 breakdown: deterministic + symmetric', () => {
  assert.deepEqual(
    generateReport(a, b, 'report', fullPack()).breakdown,
    generateReport(b, a, 'report', fullPack()).breakdown
  );
});

/* ── header (점수 분해 서술) ──────────────────────────────────────── */

test('P9 header: assembled from breakdown lead+synth when pool present', () => {
  const r = generateReport(a, b, 'report', fullPack());
  assert.ok(r.header.includes('LEAD') && r.header.includes('SYNTH'));
  assert.ok(!r.header.includes('{A}') && !r.header.includes('{B}'));
});

/* ── numPair 공명키 ───────────────────────────────────────────────── */

test('P9 numPair: assembled from a resonance key, deterministic', () => {
  const r1 = generateReport(a, b, 'report', fullPack());
  const r2 = generateReport(a, b, 'report', fullPack());
  assert.equal(r1.numPair, r2.numPair);
  assert.ok(r1.numPair.length > 0);
  // exactly one of the 4 resonance-key markers appears (tags: n_res|n_harm|n_ten|n_mas).
  assert.ok(/n_(res|harm|ten|mas)/.test(r1.numPair), r1.numPair);
});
