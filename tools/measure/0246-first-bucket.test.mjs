/**
 * `0246` 조건 2 의 잠금 — ★**짓지 못한 통이 무엇 위에 서 있나**를 든다(⛔배선 0).
 *
 * ⚠️보는 것: 옛 `relationship` 셀이 **실행에서** 안 읽힌다(대조군이 산다) · 제품 로더가 넘기는 모양 ·
 *    `{understand}` 다섯이 **팩에서** 온다(꾸밈 0 · 밴드 하나씩) · ★★**지금 0 인 셋이 움직이면 운다**(배선이 붙는 순간).
 *    안 보는 것: 브라우저 렌더 · 합류 밴드 규칙이 **무엇이어야 하나**(⛔감독 자리).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  engineProbe, loaderProbe, understandPack, scoreProbe, blockers, sentinelize, SENTINEL, sourceSites,
} from './0246-first-bucket.mjs';

test('B1 ★★2-b 옛 `relationship` 셀은 **실행에서** 안 읽힌다 — 표지로 바꿔도 동일 · 대조군은 움직인다', () => {
  assert.deepEqual(sentinelize({ a: ['x', { b: 'y' }], n: 1 }), { a: [SENTINEL, { b: SENTINEL }], n: 1 });
  const e = engineProbe();
  assert.ok(e.bytes > 1000, `산출이 ${e.bytes} B 뿐이다 — 대조가 얇다`);
  assert.equal(e.sameSentinel, true, '★옛 셀을 표지로 바꾸자 산출이 움직였다 — 어딘가가 옛 셀을 읽는다');
  assert.equal(e.sentinelInOutput, 0);
  assert.equal(e.sameNone, true, '★옛 팩을 빼자 산출이 움직였다');
  /* ★대조군 — 이 대조가 **눈을 뜨고 있나**(`chemistry` 는 읽히므로 움직여야 한다). */
  assert.equal(e.controlMoves, true, '★대조군이 안 움직인다 — 이 「바이트 동일」은 공허하다');
});

test('B2 ★2-b 제품 로더(`loadEnginePack`)가 넘기는 `relationship` 은 **빈 배열**이다(파일 모양이 object)', async () => {
  const l = await loaderProbe();
  assert.equal(l.ran, true, `로더를 못 돌렸다 — ${l.why}`);
  assert.ok(l.fetched.includes('content/ko/relationship.json'), '★로더가 relationship 을 가져가지 않았다 — 대조 전제가 바뀌었다');
  assert.equal(l.packFileShape, 'object');
  assert.equal(l.relationshipIsArray, true);
  assert.equal(l.relationshipLength, 0, '★로더가 옛 셀을 넘기기 시작했다 — 2-b 를 다시 재라');
  assert.ok(l.chemistryLength > 0, '★대조군 — chemistry 도 0 이면 로더가 아무것도 안 넘기는 것이다');
  assert.ok(sourceSites().length > 0, '소스 목록이 0 — 짝이 공허하다');
});

test('B3 ★2-f(팩 쪽 절반) `{understand}` 다섯 — 팩에 있고 · 서로 다르고 · 꾸밈 0 · 밴드 하나씩', () => {
  const u = understandPack();
  assert.equal(u.count, 5, `★\`{understand}\` 키가 ${u.count} — 재료표에서 슬롯으로 못 찾았다`);
  assert.equal(u.empty, 0, '★빈 문장이 있다');
  assert.equal(u.distinct, u.count, '★같은 문장이 두 밴드에 앉았다');
  assert.equal(u.markup, 0, '★팩 값에 꾸밈이 들었다 — 팩 값은 화면에 그대로 나간다');
  assert.equal(u.bandsMatch, true, '★밴드 차례가 FAVOR_BANDS 와 다르다');
});

test('B4 ★★배선이 붙으면 **운다** — 지금 0 인 셋이 움직이는 순간 판정을 요구한다', () => {
  const s = scoreProbe();
  assert.ok(s.liveness > 0, '★`{score}` 자가 죽었다 — 대조 파일에서 `_v2` 를 못 문다');
  assert.equal(s.wired, 0, '★★배선 합이 0 에서 움직였다 — `0240-score-render` 를 돌려 「그 면의 합류 걸음 뒤」인지 판정해라(09장 §2-a 규약 8)');
  const b = blockers();
  assert.ok(b.band.relBands.length >= 2, `★관계 band 자리가 ${b.band.relBands.length} — 막힌 것 ①의 전제가 바뀌었다`);
  assert.equal(b.band.mergeLike.length, 0, `★관계 band 를 하나로 접는 export 가 생겼다(${b.band.mergeLike.join(' · ')}) — 막힌 것 ①을 다시 읽어라`);
  assert.equal(b.band.pairScoreHasBand, false, '★`pairScore` 가 band 를 내기 시작했다 — 막힌 것 ①을 다시 읽어라');
  assert.equal(b.host.productReadsV2, 0, '★제품이 새 팩을 읽기 시작했다 — 막힌 것 ②를 다시 읽어라');
  assert.ok(b.host.compLines > 0, '★컴프에 `{understand}` 자리가 없다 — 막힌 것 ②의 대조가 공허하다');
  assert.equal(b.self.callers, 0, '★「나 = A」가 정해졌다 — `POSITION_NOTE` 를 내리고 라벨 방향을 다시 봐라');
});
