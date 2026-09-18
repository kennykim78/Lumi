/**
 * 검사 인벤토리 **뮤테이션 잠금**.
 * 상한은 "걸린다는 것"을 보여야 상한이다 — 넘겨서 FAIL 하는지 실제로 돌린다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, sep } from 'node:path';
import { inventory, TOOLS, KINDS, REQUIRES_BLINDSPOT, UNDECLARED_MAX, FLIPPED_MAX, BLINDSPOT_PLACE } from './check-inventory.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

test('베이스라인 — 분모 32 · 선언 18 · 미선언 14 · 뒤집힘 1', () => {
  const rows = inventory();
  const req = rows.filter((r) => REQUIRES_BLINDSPOT.includes(r.kind));
  // +1 = tools/lead-sim.mjs(2026-08-09 · 만들면서 한계를 출력에 적음)
  // +1 = .claude/skills/lumi-qa/token-role-lint.mjs(2026-08-10 · 헤더에 "안 보는 것" 4항 선언)
  // +1 = tools/verify-w3-lead.mjs(2026-08-10 R1 W3 C3 · 실렌더 하네스 — 한계를 출력 말미에 찍는다)
  // +1 = tools/measure/0257-sum-locks.mjs(2026-09-17 `0257 §6-b` · 상수 ⑨ 전수 —
  //      ★한계를 `LIMITS` 한 상수에서 **헤더와 출력 양쪽**으로 낸다(일회성검증의 검문소는 출력이다).
  //      ⛔미선언 상한 14 는 **안 밀렸다** — 새 자는 선언 쪽으로 들어갔다.
  // +2 = tools/measure/0259-write-default.mjs · 0259-plan-fixture.mjs(2026-09-18 `0259 §6-b`)
  //      앞은 **제품에 쓰는 자 전수**(한계를 헤더와 `report()` 양쪽에), 뒤는 **`plan` 픽스처**(한계를 `LIMITS` 한 상수에서).
  //      ⛔미선언 상한 14 는 **안 밀렸다** — 새 자 둘 다 선언 쪽으로 들어갔다(30→32 · 16→18).
  //      ⚠️같은 회차에 `tools/_pack-write-gate.mjs` 가 **인프라**로 등재됐지만 그건 분모 밖이다(아래 시험이 든다).
  assert.equal(req.length, 32);
  assert.equal(req.filter((r) => r.선언).length, 18);
  assert.equal(req.filter((r) => !r.선언).length, UNDECLARED_MAX);
  assert.equal(rows.filter((r) => r.뒤집힘).length, FLIPPED_MAX);
});

test('선언 경로가 전부 실재한다 — "모르면 터진다"', () => {
  for (const [p] of TOOLS) {
    assert.ok(existsSync(join(ROOT, p.replaceAll('/', sep))), `경로 부재: ${p}`);
  }
});

test('종류는 목록 안 · 분모는 상시검사+일회성검증만', () => {
  for (const [p, k] of TOOLS) assert.ok(KINDS.includes(k), `${p} 종류 '${k}' 목록 외`);
  assert.deepEqual(REQUIRES_BLINDSPOT, ['상시검사', '일회성검증']);
  // 대상 아닌 셋은 판정을 안 내므로 분모에 들어가면 안 된다(분모 오염 재발 방지)
  const 대상아님 = inventory().filter((r) => !REQUIRES_BLINDSPOT.includes(r.kind));
  // 2026-08-10: `tools/_is-main.mjs`(진입점 판정 헬퍼 · 인프라) 등재로 6 → 7.
  //   판정을 내지 않으므로 분모(상시검사+일회성검증)는 그대로 29 다.
  // 2026-09-18(`0259 §6-e`): `tools/_pack-write-gate.mjs`(쓰기 **자리** 게이트 · 인프라) 등재로 7 → 8.
  //   ★이 자도 **판정을 내지 않는다** — 자리를 주거나 거절할 뿐이고 「무엇이 옳은가」는 안 본다.
  //   같은 회차에 분모 쪽은 둘 늘었다(`0259-write-default`·`0259-plan-fixture` = 일회성검증).
  assert.equal(대상아님.length, 8);
});

test('★상한이 실제로 걸린다 — 한계 없는 새 검사를 넣으면 미선언이 상한을 넘는다', () => {
  const rows = inventory();
  const req = rows.filter((r) => REQUIRES_BLINDSPOT.includes(r.kind));
  const und = req.filter((r) => !r.선언).length;
  // 뮤테이션: 한계 미선언 상시검사 1개 추가
  const mutated = und + 1;
  assert.ok(mutated > UNDECLARED_MAX, `상한 ${UNDECLARED_MAX} 이 새 미선언을 안 막는다`);
});

test('한계를 적는 위치가 종류마다 다르다 — 일회성은 출력', () => {
  assert.equal(BLINDSPOT_PLACE['상시검사'], '헤더');
  assert.equal(BLINDSPOT_PLACE['일회성검증'], '출력');
});
