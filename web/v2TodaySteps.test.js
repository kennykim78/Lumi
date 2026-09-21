/**
 * `web/screens/v2-today-steps.js` 잠금 — ★**화면에 나간 글자 == 팩 값**(판정 `0275` ■2-④).
 *
 * ★**대조군은 로더도 화면도 안 거친다**(상수 ⑩) — `fs.readFileSync` 로 팩을 **따로** 읽고,
 *   키는 **재료표에서 다시 계산**한다. ⛔`stepTexts()` 를 불러 기대값을 만들면 0 을 잠근다.
 *
 * ⚠️★**안 보는 것**: 실제 브라우저 렌더 · CSS · 컴프와의 픽셀. 이 자가 드는 것은 **글자**다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { material } from '../tools/measure/0234-step-material.mjs';
import { stepKeys } from '../tools/measure/0238-order-copy.mjs';
import { INSTRUMENTS } from '../engine/plan.js';
import { stepTexts } from './screens/v2-today-steps.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

/** ⛔로더를 안 거치고 디스크에서 직접 읽는다. */
const packFromDisk = () => JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));

/** ⛔지도를 안 거치고 재료표에서 다시 계산한다. */
function expectedTexts(pack, instrument) {
  const table = material(400).table;
  const keys = stepKeys();
  const rows = table.map((r, i) => ({ slot: String(r.slot), name: String(r.name), key: keys[i] }));
  const key = (slot, ends) => {
    const hit = rows.filter((r) => r.slot === slot && (ends === null || r.name.endsWith(ends)));
    assert.equal(hit.length, 1, `재료표에서 ${slot} 이 ${hit.length} 건`);
    return hit[0].key;
  };
  /* ★09장 §3 배치를 **여기서 다시 적는다** — 제품 지도를 안 본다(그게 대조의 뜻이다). */
  const q2Key = instrument === 'dice'
    ? key('{q2}', 'today')
    : key(`{q_${instrument === 'pendulum' ? 'pend' : instrument}}`, null);
  return {
    step1: { q: pack[key('{q1}', 'today')], invite: pack[key('{invite}', instrument)] },
    step2: { instrument: pack[key('{instrument}', instrument)], q: pack[q2Key] },
  };
}

test('S1 ★★도구 넷 각각 — 화면 글자가 **디스크 팩 값**과 바이트 동일', () => {
  const pack = packFromDisk();
  let checked = 0;
  for (const inst of INSTRUMENTS) {
    const got = stepTexts(pack, inst);
    const want = expectedTexts(pack, inst);
    assert.equal(got.step1.q, want.step1.q, `${inst}: 걸음 ① 질문이 다르다`);
    assert.equal(got.step1.invite, want.step1.invite, `${inst}: {invite} 가 다르다`);
    assert.equal(got.step2.instrument, want.step2.instrument, `${inst}: {instrument} 가 다르다`);
    assert.equal(got.step2.q, want.step2.q, `${inst}: 걸음 ② 질문이 다르다`);
    for (const v of [got.step1.q, got.step1.invite, got.step2.instrument, got.step2.q]) {
      assert.equal(typeof v, 'string');
      assert.ok(v.length > 0, `${inst}: 빈 글자가 나갔다`);
    }
    checked += 1;
  }
  assert.equal(checked, 4, '도구 넷을 다 안 쟀다');
});

test('S2 ★도구가 달라지면 글자가 달라진다 — 갈음이 살아 있다(양성 대조)', () => {
  const pack = packFromDisk();
  /* ⛔안 갈리면 「도구로 갈린다」는 말이 공허하다. */
  const invites = new Set(INSTRUMENTS.map((i) => stepTexts(pack, i).step1.invite));
  assert.equal(invites.size, 4, '★{invite} 가 도구 넷에서 안 갈린다');
  const instr = new Set(INSTRUMENTS.map((i) => stepTexts(pack, i).step2.instrument));
  assert.equal(instr.size, 4, '★{instrument} 가 도구 넷에서 안 갈린다');
  const q2 = new Set(INSTRUMENTS.map((i) => stepTexts(pack, i).step2.q));
  assert.equal(q2.size, 4, '★걸음 ② 질문이 도구 넷에서 안 갈린다 — 갈음 규칙이 죽었다');
  /* ★걸음 ① 질문은 **도구와 무관**하다(09장 §3: 걸음 ① = {q1}·today 하나). */
  assert.equal(new Set(INSTRUMENTS.map((i) => stepTexts(pack, i).step1.q)).size, 1,
    '★걸음 ① 질문이 도구마다 다르다 — 09장 §3 배치가 아니다');
});

test('S3 ★모르는 도구·없는 키는 던진다 — 빈 칸으로 안 때운다', () => {
  const pack = packFromDisk();
  assert.throws(() => stepTexts(pack, 'nope'), /unknown instrument/);
  assert.throws(() => stepTexts({}, 'dice'), /pack key missing/);
  assert.throws(() => stepTexts(null, 'dice'), /pack is required/);
});

test('S4 ⛔`why` 는 글자에 안 섞인다(제4조 · 10장 §7-3)', () => {
  const pack = packFromDisk();
  for (const inst of INSTRUMENTS) {
    const text = JSON.stringify(stepTexts(pack, inst));
    for (const banned of ['candidates', 'rotation:', 'fallback:', 'picked']) {
      assert.equal(text.includes(banned), false, `★\`why\` 조각 '${banned}' 가 화면 글자에 들었다`);
    }
  }
});
