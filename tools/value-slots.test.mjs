/**
 * `value-slots` 테스트 — **「아직 안 온 값」 등재가 실측과 어긋나지 않는지**만 잠근다.
 * ★「어디가 틀리나」는 사람 글이라 기계가 못 잠근다. 잠그는 것은 **상태 주장 ↔ 실측**의 대응이다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { VALUE_SLOTS, SLOT_CAP, slotAudit, observe } from './value-slots.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const LIVE_MISSING = !existsSync(join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html'))
  && '컴프 스냅샷 부재 — 검사 불가';

test('V1 등재 위생 — 전건이 축·값·상태·「어디가 틀리나」를 갖는다', () => {
  assert.ok(VALUE_SLOTS.length > 0);
  assert.equal(VALUE_SLOTS.length, SLOT_CAP, '상한 5 에 정확히 닿았다 — 「더 있다」는 뜻이고 그 사실을 잠근다');
  const ids = new Set();
  for (const s of VALUE_SLOTS) {
    assert.ok(s.id && !ids.has(s.id), `중복 id: ${s.id}`);
    ids.add(s.id);
    assert.ok(s.axis, `${s.id}: 어느 열거 집합인지 없다`);
    assert.ok(['미도착', '집합밖', '이미발현'].includes(s.state), `${s.id}: 상태 값이 잘못됐다`);
    // ★「어디가 틀리나」가 한 줄이라도 없으면 이 등재는 목록일 뿐 판단의 입력이 아니다.
    assert.ok(s.breaks && s.breaks.length > 30, `${s.id}: 「어디가 틀리나」가 없다`);
  }
});

test('V2 상태 주장이 실측과 어긋나면 잡는다 — 등재가 썩는 자리다', async () => {
  const { skip, out } = await observe();
  if (skip) return;   // 스냅샷 부재 — 개수를 못 잰다
  const a = slotAudit(out);
  assert.equal(a.problems.length, 0, `등재가 실측과 어긋난다: ${a.problems.join(' / ')}`);
  // 실측이 실제로 왔나 — 빈 객체를 통과시키면 이 검사는 아무것도 안 본다.
  assert.ok(a.checked >= 5, `실측 항목 ${a.checked}`);
});

test('V3 뮤테이션 — 「미도착」인데 값이 오면 FAIL · 「이미발현」인데 0 이면 FAIL', () => {
  const mid = VALUE_SLOTS.find((s) => s.state === '미도착');
  const now = VALUE_SLOTS.find((s) => s.state === '이미발현');
  assert.ok(mid && now, '두 상태가 다 있어야 이 뮤테이션이 성립한다');
  const a1 = slotAudit({ [mid.id]: 1 });
  assert.equal(a1.problems.length, 1);
  assert.match(a1.problems[0], /미도착.*값이 왔다/s);
  const a2 = slotAudit({ [now.id]: 0 });
  assert.equal(a2.problems.length, 1);
  assert.match(a2.problems[0], /이미발현.*등재가 낡았다/s);
  // 고착 확인 — 맞는 값을 주면 0 이다(항상 1 을 내는 검사가 아니다).
  assert.equal(slotAudit({ [mid.id]: 0, [now.id]: 1 }).problems.length, 0);
});

test('V4 ★실물 — `qa-gate` 가 옛 키를 읽는다는 주장이 지금도 참이다', { skip: LIVE_MISSING }, async () => {
  // ★이것이 이 도구를 만든 이유다 — 「값이 오면 틀린다」가 아니라 **이미 와서 이미 틀렸다**.
  //   0040 이 `구현됨` 을 `구현됨(미러)`/`구현됨(선언)` 으로 갈랐는데 게이트 줄은 옛 키를 그대로 읽는다.
  //   ⚠️ **고치지 않았다**(지시 0050 조건 3ⓒ 「고치지 마라 · 등재만」) — 고쳐지면 이 테스트가 FAIL 로 알려 준다.
  const { skip, out } = await observe();
  if (skip) return;
  assert.equal(out['qa-gate:구현됨'], 1, '★고쳐졌다면 등재를 「이미발현」에서 내려라 — 낡은 등재가 더 위험하다');
  const s = VALUE_SLOTS.find((x) => x.id === 'qa-gate:구현됨');
  assert.equal(s.state, '이미발현');
  assert.match(s.breaks, /undefined/);
});
