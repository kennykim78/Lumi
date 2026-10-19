/**
 * 윤달 「몰라요」 ∧ 두 후보 × 관계 — **평달로 채우지 않는다** 잠금(판정 `0362 §9-3` L4 · 03장 §1 · 11장 §2-b · 07장 §4).
 *
 * 자:
 *   LP1 ★두 후보인 A × 상대 — 관계층이 합친 트레이스(공통 기둥)에서 읽는다 ⇒ A 쪽 원국·일주를 읽는 방향
 *       (`natal.bToA` · `directional.bToA`)이 **null** · A 의 자가 없으니 `aToB` 둘도 null · 흐름 걸음 null.
 *       대조: 같은 날 평달 후보 양력 한 벌로 부르면 `directional.bToA` 가 **선다**(자가 실제로 무는지).
 *   LP2 ★양력 사람 — 관계 = `relationJudgment(sajuProfile …)`(정의대로 다시 계산 · 앞 판의 식) 과 바이트 동일
 *       (시 없음 · 시 있음 · 상대 시 있음).
 *   LP3 `natalSupport` — `counts: null` 이면 null · `counts` 가 없으면(undefined) 여전히 던진다(모르면 터진다).
 *   LP4 `relationJudgment` — 일주 `null` 인 쪽을 읽는 방향만 null · 다른 방향은 그대로 선다.
 *   LP5 대칭 — 두 후보인 사람이 B 자리에 와도 그쪽을 읽는 방향(`aToB` · `natal.aToB`)이 null.
 *
 * ⚠️★**이 자가 못 보는 것**: 959 쌍 전수 · 면 넷 · 화면 끝단 글자 — 원자료 `_workspace/0362/L4/`(sweep) ·
 *   화면 경로는 `web/v2CoupleLeapUnknown.test.js` · `when` 하나(2026-10-15).
 * ⚠️엔진 파일이라 코드 문자열에 한글을 안 쓴다(불변 #1).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judgePair } from './judge.js';
import { sajuProfile } from './saju.js';
import { relationJudgment, natalSupport } from './relation-judgment.js';
import { lunarToSolar } from './lunar.js';
import { LUNAR_TABLE } from '../locale/kr/lunarTable.js';

const WHEN = '2026-10-15';
const J = (x) => JSON.stringify(x);

/* 음력 1941-06-01 · 윤달 몰라요 → 두 후보(표에서 다시 묻는다 · 손으로 날짜를 적지 않는다). */
const LUNAR = '1941-06-01';
const r = lunarToSolar(LUNAR_TABLE, { y: 1941, m: 6, d: 1, leap: null });
const LEAP_UNKNOWN = {
  birth: r.dates[0], calendar: 'lunar', leapMonth: null, lunarDate: LUNAR, birthCandidates: [r.dates[0], r.dates[1]],
};
const THEM = { birth: '1990-05-15' };

test('LP0 fixture is a two-candidate day', () => {
  assert.equal(r.status, 'ok');
  assert.equal(r.dates.length, 2, 'fixture must be a two-candidate lunar day');
});

test('LP1 two candidates as A -> directions reading A natal are null (no normal-month fill)', () => {
  const p = judgePair(LEAP_UNKNOWN, THEM, WHEN);
  assert.equal(p.a.judgment.strength.band, 'uncertain');
  assert.equal(p.relation.natal.bToA, null, 'natal.bToA read the normal-month natal');
  assert.equal(p.relation.directional.bToA, null, 'directional.bToA read the normal-month day pillar');
  assert.equal(p.relation.natal.aToB, null);
  assert.equal(p.relation.directional.aToB, null);
  assert.equal(p.relation.flowStep, null);
  // positive control — the same partner against the normal-month solar date alone does stand
  const solo = judgePair({ birth: r.dates[0] }, THEM, WHEN);
  assert.ok(solo.relation.directional.bToA, 'control: bToA must stand for a single solar trace');
  assert.ok(solo.relation.natal.bToA, 'control: natal.bToA must stand for a single solar trace');
});

test('LP2 solar people -> relation byte-identical to sajuProfile-based relation (definition recomputed)', () => {
  const cases = [
    [{ birth: '1990-05-12' }, { birth: '1993-08-21' }],
    [{ birth: '1990-05-12', hour: 10 }, { birth: '1993-08-21' }],
    [{ birth: '1985-12-24', hour: 23 }, { birth: '2000-01-01', hour: 0 }],
    [{ birth: '1941-06-25' }, { birth: '1941-07-24', hour: 14 }],
    [{ birth: '1940-01-06' }, { birth: '1990-05-15' }],
  ];
  for (const [a, b] of cases) {
    const got = judgePair(a, b, WHEN);
    const ya = got.a.judgment.yongshin;
    const yb = got.b.judgment.yongshin;
    const want = relationJudgment(
      { natal: sajuProfile(a.birth, a.hour), judgment: ya },
      { natal: sajuProfile(b.birth, b.hour), judgment: yb },
      { date: WHEN, context: null },
    );
    assert.equal(J(got.relation), J(want), `relation drifted for ${J(a)} x ${J(b)}`);
  }
});

test('LP3 natalSupport: counts null -> null · counts undefined -> throws', () => {
  const judgment = judgePair({ birth: '1990-05-12' }, THEM, WHEN).a.judgment.yongshin;
  assert.ok(judgment, 'fixture judgment must exist');
  assert.equal(natalSupport(judgment, { counts: null, pillarCount: 2, pillars: { day: null } }), null);
  assert.throws(() => natalSupport(judgment, { pillarCount: 3, pillars: { day: [0, 0] } }), TypeError);
});

test('LP4 relationJudgment: only the direction reading the null day is null', () => {
  const pa = judgePair({ birth: '1990-05-12' }, { birth: '1993-08-21' }, WHEN);
  const a = { natal: sajuProfile('1990-05-12'), judgment: pa.a.judgment.yongshin };
  const b = { natal: sajuProfile('1993-08-21'), judgment: pa.b.judgment.yongshin };
  assert.ok(a.judgment && b.judgment, 'fixture: both judgments must exist');
  const full = relationJudgment(a, b, { date: WHEN });
  const aBlind = { natal: { counts: null, pillarCount: 2, pillars: { day: null } }, judgment: a.judgment };
  const half = relationJudgment(aBlind, b, { date: WHEN });
  assert.equal(half.directional.bToA, null);
  assert.equal(half.natal.bToA, null);
  assert.equal(J(half.directional.aToB), J(full.directional.aToB), 'aToB reads B natal only - must not move');
  assert.equal(J(half.natal.aToB), J(full.natal.aToB));
  assert.equal(half.flowStep, null);
});

test('LP5 two candidates as B -> directions reading B natal are null', () => {
  const p = judgePair(THEM, LEAP_UNKNOWN, WHEN);
  assert.equal(p.relation.directional.aToB, null);
  assert.equal(p.relation.natal.aToB, null);
  assert.equal(p.relation.directional.bToA, null, 'B has no yongshin - bToA has no ruler');
});
