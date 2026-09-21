/**
 * `web/v2StepKeys.js` 잠금 — ★**지도가 재료표와 같은가**(09장 §3 꼬리 · 판정 `0275` ■1).
 *
 * ★**대조군은 지도를 안 거친다**(상수 ⑩) — `material()` × `stepKeys()` 로 **다시 계산**해서 댄다.
 *   ⛔지도를 불러 기대값을 만들면 「같은 코드로 같은 답」이라 0 을 잠근다.
 *
 * ⚠️★**왜 제품이 재료표를 직접 안 쓰나** — 재료표는 `tools/` 에 있고 **배포되지 않는다**.
 *   그래서 제품은 지도를 들고, **이 자가 둘을 붙인다**. 재료표가 움직이면 여기서 운다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { material } from '../tools/measure/0234-step-material.mjs';
import { stepKeys } from '../tools/measure/0238-order-copy.mjs';
import { INSTRUMENTS } from '../engine/plan.js';
import {
  STEP_INSTRUMENTS, Q1_TODAY, INVITE_BY_INSTRUMENT, INSTRUMENT_BY_INSTRUMENT,
  STEP2_QUESTION_BY_INSTRUMENT, stepKeysFor,
} from './v2StepKeys.js';

/** 재료표에서 (슬롯, 이름) → 팩 키 를 **다시 계산**한다. ⛔지도를 안 본다. */
function fromMaterial() {
  const table = material(400).table;
  const keys = stepKeys();
  const rows = table.map((r, i) => ({ slot: String(r.slot), name: String(r.name), key: keys[i] }));
  const find = (slot, nameEnds) => {
    const hit = rows.filter((r) => r.slot === slot && (nameEnds === null || r.name.endsWith(nameEnds)));
    assert.equal(hit.length, 1, `재료표에서 ${slot}${nameEnds ? ' · ' + nameEnds : ''} 이 ${hit.length} 건 — 1 이어야 한다`);
    return hit[0].key;
  };
  return { find, rows };
}

test('K1 ★★지도의 모든 키가 재료표에서 **다시 계산한 것**과 같다', () => {
  const { find } = fromMaterial();
  assert.equal(Q1_TODAY, find('{q1}', 'today'), '{q1} · today 가 다르다');
  for (const inst of STEP_INSTRUMENTS) {
    assert.equal(INVITE_BY_INSTRUMENT[inst], find('{invite}', inst), `{invite} · ${inst} 가 다르다`);
    assert.equal(INSTRUMENT_BY_INSTRUMENT[inst], find('{instrument}', inst), `{instrument} · ${inst} 가 다르다`);
  }
  /* ★걸음 ② 질문의 **비대칭** — dice 만 {q2}(today), 나머지 셋은 갈음 슬롯(09장 §3). */
  assert.equal(STEP2_QUESTION_BY_INSTRUMENT.dice, find('{q2}', 'today'), 'dice 의 걸음 ② 가 {q2}·today 가 아니다');
  assert.equal(STEP2_QUESTION_BY_INSTRUMENT.pendulum, find('{q_pend}', null));
  assert.equal(STEP2_QUESTION_BY_INSTRUMENT.crystal, find('{q_crystal}', null));
  assert.equal(STEP2_QUESTION_BY_INSTRUMENT.almanac, find('{q_almanac}', null));
});

test('K2 도구 우주가 엔진과 같다 — 지도만 늘어나지 않는다', () => {
  assert.deepEqual([...STEP_INSTRUMENTS], [...INSTRUMENTS],
    '★지도의 도구와 `engine/plan.js` 의 도구가 갈렸다 — 한쪽만 고쳤다');
  for (const m of [INVITE_BY_INSTRUMENT, INSTRUMENT_BY_INSTRUMENT, STEP2_QUESTION_BY_INSTRUMENT]) {
    assert.deepEqual(Object.keys(m).sort(), [...STEP_INSTRUMENTS].sort(), '★지도 한 칸의 도구 집합이 다르다');
  }
});

test('K3 ★모르는 도구는 던진다 — 그럴듯한 폴백으로 안 덮는다', () => {
  assert.throws(() => stepKeysFor('nope'), /unknown instrument/);
  const k = stepKeysFor('crystal');
  assert.equal(k.step1.q, Q1_TODAY);
  assert.equal(k.step1.invite, INVITE_BY_INSTRUMENT.crystal);
  assert.equal(k.step2.instrument, INSTRUMENT_BY_INSTRUMENT.crystal);
  assert.equal(k.step2.q, STEP2_QUESTION_BY_INSTRUMENT.crystal);
});

test('K4 ★열여섯 키가 서로 다르다 — 한 칸을 두 자리에 쓰지 않았다', () => {
  const all = [Q1_TODAY, ...Object.values(INVITE_BY_INSTRUMENT),
    ...Object.values(INSTRUMENT_BY_INSTRUMENT), ...Object.values(STEP2_QUESTION_BY_INSTRUMENT)];
  assert.equal(all.length, 13, '★키 수가 13(=1+4+4+4)이 아니다');
  assert.equal(new Set(all).size, all.length, '★같은 팩 키가 두 자리에 앉았다');
});
