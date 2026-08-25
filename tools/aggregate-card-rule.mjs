/**
 * **집계 카드 생성 규칙** — 「N명 중 M명이 …」 카드를 낼 수 있나 (2026-08-21 신설 · 지시 0066 조건 3ⓑ).
 *
 * ★**왜 규칙이 필요한가** — RC12 가 `14b`·`14c`·`14g` 의 **1/N 지목**을 **판 전체 서술**로 바꿨다.
 *   그런데 집계도 **수가 치우치면 지목이 된다**: 5명 중 5명이면 전원 지목이고, 5명 중 4명이면
 *   **나머지 1명이 지목**된다. 디자인 회신이 그래서 「N/전체가 **2~3**일 때만」을 적었다.
 *
 * ★★**그 규칙에 여집합이 빠져 있다**(감독 정정 · `0066 §1`). 「2~3」은 **전체=5의 특수해**다:
 *   **4명 판에서 3/4** 는 「2~3」을 통과하는데 **나머지 1명이 지목**된다 — **역지목**이다.
 *   ⇒ ★**지목은 N 쪽에서만 오지 않는다. 여집합 쪽에서도 온다.**
 *
 * **일반해** — `min(N, 전체−N) ≥ 2`. 어느 쪽으로 읽어도 **둘 이상**이 남아야 한다.
 *   · 5명: 2✔ 3✔ · 1·4·5 ✘        · 4명: 2✔ · 1·3·4 ✘(3 은 **여집합 1**)
 *   · 3명 이하: **어떤 N 으로도 못 낸다**(`min` 이 절대 2 를 못 넘는다)
 *
 * ⚠️ **이 모듈이 하지 않는 것**(관측 대상을 먼저 적는다):
 *   · **카드를 만들지 않는다.** `engine/board.js` 에 **집계 카드 종류가 아직 없다**(실측 · 조건 3ⓓ) —
 *     없는 자리에 규칙만 심으면 그게 장식이다. 이 모듈은 **판정 함수와 계약**이고, 카드가 생길 때 그 자리에서 부른다.
 *   · **무엇이 「민감한 사실」인지 안 본다** — 수만 본다. 「늦게 자는」이 민감한지 아닌지는 사람이 정한다.
 *   · **Kenny 확인 대기** — 일반해는 감독 판정이고 Kenny 승인 전이다. 그래서 **특수해도 같이 노출**해
 *     되돌리기가 한 줄이 되게 했다(`KENNY_SPECIAL_CASE`).
 */
import { isMain } from './_is-main.mjs';
// ★1인 지목 카드 목록은 `board-fairness.mjs` 가 정본이다 — 손으로 다시 적지 않는다(`0080 §2ⓑ`).
import { KINDS as POINTING_KINDS } from './board-fairness.mjs';
// ★수 판정의 정본은 엔진이다 — 여기 다시 적으면 그것이 사본이다(`0080 §2ⓑ`).
import { aggregateVerdict, MIN_EITHER_SIDE } from '../engine/aggregate.js';

/* ★★**수 판정은 `engine/aggregate.js` 가 정본이다**(2026-08-24 · 지시 0082 조건 2).
 *
 * 앞 판은 이 파일에만 있었다. 그런데 **엔진이 이 규칙으로 카드를 내야** 하고
 * `engine/` 은 **불변 #1 때문에 `tools/` 를 수입할 수 없다** — 그대로 배선하면 **규칙을 베껴야** 했다.
 * ★**정본은 그것을 쓰는 쪽이 닿을 수 있는 곳에 둔다**(`0080` 사본 축의 다음 걸음).
 * ⇒ 수는 저기서, **산문·CLI·특수해 대조는 여기서.** 한글 사유는 엔진에 못 둔다(불변 #1).
 */
export { MIN_EITHER_SIDE };

/**
 * ★**성향 목록의 사유** — 한글이라 `engine/` 에 못 둔다(불변 #1).
 *   ★`0083` 에서 판정 코드를 가른 것과 **같은 분할**: **수·구조는 엔진 · 산문은 여기.**
 *   ⚠️ 키가 어긋나면 `A11` 이 터진다 — **두 곳에 있으면 갈린다**(`0080` 사본 축).
 */
export const TRAIT_WHY = Object.freeze({
  element: '오행 — `birth` 에서 파생(`engine/person.js`). ★RC15 가 「늦게 자는」을 **이것으로 바꿔** 재업로드했다',
  elementPair: '오행 상생 짝 — 같은 파생값의 다른 읽기(입력 추가 0)',
  elementLack: '비어 있는 오행 — 같은 파생값의 세 번째 읽기(입력 추가 0)',
  likeShared: '취향 2픽에서 **겹치는 것**. ⚠️**입력이 아직 없다** — `13k`(취향 입력 시트)가 미구현이다. '
    + '★**입력 갭이 아니라 구현 갭**이라 `R6` 착수 때 자연히 들어온다(`0086 §2` 감독 권고)',
  likeSplit: '취향이 **갈리는** 축. ⚠️같은 입력 대기',
  zodiacEra: '띠·연대. ★★**감독은 빼기를 권고**(`0088 §2`) — 나이는 **불변 7 민감속성**이고, '
    + '5명 중 3명이 같은 연대면 **나머지 2명이 「나이 다른 사람」으로 표시**된다 '
    + '(★여집합 규칙이 **수로는 통과시켜도 뜻으로는 역지목**인 자리 — 규칙이 못 잡는 종류다). '
    + '**결정은 Kenny.** 목록에 두되 `pending` 이라 안 나간다',
});

