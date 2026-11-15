/**
 * LUMI — 케미 보드 (포터블 JS · 국가·로케일 무관) ★ 러버블 코어
 * lumi-plan-v2 §3.3. 방 멤버 전체 페어 계산 → 카드 추출.
 * 카드: 최고케미·술값·자리·MVP·게임·빌런(빌런은 친한친구 모드 한정).
 *
 * @module engine/board
 * @typedef {import('./types').Room} Room
 * @typedef {import('./types').Person} Person
 * @typedef {import('./types').Pairwise} Pairwise
 * @typedef {import('./types').CardKind} CardKind
 * @typedef {import('./types').BoardCard} BoardCard
 * @typedef {import('./types').ChemistryBoard} ChemistryBoard
 */

import { hashSeed, rng } from './seed.js';
import { peopleFromRaw } from './person.js';
import { allPairs, fillTemplate } from './relationship.js';
import { relation } from './element.js';
import { zodiacHarmony } from './zodiacHarmony.js';
import { seatingPlan } from './seating.js';
import { aggregateCard, topElementTally } from './aggregate.js';
import { lastCardOwner } from './lastCard.js';

/** 카드 종류 → 이모지. 텍스트가 아닌 구조적 토큰(국가무관). */
const KIND_EMOJI = {
  bestMatch: '🔥',
  whoPays: '🍺',
  seating: '🪑',
  mvp: '🏆',
  game: '🎲',
  villain: '😂',
  leader: '🧭',
  moodMaker: '🎉',
  breaker: '☕',
  missionPair: '🎯',
  missionRole: '📜',
};

/** 페어 키(정렬된 두 id). pairScores 인덱스. */
function pairKey(aId, bId) {
  return [aId, bId].sort().join('-');
}

/**
 * kind 에 맞는 템플릿 1개를 pack 에서 선택. 없으면 null(→ 카드 skip).
 * @param {() => number} rand 시드 난수
 * @param {object} pack 콘텐츠 팩
 * @param {CardKind} kind 카드 종류
 * @param {boolean} allowSpicy spicy 톤 허용(친한친구 모드)
 * @returns {string|null} 템플릿 또는 null
 */
function pickTemplate(rand, pack, kind, allowSpicy) {
  const all = (pack && pack.chemistry) || [];
  let pool = all.filter(
    (c) => c.kind === kind && (allowSpicy || c.tone !== 'spicy')
  );
  if (pool.length === 0) return null;
  return pool[Math.floor(rand() * pool.length)].template;
}

/**
 * 케미 보드를 생성. 방 시드로 결정론 · 2~10인 안전.
 * @param {Room} room 방(멤버 Person[] 또는 RawMember[])
 * @param {object} [pack] 로드된 content/{locale} 콘텐츠 팩(chemistry 카드)
 * @param {{closeFriends?: boolean}} [opts] 옵션(closeFriends=true 일 때만 villain)
 * @returns {ChemistryBoard} 케미 보드(카드 + 페어 점수)
 */
