/**
 * ★**상시 잠금 — DS 번들은 여전히 안 닿는다** (`0218` 조건 4-c · `0217` 4-c 승격).
 *
 * ★왜 잠그나 — `0217` 은 「`display` 44 가 번들에 **안 닿는다**」를 값으로 냈고, 감독은 그 위에서
 *   「**안 넣는다**」(`0218 §1-③`)를 정했다. 판정이 그 값에 기대고 있으니, **그 값이 계속 참인지**
 *   회차마다 돌아야 한다. 번들 원본이 넷 중 하나라도 바뀌면 여기서 먼저 빨개진다.
 *
 * ⛔번들 **재생성 0** · `push` 0 · DesignSync 쓰기 0 — 이 시험은 **읽기만** 한다.
 * ⚠️안 보는 것: 카드가 예쁜지 · 디자인 프로젝트에 올라간 판(그건 `list_files` 축이다) · 픽셀.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reach, READS_FROM_08 } from './0216-ds-display-reach.mjs';

test('D-1 — `display` 44 는 **여전히 안 닿는다**(그래서 `0218 §1-③` 판정이 유효하다)', () => {
  const r = reach();
  assert.equal(r.reached, false,
    '닿기 시작했다 — 번들 원본이 바뀌었다. `0218 §1-③`(안 넣는다)을 감독이 다시 봐야 한다');
});

test('D-2 — ★대조군 둘이 **계속 움직인다**(안 움직이면 이 시험은 아무것도 안 잰다)', () => {
  // `reach()` 는 대조군이 안 움직이면 **INVALID 로 터진다** — 그 성질을 여기서 든다.
  const r = reach();
  const controls = r.rows.filter((x) => x.expect);
  assert.ok(controls.length >= 2, `대조군이 ${controls.length} 개뿐 — 공허하다`);
  for (const c of controls) assert.equal(c.moved, true, `대조군이 안 움직였다: ${c.what}`);
});

test('D-3 — 흔든 곳(선언이 사는 자리)은 **바이트를 안 움직인다**', () => {
  const r = reach();
  const probes = r.rows.filter((x) => !x.expect);
  assert.ok(probes.length >= 2);
  for (const p of probes) assert.equal(p.moved, false, `${p.what} 가 번들을 움직였다`);
});

test('D-4 — 번들이 08장에서 읽는 절은 **§6 하나뿐이다**(범위가 조용히 넓어지지 않았나)', () => {
  assert.deepEqual(READS_FROM_08, ['## 6. T6'],
    '08장에서 읽는 절이 늘었다 — 번들 범위가 바뀌었다(감독 판정 자리)');
});

test('D-5 — 글자 축은 **판정에 안 쓴다**(오탐이 있어도 판정이 안 흔들린다)', () => {
  const r = reach();
  // 오탐이 있든 없든 `reached` 는 출처 축이 정한다 — 그 독립성을 든다.
  assert.equal(typeof r.textHits.length, 'number');
  assert.equal(r.reached, r.rows.filter((x) => !x.expect).some((x) => x.moved));
});
