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
/* ★★**박아 둔 판본을 내렸다**(2026-09-22 · `0288` ③) — 팩이 **지금 장의 주소**로 옮겨 왔다.
   ⇒ 재료표·키를 **지금 장**으로 읽는다(⛔판본 섞기 0 · 글자는 마이그레이션 전후 바이트 동일). */
import { keysOf } from '../tools/measure/0214-copy-budget.mjs';
import { INSTRUMENTS } from '../engine/plan.js';
import {
  STEP_INSTRUMENTS, Q1_TODAY, Q3_TODAY, INVITE_BY_INSTRUMENT, INSTRUMENT_BY_INSTRUMENT,
  STEP2_QUESTION_BY_INSTRUMENT, stepKeysFor,
} from './v2StepKeys.js';

/**
 * 재료표에서 (슬롯, 이름) → 팩 키 를 **다시 계산**한다. ⛔지도를 안 본다.
 *
 * ⚠️★★**키는 「지금 장」으로 편다**(2026-09-21 · `0282` §3 에서 드러났다).
 *   앞 판은 `0238-order-copy.stepKeys()` 를 썼는데 그것은 **발주 번호를 지키려고 옛 장**
 *   (`0253` 이전 · `{attract}` 5 갈래 · 230)에 고정돼 있다. 재료표는 **지금 장**(229)이라
 *   자리로 짝지으면 `{attract}` 행 **뒤부터 한 칸씩** 어긋난다.
 *   ⛔**이 자가 초록이었던 것은 옳아서가 아니라** 오늘 면 슬롯이 전부 그 행 **앞**이라서다 —
 *   슬롯 하나만 뒤로 가면 조용히 틀린다. ⇒ 판본을 맞추고, **행 수가 같은지 먼저 묻는다**.
 */
