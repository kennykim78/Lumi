/**
 * engine/relationship — 대화 스타일 파일럿(O6) generateReport 배선 + freeze.
 * 계약: report.dialogWhen 부재/미매치 → dialog 출력 레거시 base 픽과 바이트 동일(freeze).
 * 매치 시 그 조건 셀 사용(격리 스트림·본문 rng 미영향). 같은 밴드라도 축 조합 다르면 다른 셀(O6 완료판정).
 * 더미 팩 인라인(content/ 무접촉).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateReport, generatePairwise } from './relationship.js';
import { relationAxisKeys } from './relationAxes.js';

const a = { id: 'alice', nickname: 'A', birth: '1999-03-15' };
const b = { id: 'bob', nickname: 'B', birth: '1986-06-06' };

const BANDS = ['good', 'mid', 'caution'];
const p3 = (tag) => ({ intro: [`${tag}I {A}`], core: [`${tag}C`], action: [`${tag}A {B}`] });
const byBand3 = (tag) => Object.fromEntries(BANDS.map((bd) => [bd, p3(`${tag}_${bd}`)]));

/** dialog(+ 나머지 필수 섹션) 있는 base 팩(dialogWhen 없음). */
function basePack() {
  const line = (t) => [`${t} {A} {B}`];
  return {
    report: {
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
      hero: byBand3('hero'),
      phases: { love: byBand3('love'), friend: byBand3('friend'), work: byBand3('work') },
      dialog: { recommend: byBand3('rec'), avoid: byBand3('avo') },
      numPair: { resonance: p3('nr'), harmony: p3('nh'), tension: p3('nt'), master: p3('nm') },
    },
  };
}

const clone = (o) => JSON.parse(JSON.stringify(o));
/** dialogWhen 추가한 팩(주어진 cells). */
function packWith(cells) {
  const p = basePack();
  p.report.dialogWhen = cells;
  return p;
}

/* ── FREEZE: dialogWhen 부재/미매치/빈배열 → dialog 바이트 동일(레거시) ── */

test('DIALOGWHEN FREEZE: no dialogWhen deep-equals non-matching dialogWhen (full result)', () => {
  const base = generateReport(a, b, 'report', basePack());
  const miss = generateReport(a, b, 'report', packWith([{ when: { zodiac: '__nope__' }, recommend: p3('W_rec'), avoid: p3('W_avo') }]));
  assert.deepEqual(miss, base); // 미매치 → 추가 코드 no-op(전체 결과 동일)
});

test('DIALOGWHEN FREEZE: empty dialogWhen array deep-equals no dialogWhen', () => {
  const base = generateReport(a, b, 'report', basePack());
  const empty = generateReport(a, b, 'report', packWith([]));
  assert.deepEqual(empty, base);
});

test('DIALOGWHEN FREEZE: dialog base pick byte-identical regardless of a non-matching *When pool', () => {
  const base = generateReport(a, b, 'report', basePack());
  const miss = generateReport(a, b, 'report', packWith([{ when: { band: '__x__' }, recommend: p3('X'), avoid: p3('Y') }]));
  assert.deepEqual(miss.dialog, base.dialog);
});

/* ── 매치 시 조건 셀 사용 · 본문 rng 미영향 ─────────────────────────── */

test('DIALOGWHEN: unconditional cell (when:{}) overrides base dialog', () => {
  const base = generateReport(a, b, 'report', basePack());
  const uncond = generateReport(a, b, 'report', packWith([{ when: {}, recommend: p3('UNC_rec'), avoid: p3('UNC_avo') }]));
  assert.notDeepEqual(uncond.dialog, base.dialog);
  assert.ok(uncond.dialog.recommend.startsWith('UNC_rec'));
  assert.ok(uncond.dialog.avoid.startsWith('UNC_avo'));
  // {A}{B} 치환 완료.
  assert.equal(uncond.dialog.recommend.includes('{A}'), false);
  assert.equal(uncond.dialog.avoid.includes('{B}'), false);
});

