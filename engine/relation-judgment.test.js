/**
 * **07장 관계 판단 잠금**(2026-09-07 · 지시 `0192` 조건 2).
 *
 * 자 다섯:
 *   R1 ★**대칭** — A·B 를 바꿔 넣으면 방향 둘이 **정확히 뒤집힌다**(더도 덜도 아니게).
 *   R2 ★**같은 사람 둘** — `natal.aToB` = 자기 원국의 (용신+희신) 개수.
 *   R3 ★**방향이 실제로 갈린다** — 안 갈리면 이 장이 있을 이유가 없다(죽은 축 방지).
 *   R4 **합산 0 · 문구 0 · context 는 값에 안 쓰인다**(계약을 출력이 말한다).
 *   R5 ★**모르면 안 낸다** — 용신 없는 쪽의 방향은 `null`(0 이 아니다).
 *
 * ⚠️ **이 잠금이 못 보는 것**: 「이 관계 판단이 맞는가」(1차 출처 없음) · 면(context)별 가중(09장 뒤) ·
 *   옛 `relationship.js` 점수와의 관계(그건 조건 3 의 측정이다).
 *
 * ⚠️엔진 파일이라 코드에 한글을 안 쓴다(불변 #1).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sajuProfile } from './saju.js';
import { strengthOf } from './strength.js';
import { judge } from './yongshin.js';
import { relationJudgment, natalSupport, pairScore, PAIR_WEIGHT } from './relation-judgment.js';

const person = (birth, hour) => {
  const [y, m, d] = birth.split('-').map(Number);
  const natal = sajuProfile(birth, hour);
  const strength = strengthOf(natal, { y, m, d, hour });
  return { natal, judgment: judge(natal, strength), strength };
};

const A = person('1992-12-31', 7);
const B = person('1985-12-25', 12);
const DATE = '2026-08-05';

test('R1 ★swapping the two people flips both directions exactly — nothing else moves', () => {
  const ab = relationJudgment(A, B, { date: DATE });
  const ba = relationJudgment(B, A, { date: DATE });
  assert.deepEqual(ba.natal.aToB, ab.natal.bToA);
  assert.deepEqual(ba.natal.bToA, ab.natal.aToB);
  assert.deepEqual(ba.directional.aToB, ab.directional.bToA);
  assert.deepEqual(ba.directional.bToA, ab.directional.aToB);
  assert.deepEqual(ba.current.a, ab.current.b);
  assert.deepEqual(ba.current.b, ab.current.a);
});

test('R2 ★the same person twice — support counts their own chart', () => {
  const same = relationJudgment(A, A, { date: DATE });
  const c = A.natal.counts;
  const expected = (c[A.judgment.el] || 0) + (c[A.judgment.hee] || 0);
  assert.equal(same.natal.aToB.count, expected);
  assert.deepEqual(same.natal.aToB, same.natal.bToA, 'a chart is symmetric with itself');
  assert.equal(same.natal.aToB.total, A.natal.pillarCount * 2);
  // 자기 자신과도 방향값은 같아야 한다(같은 판단 · 같은 일주).
  assert.deepEqual(same.directional.aToB, same.directional.bToA);
});

test('R3 ★the two directions actually diverge — otherwise this whole chapter is one number', () => {
  /* 방향이 늘 같으면 「이 사람이 내게」와 「내가 이 사람에게」를 나눌 이유가 없다.
   * ⇒ 실제로 갈리는 쌍을 값으로 든다(측정: `_workspace/0192/pairs.md`). */
  const r = relationJudgment(A, B, { date: DATE });
  const natalDiffers = r.natal.aToB.count !== r.natal.bToA.count;
  const dirDiffers = r.directional.aToB.value !== r.directional.bToA.value;
  assert.ok(natalDiffers || dirDiffers, 'this sampled pair must show the asymmetry');
  // 그리고 용신이 서로 다르다는 것이 그 이유다.
  assert.notEqual(A.judgment.el, B.judgment.el);
});

test('R4 no combined score, no text, and context is carried but unused', () => {
  const r = relationJudgment(A, B, { date: DATE, context: 'work' });
  assert.equal(r.why.combinedScore, null, 'the chapter does not add the two sides together yet');
  assert.equal(r.why.context, 'work');
  assert.equal(r.why.contextUsed, false);
  // 면을 바꿔도 값은 한 글자도 안 바뀐다 — 「받아 두기만 한다」가 계약이다.
  const other = relationJudgment(A, B, { date: DATE, context: 'date' });
  assert.deepEqual({ ...other, why: null }, { ...r, why: null });
  // 문장 0 — 출력 어디에도 문자열 뜻이 없다(키와 밴드 이름뿐).
  // ★`flowStep` = 07장 §4-1-3 가산 필드(`0334 §3` C1ⓑ · 밴드 이름과 수만 · 문장 0) — 값은 `relation-flowstep.test.js` 가 문다.
  assert.deepEqual(Object.keys(r).sort(), ['current', 'directional', 'flowStep', 'natal', 'why']);
});