function fromMaterial() {
  const table = material(400).table;
  const keys = keysOf().filter((k) => k.startsWith('step.'));
  assert.equal(table.length, keys.length,
    `★재료표 ${table.length} 행 ↔ 키 ${keys.length} — 같은 장으로 편 것이 아니다(자리 짝이 깨진다)`);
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
  assert.equal(Q3_TODAY, find('{q3}', 'today'), '{q3} · today 가 다르다');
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

/* ★★걸음 ④ 신호·풀이(2026-09-28 · `0309 §9-4 (c)` · 감독 지적: 「④ 신호 매핑이 없어 보인다」 — 실측 **없었다**).
   09장 §2 46행: 오늘 ④ 는 `agree` 3 갈래 × 슬롯 2(`step.signal-interp.10~12` · 52~54(`0288`) → **37~39**(`0332`)).
   ⛔지도를 안 거치고 재료표 이름(「… · 오늘 ④ · <agree>」)에서 다시 계산해 댄다. */
test('K5 ★★걸음 ④ `{signal}`·`{interp}` × agree 3 — 재료표에서 다시 계산한 키와 같다', async () => {
  const { SIGNAL_STEP4_BY_AGREE, INTERP_STEP4_BY_AGREE } = await import('./v2StepKeys.js');
  const { find } = fromMaterial();
  assert.ok(SIGNAL_STEP4_BY_AGREE && INTERP_STEP4_BY_AGREE, '★걸음 ④ 신호·풀이 지도가 없다');
  for (const agree of ['align', 'cross', 'open']) {
    assert.equal(SIGNAL_STEP4_BY_AGREE[agree], find('{signal}', `오늘 ④ · ${agree}`), `{signal} ④ · ${agree}`);
    assert.equal(INTERP_STEP4_BY_AGREE[agree], find('{interp}', `오늘 ④ · ${agree}`), `{interp} ④ · ${agree}`);
  }
  assert.deepEqual(Object.keys(SIGNAL_STEP4_BY_AGREE).sort(), ['align', 'cross', 'open']);
  assert.deepEqual(Object.keys(INTERP_STEP4_BY_AGREE).sort(), ['align', 'cross', 'open']);
});

/* ★★걸음 ① 풀이 · 만세력 시주 빈 자리 한 줄(2026-09-28 · `0311 §5` 2-a · 2-e).
   ⛔지도를 안 거치고 재료표 이름(「{interp} · 오늘 ① · <strength>」 · 「{precisionNote} · birthTime」)에서 다시 계산한다.
   ★strength 갈래는 **재료표가 센 것**을 쓴다(지도의 키 목록으로 돌지 않는다 — 그러면 지도가 스스로를 잰다). */
test('K6 ★★걸음 ① `{interp}` × strength · 만세력 `{precisionNote}` birthTime — 재료표에서 다시 계산한 키와 같다', async () => {
  const { INTERP_STEP1_BY_STRENGTH, PRECISION_BIRTHTIME } = await import('./v2StepKeys.js');
  const { find, rows } = fromMaterial();
  const strengths = rows.filter((r) => r.slot === '{interp}' && r.name.includes('오늘 ① · '))
    .map((r) => r.name.split(' · ').pop());
  assert.equal(strengths.length, 4, `★재료표 오늘 ① {interp} 가 ${strengths.length} 갈래(09장 §2 「오늘 ①4」)`);
  assert.deepEqual(Object.keys(INTERP_STEP1_BY_STRENGTH).sort(), [...strengths].sort(), '★걸음 ① 지도의 strength 집합이 재료표와 다르다');
  for (const s of strengths) {
    assert.equal(INTERP_STEP1_BY_STRENGTH[s], find('{interp}', `오늘 ① · ${s}`), `{interp} ① · ${s}`);
  }
  assert.equal(PRECISION_BIRTHTIME, find('{precisionNote}', 'birthTime'), '{precisionNote} · birthTime');
});

/* ★윤달 「몰라요」 만세력 한 줄(0360 §9 D-5 · O1) — 재료표 「{precisionNote} · calendar 윤달」에서 다시 계산한다. */
test('K6b 만세력 `{precisionNote}` calendar 윤달 — 재료표에서 다시 계산한 키와 같다', async () => {
  const { PRECISION_LEAP } = await import('./v2StepKeys.js');
  const { find } = fromMaterial();
  assert.equal(PRECISION_LEAP, find('{precisionNote}', 'calendar 윤달'), '{precisionNote} · calendar 윤달');
});

/* ★★uncertain 날 null 칸 둘(2026-09-29 · `0317 §5 A` · §6 4) — 09장 §2 가 행 **끝에** 붙였다:
   `{interp}` 오늘 ② (uncertain × null) 1 · `{final}` (open × null) 1.
   ⛔지도를 안 거치고 재료표 이름(「… · 오늘 ② · null」 · 「open × null」)에서 다시 계산한다.
   ★기존 키 번호가 안 움직였는지도 든다 — 새 키는 그 행의 **마지막 번호**여야 한다. */
test('K7 ★★uncertain null 칸 둘 — `{interp}` 오늘 ② · null · `{final}` open × null 이 재료표와 같고 행 끝이다', async () => {
  const { INTERP_STEP2_BY_BAND, FINAL_BY_AGREE_BAND } = await import('./v2StepKeys.js');
  const { find, rows } = fromMaterial();
  assert.equal(INTERP_STEP2_BY_BAND.null, find('{interp}', '오늘 ② · null'), '{interp} ② · null');
  assert.equal(FINAL_BY_AGREE_BAND.open.null, find('{final}', 'open × null'), '{final} open × null');
  const last = (prefix) => rows.filter((r) => r.key.startsWith(prefix)).map((r) => r.key).pop();
  assert.equal(INTERP_STEP2_BY_BAND.null, last('step.signal-interp.'), '★null 칸이 행 끝이 아니다(기존 번호가 밀렸다)');
  assert.equal(FINAL_BY_AGREE_BAND.open.null, last('step.final.'), '★null 칸이 행 끝이 아니다(기존 번호가 밀렸다)');
});
