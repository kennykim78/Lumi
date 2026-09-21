/**
 * `0278-walk` 잠금 — ★**하네스가 조용히 무작동하지 않는가**(완주 표가 근거가 되려면 이게 먼저다).
 *
 * ★**왜** — 「0/4 멈춤」은 **하네스가 아무것도 안 눌러도 같은 수**다.
 *   ⇒ ⛔그 수를 근거로 쓰기 전에 **클릭이 실제로 간다**는 양성 대조가 있어야 한다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { walkAll, SAMPLES, TODAY_STEPS } from './0278-walk.mjs';

test('W1 ★표본 넷이 **각각 다른 도구**이고 입력이 고정이다', () => {
  assert.equal(SAMPLES.length, 4);
  assert.deepEqual([...new Set(SAMPLES.map((s) => s.instrument))].sort(),
    ['almanac', 'crystal', 'dice', 'pendulum']);
  for (const s of SAMPLES) {
    assert.match(s.birth, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(s.when, /^\d{4}-\d{2}-\d{2}$/);
  }
  assert.equal(TODAY_STEPS.length, 4, '오늘 면은 걸음 넷이다(끝 화면은 ④)');
});

test('W2 ★★양성 대조 — 표본대로 도구가 나오고 **클릭이 실제로 간다**(걸음 2 까지)', async () => {
  const rows = await walkAll();
  /* ⛔절대수로 안 박는다 — **선언한 표본 수**와 댄다(표본이 늘면 같이 는다). */
  assert.equal(rows.length, SAMPLES.length);
  for (const r of rows) {
    /* ★`reached >= 2` 는 「①→② 버튼이 눌렸고 ② 행동 버튼도 눌렸다」를 뜻한다.
       ⛔하네스가 아무것도 안 눌렀다면 여기서 0 이나 1 이 나온다 — 그게 이 대조의 값이다. */
    assert.ok(r.reached >= 2,
      `★${r.instrument}: 걸음 ${r.reached} 에서 멈췄다 — 클릭이 안 갔다(하네스 무작동 의심): ${r.stop}`);
    assert.equal(r.stop === null, r.reached === 4, '★끝까지인데 멈춘 자리가 있거나, 멈췄는데 사유가 없다');
  }
});

test('W3 ★★지금은 **4 / 4 완주**다(0280 §2 — 걸음 ③·④ 가 섰다)', async () => {
  /* ⚠️앞 판은 「0/4 · 넷 다 걸음 ③」이었다. `actionStore` 와 걸음 ③·④ 가 서면서 넷 다 끝에 닿는다.
     ★이 줄이 **완주의 정의를 지킨다** — 느슨해지면(예: 노드 존재만으로 ✅) 여기가 아니라
     하네스가 거짓말하므로, 아래 `W4` 가 **누르지 않으면 못 닿는다**를 따로 든다. */
  const rows = await walkAll();
  for (const r of rows) {
    assert.equal(r.reached, 4, `★${r.instrument} 가 걸음 ${r.reached} 에서 멈췄다: ${r.stop}`);
    assert.equal(r.stop, null);
  }
  assert.equal(rows.filter((r) => r.reached === 4).length, rows.length);
});

test('W4 ★★완주는 **누른 뒤에만** 난다 — 노드가 있다고 ✅ 가 아니다', async () => {
  /* ★★실측 사고(`0281` 보고): 걸음 ③ 이 배선되자 `.v2-step--3` 이 **숨은 채로도 존재**해서
     앞 판 하네스가 **뽑기를 안 누르고 4/4** 를 냈다(거짓 완주 · `OPEN-1 §6` 이 경고한 그 유인).
     ⇒ 이 잠금은 그 구멍을 **닫힌 채로** 둔다: 숨김 상태와 내용까지 봐야 ✅ 다. */
  const src = readFileSync(new URL('./0278-walk.mjs', import.meta.url), 'utf8');
  assert.match(src, /v2-step__draw/, '★뽑기 버튼을 안 찾는다 — 누르지 않고 완주가 난다');
  assert.match(src, /draw\.click\(\)/, '★뽑기를 **누르지** 않는다');
  assert.match(src, /s3\.hidden/, '★걸음 ③ 의 **숨김 상태**를 안 본다(존재만 보면 거짓 완주)');
  assert.match(src, /s4\.hidden/, '★걸음 ④ 의 숨김 상태를 안 본다');
  assert.match(src, /cards\.length !== 3/, '★카드 **셋**을 안 센다');
});