test('R6 ★the second-class score is derived, symmetric, and NOT normalised (ch.07 s4 · order 0196)', () => {
  const r = relationJudgment(A, B, { date: DATE });
  const s = pairScore(r);
  assert.deepEqual(Object.keys(s), ['value', 'why']);
  assert.deepEqual(Object.keys(s.why).sort(), ['directionalSum', 'natalFill', 'weakerSide', 'weight']);

  /* ★식을 **베끼지 말고 정의대로 다시** 세운다 — 베끼면 「같은 코드로 같은 답」이라 0 을 잠근다. */
  const nf = (100 * (r.natal.aToB.count + r.natal.bToA.count)) / (r.natal.aToB.total + r.natal.bToA.total);
  const ds = (100 * (r.directional.aToB.value + r.directional.bToA.value + 8)) / 16;
  assert.ok(Math.abs(s.why.natalFill - nf) < 1e-9);
  assert.ok(Math.abs(s.why.directionalSum - ds) < 1e-9);
  assert.ok(Math.abs(s.value - (0.5 * nf + 0.5 * ds)) < 1e-9);
  assert.equal(s.why.weight, PAIR_WEIGHT.natal);
  assert.deepEqual({ ...PAIR_WEIGHT }, { natal: 0.5, directional: 0.5 });

  // ★대칭 — 점수는 두 방향을 **합쳐서** 만들었으니 a↔b 를 바꿔도 같아야 한다.
  assert.equal(pairScore(relationJudgment(B, A, { date: DATE })).value, s.value);
  // ⓓ 는 **표지**다 — 덜 좋은 쪽의 값이 실제로 두 방향의 최솟값인가.
  assert.equal(s.why.weakerSide.value, Math.min(r.directional.aToB.value, r.directional.bToA.value));
  assert.ok(['a', 'b'].includes(s.why.weakerSide.side));

  /* ⚠️★**정규화 0** — `natalFill` 은 원국 8+8 칸 중 (용신+희신) 개수라 100 에 잘 안 닿는다.
   *   실측 최대 78.6(1,000쌍 · `_workspace/0196/score-candidates.md`). 「100 이 없다」가 사실이다. */
  assert.ok(s.value >= 0 && s.value <= 100);
  assert.equal(s.why.natalFill <= 100, true);
  // ⛔날짜를 안 읽는다 — 방이 열려 있는 동안 순위가 안 흔들린다(헌법 5-b).
  assert.equal(pairScore(relationJudgment(A, B, { date: '2030-01-01' })).value, s.value);
});

test('R7 ★no judgment on one side -> no score (null, not 0)', () => {
  const U = person('1940-01-06', undefined);
  assert.equal(U.judgment, null);
  assert.equal(pairScore(relationJudgment(U, A, { date: DATE })), null);
  assert.equal(pairScore(relationJudgment(A, U, { date: DATE })), null);
  // 그리고 이 점수는 **트레이스 밖의 파생**이다 — `relationJudgment` 출력엔 여전히 점수가 없다.
  const r = relationJudgment(A, B, { date: DATE });
  assert.equal(r.why.combinedScore, null);
  assert.equal('score' in r, false);
  assert.equal('value' in r, false);
});

test('R5 ★an unknown judgment yields null on that side — not zero', () => {
  const U = person('1940-01-06', undefined);          // band uncertain -> judgment null
  assert.equal(U.judgment, null);
  const r = relationJudgment(U, A, { date: DATE });
  assert.equal(r.natal.aToB, null, 'the unknown side cannot count support');
  assert.ok(r.natal.bToA, 'but the known side still can');
  /* ★분모는 **상대 원국의 자리 수**다 — 생시 없는 상대면 6 이지 8 이 아니다.
   *   ⚠️이 한 줄은 뮤테이션이 시켰다: 이게 없을 때 `total: 8` 로 박은 M6 가 **살아남았다**. */
  assert.equal(r.natal.bToA.total, 6, 'U has no hour: six slots, not eight');
  assert.equal(r.directional.aToB, null);
  assert.ok(r.directional.bToA);
  assert.equal(r.current.a, null);
  assert.ok(r.current.b);
  assert.equal(natalSupport(null, A.natal), null);
});
