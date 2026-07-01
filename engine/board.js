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

/** 카드 종류 → 이모지. 텍스트가 아닌 구조적 토큰(국가무관). */
const KIND_EMOJI = {
  bestMatch: '🔥',
  whoPays: '🍺',
  seating: '🪑',
  mvp: '🏆',
  game: '🎲',
  villain: '😂',
  leader: '🧭',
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
  const addCard = (kind, subjects, allowSpicy = false) => {
    const tpl = pickTemplate(rand, pack, kind, allowSpicy);
    if (tpl == null) return; // 콘텐츠 없는 kind → skip
    const a = subjects[0];
    const b = subjects[1] || subjects[0];
    cards.push({
      kind,
      subjectIds: subjects.map((p) => p.id),
      emoji: KIND_EMOJI[kind] || '✨',
      title: '',
      line: fillTemplate(tpl, a, b),
      shareable: true,
    });
  };

  // 정렬된 페어(점수 내림차순, 동점은 키 안정). 멤버 2명 미만이면 페어 없음.
  const sorted = [...pairs].sort(
    (x, y) =>
      y.score - x.score ||
      (pairKey(x.a.id, x.b.id) < pairKey(y.a.id, y.b.id) ? -1 : 1)
  );

  if (sorted.length > 0) {
    const top = sorted[0];
    const bottom = sorted[sorted.length - 1];

    // 🔥 bestMatch: 최고 점수 페어.
    addCard('bestMatch', [byId.get(top.a.id), byId.get(top.b.id)]);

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
  }

  return {
    roomId: room.id,
    seed,
    cards,
    pairScores,
  };
}