export function generateBoard(room, pack, opts = {}) {
  const closeFriends = opts.closeFriends === true;

  // 방어: RawMember 면 Person 으로 파생.
  // ★ G1: id 로 안정 정렬한 정규화 roster — 멤버 배열 순서 무관 결정론(불변 #3).
  // 호스트 PHP 폴링이 append 순서로 멤버를 반환해도 보드가 흔들리지 않도록,
  // 인덱스 기반 선택(whoPays·game·mvp 초기값)은 전부 이 roster 위에서만 돈다.
  const members = peopleFromRaw(room.members || []).sort((a, b) =>
    a.id < b.id ? -1 : a.id > b.id ? 1 : 0
  );

  const seed = hashSeed(`board:${room.id}`);
  const rand = rng(seed);

  // 전체 페어 궁합(roomId 를 ctx 로 → 대칭·결정론).
  const pairs = allPairs(members, room.id, pack);

  /** @type {Record<string, number>} */
  const pairScores = {};
  for (const pw of pairs) {
    pairScores[pairKey(pw.a.id, pw.b.id)] = pw.score;
  }

  const byId = new Map(members.map((m) => [m.id, m]));

  /** @type {BoardCard[]} */
  const cards = [];

  /* ★★**왜 없는지를 말한다** — 부재의 이유를 부르는 쪽이 알 수 있게 (2026-08-22 · 지시 0078 조건 1ⓓ).
   *
   * 카드가 없는 이유는 **둘**인데 앞 판은 **구별이 안 됐다**:
   *   ① 팩에 그 kind 템플릿이 없다(**콘텐츠 문제**) — 화면은 조용히 넘어가는 게 맞다.
   *   ② 후보가 모자라 **낼 수 없다**(**규칙**) — 화면이 「오늘은 이 카드가 없어요」를 띄워야 한다(정본 `14c-2`).
   * ★**부르는 쪽이 둘을 못 가르면 ②를 ①처럼 조용히 넘긴다** — 그게 이 프로젝트가 반복해 만난 결함이다
   *   (「없다」와 「못 봤다」를 가른다 · `0076`).
   *
   * ⇒ **순수 가산**이다. 기존 소비자는 이 필드를 안 보므로 영향 0(카드 배열·시드·rng 순서 전부 불변). */
  /** @type {{kind: string, reason: 'no_candidates'}[]} */
  const skipped = [];

  // 카드 추출 헬퍼: kind 템플릿 없으면 skip(throw 금지 — 보드 안전).
  // extra 는 가산 필드(예: reasons) — 순수 파생값만 담는다(rng 미소비).
  const addCard = (kind, subjects, allowSpicy = false, extra = null) => {
    const tpl = pickTemplate(rand, pack, kind, allowSpicy);
    if (tpl == null) return; // 콘텐츠 없는 kind → skip
    const a = subjects[0];
    const b = subjects[1] || subjects[0];
    /** @type {BoardCard} */
    const card = {
      kind,
      subjectIds: subjects.map((p) => p.id),
      emoji: KIND_EMOJI[kind] || '✨',
      title: '',
      line: fillTemplate(tpl, a, b),
      shareable: true,
    };
    if (extra) Object.assign(card, extra);
    cards.push(card);
  };

  // 정렬된 페어(점수 내림차순, 동점은 키 안정). 멤버 2명 미만이면 페어 없음.
  const sorted = [...pairs].sort(
    (x, y) =>
      y.score - x.score ||
      (pairKey(x.a.id, x.b.id) < pairKey(y.a.id, y.b.id) ? -1 : 1)
  );

  // 페어 랭킹(가산 출력): 이미 계산된 sorted 를 그대로 노출 — 순수·rng 미소비.
  // aId/bId 는 정렬된 내부 id(generatePairwise 가 first/second 로 정렬 → pw.a.id<pw.b.id).
  // 2인 미만이면 sorted=[] → ranking=[] (하위호환). cards/pairScores 산출엔 무영향.
  const ranking = sorted.map((pw) => ({
    aId: pw.a.id,
    bId: pw.b.id,
    score: pw.score,
  }));

  if (sorted.length > 0) {
    const top = sorted[0];
    const bottom = sorted[sorted.length - 1];

    // 🔥 bestMatch: 최고 점수 페어. + A1 근거 배지(순수·rng 미소비).
    //   top 페어의 구조적 근거 키(띠합·오행)를 reasons 로 부착. 팩 불필요 — 키는
    //   Person 의 zodiac/element 에서 순수 파생. 라벨은 프론트 i18n(불변 #1·#2).
    //   ★ 순수 계산이므로 pickTemplate(rand) 순서에 영향 0 → 기존 카드 선정 스냅샷 불변.
    const topA = byId.get(top.a.id);
    const topB = byId.get(top.b.id);
    const bestReasons = [
      { axis: 'zodiac', key: zodiacHarmony(topA.zodiac, topB.zodiac).key },
      { axis: 'element', key: relation(topA.element, topB.element) },
    ];
    addCard('bestMatch', [topA, topB], false, { reasons: bestReasons });

    // 🪑 seating: 최고 케미 페어를 마주 앉히기(같은 페어 재사용 가능).
    addCard('seating', [byId.get(top.a.id), byId.get(top.b.id)]);

    // 🍺 whoPays: 결정론 난수로 두 멤버 지목.
    const payer = members[Math.floor(rand() * members.length)];
    let other = members[Math.floor(rand() * members.length)];
    if (other.id === payer.id && members.length > 1) {
      other = members[(members.indexOf(payer) + 1) % members.length];
    }
    addCard('whoPays', [payer, other]);

    // 🏆 mvp: 전체 페어 점수 합이 가장 높은 멤버(관계 중심).
    const sumById = new Map(members.map((m) => [m.id, 0]));
    for (const pw of pairs) {
      sumById.set(pw.a.id, sumById.get(pw.a.id) + pw.score);
      sumById.set(pw.b.id, sumById.get(pw.b.id) + pw.score);
    }
    let mvp = members[0];
    for (const m of members) {
      if (sumById.get(m.id) > sumById.get(mvp.id)) mvp = m;
    }
    addCard('mvp', [mvp]);

    // 🎲 game: 결정론 난수로 한 명 지목(게임 시작 담당).
    const gamePicker = members[Math.floor(rand() * members.length)];
    addCard('game', [gamePicker]);

    // 🧭 leader: 모임을 이끄는 사람(방향 조율자). 페어합 2위 = 관계 중심이되
    //   mvp(합 1위)와 다른 사람을 결정론 지목(오행/점수 기반, rng 미소비 순수 계산).
    //   ★ rng 소비 순서: leader 의 addCard(pickTemplate) 는 whoPays/game 뒤 · villain 앞에
    //   append 된다. pack 에 leader 템플릿이 없으면 pickTemplate 가 rng 를 소비하지 않고
    //   skip → 기존 카드(whoPays/game) 선정 스냅샷 완전 불변(하위호환·결정론 회귀 0).
    //   leader 는 closeFriends 무관(모임 전 상황에서 유효).
    const leaderRanked = [...members].sort((a, b) => {
      const d = sumById.get(b.id) - sumById.get(a.id);
      // 동점은 id 안정 정렬(멤버 배열 순서 무관 결정론).
      return d !== 0 ? d : a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });
    // mvp(1위)와 겹치지 않는 2위. 멤버가 1명뿐이면 leader=mvp 로 폴백.
    const leader =
      leaderRanked.length > 1 && leaderRanked[0].id === mvp.id
        ? leaderRanked[1]
        : leaderRanked[0];
    addCard('leader', [leader]);

    /* 😂 villain: 친한친구 모드 한정(가드레일). ★**배정**이지 측정이 아니다.
     *
     * ★★**문구가 배역을 말하면 선정도 배정이어야 하고, 문구가 측정을 말하면 선정도 측정이어야 한다**
     *   (지시 0072 §2). 문구 8/8 의 어휘는 **「담당」·「역할」**이다(「장난꾸러기 **담당**」·「불 지르는 **역할**」).
     *   앞 판은 **최저 케미 페어**(`bottom`)를 골랐다 — **문구는 배역인데 선정이 측정**이었고,
     *   그 측정이 **바닥**이라 동결 `:171`② 「결핍을 사람 탓으로 프레이밍 금지」에 닿았다.
     *   ⇒ **그 판의 시드로 배정한다.** 결핍의 근거가 사라진다(문구는 한 자도 안 고치고).
     *
     * ★**격리 시드를 쓴다** — 공유 `rand` 를 소비하면 뒤따르는 `moodMaker`·`breaker` 의
     *   템플릿 픽이 밀린다. `hashSeed('villain:' + room.id)` 로 **별도 스트림**을 만들어
     *   기존 카드의 rng 소비 순서를 **바이트 그대로** 둔다(하위호환·결정론 회귀 0).
     * ⚠️ 같은 방이면 같은 배정이다(재현 가능) — 새로고침으로 사람이 바뀌지 않는다. */
    if (closeFriends) {
      const vrand = rng(hashSeed(`villain:${room.id}`));
      const assigned = sorted[Math.floor(vrand() * sorted.length)];
      addCard('villain', [byId.get(assigned.a.id), byId.get(assigned.b.id)], true);
    }

    // 🎉 moodMaker(분위기메이커): 자기 최고 단일 페어 점수(그 멤버가 낀 페어 중 max)가
    //   가장 높은 멤버 = "분위기를 띄우는 사람". mvp(pairSum 1위)·leader(2위)와 다른
    //   축(peak). 순수 선정(rng 미소비), addCard 만 rng 소비.
    // ☕ breaker(브레이크 타임): ★**분산 최소** 멤버(2026-08-21 교체 · 옛 규칙 pairSum 최저).
    //   villain(spicy·친한친구 한정)과 달리 개인 역할·상시·positive. closeFriends 무관.
    // ★ 둘 다 villain 블록 뒤 · return 앞에 append → 기존 whoPays/game/mvp/leader/villain
    //   의 rng 소비 순서 완전 불변. 팩에 템플릿 없으면 pickTemplate 가 rng 미소비 skip
    //   (leader 도입 때와 동일 전략 · 하위호환 · 결정론 회귀 0).
    const peakById = new Map(members.map((m) => [m.id, 0]));
    // ★자기 페어 점수 전량 — `breaker` 의 분산 계산에 쓴다(같은 순회에서 모아 O(n²) 재순회 회피).
    const ownScores = new Map(members.map((m) => [m.id, []]));
    for (const pw of pairs) {
      if (pw.score > peakById.get(pw.a.id)) peakById.set(pw.a.id, pw.score);
      if (pw.score > peakById.get(pw.b.id)) peakById.set(pw.b.id, pw.score);
      ownScores.get(pw.a.id).push(pw.score);
      ownScores.get(pw.b.id).push(pw.score);
    }
    /* ★★**M1 — `bestMatch` 밖에서 peak 최고** (2026-08-22 · 지시 0078 조건 1 · 판정 §1ⓐ).
     *
     * 옛 규칙은 그냥 「peak 최대」였고 **구조적으로 `bestMatch` 페어 안에 갇혔다** —
     * 최고 페어 (a,b) 의 점수는 **a 의 peak 이자 b 의 peak** 이라 1위가 **항상 둘**이고
     * 타이브레이크가 그중 하나를 골랐다. 실측 **900판 전부**(동점·페어 안·앞자리 각 300/300).
     * ⇒ 정본 `3d`(케미 1위 ↔ 분위기 메이커가 **다른 사람**)를 **원리적으로 못 만들었다.**
     *   실측: 옛 규칙에서 그 조합이 나온 판 **0/100**.
     *
     * ★**독립 축이 되려면 겹칠 수 없는 자리에서 골라야 한다.** `mvp`(합 1위)와 `leader`(합 2위)가
     *   서로를 배제하듯, `moodMaker` 는 **`bestMatch` 를 배제**해야 「또 다른 불꽃」이 된다.
     * ⇒ 이 교체로 `moodMaker` 는 **`measure`** 축이 된다(`tools/board-fairness.mjs` `CARD_AXIS`).
     *   ★**측정 카드에서 편중은 병이 아니라 뜻이다** — 8명 6.67× 는 대가가 아니다(판정 §1ⓐ②).
     *
     * ⚠️ **순수 계산이다**(rng 미소비) — `addCard` 만 rng 를 쓴다. 앞선 카드의 소비 순서 불변.
     * ⚠️ **후보가 0 이면 카드를 안 낸다** — 2명 방은 페어가 두 사람을 다 쓴다.
     *   ★**폴백을 지어내지 않는다**(`0076` 조건 4 후보 풀 하한과 같은 뜻 ·
     *   그 자리에 사용자가 보는 화면이 컴프 `14c-2` 「오늘은 이 카드가 없어요」다).
     *   `missionRole` 은 `breaker || moodMaker` 폴백이라 이 부재를 이미 견딘다(아래 참조). */
    const moodCandidates = members.filter((m) => m.id !== top.a.id && m.id !== top.b.id);
    const moodMaker = moodCandidates.length
      ? [...moodCandidates].sort((a, b) => {
        const d = peakById.get(b.id) - peakById.get(a.id);
        return d !== 0 ? d : a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
      })[0]
      : null;
    if (moodMaker) addCard('moodMaker', [moodMaker]);
    else skipped.push({ kind: 'moodMaker', reason: 'no_candidates' });

    /* ★**분산 최소 멤버** — 「고르게 어울린 사람」(동점은 id 안정 정렬).
     *
     * ★★**규칙이 문구를 따라간다**(지시 0072 §2). 문구 16/16 이 가리키는 것은
     *   「**균형추**」·「**조용한 리듬 조절자**」 = **고른 분포**이지 **최저합**이 아니었다.
     *   앞 판은 **pairSum 최저**를 골랐고, 그건 문구가 긍정이어도 **고르는 자가 결핍**이라
     *   동결 `:171`② 에 닿았다(반복하면 같은 사람이 계속 뽑힌다).
     *
     * ★순수 계산이다(rng 미소비) — `addCard` 만 rng 를 쓴다. 소비 순서 불변.
     * ⚠️ 페어가 하나뿐인 멤버(2인 방)는 분산이 0 이라 **전원 동률** → id 안정 정렬로 결정된다. */
    const spreadOf = (id) => {
      const xs = ownScores.get(id);
      if (!xs.length) return Infinity;
      const mu = xs.reduce((p, q) => p + q, 0) / xs.length;
      return xs.reduce((s, x) => s + (x - mu) * (x - mu), 0) / xs.length;
    };
    const breaker = [...members].sort((a, b) => {
      const d = spreadOf(a.id) - spreadOf(b.id);
      return d !== 0 ? d : a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    })[0];
    addCard('breaker', [breaker]);

    // 🎯 missionPair · 📜 missionRole (모임 플레이 EP2 — 미션 카드 2종).
    //   대상은 이미 계산된 값을 재사용(rng 추가 소비 최소화·순수):
    //     missionPair = top 페어(bestMatch 와 동일 페어 재사용).
    //     missionRole = breaker(항상 계산됨 · sorted.length>0 보장) 재사용
    //       — 규약상 breaker 없으면 moodMaker 폴백이나, 이 블록에선 둘 다 상시 정의됨.
    //   ★ breaker 의 addCard 뒤 · return 앞에 append → 기존 9카드(bestMatch..breaker)의
    //   rng 소비 순서 완전 불변. 팩에 미션 템플릿 없으면 pickTemplate 가 rng 미소비 skip
    //   (P2 moodMaker/breaker·leader 와 동일 전략 · 하위호환 · 결정론 회귀 0).
    //   spicy 게이트: villain 과 동일 — allowSpicy=closeFriends. positive 기본,
    //   closeFriends 에서만 spicy 벌칙 미션 노출(가드레일 · 민감속성 금지).
    addCard('missionPair', [topA, topB], closeFriends);
    const missionRoleTarget = breaker || moodMaker;
    if (missionRoleTarget) addCard('missionRole', [missionRoleTarget], closeFriends);
  }

  // 🪑 seatingPlan (모임 플레이 EP1): 인접 페어 점수 합 최대화 원형 좌석 순서.
  //   이미 계산된 pairScores 재사용 — 순수·결정론·rng 미소비(카드 흐름 밖·rand 호출 0).
  //   2인 미만이면 id 목록 그대로(seating.js 방어 규약).
  const seating = seatingPlan(members, pairScores);

  return {
    roomId: room.id,
    seed,
    cards,
    pairScores,
    ranking,
    seatingPlan: seating,
    // ★가산(2026-08-22) — 규칙 때문에 못 낸 카드. 팩 부재로 skip 된 것은 **여기 안 들어간다**.
    skipped,
    /* ★★가산(2026-08-24 · 지시 0082 조건 2) — **집계 카드**(정본 `14c`·`14g`).
     *   순수·rng 미소비 · 카드 흐름 **밖**이라 기존 시드·소비 순서 무접촉.
     *   `shown:false` 면 **빈 자리 카드**가 그 자리를 지킨다(`14c-2` · 규칙과 화면은 같은 사건의 두 얼굴).
     * ⚠️ 구조만 낸다 — **문장은 `web/` 이 `t()` 로 만든다**(불변 #1·#2). */
    aggregate: aggregateCard(topElementTally(members), members.length),
    /* ★가산(2026-11-15 · 감독 `0434` §6-1 SEAL-TOP) — **마지막 카드의 주인**(컴프 `22h` · 정의 = `engine/lastCard.js` 머리말).
     *   순수 · rng 미소비 · 위 `cards` 를 **읽기만** 한다 → 카드 선정 · 시드 · 소비 순서 무접촉(선정 필드 sha 잠금 = `engine/lastCard.test.js` L7).
     * ⚠️ **봉인이 하나도 없는 판**(= 전부 공개) 기준이다 — 실제 화면은 **공개된 카드만** 모아 `lastCardOwner` 를 다시 부른다(봉인된 카드는 안 센다 · `web/boardView.js`). */
    lastCard: lastCardOwner(cards),
  };
}
