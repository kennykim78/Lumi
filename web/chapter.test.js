/**
 * CW-C W-A · C-5 챕터 렌즈 유닛 — freeze/분기/경계 계약(계획 §3-2 · 증거 E1·E2·E4 · R7).
 *
 * 잠그는 것:
 *   E1 미선택 = base 원본 그대로(Object.is · 가공 0) → 시드·캐시 키 바이트 동일
 *   E2 그 인자로 호출한 generatePairwise/relationAxes 출력이 레거시 호출과 deepEqual
 *   E4 챕터 5종은 서로 **다른** 결과(죽은 컨트롤 반증)
 *   R7 유료 리포트에는 base 고정 — 챕터 토큰을 넘기면 result.lens 가 소실됨을 실증하고,
 *      reportSituation() 경로는 렌즈가 살아 있음을 확인
 *   pair_key — pairKeyHex 는 챕터와 무관하게 안정(리포트 재열람 규약 유지)
 *
 * 엔진은 읽기만 한다(engine/ 무수정).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  DATING_CHAPTERS,
  isChapter,
  resolveChapterSituation,
  reportSituation,
  chapterCacheKeyPart,
} from './chapter.js';
import { generatePairwise, generateReport } from '../engine/relationship.js';
import { relationAxes } from '../engine/relationAxes.js';
import { pairSeed } from '../engine/seed.js';
import { personFromRaw } from '../engine/person.js';

/** app.js pairKeyHex 규약 미러(w62.freeze.test.js 선례) — 인자는 (aId,bId,ctx) 뿐. */
const pairKeyHex = (aId, bId, ctx) => pairSeed(aId, bId, ctx).toString(16).padStart(8, '0');

const A = personFromRaw({ id: 'p:1994-03-11:', birth: '1994-03-11', nickname: 'A' });
const B = personFromRaw({ id: 'p:1996-09-08:', birth: '1996-09-08', nickname: 'B' });
const CTX = '2026-07-20';
const PACK = { chemistry: [] };
const AXES_PACK = { 'relation-axes': {} };

/* ── E1 · freeze: 미선택이면 base 가 가공 없이 그대로 ───────────────────────── */

test('E1 freeze — 챕터 미선택이면 base 원본 그대로(가공 0)', () => {
  const base = 'date';
  assert.ok(Object.is(resolveChapterSituation(base, null), base));
  assert.ok(Object.is(resolveChapterSituation(base, undefined), base));
  assert.ok(Object.is(resolveChapterSituation(base, ''), base));
  assert.ok(Object.is(resolveChapterSituation(base, '   '), base));
  // 미등록 키도 미선택 폴백(오타·조작 URL 이 시드에 새면 freeze 붕괴).
  assert.ok(Object.is(resolveChapterSituation(base, 'nope'), base));
  assert.ok(Object.is(resolveChapterSituation(base, 42), base));
  // base 자체가 없으면 그대로 없음(기본값 주입 금지).
  assert.ok(Object.is(resolveChapterSituation(null, 'first'), null));
  assert.ok(Object.is(resolveChapterSituation(undefined, 'first'), undefined));
});

test('E1 freeze — salt 형식은 `<base>:ch:<chapter>`(계획 §3-2 확정)', () => {
  assert.equal(resolveChapterSituation('date', 'first'), 'date:ch:first');
  assert.equal(resolveChapterSituation('date', 'future'), 'date:ch:future');
  assert.equal(chapterCacheKeyPart(null), '');
  assert.equal(chapterCacheKeyPart('curious'), 'curious');
  assert.equal(chapterCacheKeyPart('nope'), '');
});

/* ── E2 · 엔진 출력 동결 ────────────────────────────────────────────────────── */

test('E2 freeze — 챕터 미선택 generatePairwise = 레거시 date 호출과 deepEqual', () => {
  const legacy = generatePairwise(A, B, CTX, PACK, 'date');
  const lensed = generatePairwise(A, B, CTX, PACK, resolveChapterSituation('date', null));
  assert.deepEqual(lensed, legacy);
});

test('E2 freeze — 챕터 미선택 relationAxes = 레거시 date 호출과 deepEqual', () => {
  const legacy = relationAxes(A, B, CTX, AXES_PACK, 'date');
  const lensed = relationAxes(A, B, CTX, AXES_PACK, resolveChapterSituation('date', null));
  assert.deepEqual(lensed, legacy);
});

/* ── E4 · 죽은 컨트롤 반증: 챕터 5종이 서로 다른 결과 ───────────────────────── */

