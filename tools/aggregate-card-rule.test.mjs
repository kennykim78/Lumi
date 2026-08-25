/**
 * 집계 카드 규칙 유닛 — ★**여집합이 규칙의 반쪽**임을 잠근다(지시 0066 조건 3ⓒ).
 * 이 파일이 없으면 「`min(N, 전체−N) ≥ 2`」는 **주석**이고, 있으면 **계약**이다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canShowAggregateCard, KENNY_SPECIAL_CASE, WHERE_IT_LIVES, MIN_EITHER_SIDE,
  canShowPointingCard, MIN_CANDIDATES, TRAIT_WHY } from './aggregate-card-rule.mjs';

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
  /* ★★2026-08-24(지시 0082 조건 2) — **자리가 생겼다.** 앞 판은 `/없다/` 를 단언했다:
   *   그건 「아직 안 왔다」는 사실의 잠금이었고, **오는 순간 뒤집히는 것이 정상**이다.
   *   ★**「없다」는 유통기한이 있는 사실**이고, 그 날짜에 잠금도 방향을 바꾼다.
   *   ⇒ 이제 **실물 경로를 가리키는지**와 **부르는 자리가 실재하는지**를 잠근다. */
  assert.match(WHERE_IT_LIVES.today, /engine\/aggregate\.js/, '등재가 실물 경로를 가리켜야 한다');
  assert.equal(/없다/.test(WHERE_IT_LIVES.today), false,
    '자리가 생겼는데 「없다」로 남아 있으면 등재가 거짓이다');
  assert.match(WHERE_IT_LIVES.whenItComes, /이미 왔다/);
  /* ★같은 실측에서 나온 **다른 발견** — 지금 카드 다섯이 이미 한 명을 지목한다.
   *   성격이 다르다는 것(현장 역할 ↔ 모임 밖 사실)이 **코드에 선언돼 있지 않다**. 등재만 한다. */
  assert.deepEqual([...WHERE_IT_LIVES.alreadyPointing].sort(),
    ['breaker', 'leader', 'moodMaker', 'mvp', 'villain']);
  assert.match(WHERE_IT_LIVES.alreadyPointingNote, /선언돼 있지 않다/);
});

test('A14 ★성향 사유가 엔진 목록과 **키로 맞물린다** — 두 곳에 있으면 갈린다', async () => {
  /* ★한글 사유는 `engine/` 에 못 둔다(불변 #1)라 **어쩔 수 없이 두 곳**이다.
   *   ⇒ `0080` 사본 축의 처방을 쓴다: **파생할 수 없으면 항등으로 묶는다.**
   *   키가 어긋나면 **사유 없는 성향**이나 **성향 없는 사유**가 생긴다. */
  const { TRAITS } = await import('../engine/aggregate.js');
  const traitKeys = TRAITS.map((t) => t.key).sort();
  const whyKeys = Object.keys(TRAIT_WHY).sort();
  assert.deepEqual(whyKeys, traitKeys, '성향 목록과 사유 목록의 키가 갈렸다');
  for (const [k, v] of Object.entries(TRAIT_WHY)) {
    assert.ok(v && v.length > 20, `${k}: 사유가 없다 — 근거를 안 적으면 만들 수 없는 성향이 슬쩍 들어온다`);
  }
  // ★감독 권고가 사유에 남아 있어야 한다 — 지우면 다음 사람이 그냥 채택한다.
  assert.match(TRAIT_WHY.zodiacEra, /빼기를 권고|민감속성/, '나이 성향의 권고가 사라졌다');
});

