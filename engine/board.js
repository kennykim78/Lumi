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

    // 😂 villain: 친한친구 모드 한정(가드레일). 최저 케미 페어.
    if (closeFriends) {
      addCard('villain', [byId.get(bottom.a.id), byId.get(bottom.b.id)], true);
    }

    // 🎉 moodMaker(분위기메이커): 자기 최고 단일 페어 점수(그 멤버가 낀 페어 중 max)가
    //   가장 높은 멤버 = "분위기를 띄우는 사람". mvp(pairSum 1위)·leader(2위)와 다른
    //   축(peak). 순수 선정(rng 미소비), addCard 만 rng 소비.
    // ☕ breaker(브레이크 타임): pairSum 최저 멤버. villain(최저 페어·spicy·친한친구 한정)과
    //   달리 개인 역할·상시·positive. closeFriends 무관.
    // ★ 둘 다 villain 블록 뒤 · return 앞에 append → 기존 whoPays/game/mvp/leader/villain
    //   의 rng 소비 순서 완전 불변. 팩에 템플릿 없으면 pickTemplate 가 rng 미소비 skip
    //   (leader 도입 때와 동일 전략 · 하위호환 · 결정론 회귀 0).
    const peakById = new Map(members.map((m) => [m.id, 0]));
    for (const pw of pairs) {
      if (pw.score > peakById.get(pw.a.id)) peakById.set(pw.a.id, pw.score);
      if (pw.score > peakById.get(pw.b.id)) peakById.set(pw.b.id, pw.score);
    }
    // 자기 최고 페어 점수 내림차순, 동점은 id 안정 정렬(멤버 순서 무관 결정론).
    const moodMaker = [...members].sort((a, b) => {
      const d = peakById.get(b.id) - peakById.get(a.id);
      return d !== 0 ? d : a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    })[0];
    addCard('moodMaker', [moodMaker]);

    // pairSum 최저 멤버(동점은 id 안정 정렬). sumById 는 mvp 계산에서 이미 채워짐.
    const breaker = [...members].sort((a, b) => {
      const d = sumById.get(a.id) - sumById.get(b.id);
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
  };
}