test('DIALOGWHEN isolation: matched dialog does not shift other sections (body identical to base)', () => {
  const base = generateReport(a, b, 'report', basePack());
  const uncond = generateReport(a, b, 'report', packWith([{ when: {}, recommend: p3('UNC_rec'), avoid: p3('UNC_avo') }]));
  assert.equal(uncond.score, base.score);
  assert.equal(uncond.band, base.band);
  assert.deepEqual(uncond.sections, base.sections);
  assert.deepEqual(uncond.reasons, base.reasons);
  assert.deepEqual(uncond.phases, base.phases);
  assert.deepEqual(uncond.hero, base.hero);
  assert.deepEqual(uncond.numPair, base.numPair);
  assert.notDeepEqual(uncond.dialog, base.dialog); // dialog 만 갈림
});

/* ── 결정론 · 대칭 ──────────────────────────────────────────────────── */

test('DIALOGWHEN: deterministic — same inputs twice deep-equal', () => {
  const pack = packWith([{ when: {}, recommend: p3('D_rec'), avoid: p3('D_avo') }]);
  assert.deepEqual(generateReport(a, b, 'report', clone(pack)).dialog, generateReport(a, b, 'report', clone(pack)).dialog);
});

test('DIALOGWHEN: symmetric — (a,b) and (b,a) same dialog', () => {
  const cells = [
    { when: { zodiac: 'samhap' }, recommend: p3('SAM_rec'), avoid: p3('SAM_avo') },
    { when: { element: 'aFeedsB' }, recommend: p3('AFB_rec'), avoid: p3('AFB_avo') },
    { when: { band: 'good' }, recommend: p3('G_rec'), avoid: p3('G_avo') },
    { when: {}, recommend: p3('U_rec'), avoid: p3('U_avo') },
  ];
  const r1 = generateReport(a, b, 'report', packWith(clone(cells)));
  const r2 = generateReport(b, a, 'report', packWith(clone(cells)));
  assert.deepEqual(r1.dialog, r2.dialog);
});

/* ── O6 완료판정: 같은 밴드라도 축 조합 다르면 다른 dialog 셀 ─────────── */

/** 6 원소키 각각 고유 텍스트의 dialogWhen 셀(element 만 조건 → 페어당 정확히 1 매치). */
function elementCells() {
  const keys = ['aFeedsB', 'bFeedsA', 'aControlsB', 'bControlsA', 'same', 'neutral'];
  return keys.map((k) => ({ when: { element: k }, recommend: p3(`EL_${k}_rec`), avoid: p3(`EL_${k}_avo`) }));
}
const elementKeyOf = (x, y) => relationAxisKeys(x, y, 'report').find((k) => k.axis === 'element').key;

test('O6 completion: same band, different element axis -> different dialog cell', () => {
  const A = { id: 'fixedA', birth: '1988-08-08' };
  // 고정 A 대비 B 후보를 훑어 (band, elementKey) 를 수집 → 같은 band·다른 elementKey 두 페어 탐색.
  const byBand = {}; // band -> Map(elementKey -> B)
  for (let y = 1980; y <= 1999 && !ready(byBand); y++) {
    for (let m = 1; m <= 12; m++) {
      const birth = `${y}-${String(m).padStart(2, '0')}-15`;
      const B = { id: `b_${y}_${m}`, birth };
      if (B.id === A.id) continue;
      const band = generatePairwise(A, B, 'report').band;
      const ek = elementKeyOf(A, B);
      (byBand[band] ||= new Map());
      if (!byBand[band].has(ek)) byBand[band].set(ek, B);
    }
  }
  const band = Object.keys(byBand).find((bd) => byBand[bd].size >= 2);
  assert.ok(band, 'expected a band covering >=2 distinct element keys');
  const [B1, B2] = [...byBand[band].values()].slice(0, 2);
  assert.notEqual(elementKeyOf(A, B1), elementKeyOf(A, B2)); // 축 조합 상이
  assert.equal(generatePairwise(A, B1, 'report').band, generatePairwise(A, B2, 'report').band); // 같은 밴드

  const pack = packWith(elementCells());
  const d1 = generateReport(A, B1, 'report', clone(pack)).dialog;
  const d2 = generateReport(A, B2, 'report', clone(pack)).dialog;
  assert.notDeepEqual(d1, d2); // 같은 밴드라도 다른 dialog 셀
});

function ready(byBand) {
  return Object.values(byBand).some((m) => m.size >= 2);
}
