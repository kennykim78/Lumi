/**
 * **신강약 채점 잠금**(2026-09-06 · 지시 `0188` 조건 2 · spec-v2 05장 §1·§6).
 *
 * 자 넷:
 *   W1 ★**손검산 12** — `_workspace/0188/hand-12.md` 에 **코드보다 먼저** 적힌 값(바깥 앵커).
 *      ⚠️1차 출처가 아니다 — **규칙의 손 적용**이다(05장 §7-3). 그래도 「구현이 자기를 채점한 것」은 아니다.
 *   W2 **수는 한 곳에서만** 나온다(`WEIGHTS`·`BANDS`) — §8 이 한 곳을 바꾸게.
 *   W3 **시주 없음** = 자리를 분모에서 뺀다 · ⛔재정규화 0 · 문턱만 내린다(§6).
 *   W4 ★**월지 후보 둘**(§6)이 실제로 도는가 — 안 도는 코드는 잠긴 것이 아니다.
 *
 * ⚠️ **이 잠금이 못 보는 것**: 「이 수가 옳은가」(수는 전부 초안 · §7 측정 뒤 감독이 정한다) ·
 *   용신(다음 파일) · 표현층(없다) · 1차 출처(이 층엔 없다 — 그래서 손검산이 자다).
 *
 * ⚠️엔진 파일이라 코드에 한글을 안 쓴다(불변 #1).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sajuProfile } from './saju.js';
import { strengthOf, monthBranchCandidates, WEIGHTS, BANDS } from './strength.js';

/** `_workspace/0188/hand-12.md` 표 그대로 — [생일, 생시, 점수, 밴드]. */
const HAND12 = [
  ['1950-01-20', undefined, 14, 'weak'],
  ['1964-09-07', 23, 23, 'weak'],
  ['1975-01-01', 6, 25, 'weak'],
  ['1980-06-15', undefined, 38, 'balanced'],
  ['1985-12-25', 12, 43, 'balanced'],
  ['1992-12-31', 7, 15, 'weak'],
  ['1999-03-03', undefined, 50, 'strong'],
  ['2003-08-08', 18, 43, 'balanced'],
  ['2010-10-10', undefined, 2, 'weak'],
  ['2016-02-04', 3, 14, 'weak'],
  ['2024-07-07', undefined, 19, 'weak'],
  ['2030-02-18', 0, 42, 'balanced'],
];

const at = (birth, hour) => {
  const [y, m, d] = birth.split('-').map(Number);
  return strengthOf(sajuProfile(birth, hour), { y, m, d, hour });
};

test('W1 ★the hand-scored twelve — written before the code existed', () => {
  for (const [birth, hour, score, band] of HAND12) {
    const s = at(birth, hour);
    assert.equal(s.score, score, `${birth} @${hour} score`);
    assert.equal(s.band, band, `${birth} @${hour} band`);
  }
  // 손검산이 세 밴드를 다 덮는지 — 한 밴드만 있으면 밴드 경계를 안 본 것이다.
  const bands = new Set(HAND12.map((h) => h[3]));
  assert.deepEqual([...bands].sort(), ['balanced', 'strong', 'weak']);
});

test('W2 ★every number comes from WEIGHTS/BANDS — one place to change (05 §8)', () => {
  assert.deepEqual(Object.keys(WEIGHTS).sort(),
    ['dayBranch', 'hourBranch', 'hourStem', 'monthBranch', 'monthStem', 'root', 'yearBranch', 'yearStem']);
  // 05장 §1-a 표를 값으로 — 표가 바뀌면 여기가 먼저 운다.
  assert.deepEqual(WEIGHTS.monthBranch, [30, 18]);
  assert.deepEqual(WEIGHTS.dayBranch, [14, 8]);
  assert.deepEqual(WEIGHTS.hourBranch, [10, 6]);
  assert.deepEqual(WEIGHTS.yearBranch, [6, 3]);
  assert.deepEqual(WEIGHTS.monthStem, [8, 5]);
  assert.deepEqual(WEIGHTS.hourStem, [6, 4]);
  assert.deepEqual(WEIGHTS.yearStem, [4, 2]);
  assert.equal(WEIGHTS.root, 3);
  assert.deepEqual(BANDS.withHour, { strong: 58, balanced: 42 });
  assert.deepEqual(BANDS.noHour, { strong: 49, balanced: 35 });
  // ★점수는 자리별 점수의 합이어야 한다 — 어디선가 상수가 새로 더해지면 여기서 갈린다.
  for (const [birth, hour] of HAND12) {
    const s = at(birth, hour);
    const fromParts = s.parts.reduce((a, p) => a + p.pts, 0) + s.rooted.length * WEIGHTS.root;
    assert.equal(s.score, fromParts, `${birth}: score must equal parts + rooting`);
  }
});

