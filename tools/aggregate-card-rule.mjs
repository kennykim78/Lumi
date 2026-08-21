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

/** 어느 쪽으로 읽어도 남아야 하는 최소 인원. */
export const MIN_EITHER_SIDE = 2;

/**
 * 집계 카드를 낼 수 있나 — **일반해**.
 * @param {number} n 해당하는 사람 수
 * @param {number} total 판 전체 인원
 * @returns {{ok:boolean, why:string, n:number, total:number, complement:number}}
 */
export function canShowAggregateCard(n, total) {
  const bad = (why) => ({ ok: false, why, n, total, complement: total - n });
  if (!Number.isInteger(n) || !Number.isInteger(total)) return bad('정수가 아니다 — 추측으로 채우지 않는다');
  if (total < 0 || n < 0 || n > total) return bad(`범위 밖 — n=${n} · total=${total}`);
  const complement = total - n;
  const side = Math.min(n, complement);
  if (side < MIN_EITHER_SIDE) {
    return { ok: false, n, total, complement,
      why: side === complement && complement < n
        ? `★**여집합 지목** — 해당 ${n}명이면 **나머지 ${complement}명**이 지목된다(둘 이상 남아야 한다)`
        : `해당 ${n}명은 너무 적다 — 지목이 된다(둘 이상이어야 한다)` };
  }
  return { ok: true, n, total, complement, why: `양쪽 다 ${side}명 이상 — 어느 쪽으로 읽어도 지목이 아니다` };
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
  today: '없다 — `engine/board.js` 에 집계 카드 종류가 없다(카드 11종 전부 1~2인 지목)',
  whenItComes: '집계 카드가 생기면 `engine/board.js` 의 `addCard` 앞에서 이 함수를 부른다',
  // ★같은 실측에서 나온 **다른 발견** — 지금 카드가 이미 1/N 지목을 한다.
  alreadyPointing: ['mvp', 'leader', 'moodMaker', 'breaker', 'villain'],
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
}
