/**
 * 축 감사 **뮤테이션 잠금**.
 *
 * 이 도구는 문자열을 구조로 해석한다(§규율) → 잡는 것을 보이고, 안 잡는 것도 보인다.
 * 실제로 첫 구현은 **자기가 잡으려던 그 자리**(`comp block` 의 `… : ""`)를 못 잡았다 —
 * 삼항이 괄호 안에 있어 갈래 끝이 `"")` 로 잘렸기 때문이다. T4 가 그 회귀를 잠근다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { audit, dropsAtZero, callArgs, CONDITIONAL_KNOWN } from './gate-axis-audit.mjs';

test('T1 계수가 한 갈래에만 있고 반대가 빈 문자열 → 검출', () => {
  assert.equal(dropsAtZero('n ? `WARN ${n.length}` : ""'), true);
});

test('T2 무조건 출력 → 미검출', () => {
  assert.equal(dropsAtZero('`always ${n.length}`'), false);
});

/** 한계를 **테스트로** 못박는다 — 산문 갈래는 행이 남으므로 세지 않는다(심각도가 다르다). */
test('T3 반대 갈래가 산문이면 미검출(문서화된 한계)', () => {
  assert.equal(dropsAtZero('bad.length ? `${bad.length} 위반` : "통과"'), false);
});

test('T4 괄호 안 삼항도 검출 — 첫 구현이 놓친 형태', () => {
  assert.equal(dropsAtZero('base + (warnCount ? ` — WARN ${warnCount}` : "")'), true);
});

test('T5 인자 분해 — add(status, name, detail, log)', () => {
  const a = callArgs('add("PASS", "x", `d ${n.length}`, "log")', 'add');
  assert.equal(a.length, 1);
  assert.equal(a[0][1], '"x"');
  assert.equal(a[0][2], '`d ${n.length}`');
});

test('T6 실제 게이트 — 축 절대수 · 미등재 0', () => {
  const r = audit();
  assert.ok(r.axes >= 40, `축이 ${r.axes} 개뿐 — 파서가 add() 를 못 찾고 있다`);
  assert.equal(r.axes, r.always + r.conditional + r.prose, '세 버킷은 서로소여야 하고 합이 모집단이다');
  assert.deepEqual(r.names, CONDITIONAL_KNOWN.map(([n]) => n));
  assert.deepEqual(r.unregistered, []);
});