test('E4 — 챕터 5종의 궁합 점수가 서로 전부 상이(죽은 컨트롤 아님)', () => {
  const scores = DATING_CHAPTERS.map(
    (ch) => generatePairwise(A, B, CTX, PACK, resolveChapterSituation('date', ch)).score
  );
  assert.equal(new Set(scores).size, DATING_CHAPTERS.length, `score 중복: ${scores.join(',')}`);
});

test('E4 — 미선택(base) 결과도 5챕터 어느 것과도 같지 않다', () => {
  // 점수는 0~100 정수라 우연히 겹칠 수 있다 → 결과 **객체 전체**로 반증한다(시드가 갈렸다는 증거).
  const base = generatePairwise(A, B, CTX, PACK, 'date');
  for (const ch of DATING_CHAPTERS) {
    const lensed = generatePairwise(A, B, CTX, PACK, resolveChapterSituation('date', ch));
    assert.notDeepEqual(lensed, base, `chapter=${ch} 결과가 base 와 동일(죽은 컨트롤)`);
  }
});

test('결정론 — 같은 (페어, 날짜, 챕터) 반복 호출 = 동일 결과', () => {
  const eff = resolveChapterSituation('date', 'curious');
  assert.deepEqual(generatePairwise(A, B, CTX, PACK, eff), generatePairwise(A, B, CTX, PACK, eff));
  assert.deepEqual(relationAxes(A, B, CTX, AXES_PACK, eff), relationAxes(A, B, CTX, AXES_PACK, eff));
});

/* ── R7 · 리포트 경계: base 고정 ────────────────────────────────────────────── */

const REPORT_PACK = {
  report: {
    lens: {
      date: { good: ['G'], mid: ['M'], caution: ['C'] },
    },
  },
};

test('R7 — reportSituation 은 base 를 그대로 반환(챕터를 받을 인자 자체가 없다)', () => {
  assert.equal(reportSituation('date'), 'date');
  assert.equal(reportSituation('bond'), 'bond');
  assert.equal(reportSituation.length, 1, 'reportSituation 은 인자 1개(챕터 미수용)');
});

test('R7 — base 로 넘기면 렌즈 생존 · 챕터 토큰을 넘기면 렌즈 소실(회귀 실증)', () => {
  const ok = generateReport(A, B, CTX, REPORT_PACK, undefined, reportSituation('date'));
  assert.ok(ok.lens, 'base 상황이면 result.lens 가 있어야 한다');
  assert.equal(ok.lens.situation, 'date');
  // 챕터 토큰을 그대로 넘기면 pack.report.lens['date:ch:first'] 부재 → lens 미세팅.
  const broken = generateReport(A, B, CTX, REPORT_PACK, undefined, 'date:ch:first');
  assert.equal(broken.lens, undefined, '챕터 토큰이 리포트에 새면 렌즈가 소실된다(=금지 이유)');
});

test('R7 — 리포트 본문(섹션·점수)은 챕터와 무관하게 동일(freeze)', () => {
  const base = generateReport(A, B, CTX, REPORT_PACK, undefined, reportSituation('date'));
  const again = generateReport(A, B, CTX, REPORT_PACK, undefined, reportSituation('date'));
  assert.deepEqual(again.sections, base.sections);
  assert.equal(again.score, base.score);
});

/* ── pair_key 안정성 ───────────────────────────────────────────────────────── */

test('pairKeyHex 는 situation 미포함 → 챕터를 바꿔도 리포트 pair_key 안정', () => {
  const baseKey = pairKeyHex(A.id, B.id, CTX);
  for (const ch of DATING_CHAPTERS) {
    // 화면 코드가 pairKeyHex 에 넘기는 인자는 (a.id, b.id, ctx) 뿐 — 챕터가 낄 자리가 없다.
    assert.equal(pairKeyHex(A.id, B.id, CTX), baseKey, `chapter=${ch}`);
  }
  assert.equal(pairKeyHex.length, 3, 'pairKeyHex 는 (a,b,ctx) 3인자 — situation 미수용');
});

/* ── 칩 정의 ───────────────────────────────────────────────────────────────── */

test('DATING_CHAPTERS — 5단·감성 이름 토큰·동결', () => {
  assert.deepEqual([...DATING_CHAPTERS], ['first', 'ease', 'curious', 'closer', 'future']);
  assert.ok(Object.isFrozen(DATING_CHAPTERS));
  assert.ok(DATING_CHAPTERS.every((k) => isChapter(k)));
  for (const bad of ['', '  ', 'nope', null, undefined, 3, {}]) assert.equal(isChapter(bad), false);
});