test('W3 ★no hour = fewer rows, NOT a rescaled score (05 §6)', () => {
  const withHour = at('1985-12-25', 12);
  const without = at('1985-12-25', undefined);
  assert.equal(withHour.hourMissing, false);
  assert.equal(without.hourMissing, true);
  // 시주 자리 둘이 사라진다(시간·시지) — parts 개수로 든다.
  assert.equal(withHour.parts.length, 7);
  assert.equal(without.parts.length, 5);
  assert.ok(without.parts.every((p) => !p.slot.startsWith('hour')));
  // ⛔재정규화 금지 — 점수는 **줄어든 채로** 나가야 한다(늘리면 모르는 것을 채우는 것이다).
  assert.ok(without.score < withHour.score, 'the score must drop, not be scaled back up');
  // 대신 문턱이 내려간다: 같은 43 점이 생시 있으면 balanced, 없으면 balanced(35~48) — 경계를 값으로 본다.
  assert.equal(BANDS.noHour.strong < BANDS.withHour.strong, true);
  assert.equal(BANDS.noHour.balanced < BANDS.withHour.balanced, true);
});

test('W4 ★the two-candidate path actually runs — a term day without an hour is ambiguous', () => {
  /* ⚠️손검산 12 는 이 경로를 **하나도 안 태운다**(전부 후보 하나) ⇒ W1 만 있으면 죽은 코드가 잠긴다.
   *   여기서 절(節) 날 + 생시 없음을 직접 태운다. */
  const c = monthBranchCandidates(2000, 2, 4, undefined);   // 입춘일
  assert.equal(c.length, 2, 'a term day spans two month branches');
  assert.deepEqual(c, [1, 2], 'chuk before the term, in after it');
  const s = at('2000-02-04', undefined);
  assert.equal(s.why.candidates, 2);
  assert.equal(s.why.scores.length, 2);
  assert.equal(s.why.bands.length, 2);

  // 생시를 주면 후보가 하나로 정해진다 — §6 이 「생시 없음」을 조건으로 다는 이유.
  assert.deepEqual(monthBranchCandidates(2000, 2, 4, 21), [1]);
  assert.deepEqual(monthBranchCandidates(2000, 2, 4, 22), [2]);
  assert.equal(at('2000-02-04', 22).why.candidates, 1);

  // ★밴드가 갈리면 `uncertain` — 실측으로 그런 날이 있다(1940-01-06: balanced ↔ weak).
  const u = at('1940-01-06', undefined);
  assert.equal(u.band, 'uncertain');
  assert.deepEqual(u.why.bands, ['balanced', 'weak']);
  // 밴드가 같으면 그 밴드를 그대로 쓴다(그것도 후보 둘이다).
  const same = at('1940-03-06', undefined);
  assert.equal(same.why.candidates, 2);
  assert.equal(same.band, 'weak');
});

test('W5 the output shape is the contract (05 §1 · order 0188)', () => {
  const s = at('1992-12-31', 7);
  assert.deepEqual(Object.keys(s).sort(), ['band', 'hourMissing', 'method', 'parts', 'rooted', 'score', 'why']);
  assert.equal(s.method, 'eokbu-score');
  for (const p of s.parts) {
    assert.deepEqual(Object.keys(p).sort(), ['el', 'kind', 'pts', 'slot']);
    assert.ok(['same', 'gen', 'none'].includes(p.kind));
  }
  // ⛔판단은 사실 객체 밖에 있다(제1·2조) — sajuProfile 에 얹지 않았다.
  assert.equal(sajuProfile('1992-12-31', 7).strength, undefined);
});
