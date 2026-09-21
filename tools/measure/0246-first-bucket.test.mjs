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
  understandRead, V2_READERS, V2_PATH_OWNER,
} from './0246-first-bucket.mjs';
import { measure as scoreMeasure } from './0240-score-render.mjs';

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
  /* ★대조군은 **이 자의 픽스처**다(`0263` 1) — 남의 파일 주석에서 빌리지 않는다.
     ⛔이 두 칸은 **도구가 보는가**를 잴 뿐 제품 생존을 말하지 않는다(그건 아래 `wired`·`productReadsV2`). */
  assert.ok(s.liveness > 0, '★`hits()` 가 **알려진 양성을 못 본다** — 자가 눈이 멀었다(픽스처의 그 한 줄을 지웠나)');
  assert.equal(s.blind, 0, '★`hits()` 가 **없는 낱말을 찾아낸다** — 양성의 1 이 뜻을 잃는다');
  /* ★한 줄 대조(`0263` 1-④): 제품 `_v2` 와 배선 합이 **같은 사실**(배선 전)을 말하나. 갈리면 올린다. */
  assert.equal(s.packRead > 0, s.wired > 0,
    '★제품 `_v2`(' + s.packRead + ')와 배선 합(' + s.wired + ')이 **다른 사실**을 말한다 — ⛔고치지 말고 올려라');
  /* ★★**덫을 내리지 않고 좁혔다**(`0273` ■1-④ · 2026-09-21).
     앞 판은 `s.wired === 0` 이었다. 걸음 **C**(팩 로더 `web/v2Pack.js`)가 서면서 그게 **의도대로** 울었다.
     ⇒ 내리는 대신 축을 **둘로 가른다**:
       ⓐ `_v2` 를 읽는 것이 **등재된 그것뿐인가**(파일 집합 — 새 소비자가 생기면 운다)
       ⓑ ★막힌 것 ②의 진짜 대상 — 제품이 **`{understand}` 를 그리는가**(그건 여전히 0 이어야 한다)
     ⛔`wired` 수 자체로는 안 잠근다 — `hits('_v2')` 가 **주석까지** 세서 머리글만 고쳐도 움직인다. */
  /* ★★2026-09-22 `0284` — 자가 둘로 갈렸다(머리 `V2_READERS` 참조): **부르는 자**와 **경로를 만지는 자**. */
  const m = scoreMeasure();
  assert.deepEqual(m.consumerFiles, [...V2_READERS],
    '★`_v2` 팩 **소비자**가 달라졌다 — 새 소비자가 생겼으면 **판정을 받아라**(⛔목록만 늘리지 마라)');
  assert.deepEqual(m.packFiles, [...V2_PATH_OWNER],
    '★팩 **경로**를 만지는 파일이 늘었다 — 로더 말고 또 누가 읽나');
  /* ★★**2026-09-21 `0282` §3 — 막힌 것 ②가 열렸다. 자가 약속대로 울었고, 판정했다.**
     판단: `{understand}` 는 **궁합 면의 합류 걸음(④ 이해)** 에 그려진다 ·
     근거: 09장 §1 이 이해를 「넷의 합류」로 적었고, 밴드는 **07장 §4-1-2 규칙**(두 방향 중 나쁜 쪽)으로
       고른다 — ⛔새 경계를 만들지 않았고 `pairScore.value` 를 접지도 않았다(제6조 「합류는 한 번」).
     ⛔0 으로 되돌리지 않는다. 대신 **어디서 그리나**를 절대값으로 든다 — 다른 자리가 생기면 다시 운다.
     ⚠️같은 회차에 이 자의 바늘과 주석 잣대를 고쳤다(머리 참조) — **안 고쳤으면 이 표가 거꾸로 읽혔다**. */
  assert.deepEqual([...new Set(understandRead().map((h) => h.file))].sort(),
    ['web/screens/v2-couple-steps.js', 'web/v2CoupleKeys.js'],
    '★★`{understand}` 를 그리는 자리가 달라졌다 — 「그 면의 합류 걸음 뒤」인지 다시 판정해라(09장 §2-a 규약 8)');
  const b = blockers();
  assert.ok(b.band.relBands.length >= 2, `★관계 band 자리가 ${b.band.relBands.length} — 막힌 것 ①의 전제가 바뀌었다`);
  assert.equal(b.band.mergeLike.length, 0, `★관계 band 를 하나로 접는 export 가 생겼다(${b.band.mergeLike.join(' · ')}) — 막힌 것 ①을 다시 읽어라`);
  assert.equal(b.band.pairScoreHasBand, false, '★`pairScore` 가 band 를 내기 시작했다 — 막힌 것 ①을 다시 읽어라');
  /* ⚠️★`productReadsV2` 는 이제 **0 이 아니다**(걸음 C 의 로더). 그 수를 **여기서 다시 잠그지 않는다** —
     위에서 **파일 집합**과 **`{understand}` 축**으로 갈라 잠갔다(`0273` ■1-④).
     ⛔그래도 **적어는 둔다** — 「안 보는 것」과 「없는 것」을 가르기 위해서다. */
  assert.ok(b.host.productReadsV2 > 0,
    '★`_v2` 를 읽는 곳이 다시 0 이 됐다 — 로더가 사라졌나(`web/v2Pack.js`). 집합 잠금과 같이 읽어라');
  assert.ok(b.host.compLines > 0, '★컴프에 `{understand}` 자리가 없다 — 막힌 것 ②의 대조가 공허하다');
  /* ★★**2026-09-21 `0282` §3 — 제품이 처음으로 「나」를 정했다(궁합 면 뼈대 · `judgePair` 첫 호출).**
     판단: `POSITION_NOTE` 는 **안 내린다** · 근거: 그 등재의 `retireWhen` 은 **「13장 배선이 못 박으면」**
       인데, 이번 것은 **문 뒤 뼈대**(`#/v2/couple`)이고 v1 `#/couple` 은 아직 옛 스트림이다 —
       ⇒ 전제가 **제품 전체에서** 못 박힌 것이 아니다.
     ★라벨 방향은 **다시 봤고 맞다**: 나 = A 로 넣었으므로 `aToB` = 「그 사람이 나에게」가 그대로 선다
       (등재가 경고한 「self 를 B 로 넣는」 경우가 **아니다** · `0248-self-is-a` A1 에 판단을 적었다).
     ⇒ 0 대신 **자리 수**로 든다 — 또 생기거나 사라지면 다시 운다. */
  /* ★1 → **2**(같은 회차 · 보드 면): 보드는 **내가 안 낀 쌍**도 만든다 — 그래서 「A = 언제나 나」가
     아니라 「A = 입력 순의 앞자리」이고, 화면이 나를 **0 번**으로 넣어 그 규칙 위에 선다.
     ⇒ `POSITION_NOTE` 는 여전히 **안 내린다**(13장 배선이 아니다). 판단은 `0248-self-is-a` A1. */
  assert.equal(b.self.callers, 2,
    '★「나 = A」를 정하는 자리가 달라졌다 — `POSITION_NOTE` 의 전제와 라벨 방향을 다시 봐라');
});