/**
 * 집계 카드를 낼 수 있나 — **일반해**(수는 엔진 · 사유 문장은 여기).
 * @param {number} n 해당하는 사람 수
 * @param {number} total 판 전체 인원
 * @returns {{ok:boolean, why:string, n:number, total:number, complement:number}}
 */
export function canShowAggregateCard(n, total) {
  const v = aggregateVerdict(n, total);
  const why = {
    not_integer: '정수가 아니다 — 추측으로 채우지 않는다',
    out_of_range: `범위 밖 — n=${n} · total=${total}`,
    reverse_pointing: `★**여집합 지목** — 해당 ${n}명이면 **나머지 ${v.complement}명**이 지목된다(둘 이상 남아야 한다)`,
    pointing: `해당 ${n}명은 너무 적다 — 지목이 된다(둘 이상이어야 한다)`,
    ok: `양쪽 다 ${v.side}명 이상 — 어느 쪽으로 읽어도 지목이 아니다`,
  }[v.code];
  return { ok: v.ok, why, n, total, complement: v.complement };
}

/**
 * ★★**후보 풀 하한** — 「개인 옵트아웃으로 후보가 줄면 그 카드를 안 낸다」(2026-08-22 · 지시 0076 조건 4).
 *
 * ★**같은 자리에 둔다.** 여집합 규칙(`canShowAggregateCard`)과 **뿌리가 같기 때문**이다 —
 *   둘 다 **「남은 사람이 너무 적으면 지목이 된다」**를 막는다.
 *     · 여집합 규칙 = **집계 카드**의 N ↔ 전체−N 균형
 *     · 후보 풀 하한 = **지목 카드**의 후보가 줄어들 때
 *   떨어뜨려 두면 다음 사람이 **한쪽만 보고** 다른 쪽을 다시 만든다.
 *
 * 규칙: **남은 후보 < 2 면 1인 지목 카드를 내지 않는다.** `villain` 은 **페어**라 **< 4** 다.
 *   ⚠️ **왜 페어가 4인가** — 2명만 남으면 「그 둘」이 **유일한 페어**라 배정이 아니라 **지목**이 된다.
 *   3명이면 페어가 3가지라 배정에 여지가 생긴다 ⇒ 페어 카드는 **후보 4명부터**.
 *
 * ⚠️ **이 규칙이 안 보는 것**: **누가** 빠졌는지 · 빠진 사람이 **다시 들어오는지**(그건 화면 상태) ·
 *   카드가 **실제로 스킵되는지**(엔진 배선은 조건 4 범위 밖 — 여기서는 **판정 함수와 계약**이다).
 */
export const MIN_CANDIDATES = Object.freeze({ single: 2, pair: 4 });

/**
 * 지목 카드를 낼 수 있나 — **남은 후보 수**로 판정.
 * @param {number} remaining 옵트아웃을 뺀 **남은 후보 수**
 * @param {'single'|'pair'} shape 카드가 지목하는 인원(1인 · 페어)
 */
export function canShowPointingCard(remaining, shape = 'single') {
  const need = MIN_CANDIDATES[shape];
  if (need === undefined) return { ok: false, why: `모르는 카드 모양 — ${shape}(추측으로 채우지 않는다)`, need: null };
  if (!Number.isInteger(remaining) || remaining < 0) {
    return { ok: false, why: '정수가 아니거나 음수다 — 추측으로 채우지 않는다', need };
  }
  return remaining >= need
    ? { ok: true, need, why: `남은 후보 ${remaining}명 ≥ ${need} — 낼 수 있다` }
    : { ok: false, need,
      why: shape === 'pair'
        ? `남은 후보 ${remaining}명 — 페어 카드는 **${need}명 미만이면 지목이 된다**(2명이면 그 둘이 유일한 페어다)`
        : `남은 후보 ${remaining}명 — **${need}명 미만이면 배정이 아니라 지목이다**` };
}

/**
 * ★**Kenny 가 준 특수해**(전체=5 전제 · 「N/전체가 2~3일 때만」) — **되돌리기용으로 남긴다.**
 * 승인이 특수해로 확정되면 호출부를 이쪽으로 한 줄 바꾸면 된다.
 * ⚠️ **4명 판에서 3/4 을 통과시킨다** — 그것이 감독이 일반해로 간 이유다.
 */
export const KENNY_SPECIAL_CASE = Object.freeze({
  rule: 'N 이 2 또는 3',
  from: 'RC12 회신 원문 — 「생성 규칙은 N/전체가 2~3일 때만 이 카드를 내는 것으로 잡아 주세요」',
  test: (n) => n === 2 || n === 3,
  knownGap: '전체=4 에서 n=3 이면 통과하는데 **여집합 1명이 지목**된다(일반해가 막는 자리)',
});

