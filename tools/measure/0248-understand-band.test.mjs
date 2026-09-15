/**
 * `0248` 조건 1-d·1-e 의 잠금 — ★**`{understand}` 밴드 규칙(07장 §4-1-2)이 자로 서 있다**(⛔배선 0).
 *
 * ⚠️보는 것: 나쁜 쪽을 고르나 · 한쪽이 빠지면 성립하는 쪽 · 둘 다 빠지면 **걸음이 안 선다** ·
 *    ★잘못된 꼴 셋을 **각각** 무나 · ★구현을 베끼지 않은 **독립 재계산**(`weakerSide`)과 같은가 · 읽기 셋을 **갈라** 세나.
 *    안 보는 것: 셋 중 어느 읽기가 장의 뜻인가(⛔감독 자리) · 제품 사용자 분포.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FAVOR_BANDS } from '../../engine/yongshin.js';
import { understandBand, WRONG, RANK, measure, offOf } from './0248-understand-band.mjs';

const dir = (band, value) => ({ band, value });
const rel = (a, b, cur = [null, null]) => ({
  directional: { aToB: a, bToA: b },
  current: { a: cur[0], b: cur[1] },
  natal: { aToB: null, bToA: null },
});

test('U1 ★규칙 — 나쁜 쪽 · 한쪽이면 성립하는 쪽 · 둘 다 없으면 **null**(걸음이 안 선다)', () => {
  assert.deepEqual(understandBand(rel(dir('good', 3), dir('caution', -1))), { band: 'caution', from: ['aToB', 'bToA'] });
  assert.deepEqual(understandBand(rel(dir('hard', -3), dir('smooth', 1))), { band: 'hard', from: ['aToB', 'bToA'] });
  assert.deepEqual(understandBand(rel(null, dir('neutral', 0))), { band: 'neutral', from: ['bToA'] });
  assert.deepEqual(understandBand(rel(dir('good', 3), dir('hard', -4)), { bOff: true }), { band: 'good', from: ['aToB'] });
  assert.deepEqual(understandBand(rel(null, null)), { band: null, from: [] });
  assert.deepEqual(understandBand(rel(dir('good', 3), dir('good', 4)), { aOff: true, bOff: true }), { band: null, from: [] });
  /* ★나쁨 순위는 `FAVOR_BANDS` 에서 **읽는다** — 첫 칸이 가장 좋고 끝 칸이 가장 나쁘다. */
  assert.equal(RANK[FAVOR_BANDS[0].band], FAVOR_BANDS.length - 1);
  assert.equal(RANK[FAVOR_BANDS[FAVOR_BANDS.length - 1].band], 0);
});

test('U2 ★★잘못된 꼴 셋을 **각각** 문다(합성 판 — 규칙과 다른 밴드를 낸다)', () => {
  /* ① current — 흐름 걸음의 재료를 가져가면 다른 답이 난다. */
  const r1 = rel(dir('good', 3), dir('good', 4), [{ band: 'hard' }, { band: 'hard' }]);
  assert.notEqual(WRONG.current(r1), understandBand(r1).band);
  /* ③ average — good(3) 과 hard(-4) 의 평균은 hard 가 아니다. */
  const r3 = rel(dir('good', 3), dir('hard', -4));
  assert.notEqual(WRONG.average(r3), understandBand(r3).band);
  /* ② pairScoreFold — 실측 표본에서 문다(pairScore 는 natal 칸이 있어야 선다). */
  const m = measure(200);
  for (const [k, v] of Object.entries(m.bites)) assert.ok(v > 0, `★잘못된 꼴 \`${k}\` 을 표본에서 못 문다 — 07장 §4-1-2 가 그 꼴을 안 막고 있다`);
  assert.equal(m.bitten, m.wrongForms);
});

test('U3 ★★독립 재계산 — 두 방향이 다 있을 때 규칙 밴드 = `weakerSide` 쪽 밴드', () => {
  const m = measure(300);
  assert.ok(m.bothPresent > 100, `두 방향이 다 있는 판이 ${m.bothPresent} 뿐이다 — 대조가 얇다`);
  assert.equal(m.weakerAgree, m.bothPresent, '★규칙이 `weakerSide` 와 다른 방향을 골랐다 — 구현이나 §4-1-2 둘 중 하나가 틀렸다');
});

test('U4 ★1-e 읽기 셋을 **갈라** 센다 — 셋이 한 수로 뭉치지 않는다 · 칸이 없으면 던진다', () => {
  const m = measure(300);
  for (const k of ['null', 'hour', 'precision']) {
    assert.ok(m.reading[k].one + m.reading[k].both <= m.pairs, `${k} 가 분모를 넘는다`);
  }
  /* ★ⓗ·ⓟ 는 ⓝ 를 포함한다(값이 없어도 빠진다) — 그래서 ⓝ 보다 작을 수 없다. */
  assert.ok(m.reading.hour.one + m.reading.hour.both >= m.reading.null.one + m.reading.null.both);
  assert.ok(m.reading.precision.one + m.reading.precision.both >= m.reading.null.one + m.reading.null.both);
  assert.notDeepEqual(m.reading.hour, m.reading.precision, '★두 읽기가 같은 수를 낸다 — 갈라 센 뜻이 없다');
  assert.throws(() => offOf({ input: {}, calendar: { precision: { month: 'full', day: 'full' } } }), /birthTime/);
  assert.throws(() => offOf({ input: { confidence: { birthTime: 'confirmed' } }, calendar: {} }), /precision/);
});
