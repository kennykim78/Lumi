/**
 * 집계 카드 규칙 유닛 — ★**여집합이 규칙의 반쪽**임을 잠근다(지시 0066 조건 3ⓒ).
 * 이 파일이 없으면 「`min(N, 전체−N) ≥ 2`」는 **주석**이고, 있으면 **계약**이다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canShowAggregateCard, KENNY_SPECIAL_CASE, WHERE_IT_LIVES, MIN_EITHER_SIDE }
  from './aggregate-card-rule.mjs';

const ok = (n, total) => canShowAggregateCard(n, total).ok;

test('A1 5명 판 — 2·3 통과 / 1·4 차단(회신이 든 그 경우)', () => {
  assert.equal(ok(2, 5), true);
  assert.equal(ok(3, 5), true);
  assert.equal(ok(1, 5), false, '1명이면 그 사람이 지목된다');
  assert.equal(ok(4, 5), false, '4명이면 **나머지 1명**이 지목된다');
  assert.equal(ok(0, 5), false);
  assert.equal(ok(5, 5), false, '전원이면 전원 지목이다');
});

test('A2 ★4명 판 — 3/4 은 **차단**된다(여집합 · 특수해가 놓치는 자리)', () => {
  assert.equal(ok(2, 4), true, '2/4 는 양쪽 다 2명');
  assert.equal(ok(3, 4), false, '★여집합 1명이 지목된다 — 이것이 일반해의 존재 이유다');
  assert.equal(ok(1, 4), false);
  assert.equal(ok(4, 4), false);
  // 사유 문구가 **여집합**을 말해야 한다 — 「너무 적다」로 뭉개면 원인이 안 보인다.
  assert.match(canShowAggregateCard(3, 4).why, /여집합/);
  assert.equal(canShowAggregateCard(3, 4).complement, 1);
});

test('A3 3명 이하는 **어떤 N 으로도 못 낸다**', () => {
  for (const total of [3, 2, 1, 0]) {
    for (let n = 0; n <= total; n += 1) {
      assert.equal(ok(n, total), false, `${n}/${total} 이 통과했다 — min 이 2 를 넘을 수 없는 판이다`);
    }
  }
});

test('A4 ★특수해와 일반해가 **갈리는 자리를 명시**한다 — 되돌리기가 한 줄이 되게', () => {
  // Kenny 의 「2~3」은 전체를 안 본다 — 그래서 4명 판 3/4 을 통과시킨다.
  assert.equal(KENNY_SPECIAL_CASE.test(3), true, '특수해는 통과시킨다');
  assert.equal(ok(3, 4), false, '일반해는 막는다');
  assert.match(KENNY_SPECIAL_CASE.knownGap, /여집합/);
  assert.match(KENNY_SPECIAL_CASE.from, /2~3/, '원문 인용을 들고 있어야 되돌릴 때 근거가 산다');
  // 전체=5 에서는 **두 해가 같다** — 그래서 회신이 특수해로 보였다.
  for (const n of [0, 1, 2, 3, 4, 5]) {
    if (n === 5) continue;   // n=5 는 특수해가 안 다루는 값(2~3만 참)
    assert.equal(ok(n, 5), KENNY_SPECIAL_CASE.test(n), `전체=5 · n=${n} 에서 두 해가 갈리면 안 된다`);
  }
});

test('A5 못 믿을 입력은 **터지지 않고 거절**한다 — 추측으로 채우지 않는다', () => {
  assert.equal(ok(2.5, 5), false);
  assert.equal(ok(-1, 5), false);
  assert.equal(ok(6, 5), false, 'n > total 은 범위 밖이다');
  assert.match(canShowAggregateCard(2.5, 5).why, /정수가 아니다/);
  assert.match(canShowAggregateCard(6, 5).why, /범위 밖/);
  assert.equal(MIN_EITHER_SIDE, 2);
});

test('A6 ★규칙이 살 자리를 **적어 뒀다** — 없으면 「없다」로 등재한다(조건 3ⓓ)', () => {
  assert.match(WHERE_IT_LIVES.today, /없다/, '지금은 부르는 자리가 없다 — 그 사실이 등재다');
  assert.ok(WHERE_IT_LIVES.whenItComes.includes('board.js'));
  /* ★같은 실측에서 나온 **다른 발견** — 지금 카드 다섯이 이미 한 명을 지목한다.
   *   성격이 다르다는 것(현장 역할 ↔ 모임 밖 사실)이 **코드에 선언돼 있지 않다**. 등재만 한다. */
  assert.deepEqual([...WHERE_IT_LIVES.alreadyPointing].sort(),
    ['breaker', 'leader', 'moodMaker', 'mvp', 'villain']);
  assert.match(WHERE_IT_LIVES.alreadyPointingNote, /선언돼 있지 않다/);
});

test('A7 ★엔진 실측과 어긋나면 여기서 터진다 — 「없다」가 낡으면 등재가 거짓이 된다', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../engine/board.js', import.meta.url), 'utf8');
  // 집계 카드가 생기면 `addCard('aggregate'…)` 같은 종류가 KINDS 에 들어온다 — 그때 이 줄이 깨진다.
  assert.ok(!/aggregate|집계/.test(src), '★엔진에 집계 카드가 생겼다 — `WHERE_IT_LIVES.today` 를 갱신해라');
  // 지목형 다섯이 실제로 그 이름으로 있다(등재가 실물을 가리키는지).
  for (const k of WHERE_IT_LIVES.alreadyPointing) assert.ok(src.includes(`'${k}'`), `${k} 가 엔진에 없다`);
});
