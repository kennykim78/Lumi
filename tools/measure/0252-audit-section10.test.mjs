/**
 * `0252 §3` ④ 의 잠금 — ★★**`README §10-g` 두 물음의 값**을 든다(합성 폴더 · 실제 채널 무접촉).
 *
 * ⚠️보는 것: 지금 꼴은 결함 0 · ★order 없이 먼저 온 report 는 **`읽은지시서` 결함** · ★답 없이 끝난 order 는 **「진행 중」** ·
 *    ★그 뒤에 report 가 오면 그 order 들이 **결함으로 뒤집힌다**.
 *    ⇒ 감사의 가정이 바뀌면(§10 에 맞춰 고치면) 이 잠금이 **먼저 운다** — 그때 이 값들을 다시 읽어라.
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

test('X2 ★★ⓑ order 없이 먼저 온 에스컬레이션은 **결함**이다 — 감사가 「order 가 먼저」를 가정한다', () => {
  assert.deepEqual(S.b_escalationFirst.live, ['9990:읽은지시서'],
    '★order 없는 report 의 판정이 바뀌었다 — 감사가 §10 에 맞춰 고쳐졌다면 이 값을 다시 읽어라');
});

test('X3 ★★ⓒ 답 없이 끝난 order 는 결함이 아니라 **진행 중**으로 쌓인다', () => {
  assert.deepEqual(S.c_unansweredOrders.live, []);
  assert.deepEqual(S.c_unansweredOrders.inFlight.sort(), ['9990:다음보고', '9992:다음보고']);
});

test('X4 ★★ⓓ 그 뒤에 report 하나가 오면 쌓인 「진행 중」이 **결함으로 뒤집힌다**', () => {
  const d = S.d_escalationAfterC;
  assert.deepEqual(d.inFlight, [], '★report 가 온 뒤에도 진행 중이 남았다 — 규칙이 바뀌었다');
  assert.ok(d.live.includes('9990:다음보고') && d.live.includes('9992:다음보고'), `★쌓인 order 가 결함으로 안 뒤집혔다: ${d.live.join(' · ')}`);
});
