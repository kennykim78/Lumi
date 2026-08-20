/**
 * `path-traversal` 테스트 — **「유닛 있음」과 「실데이터 통과 있음」이 갈라져 있는지**를 잠근다.
 * ★이 테스트 자체가 「유닛」이다 — 그래서 **유닛이 실데이터 칸을 채우면 안 된다**(그게 이 축의 요지다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { traversal, injectDateExemption } from './path-traversal.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const MISSING = !existsSync(join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html')) && '컴프 스냅샷 부재';

test('P1 두 축을 나란히 든다 — 유닛 ↔ 실데이터', { skip: MISSING }, async () => {
  const t = await traversal();
  assert.ok(t.paths.length >= 9, `등재 경로 ${t.paths.length}`);
  for (const p of t.paths) {
    assert.ok(p.id && p.why, `${p.id}: 사유가 없다`);
    assert.equal(typeof p.unit, 'boolean');
    assert.equal(typeof p.real, 'number');
    assert.equal(p.firstTime, p.real === 0, `${p.id}: 초행길 판정이 실측과 어긋난다`);
  }
  // ★초행길이 실제로 있다 — 0 이면 이 축이 아무것도 안 보는 것과 같다.
  const first = t.paths.filter((p) => p.firstTime);
  assert.ok(first.length >= 3, `초행길 ${first.length}`);
  assert.ok(first.some((p) => p.id === 'expiry:날짜 비교'), '0053 이 지목한 그 경로가 목록에 있어야 한다');
  // ★유닛도 실데이터도 없는 자리가 하나 있다 — 갈라 놓지 않으면 「유닛 있음」에 섞인다.
  const noUnit = t.paths.filter((p) => !p.unit);
  assert.equal(noUnit.length, 1);
  assert.equal(noUnit[0].id, 'standing:기계 판정');
});

test('P2 ★합성 대조군 — 날짜 비교 경로가 실제로 돈다(조건 2ⓐ·ⓑ)', { skip: MISSING }, async () => {
  const r = await injectDateExemption('2026-08-20');
  // 주입 전후를 나란히 — 실선언은 안 건드렸다.
  assert.equal(r.before.date.length, 0, '실선언에는 날짜형이 없다(그게 초행길인 이유다)');
  assert.equal(r.after.date.length, 1, '미래 날짜형이 감시 칸에 들어온다');
  assert.equal(r.after.expired.length - r.before.expired.length, 1, '지난 날짜형은 회수된다');
  // ★결함이 나오면 고치지 말고 적는 조건이었다 — 실측 0.
  assert.deepEqual(r.defects, []);
});

test('P3 경계와 보류 — `until === today` 는 만료 · `today` 없으면 판정하지 않는다', { skip: MISSING }, async () => {
  const { exemptionExpired } = await import('./comp-coverage-matrix.mjs');
  const k = (until) => ({ closed: false, blocking: false, untilKind: '날짜', until });
  assert.equal(exemptionExpired(k('2026-08-20'), '2026-08-20'), true, '경계는 만료다(`<=`)');
  assert.equal(exemptionExpired(k('2026-08-21'), '2026-08-20'), false);
  // ★`today` 를 안 주면 **추측으로 회수하지 않는다**.
  assert.equal(exemptionExpired(k('2020-01-01'), null), false);
  // 사건형은 날짜와 무관하다 — `untilMet` 이 있어야 만료다.
  assert.equal(exemptionExpired({ closed: false, blocking: false, untilKind: '사건', until: 'x' }, '2099-01-01'), false);
  assert.equal(exemptionExpired({ closed: false, blocking: false, untilKind: '사건', untilMet: { at: 'x' } }), true);
});

test('P4 주입은 원본을 안 건드린다 — 대조군이 실선언을 오염시키면 대조가 아니다', { skip: MISSING }, async () => {
  const a = await traversal();
  await injectDateExemption('2026-08-20');
  const b = await traversal();
  assert.deepEqual(a.paths.map((p) => [p.id, p.real]), b.paths.map((p) => [p.id, p.real]),
    '주입 뒤 실데이터 수가 바뀌면 복사본이 아니라 원본을 건드린 것이다');
});