/**
 * ★**규칙이 살 자리** — 실측(2026-08-21 · 조건 3ⓓ).
 * `engine/board.js` 의 카드 11종은 **전부 개인·페어 지목형**(`subjectIds` 가 1~2명)이고
 * **「N명 중 M명」 집계 카드 종류가 없다.** ⇒ 지금은 **부르는 자리가 없다.**
 */
export const WHERE_IT_LIVES = Object.freeze({
  /* ★★**2026-08-24(지시 0082 조건 2) — 자리가 생겼다.** 앞 판은 「없다」였고,
   *   배선하는 순간 그 선언이 **거짓**이 됐다. `A7` 이 그 자리에서 울었다 —
   *   ★**「없다」는 유통기한이 있는 사실**이고, 등재는 그 사실이 끝나는 날 같이 끝나야 한다. */
  today: '`engine/aggregate.js` — `board.aggregate` 로 배선됨(정본 `14c`·`14g`). '
    + '수 판정은 `aggregateVerdict` 가 정본이고 이 파일은 **파생**한다(산문·CLI·특수해 대조만 여기)',
  whenItComes: '★이미 왔다 — `generateBoard` 가 `aggregateCard(topElementTally(members), members.length)` 를 부른다. '
    + '⚠️ **카드 배열 밖**이다(`cards` 에 넣으면 rng 소비가 밀린다 · `engine/aggregate.test.js A9` 가 잠근다)',
  // ★같은 실측에서 나온 **다른 발견** — 지금 카드가 이미 1/N 지목을 한다.
  // ★**사본이었다**(2026-08-23 · 지시 0080 조건 1ⓑ) — 같은 다섯을 손으로 다시 적어 뒀다.
  //   정본에서 파생한다. 카드가 늘거나 줄면 **여기가 저절로 따라간다**.
  alreadyPointing: [...POINTING_KINDS],
  alreadyPointingNote: '★이 다섯은 **한 명을 지목한다**(`subjectIds` 1명). RC12 가 컴프에서 뺀 그 형태다. '
    + '다만 성격이 다르다 — **모임 현장의 역할**이지 `14b`·`14c` 처럼 **모임 밖 개인 사실**이 아니다'
    + '(`0050 §1` 이 A/B 로 가른 그 축). ⚠️ **그 구별이 코드에 선언돼 있지 않다** — 등재만 하고 고치지 않는다',
});

if (isMain(import.meta.url)) {
  console.log(`집계 카드 규칙 — **min(N, 전체−N) ≥ ${MIN_EITHER_SIDE}** (일반해 · 지시 0066 §1)`);
  for (const total of [5, 4, 3, 2]) {
    const row = [];
    for (let n = 0; n <= total; n += 1) row.push(`${n}/${total} ${canShowAggregateCard(n, total).ok ? '✔' : '✘'}`);
    console.log(`    ${total}명 판 — ${row.join(' · ')}`);
  }
  console.log(`  ★여집합 실물 — 4명 판 3/4: ${canShowAggregateCard(3, 4).why}`);
  console.log(`  ⚠️ Kenny 특수해(2~3)는 그 자리를 통과시킨다: ${KENNY_SPECIAL_CASE.test(3) ? '통과 ✘' : '차단'}`
    + ` — ${KENNY_SPECIAL_CASE.knownGap}`);
  console.log(`  ★규칙이 살 자리 — ${WHERE_IT_LIVES.today}`);
  console.log(`  ⚠️ 그런데 **이미 1명을 지목하는 카드가 ${WHERE_IT_LIVES.alreadyPointing.length}종** 있다`
    + `(${WHERE_IT_LIVES.alreadyPointing.join('·')}) — ${WHERE_IT_LIVES.alreadyPointingNote.slice(0, 60)}…`);
  // ── 후보 풀 하한(지시 0076 조건 4) — **값이 뭐든 매 회차 눈에 들어오게** 찍는다.
  console.log(`\n  후보 풀 하한 — 1인 ≥ ${MIN_CANDIDATES.single} · 페어 ≥ ${MIN_CANDIDATES.pair}`);
  for (const shape of ['single', 'pair']) {
    const row = [];
    for (let r = 0; r <= 5; r += 1) row.push(`${r}명 ${canShowPointingCard(r, shape).ok ? '✔' : '✘'}`);
    console.log(`    ${shape === 'single' ? '1인 카드  ' : '페어 카드 '} — ${row.join(' · ')}`);
  }
  console.log('  ⚠️ **발주 안에서 ⓐ 와 ⓑ 가 어긋난다**(`0076` 조건 4) — ⓐ 규칙은 페어 **< 4**,'
    + ' ⓑ 예시(「5명 중 3명 빠짐 → 나온다」)는 **남은 2명**이라 ⓐ 로는 안 나온다.');
  console.log('     ⇒ **규칙(ⓐ)을 따랐다** — 남은 2명이면 그 둘이 **유일한 페어**라 배정이 아니라 지목이 된다.'
    + ` 되돌리기는 한 줄(\`MIN_CANDIDATES.pair\`). 판정은 감독.`);
}