test('A7 ★엔진 실측과 어긋나면 여기서 터진다 — 「없다」가 낡으면 등재가 거짓이 된다', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../engine/board.js', import.meta.url), 'utf8');
  /* ★★**2026-08-24 — 이 단언이 제 일을 하고 뒤집혔다.**
   *   앞 판은 `!/aggregate|집계/` 였다: 「엔진에 집계 카드가 생기면 등재가 낡는다」는 뜻이고,
   *   지시 `0082` 조건 2 로 **실제로 생기자 그 자리에서 울었다**.
   *   ⇒ 이제 **반대로 잠근다** — 배선이 **사라지면** 터진다(등재의 「이미 왔다」가 거짓이 된다).
   *   ★**「없다」는 유통기한이 있는 사실**이고, 잠금도 그 날짜에 방향을 바꾼다. */
  assert.match(src, /aggregateCard\(topElementTally\(/,
    '★집계 배선이 사라졌다 — `WHERE_IT_LIVES.today` 의 「이미 왔다」가 거짓이 된다');
  assert.equal(/addCard\('aggregate'/.test(src), false,
    '집계가 **카드 배열**에 들어갔다 — rng 소비가 밀린다(`engine/aggregate.test.js A9` 참조)');
  assert.match(WHERE_IT_LIVES.today, /engine\/aggregate\.js/, '등재가 실물 경로를 가리켜야 한다');
  // 지목형 다섯이 실제로 그 이름으로 있다(등재가 실물을 가리키는지).
  for (const k of WHERE_IT_LIVES.alreadyPointing) assert.ok(src.includes(`'${k}'`), `${k} 가 엔진에 없다`);
});

/* ══ 후보 풀 하한 (2026-08-22 · 지시 0076 조건 4) ═════════════════════════════
 * ★**여집합 규칙과 한 자리에 둔다** — 둘 다 「남은 사람이 너무 적으면 지목이 된다」를 막는다.
 *   떨어뜨려 두면 다음 사람이 한쪽만 보고 다른 쪽을 다시 만든다. */

test('B1 ★1인 지목 카드 — 남은 후보 2명부터 낸다(조건 4ⓑ)', () => {
  assert.equal(canShowPointingCard(0).ok, false);
  assert.equal(canShowPointingCard(1).ok, false, '1명 남으면 배정이 아니라 지목이다');
  assert.equal(canShowPointingCard(2).ok, true);
  assert.equal(canShowPointingCard(5).ok, true);
  assert.match(canShowPointingCard(1).why, /지목이다/);
});

test('B2 ★★`villain` 은 페어라 4명부터 — 5명 중 4명 빠지면 **안 나온다**', () => {
  /* ★★**발주 안에서 ⓐ 와 ⓑ 가 어긋난다**(지시 0076 조건 4 · `README §7-4` 로 실측을 남긴다).
   *   ⓐ 규칙: 「`villain` 은 페어라 **< 4**」 ⇒ 남은 후보가 4 미만이면 안 낸다.
   *   ⓑ 유닛 예: 「5명 중 4명 빠짐 → **안 나온다** · **3명 빠짐 → 나온다**」
   *     그런데 5명 중 3명이 빠지면 **남은 2명**이고, ⓐ 로는 **2 < 4 라 안 나온다.**
   *   ⇒ ⓑ 의 「3명 빠짐 → 나온다」는 **ⓐ 의 하한을 4 가 아니라 2 로 읽어야** 성립한다.
   *
   * ★**규칙(ⓐ)을 따랐다** — 예시보다 규칙이 상위이고, ⓐ 의 근거가 뜻으로도 맞다:
   *   **남은 2명이면 그 둘이 유일한 페어**라 「배정」이 아니라 **지목**이 된다(그게 `villain` 을 배정으로
   *   바꾼 이유다 · `0072 §2`). 하한을 2 로 두면 **바꾼 이유가 그 경계에서 무효가 된다.**
   *   ⚠️ **어긋남 자체는 보고에 남긴다 — 감독이 ⓑ 를 의도했다면 한 줄로 되돌릴 수 있다**(`MIN_CANDIDATES.pair`). */
  assert.equal(canShowPointingCard(5 - 4, 'pair').ok, false, '5명 중 4명 빠짐 → 남은 1명 → villain 없음(ⓐⓑ 일치)');
  assert.equal(canShowPointingCard(5 - 3, 'pair').ok, false,
    '★남은 2명 — **ⓐ 로는 안 나온다**(그 둘이 유일한 페어라 지목이 된다). ⓑ 예시와 어긋나는 자리');
  assert.equal(canShowPointingCard(5 - 2, 'pair').ok, false, '남은 3명 — 페어가 3가지지만 아직 4 미만');
  assert.equal(canShowPointingCard(5 - 1, 'pair').ok, true, '남은 4명 — 낸다');
  assert.equal(canShowPointingCard(5, 'pair').ok, true, '아무도 안 빠짐 — 낸다');
  assert.match(canShowPointingCard(2, 'pair').why, /유일한 페어/);
});

test('B3 ★1인 카드와 페어 카드의 하한이 **다르다**(같게 두면 2명 판에서 지목이 샌다)', () => {
  assert.equal(MIN_CANDIDATES.single, 2);
  assert.equal(MIN_CANDIDATES.pair, 4);
  // ★남은 2명 — 1인 카드는 낼 수 있고 페어 카드는 못 낸다. **그 차이가 이 규칙의 요지다.**
  assert.equal(canShowPointingCard(2, 'single').ok, true);
  assert.equal(canShowPointingCard(2, 'pair').ok, false);
});

test('B4 못 믿을 입력은 **거절**한다 — 추측으로 채우지 않는다', () => {
  assert.equal(canShowPointingCard(2.5).ok, false);
  assert.equal(canShowPointingCard(-1).ok, false);
  assert.equal(canShowPointingCard(5, 'trio').ok, false, '모르는 모양은 통과시키지 않는다');
  assert.match(canShowPointingCard(5, 'trio').why, /모르는 카드 모양/);
});

test('B5 ★두 규칙이 **한 파일**에 있다 — 뿌리가 같아서다', () => {
  /* ⚠️ 이 단언이 이상해 보이지만 요지가 있다: **떨어뜨려 두면 다시 갈라진다.**
   *   `0066` 의 여집합 규칙과 `0076` 의 후보 하한은 **같은 위험**을 막는다. */
  assert.equal(typeof canShowAggregateCard, 'function');
  assert.equal(typeof canShowPointingCard, 'function');
  // 둘 다 「둘 이상 남아야 한다」를 말한다 — 하한 값이 같은 뿌리에서 나온다.
  assert.equal(MIN_EITHER_SIDE, MIN_CANDIDATES.single);
});
