/**
 * `0278-walk` 잠금 — ★**하네스가 조용히 무작동하지 않는가**(완주 표가 근거가 되려면 이게 먼저다).
 *
 * ★**왜** — 「0/4 멈춤」은 **하네스가 아무것도 안 눌러도 같은 수**다.
 *   ⇒ ⛔그 수를 근거로 쓰기 전에 **클릭이 실제로 간다**는 양성 대조가 있어야 한다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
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

test('W3 ★지금은 **0 / 4 완주**이고 멈춘 자리가 넷 다 같다(걸음 ③ · 액션 상태 미구현)', async () => {
  const rows = await walkAll();
  const done = rows.filter((r) => r.reached === 4);
  /* ⚠️이 수는 **지금의 사실**이다 — 걸음 ③·④ 가 서면 여기가 운다. 그때 이 줄을 고친다(그게 정상이다). */
  assert.equal(done.length, 0, '★완주가 생겼다 — 완주 표와 이 줄을 같이 고쳐라');
  for (const r of rows) {
    assert.equal(r.reached, 2, `★${r.instrument} 가 걸음 ${r.reached} 에서 멈췄다 — 넷이 같은 자리가 아니다`);
    assert.match(r.stop, /걸음 ③/, '★멈춘 자리가 걸음 ③ 이 아니다 — 원인이 바뀌었다');
  }
});
