/**
 * `0252 §3` ④ 의 잠금 — ★★**`README §10-g` 두 물음의 값**을 든다(합성 폴더 · 실제 채널 무접촉).
 *
 * ★★`0253` 이 번호 규약을 고쳤고(`README §10-a` · 연속 · 짝홀 폐기) 감사가 **따라갔다** — 첫 판(X3·X4 「진행 중이 쌓였다가 결함으로 뒤집힌다」)은
 *   그 가정의 값이었고 이 잠금이 그 변경에 **먼저 울었다**. 새 값:
 * ⚠️보는 것: 지금 꼴 결함 0 · order 없이 먼저 온 report 는 결함 · ★판정 뒤 판정은 **앞 판정이 닫혀 있으면** 결함 0 · 진행 중은 **맨 끝 하나** ·
 *    ★안 닫힌 판정 뒤 판정은 `닫힘누락` · ★에스컬레이션 뒤 에스컬레이션은 `직전판정` · 옛 번호 꼴(건너뜀)은 **결번**.
 *    안 보는 것: 실제 채널에 그 꼴이 올지 · `도착커밋`(임시 폴더는 git 밖).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scenarios } from './0252-audit-section10.mjs';

const S = scenarios();

test('X1 ⓐ 지금 꼴(order → report)은 결함 0 · 진행 중 0 — 합성 폴더가 공허하지 않다', () => {
  assert.deepEqual(S.a_now.live, [], `★지금 꼴에서 결함이 났다 — 합성 머리가 틀렸다: ${S.a_now.live.join(' · ')}`);
  assert.deepEqual(S.a_now.inFlight, []);
});

test('X2 ★★ⓑ order 없이 먼저 온 에스컬레이션은 **결함**이다 — `읽은지시서` 없음 + 바로 앞이 판정이 아님', () => {
  assert.deepEqual(S.b_escalationFirst.live, ['9990:읽은지시서', '9990:직전판정']);
});

test('X3 ★★ⓒ 판정 뒤 판정(앞 판정 닫힘)은 결함 0 · 진행 중은 **맨 끝 판정 하나**', () => {
  assert.deepEqual(S.c_orderAfterOrder.live, []);
  assert.deepEqual(S.c_orderAfterOrder.inFlight, ['9991:다음보고'], '★앞 판정이 진행 중으로 쌓였다 — 연속 번호에서는 안 쌓인다');
});

test('X4 ★★ⓓ 그 뒤 에스컬레이션이 오면 결함 0 · 진행 중 0 — 뒤집혀 결함이 되는 것이 없다', () => {
  assert.deepEqual(S.d_escalationAfterC.live, []);
  assert.deepEqual(S.d_escalationAfterC.inFlight, []);
});

test('X5 ★★ⓔ 안 닫힌 판정 뒤 판정은 **결함이 아니라 목록** — `0254` 실물(감독이 `0253` 을 연 채 냈다)', () => {
  /* ⚠️첫 판(`0253 ③`)은 이것을 `닫힘누락` 결함으로 들었다 — 실제 채널에서 `0254` 가 오자 감사가 `0253` 을 결함으로 냈다.
   *   `README §10-a` 는 「커밋으로 **끝난** 판정은 감독이 닫는다」 — 「다음 판정 전에 닫아야 한다」가 아니다 ⇒ 규약보다 좁힌 자였다. */
  assert.deepEqual(S.e_openOrderThenOrder.live, []);
  assert.deepEqual(S.e_openOrderThenOrder.openBeforeOrder, [9990], '★앞 판정이 열린 채 이어진 것을 목록으로도 안 든다 — 조용해졌다');
  assert.deepEqual(S.e_openOrderThenOrder.inFlight, ['9991:다음보고']);
  assert.deepEqual(S.c_orderAfterOrder.openBeforeOrder, [], '★닫힌 앞 판정이 목록에 들었다');
});

test('X6 ★★ⓕ 에스컬레이션 뒤 에스컬레이션은 `직전판정` — 첫 보고는 결함 0', () => {
  assert.deepEqual(S.f_reportAfterReport.live, ['9992:직전판정']);
});

test('X7 ★ⓖ 옛 번호 꼴(예약 건너뜀)은 연속 번호에서 **결번** — 앞 판정은 진행 중이 아니라 결함', () => {
  const g = S.g_oldGap;
  assert.deepEqual(g.missing, ['9991'], '★건너뛴 번호가 결번으로 안 잡혔다');
  /* ⚠️`reserved` 는 **범위 안 구멍**만 든다(9993 은 max 밖이라 목록에 안 선다 · 실제 감사도 0254 를 「예약 없음」으로 찍는다) —
   *   ⇒ 이 판에서 드는 것은 「9991 이 예약이 **아니라** 결번이다」다. */
  assert.deepEqual(g.reserved, [], '★건너뛴 9991 이 예약으로 빠졌다 — 연속 번호에서는 결번이다');
  assert.deepEqual(g.live, ['9990:다음보고']);
  assert.deepEqual(g.inFlight, ['9992:다음보고']);
});
