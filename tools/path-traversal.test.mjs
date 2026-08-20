/**
 * `path-traversal` 테스트 — **「유닛 있음」과 「실데이터 통과 있음」이 갈라져 있는지**를 잠근다.
 * ★이 테스트 자체가 「유닛」이다 — 그래서 **유닛이 실데이터 칸을 채우면 안 된다**(그게 이 축의 요지다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { traversal, injectDateExemption, injectEventExemption, injectAnchorFailure, injectStandingMachine,
  callersOf, BRANCH_KIND } from './path-traversal.mjs';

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
  // ★2026-08-20(지시 0056 조건 2ⓐ·ⓓ) — **「유닛 없음」 칸은 유지하되 값이 0 이 됐다.**
  //   `standing:기계 판정` 에 유닛을 붙였다(P5). ★**칸을 지우지 않는다** — 0 을 찍는 것과
  //   칸이 없는 것은 다르다(이번 회차에 그 칸이 처음 무엇을 보여줬다).
  const noUnit = t.paths.filter((p) => !p.unit);
  assert.equal(noUnit.length, 0, `유닛 없는 경로: ${noUnit.map((p) => p.id).join(', ')}`);
  assert.ok(t.paths.every((p) => typeof p.unit === 'boolean'), '「유닛 없음」 칸 자체는 유지된다');
});

test('P5 ★`standing.machine` 가지 — 유닛이 없던 자리(조건 2ⓐ)', { skip: MISSING }, async () => {
  const r = await injectStandingMachine();
  // 실선언에는 `machine:true` 가 0건이다 — 그래서 초행길이었다.
  assert.equal(r.before.machineSeen, 0, '실선언에 기계 판정이 있으면 이 테스트의 전제가 바뀐다');
  assert.equal(r.after.machineSeen, 1, '`machine:true` 가 기계 칸으로 간다');
  assert.equal(r.after.proxied, r.before.proxied, '대리 지표 칸으로 새면 두 칸이 안 갈린다');
  assert.equal(r.after.blind, r.before.blind, '「원리적으로 못 봄」 칸으로도 새면 안 된다');
  // ★2026-08-20(지시 0058 조건 5 · **ⓑ 선언을 막는다**) — `0057` 이 적어 둔 결함을 감독이 택일로 닫았다.
  //   ① 평가기(`check`) 없는 `machine: true` 는 **터진다** ② 평가기가 있으면 **실제로 본다**(`held` 가 찬다).
  assert.equal(r.blocked, true, '★평가기 없는 기계 선언이 안 막히면 첫 실선언이 조용히 통과한다');
  assert.equal(r.verified, true, '평가기를 준 선언은 `held` 가 찬다');
  assert.deepEqual(r.defects, [], `결함 0 이어야 한다: ${r.defects.join(' / ')}`);
});

test('P6 합성 대조군 — 사건형 면제와 회수(조건 2ⓒ)', { skip: MISSING }, async () => {
  const r = await injectEventExemption('2026-08-20');
  assert.equal(r.after.event.length - r.before.event.length, 1, '미도래 사건형은 감시 목록에 남는다');
  assert.equal(r.after.expired.length - r.before.expired.length, 1, '`untilMet` 선언은 회수된다');
  assert.deepEqual(r.defects, [], '결함이 나오면 고치지 말고 적는다 — 실측 0');
});

test('P7 합성 대조군 — 앵커 실패는 **판정하지 않는다**(표 ㉓ · 조건 2ⓒ)', { skip: MISSING }, async () => {
  const r = await injectAnchorFailure();
  const [absentAnchor, noAnchor, absentExpect] = r.rows;
  assert.equal(absentAnchor.anchored, false);
  assert.equal(absentAnchor.met, false, '앵커가 없으면 판정하지 않는다(대상 부재 ≠ 조건 미충족)');
  // ★「앵커를 안 걸었다」와 「앵커가 없다」는 다른 값이다 — 섞이면 표 ㉓ 이 무너진다.
  assert.equal(noAnchor.anchored, null);
  assert.equal(noAnchor.met, true, '앵커 없는 전역 계측은 니들만 본다');
  // ★원 사고의 모양 — `absent` 기대인데 대상이 통째로 없으면 **초록이 되면 안 된다**.
  assert.equal(absentExpect.met, false);
  assert.deepEqual(r.defects, []);
});

test('P8 ★죽음 ↔ 미도달을 가른다 — 잣대 둘(호출자 · 합성 발화)(조건 2ⓑ)', { skip: MISSING }, async () => {
  // 잣대 자신의 뮤테이션 대조 — **자기 파일 안의 호출과 멤버 호출을 센다**(1판이 둘 다 놓쳐 0 이 나왔다).
  const cs = callersOf('expiryWatch');
  assert.ok(cs.length > 0, '호출자 0 이면 잣대를 먼저 연다');
  assert.ok(cs.some((c) => c.startsWith('tools/comp-coverage-matrix.mjs')), '자기 파일 안의 CLI 호출도 호출이다');
  assert.ok(cs.some((c) => c.startsWith('tools/path-traversal.mjs')), '`m.expiryWatch(` 멤버 호출도 호출이다');
  // 없는 이름은 0 — 잣대가 아무거나 세지 않는다.
  assert.deepEqual(callersOf('이런함수는없다zz9'), []);

  const t = await traversal();
  const first = t.paths.filter((p) => p.firstTime);
  assert.ok(first.length >= 4, `초행길 ${first.length}`);
  for (const p of first) assert.ok(Object.values(BRANCH_KIND).includes(p.kind), `${p.id}: 분류가 없다`);
  // 실데이터가 지난 경로는 이 분류를 달지 않는다(살아 있는 것을 죽음/미도달로 부르지 않는다).
  for (const p of t.paths.filter((x) => !x.firstTime)) assert.equal(p.kind, null);
  // 지금 실측 — 죽음 0 · 미도달 4. **죽음이 생기면 그건 지울 후보다**(그때 이 줄이 깨진다).
  assert.equal(t.paths.filter((p) => p.kind === BRANCH_KIND.DEAD).length, 0);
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
