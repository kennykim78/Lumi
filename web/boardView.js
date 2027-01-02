import { flag, v2ArtRun } from './flags.js';
/**
 * LUMI — 케미 보드 뷰 (web glue · 빌드리스 ESM) ★ 러버블 코어 reveal
 *
 * 호스트(app.js)·게스트(join.js)가 공유하는 보드 렌더 로직. 서버 보드가 없으므로
 * 각자 같은 로스터로 generateBoard 를 계산한다 — 결정론(불변 #3)이 동일 결과를 보장:
 *   memo 키 = board:<roomId>:<정렬 멤버 id>  → 같은 방·같은 멤버면 캐시/결과 동일.
 *
 * 엔진은 읽기/호출만(수정 금지·재사용). 콘텐츠 팩 404 → 카드 skip(엔진 graceful) → 크래시 0.
 * 노출 문자열 전부 t()(호출부 주입) — 이 모듈은 라벨을 인자로 받는다(하드코딩 0).
 *
 * @module web/boardView
 */
import { BoardCard } from './ui/BoardCard.js';
import { memo } from './engineCache.js';
import { generateBoard } from '../engine/board.js';
import { lastCardOwner } from '../engine/lastCard.js';
import { peopleFromRaw } from '../engine/person.js';
import { seatingRing } from './ui/charts.js';
import { Mascot, mascotForSituation } from './ui/mascot.js';
import { isSpicyOptedOut } from './settingsStore.js';
import { createQueueState, createQueuePanel, QUEUE_SPICY_KIND, queueMemoryKey, recallQueue, rememberQueue } from './boardQueue.js';
import { playFlip } from './boardFlip.js';
import { createEcho } from './boardEcho.js';
import { aggregateTexts } from './boardAggregateText.js';
import { createRecital, createRecitalEntry, recitalPages } from './boardRecital.js';
import { createEventCard, createEventRound } from './boardEvent.js';
import { createSealCard, createReleasedSeal } from './boardSeal.js';
import { groupHero, groupRanking, groupLabels, groupPeopleChips, resultWhy } from './pairGroupResult.js';
import { ensureV2Styles, backButton } from './screens/v2-skeleton-bits.js';
import { createGroupEntryOrder } from './groupEntryOrder.js';
import { createStarJoin } from './starJoin.js';
import { numberSameNames } from './ui/partyRoster.js';
/** 카드 kind → i18n 키(정적 매핑 — 템플릿 리터럴 키 회피, contract 정적 검증 가능). */
const KIND_KEY = {
  bestMatch: 'card.bestMatch',
  villain: 'card.villain',
  whoPays: 'card.whoPays',
  seating: 'card.seating',
  mvp: 'card.mvp',
  leader: 'card.leader',
  game: 'card.game',
  moodMaker: 'card.moodMaker',
  breaker: 'card.breaker',
  missionPair: 'card.missionPair',
  missionRole: 'card.missionRole',
};

/**
 * 표시명 폴백 적용: 닉네임이 빈 person 은 anonymousLabel(+구분 순번)로 표시명만 교체.
 * ★ person.id 는 불변(seed/memo 결정론) — nickname(표시명)만 바꾼다.
 * 여러 익명 멤버는 id 정렬 순으로 순번을 붙여 서로 구분(결정론).
 * ══════════════════════════════════════════════════════════════════════════
 * ★★★**카드마다 「몇 명부터 뜻이 있나」 — 규칙은 여기 한 곳**(2026-09-02 · 지시 0156 조건 5ⓒ).
 *
 * ★**왜 필요했나** — 실측(`0155` · `_workspace/0154/board-count-table.md`): 엔진은 **2명이면 전 카드를
 *   낸다**(`sorted.length > 0` 하나로 묶여 있다). 인원수 조건은 엔진에 `moodMaker`(3명) **하나뿐**이었다.
 *   그래서 2인 방에 아홉 장이 깔렸고, 그중 넷은 **정의상 축퇴**한다:
 *     · `mvp`·`leader`  — 페어합이 **둘 다 같다**(유일한 페어) ⇒ 순위가 아니라 **배열/id 순**
 *     · `breaker`       — 분산이 **둘 다 같다** ⇒ 같은 이유
 *     · `missionRole`   — `breaker || moodMaker` 폴백이라 위 둘을 물려받는다
 *   그리고 셋은 **같은 페어를 세 번 말한다**: `bestMatch` = `seating` = `missionPair`.
 *   ⇒ **하나만 남기고**(`bestMatch` = 「케미 1위」 = 주인공) 나머지는 3명부터.
 *
 * ⚠️★**엔진이 아니라 여기서 거른다** — 엔진에서 빼면 `pickTemplate(rand)` 소비 순서가 밀려
 *   **모든 방의 카드 선정이 바뀐다**(결정론·freeze 파괴 · `CLAUDE.md` 「바꿔서 아무것도 안 울면…」 규율).
 * ⚠️★**규칙은 이 표 하나다** — 화면마다 `if (members < 3)` 을 뿌리면 그게 사본 넷째가 된다.
 * @type {Readonly<Record<string, number>>}
 */
export const MIN_MEMBERS_BY_KIND = Object.freeze({
  bestMatch: 2,    // 유일한 페어라도 「이 판의 케미」는 성립한다 — 주인공
  whoPays: 2,      // 결정론 지목 = 놀이(2인에서도 뜻이 있다)
  game: 2,         // 위와 같다
  seating: 3,      // 2인에서는 bestMatch 와 **같은 페어**(마주 앉기가 정보가 아니다)
  missionPair: 3,  // 2인에서는 top 페어 재사용 = 같은 두 사람
  mvp: 3,          // 2인에서는 페어합 동률 → 배열/id 순
  leader: 3,       // 위와 같다
  breaker: 3,      // 2인에서는 분산 동률 → 배열/id 순
  missionRole: 3,  // breaker/moodMaker 폴백이라 위를 물려받는다
  moodMaker: 3,    // 엔진이 이미 그렇게 낸다(후보 0) — 표에도 적어 둔다
  villain: 3,      // 배역 카드(친한친구 모드) — 둘 중 한 명을 지목하면 지목이 아니라 낙인이다
});

/** 그 kind 가 몇 명부터 뜻이 있나. 표에 없으면 **2**(기존 동작 유지 · 새 kind 를 조용히 숨기지 않는다). */
export function minMembersFor(kind) {
  return Object.prototype.hasOwnProperty.call(MIN_MEMBERS_BY_KIND, kind)
    ? MIN_MEMBERS_BY_KIND[kind] : 2;
}

/** 보드가 몇 명짜리인가 — 페어 점수 수에서 역산(멤버 배열이 없어도 안전). n(n-1)/2 = pairs. */
export function memberCountOf(board) {
  if (board && Array.isArray(board.members)) return board.members.length;
  const pairs = board && board.pairScores ? Object.keys(board.pairScores).length : 0;
  // n(n-1)/2 = pairs → n = (1 + sqrt(1+8p))/2
  return pairs > 0 ? Math.round((1 + Math.sqrt(1 + 8 * pairs)) / 2) : 0;
}

/**
 * ══════════════════════════════════════════════════════════════════════════
 * @param {import('../engine/types.d.ts').Person[]} people peopleFromRaw 결과
 * @param {string} [anonymousLabel] 닉네임 없는 멤버 표시명(t('party.anonymousMember'))
 * @returns {import('../engine/types.d.ts').Person[]}
 */
function withDisplayNames(people, anonymousLabel) {
  if (!anonymousLabel) return people;
  // 익명 멤버(닉네임 없음)를 id 정렬 순으로 나열해 순번 부여(결정론·안정).
  const anonIds = people
    .filter((p) => !p.nickname)
    .map((p) => p.id)
    .sort();
  const single = anonIds.length <= 1;
  const shown = people.map((p) => {
    if (p.nickname) return p;
    // 1명이면 순번 없이, 여러 명이면 "라벨 N"(정렬 순 인덱스+1)으로 구분.
    const nickname = single ? anonymousLabel : `${anonymousLabel} ${anonIds.indexOf(p.id) + 1}`;
    return { ...p, nickname };
  });
  const names = numberSameNames(shown.map((p) => ({ id: p.id, name: p.nickname })));
  return shown.map((p, i) => (names[i] === p.nickname ? p : { ...p, nickname: names[i] }));
}

/**
 * 방 멤버로 결정론 보드를 계산(memo 캐시). 호스트·게스트 동일 결과.
 * 닉네임 없는 멤버는 anonymousLabel 로 표시명 폴백 — 보드 카드에 내부 id 노출 0.
 * @param {object} room Room(members: RawMember[] 또는 Person[])
 * @param {object} pack 엔진 소비 팩({ chemistry, relationship })
 * @param {{closeFriends?: boolean, anonymousLabel?: string}} opts
 *   closeFriends=true 일 때만 villain · anonymousLabel=닉네임 없는 멤버 표시명(t())
 * @returns {import('../engine/types.d.ts').ChemistryBoard}
 */
export function computeBoard(room, pack, opts = {}) {
  /* ★★**표현된 거부가 여기서 도착한다**(2026-08-21 · 지시 0072 조건 1).
   *
   * 실사고: `lumi:spicyOptOut` 을 **`web/app.js` 만** 읽었고 `web/join.js` 는 `settingsStore` 를
   *   **수입조차 안 했다.** 게스트가 자기 기기에서 껐는데 **게스트 화면의 `villain` 은 안 꺼졌다.**
   *   설정 카피는 「매운맛 카드가 **어디서도** 나오지 않아요」라고 약속한다.
   *
   * ⇒ **화면마다 막지 않고 깔때기에서 막는다.** 호스트(`app.js`)·게스트(`join.js`) 둘 다 여기를 지난다.
   *   ★그래서 「한 화면이 또 안 읽는」 재발이 원리적으로 안 생긴다.
   *
   * ★**거부는 「방 플래그를 못 켜게」가 아니라 「내 화면에 안 뜨게」다** — 옵트아웃은 **기기별**이고,
   *   호스트가 켠 방에 거부한 게스트가 들어오면 **그 게스트 화면에서만** 꺼진다(서버 왕복 없음).
   *
   * ⚠️ **여기서만 막으면 안 되는 것**: 호스트의 `spicyOn` 초기값·토글은 `app.js` 소관이다
   *   (그쪽은 서버 플래그를 **보내는** 쪽이라 축이 다르다 · 조건 1ⓑ 에서 따로 막았다). */
  const refused = isSpicyOptedOut();
  const closeFriends = opts.closeFriends === true && !refused;
  // RawMember → Person 파생 후, 닉네임 없는 멤버에 표시명 폴백(id 는 불변).
  const people = withDisplayNames(peopleFromRaw(room.members || []), opts.anonymousLabel);
  // 멤버 id 정렬로 캐시 키 안정(append 순서 무관). closeFriends 는 카드 구성이 달라지므로 키에 포함.
  //   ★해소된 `closeFriends` 를 키에 쓴다 — 거부 전/후가 **같은 키를 나눠 쓰면 껐는데 옛 결과가 나온다.**
  const sortedIds = people
    .map((m) => m.id)
    .sort()
    .join(',');
  const key = `board:${room.id}:${sortedIds}:${closeFriends ? 'cf' : 'std'}`;
  // 표시명 폴백을 반영한 people 로 보드 생성(id 불변 → 결정론 유지).
  const boardRoom = { ...room, members: people };
  return memo(key, () => withoutPayCards(generateBoard(boardRoom, pack, { closeFriends })));
}

/* The 12/21 plan forbids results that name who pays. Dropped here, after the engine draw, so no other card changes. */
function withoutPayCards(board) {
  return { ...board, cards: board.cards.filter((c) => c.kind !== 'whoPays') };
}

/**
 * 카드 title(kind 라벨) 리졸버 생성. 호출부의 t() 를 감싸 BoardCard 에 넘긴다.
 * @param {(key:string)=>string} t i18n t()
 * @returns {(kind:string)=>string}
 */
function kindLabeler(t) {
  /* ★모르는 종류(예: 집계 빈 자리 `aggregate`)는 **빈 라벨**이다 — 옛 폴백 `card.bestMatch` 는 집계 카드 머리에
   *   「최고의 케미」 를 달아 **거짓 표시**였다(0430 CAP-R4 · 총괄 15:55). 정식 라벨 문구는 감독 회차 소관(새 ko 키). */
  return (kind) => (KIND_KEY[kind] ? t(KIND_KEY[kind]) : '');
}

/**
 * 방 멤버의 표시명 목록(익명 폴백 적용) — computeBoard 와 동일한 규칙(withDisplayNames)으로
 * 파생해 랭킹(F3)의 id→표시명 매핑에 재사용한다. person.id 는 불변(결정론), nickname 만 폴백.
 * ★ computeBoard 가 쓰는 것과 같은 로직 → 랭킹 표시명과 카드 표시명이 항상 일치.
 * @param {object} room Room(members: RawMember[] 또는 Person[])
 * @param {string} [anonymousLabel] 닉네임 없는 멤버 표시명(t('party.anonymousMember'))
 * @returns {import('../engine/types.d.ts').Person[]}
 */
export function displayPeople(room, anonymousLabel) {
  return withDisplayNames(peopleFromRaw((room && room.members) || []), anonymousLabel);
}

/**
 * 페어 랭킹 리더보드 섹션(F3) — 엔진 board.ranking(점수 내림차순) 소비.
 * 각 행: 순위 배지 + 두 표시명(익명 폴백) + 점수. 문자열 전부 rl(호출부 t()) 주입(하드코딩 0).
 * 기존 리스트/칩 클래스 재사용(today-card__lucky-* · 인라인 hex 0).
 * @param {{aId:string,bId:string,score:number}[]} ranking board.ranking
 * @param {{title:string, rankLabel:(n:number)=>string, empty:string, nameOf:(id:string)=>string}} rl
 * @returns {HTMLElement}
 */
function rankingSection(ranking, rl) {
  const section = document.createElement('section');
  section.className = 'stack--tight stack';
  const h = document.createElement('h2');
  h.className = 't-h2';
  h.textContent = rl.title;
  section.appendChild(h);

  if (!Array.isArray(ranking) || ranking.length === 0) {
    const empty = document.createElement('p');
    empty.className = 't-caption t-faint';
    empty.textContent = rl.empty;
    section.appendChild(empty);
    return section;
  }

  const list = document.createElement('div');
  list.className = 'stack--tight stack';
  ranking.forEach((r, i) => {
    const row = document.createElement('div');
    row.className = 'today-card__lucky-row';

    const rank = document.createElement('span');
    rank.className = 'today-card__lucky-chip t-label num';
    rank.textContent = rl.rankLabel(i + 1);

    const names = document.createElement('span');
    names.className = 'today-card__lucky-label t-body';
    names.textContent = `${rl.nameOf(r.aId)} · ${rl.nameOf(r.bId)}`;

    const vals = document.createElement('span');
    vals.className = 'today-card__lucky-values';
    const score = document.createElement('span');
    score.className = 'today-card__lucky-chip t-label num';
    score.textContent = String(r.score);
    vals.appendChild(score);

    row.append(rank, names, vals);
    list.appendChild(row);
  });
  section.appendChild(list);
  return section;
}

/**
 * 좌석맵 섹션(FP1) — 엔진 board.seatingPlan(원형 인접 궁합 최대화 순서) 소비.
 * 각 행: 좌석 번호 배지 + 표시명(익명 폴백). 원형이므로 "마지막↔첫번째도 이웃" 힌트 라인.
 * rankingSection 과 동일 리스트/칩 클래스 재사용(today-card__lucky-* · 인라인 hex 0).
 * 표시명은 호출부 nameOf(displayPeople 파생 · 내부 id 미노출). 2인 미만이면 null(미렌더).
 * FP-V1: sl 에 shareLabel + onShareSeating(plan) 이 있으면 하단에 좌석맵 공유 버튼(하위호환·optional).
 * ★ W2-2: 리스트 위에 in-app 원형 좌석 "맵"(seatingRing SVG · 모임 전속)을 렌더 —
 *   화면에 시각 배치가 생김(기존 리스트는 접근성 폴백으로 유지). 표시명만 사용(raw id/생일 미유입).
 * @param {string[]} plan board.seatingPlan(정렬된 좌석 순서 person id 배열)
 * @param {{title:string, hint:string, nameOf:(id:string)=>string, ariaLabel?:string, highlight?:{seats:[number,number]}, shareLabel?:string, onShareSeating?:(plan:string[])=>void}} sl
 *   전부 t()/displayPeople 파생(하드코딩 0). ariaLabel=원형 맵 aria(미주입 시 title 폴백). 모임 레시피에서만 주입 → 궁합엔 미노출.
 *   highlight=BoardView 가 계산한 강조 이웃 페어 좌석 인덱스(V6-4c 콤프 · id/생일 미유입). hint=동적 캡션(caption 적용 시).
 * @returns {HTMLElement|null}
 */
function seatingSection(plan, sl) {
  /* ★0156 조건 5ⓒ — 2인은 **선 하나**다(원형 좌석이 아니다). 규칙은 위 표(`seating: 3`)가 든다 —
   *   여기서 숫자를 다시 적지 않는다(사본 금지). */
  if (!Array.isArray(plan) || plan.length < minMembersFor('seating')) return null;
  const section = document.createElement('section');
  section.className = 'stack--tight stack';
  const h = document.createElement('h2');
  h.className = 't-h2';
  h.textContent = sl.title;
  section.appendChild(h);

  // in-app 원형 좌석 맵(W2-2 · 모임 전속 seatingRing). 표시명만 파생 → raw id/생일 미유입.
  //   role="img"+aria(계약 5)는 seatingRing 이 내장. 아래 리스트는 접근성/저사양 폴백으로 병존.
  const ringWrap = document.createElement('div');
  ringWrap.className = 'seating-ring';
  ringWrap.innerHTML = seatingRing({
    seats: plan.map((id) => ({ label: sl.nameOf(id) })),
    ariaLabel: sl.ariaLabel || sl.title,
    // V6-4c 강조 이웃 페어(BoardView 계산 · 좌석 인덱스만 · id/생일 미유입).
    highlight: sl.highlight || null,
  });
  section.appendChild(ringWrap);

  const list = document.createElement('div');
  list.className = 'stack--tight stack';
  plan.forEach((id, i) => {
    const row = document.createElement('div');
    row.className = 'today-card__lucky-row';

    const seat = document.createElement('span');
    seat.className = 'today-card__lucky-chip t-label num';
    seat.textContent = String(i + 1);

    const name = document.createElement('span');
    name.className = 'today-card__lucky-label t-body';
    name.textContent = sl.nameOf(id);

    row.append(seat, name);
    list.appendChild(row);
  });
  section.appendChild(list);

  // 원형 좌석 힌트(마지막↔첫번째도 이웃) — 색만으로 의미전달 금지(텍스트 라인).
  const hint = document.createElement('p');
  hint.className = 't-caption t-faint';
  hint.textContent = sl.hint;
  section.appendChild(hint);

  // FP-V1 좌석맵 9:16 공유 버튼(shareLabel+onShareSeating 주입 시에만 · 미주입=기존과 동일·회귀 0).
  if (sl.shareLabel && typeof sl.onShareSeating === 'function') {
    const shareBtn = document.createElement('button');
    shareBtn.type = 'button';
    shareBtn.className = 'btn btn--ghost btn--block tap';
    shareBtn.textContent = sl.shareLabel;
    shareBtn.addEventListener('click', () => sl.onShareSeating(plan));
    section.appendChild(shareBtn);
  }

  return section;
}

/**
 * V6-1 콤프 3d 모임 보드 무드 헤더(피치 그라데이션 + 해 마스코트 + 방이름/인원 가로).
 * 결과 무드 헤더(app.js result-mood-head)와 같은 클래스·역할(§9 공간색 · 데이터 아님) — 재사용.
 * 뒤로가기 없음(모임 보드=화면 임베드) → 좌측 대칭 여백. 공유는 상단행 우측(onShare(board)).
 * @param {{situation:string, categoryLabel:string, mascotLabel?:string, title:string, subtitle?:string, shareLabel?:string}} h
 * @param {object} board 공유 대상(onShare)
 * @param {(board:object)=>void} [onShare]
 * @returns {HTMLElement}
 */
function boardMoodHead(h, board, onShare) {
  const head = document.createElement('div');
  head.className = 'result-mood-head result-mood-head--horizontal';
  if (h.situation) head.setAttribute('data-situation', h.situation);

  const top = document.createElement('div');
  top.className = 'result-mood-head__top';
  const spacer = document.createElement('span');
  spacer.className = 'result-mood-head__spacer';
  const cat = document.createElement('span');
  cat.className = 'result-mood-head__cat t-caption t-muted';
  cat.textContent = h.categoryLabel || '';
  top.append(spacer, cat);
  if (typeof onShare === 'function' && h.shareLabel) {
    const shareBtn = document.createElement('button');
    shareBtn.type = 'button';
    shareBtn.className = 'result-mood-head__share tap';
    shareBtn.textContent = h.shareLabel;
    shareBtn.addEventListener('click', () => onShare(board));
    top.appendChild(shareBtn);
  } else {
    const s2 = document.createElement('span');
    s2.className = 'result-mood-head__spacer';
    top.appendChild(s2);
  }
  head.appendChild(top);

  const row = document.createElement('div');
  row.className = 'result-mood-head__row';
  const mascotWrap = document.createElement('div');
  mascotWrap.className = 'result-mood-head__mascot';
  mascotWrap.appendChild(
    Mascot({ kind: mascotForSituation(h.situation || 'party'), size: 64, label: h.mascotLabel || '' })
  );
  const titleWrap = document.createElement('div');
  titleWrap.className = 'stack--tight stack';
  const title = document.createElement('div');
  title.className = 't-h1 result-mood-head__title';
  title.textContent = h.title || '';
  titleWrap.appendChild(title);
  if (h.subtitle) {
    const sub = document.createElement('div');
    sub.className = 't-caption t-muted';
    sub.textContent = h.subtitle;
    titleWrap.appendChild(sub);
  }
  row.append(mascotWrap, titleWrap);
  head.appendChild(row);
  return head;
}

/** score → band(콤프 band 도트 색). 엔진 score.js·share.js bandOf 와 동일 경계. */
function bandOf(score) {
  if (score >= 67) return 'good';
  if (score <= 33) return 'caution';
  return 'mid';
}

/**
 * V6-4c 콤프 3d "오늘의 케미 1위" 강조 카드. bestMatch(최고 페어)를 콤프 레이아웃으로 재구축:
 *   하트 eyebrow + "{A} ♥ {B}"(큰 글씨) + 큰 점수 + band 도트. bestMatch 부가정보(line·reasons)는
 *   정보 손실 0 을 위해 하단에 유지(캡션·근거 칩). 페어/점수는 board.ranking[0]·bestMatch.subjectIds 재사용.
 * @param {object} best bestMatch 카드(subjectIds·line·reasons)
 * @param {{aId:string,bId:string,score:number}|undefined} top board.ranking[0](최고 점수 페어)
 * @param {{label:string, nameOf:(id:string)=>string}} tc labels.topChemi(전부 t()/파생 — 하드코딩 0)
 * @param {(key:string)=>string} t i18n(reasons 배지 라벨용)
 * @returns {HTMLElement}
 */
function chemiHero(best, top, tc, t) {
  // 페어 표시 순서 = bestMatch.subjectIds(카드 순서 보존), 없으면 ranking 페어.
  const ids = Array.isArray(best.subjectIds) && best.subjectIds.length >= 2
    ? best.subjectIds
    : top ? [top.aId, top.bId] : [];
  const nameA = ids[0] ? tc.nameOf(ids[0]) : '';
  const nameB = ids[1] ? tc.nameOf(ids[1]) : '';
  const score = top && typeof top.score === 'number' ? top.score : null;

  const card = document.createElement('article');
  card.className = 'card board-chemi-hero';

  const main = document.createElement('div');
  main.className = 'board-chemi-hero__main stack--tight stack';

  const eyebrow = document.createElement('div');
  eyebrow.className = 'board-chemi-hero__eyebrow t-caption t-muted';
  const heart1 = document.createElement('span');
  heart1.className = 'board-chemi-hero__heart';
  heart1.setAttribute('aria-hidden', 'true');
  heart1.textContent = '♥';
  const eLabel = document.createElement('span');
  eLabel.textContent = tc.label;
  eyebrow.append(heart1, eLabel);
  main.appendChild(eyebrow);

  const pair = document.createElement('div');
  pair.className = 'board-chemi-hero__pair t-h2';
  const heart2 = document.createElement('span');
  heart2.className = 'board-chemi-hero__heart';
  heart2.setAttribute('aria-hidden', 'true');
  heart2.textContent = '♥';
  pair.append(document.createTextNode(nameA + ' '), heart2, document.createTextNode(' ' + nameB));
  main.appendChild(pair);

  card.appendChild(main);

  if (score != null) {
    const scoreWrap = document.createElement('div');
    scoreWrap.className = 'board-chemi-hero__score';
    const dot = document.createElement('span');
    dot.className = 'band-dot-swatch band-dot-swatch--' + bandOf(score);
    const num = document.createElement('span');
    num.className = 'board-chemi-hero__num num';
    num.textContent = String(score);
    scoreWrap.append(dot, num);
    card.appendChild(scoreWrap);
  }

  // 정보 손실 0: bestMatch line(행동형 문장)·reasons(근거 배지) 유지(콤프 미표기이나 보존).
  if (best.line) {
    const line = document.createElement('p');
    line.className = 'board-chemi-hero__line t-caption t-muted';
    line.textContent = best.line;
    main.appendChild(line);
  }
  if (Array.isArray(best.reasons) && best.reasons.length > 0) {
    const chips = document.createElement('div');
    chips.className = 'board-card__reasons';
    for (const r of best.reasons) {
      const label = t('badge.' + r.axis + '.' + r.key);
      if (!label) continue;
      const chip = document.createElement('span');
      chip.className = 'today-card__lucky-chip t-label';
      chip.textContent = label;
      chips.appendChild(chip);
    }
    if (chips.childElementCount > 0) main.appendChild(chips);
  }

  return card;
}

/** 카드 하나를 BoardCard 로 렌더(reasons 배지 해소·공유 탭 배선 공통). */
/**
 * ★**빈 자리 카드**(정본 `14c-2` · 2026-08-22 · 지시 0078 조건 1ⓓ).
 *
 * 규칙 때문에 못 낸 카드의 자리에 뜬다 — 「오늘은 이 카드가 없어요」.
 * ★**팩에 템플릿이 없어서 없는 것과는 다르다.** 그건 콘텐츠 부재라 조용히 넘어가는 게 맞고,
 *   이건 **규칙**이라 사용자에게 말해야 한다. 그 구별은 `board.skipped` 가 들고 온다(엔진 가산).
 *
 * ⚠️ 문구는 전량 `t()` 경유(불변 #2) · 공유 버튼 없음(공유할 내용이 없다) · 탭 동작 없음.
 */
function renderEmptySlotCard(kind, labelOf, t, ctx = {}) {
  /* ★★0172 조건 1 — **빈 카드가 「왜」 비었는지 말한다.**
   *   종전 문구는 사유가 **하나뿐**이었다: 「빠진 사람이 많은 날엔 건너뛰어요」.
   *   ⚠️그런데 2인 방의 `moodMaker` 는 **결원이 아니라 인원이 3명부터**라서 없다
   *   ⇒ ★hint 가 거짓이고 title 의 「오늘은」도 거짓이다(내일도 없다).
   *   ⇒ **`memberCount < minMembersFor(kind)` 이면 인원 판, 아니면 결원 판.**
   *   ★카드는 그대로 뜬다 — `0078` 잠금(정본 `14c-2`)이 옳다: 규칙에 의한 부재가
   *     콘텐츠 부재와 같은 모양이면 사용자는 아무 설명도 못 받는다. */
  const el = document.createElement('div');
  el.className = 'board-card board-card--empty';
  // ★**어느 자리가 비었는지** 표시한다 — 빈 자리가 둘 이상 생길 수 있고(지목 카드 · 집계 카드)
  //   그때 「빈 카드 N개」만으로는 **무엇이 빠졌는지 못 읽는다**(잠금도 마찬가지다).
  el.dataset.slot = kind;
  const head = document.createElement('div');
  head.className = 'board-card__head';
  /* ★집계 빈 자리 카드 = **명시 키** 「모임 성향」 · 아이콘 0(0431 §3 ⓘ · 22d 타일 꼴 「라벨 + 제목」). kindLabeler 폴백은 안 쓴다. */
  const isAgg = kind === 'aggregate';
  const label = document.createElement('span');
  label.className = 'board-card__label';
  label.textContent = isAgg ? t('board.aggregate.label') : labelOf(kind);
  if (!isAgg) {
    const emoji = document.createElement('span');
    emoji.className = 'board-card__emoji';
    emoji.textContent = '·';
    emoji.setAttribute('aria-hidden', 'true');
    head.appendChild(emoji);
  }
  head.appendChild(label);
  /* 인원 미달인가 — `MIN_MEMBERS_BY_KIND` 를 **다시 적지 않고** 그 표를 부른다(규칙은 한 곳). */
  const members = Number.isFinite(ctx.memberCount) ? ctx.memberCount : null;
  const underMin = members != null && members > 0 && members < minMembersFor(kind);
  /* ★★0176 조건 4(89) — **사유가 셋이다.**
   *   ① 인원 미달  ② **분포 규칙 미통과**(집계 카드)  ③ 결원(후보가 빠졌다)
   *   ⚠️집계 카드는 `MIN_MEMBERS_BY_KIND` 에 없어 `minMembersFor` 폴백 2 → ①에 안 걸린다.
   *   그런데 그 자리의 진짜 사유는 「**한쪽으로 안 기울었다**」지 「빠진 사람이 많다」가 아니다
   *   (`0173 §C-89` 에서 올렸고 감독이 문안을 줬다 · `0174 §6ⓐ`). */
  const ruleUnmet = !underMin && kind === 'aggregate';
  const line = document.createElement('p');
  line.className = 'board-card__line';
  /* ★0429 행 7(R4-14c-2) — 반입본 22e 는 「{label} 카드는」 이라 **조사 갈래가 없다**(마커 · 해소기 폐기).
   *   받침으로 갈리지 않으니 문장은 `t()` 값 그대로다. */
  line.textContent = underMin
    ? t('board.emptySlot.minTitle', { label: labelOf(kind), n: minMembersFor(kind) })
    : ruleUnmet ? t('board.emptySlot.ruleTitle')
      : t('board.emptySlot.title');
  const hint = document.createElement('p');
  hint.className = 'board-card__hint';
  hint.textContent = underMin
    ? t('board.emptySlot.minHint', { members })
    : ruleUnmet ? t('board.emptySlot.ruleHint')
      : t('board.emptySlot.hint');
  el.appendChild(head);
  el.appendChild(line);
  el.appendChild(hint);
  return el;
}

/**
 * ★**집계 카드**(정본 `14c`·`14g` · 2026-08-24 · 지시 0082 조건 2 · 글자는 0429 행 6 에서 교체).
 *
 * DOM 줄 = **제목 1 + 부연 1**(옛 `detail`·`ratio` 줄 0 · 분모·임계값을 화면에 안 쓴다).
 *   규칙은 **낼지 말지**만 정하고, 못 내면 **빈 자리 카드**가 그 자리를 지킨다.
 * ⚠️ 문구 전량 `t()` 경유(불변 #2).
 */
function copyHelp(key, text) {
  const node = document.createElement('p');
  node.className = 't-body t-muted board-copy-help';
  node.setAttribute('data-copy-help', key);
  node.textContent = text;
  return node;
}

function renderAggregateCard(agg, t) {
  const text = aggregateTexts(agg, t);   // 글자 해소 = web/boardAggregateText.js(낭독 모드와 한 곳 · 범위 밖이면 터진다)
  const el = document.createElement('div');
  el.className = 'board-card board-card--aggregate';
  const head = document.createElement('div');   // 라벨 행(아이콘 0) — 빈 집계 카드와 같은 「모임 성향」(0431 §3 ⓘ)
  head.className = 'board-card__head';
  const label = document.createElement('span');
  label.className = 'board-card__label';
  label.textContent = t('board.aggregate.label');
  head.appendChild(label);
  el.appendChild(head);
  const title = document.createElement('p');
  title.className = 'board-card__line';   // 제목 = 본문층(부연만 캡션층)
  title.textContent = text.title;
  const line = document.createElement('p');
  line.className = 'board-card__hint';
  line.textContent = text.line;
  el.appendChild(title);
  el.appendChild(line);
  el.appendChild(copyHelp('board.aggregate.help', t('board.aggregate.help')));
  return el;
}

function renderBoardCard(card, board, labelOf, t, onShare) {
  const reasons = Array.isArray(card.reasons)
    ? card.reasons.map((r) => t('badge.' + r.axis + '.' + r.key))
    : undefined;
  const node = BoardCard({
    card,
    title: labelOf(card.kind),
    reasons,
    onShareTap: typeof onShare === 'function' ? (c) => onShare(board, c) : undefined,
  });
  return node;
}

/* 시안(design-1213) — 2열 칸은 320 폭에서 한글 7자 남짓이라, 긴 이름이 하나라도 있으면 1열로 편다.
 *   한글 · 한자 = 5, 영문 · 숫자 = 3 으로 어림해 30 이상(한글 6자 · 영문 10자)이면 긴 이름. 정수로 세는 것은 0.6 을
 *   10번 더하면 6 에 못 미치기 때문. 이름 리졸버가 없으면 2열 그대로. */
const LONG_NAME_WEIGHT = 30;
function hasLongName(board, labels) {
  const nameOf = (labels.seating || labels.topChemi || labels.ranking || {}).nameOf;
  const ids = (board && board.seatingPlan) || [];
  if (typeof nameOf !== 'function') return false;
  return ids.some((id) => [...String(nameOf(id) || '')].reduce((sum, ch) => sum + (ch.charCodeAt(0) < 128 ? 3 : 5), 0) >= LONG_NAME_WEIGHT);
}

/**
 * The host's card session (opened cards, card order, star line) kept while the tab is open, so a reload does not start over.
 * The "lumi:" prefix puts it in the existing "delete my data" sweep. Anything unreadable reads as nothing kept.
 */
function tabKeep(memKey, memberCount) {
  if (memKey == null) return null;
  const tabKey = `lumi:board:${memKey}:${memberCount}`;
  const ids = (v) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === 'string'))] : []);
  const read = {
    queue: (v) => v && { opened: ids(v.opened), gate: v.gate, picks: Number.isInteger(v.picks) && v.picks > 0 ? v.picks : 0 },
    entry: (v) => v && { order: ids(v.order), started: v.started === true },
    star: (v) => v && ids(v),
  };
  let kept = {};
  try { kept = JSON.parse(sessionStorage.getItem(tabKey)) || {}; } catch { /* nothing kept */ }
  return {
    get: (part) => read[part](kept[part]) || undefined,
    set(part, value) {
      kept[part] = value;
      try { sessionStorage.setItem(tabKey, JSON.stringify(kept)); } catch { /* memory only, as before */ }
    },
  };
}

/**
 * 보드 섹션 렌더. V6-1 콤프 3d 재배치: (무드 헤더)→오늘의 케미 1위 강조 카드→자리 추천(seating ring)
 * →나머지 역할 카드→(랭킹)→전체 공유. 카드 kind SSOT·공유 라벨·onShareTap 경로 무변경(표시 재배치만).
 * @param {object} board ChemistryBoard(computeBoard 결과)
 * @param {object} labels 라벨 묶음(전부 t() 값 — 하드코딩 0)
 * @param {(key:string)=>string} labels.t i18n t()(kind 라벨용)
 * @param {string} labels.title 보드 제목(t('board.title'))
 * @param {string} labels.shareAll 전체 공유 버튼(t('board.shareAll'))
 * @param {string} labels.empty 카드 0개 폴백(t('board.empty'))
 * @param {{situation:string, categoryLabel:string, mascotLabel?:string, title:string, subtitle?:string, shareLabel?:string}} [labels.head]
 *   V6-1 콤프 3d 무드 헤더(모임 레시피에서만 주입 · 있으면 h2 제목 대신 헤더).
 * @param {{label:string, nameOf:(id:string)=>string}} [labels.topChemi]
 *   V6-4c 콤프 3d "오늘의 케미 1위" 카드 라벨·표시명 리졸버. 있으면 bestMatch 를 콤프 강조 카드로 렌더(모임 한정).
 * @param {{title:string, rankLabel:(n:number)=>string, empty:string, nameOf:(id:string)=>string}} [labels.ranking]
 *   페어 랭킹(F3) 라벨·표시명 리졸버(전부 t()/displayPeople 파생 — 하드코딩 0).
 * @param {{title:string, hint:string, nameOf:(id:string)=>string, caption?:(a:string,b:string)=>string}} [labels.seating]
 *   좌석맵(FP1) 라벨·표시명 리졸버. 있으면 board.seatingPlan 을 좌석 순서로 렌더(모임 한정 → 궁합엔 미노출).
 *   caption 주입 시 강조 이웃 페어 표시명으로 동적 캡션(콤프 "{A}·{B} 두 사람을 이웃에…").
 * @param {(board:object, card?:object)=>void} [onShare] 공유 진입(card 미지정=전체)
 * @returns {HTMLElement}
 */
export function BoardView(board, labels, onShare) {
  const t = labels.t;
  const detailed = flag('v2Category4') === true;
  const oldLabelOf = kindLabeler(t);
  const titles = detailed ? groupLabels(t) : {};
  const labelOf = kind => titles[kind] || oldLabelOf(kind);
  const people = labels.resultPeople || [];
  const nameOf = (labels.topChemi || labels.ranking || labels.seating || {}).nameOf;
  const why = detailed ? resultWhy() : null;

  const wrap = document.createElement('section');
  wrap.className = 'stack board-view';
  wrap.setAttribute('aria-label', labels.title);
  if (detailed) {
    ensureV2Styles(document);
    wrap.className += ' v2-relationship-result v2-group-result';
  }

  // V6-1: 무드 헤더(콤프 3d) 주입 시 그라데이션+마스코트 헤더, 없으면 기존 h2 제목(하위호환).
  if (detailed) {
    const head = document.createElement('h2');
    head.className = 't-h2 v2-group-result__title';
    head.textContent = t('board.title');
    if (labels.onBack) {
      const row = document.createElement('div');
      row.className = 'v2-group-result__head';
      const back = backButton();
      back.setAttribute('data-act', 'back');
      back.addEventListener('click', labels.onBack);
      row.appendChild(back);
      row.appendChild(head);
      wrap.appendChild(row);
    } else wrap.appendChild(head);
  } else if (labels.head) {
    wrap.appendChild(boardMoodHead(labels.head, board, onShare));
  } else {
    const head = document.createElement('h2');
    head.className = 't-h2';
    head.textContent = labels.title;
    wrap.appendChild(head);
  }

  /* ★★★2인 방에서 **뜻이 없는 카드를 숨긴다**(2026-09-02 · 지시 0156 조건 5ⓒ · 감독 판정).
   *   ⚠️★**엔진에서 빼지 않는다** — 카드 선정이 공유 `rand()` 를 소비하므로 엔진에서 지우면
   *   **뒤 카드의 픽이 전부 밀린다**(결정론·freeze 파괴). ⇒ **표시 계층에서** 거른다. */
  const memberCount = memberCountOf(board);
  const cards = ((board && Array.isArray(board.cards)) ? board.cards : [])
    .filter((c) => memberCount >= minMembersFor(c && c.kind));

  if (cards.length === 0) {
    // 팩 404 등으로 카드 0 → graceful 안내(크래시 0).
    const empty = document.createElement('p');
    empty.className = 't-caption t-faint';
    empty.textContent = labels.empty;
    wrap.appendChild(empty);
    return wrap;
  }

  /* ★R4-14a(0429 §4 행 8 · 플래그 `boardQueue`) — `labels.queue` 가 있을 때만 큐가 선다. 호출부가 플래그 꺼짐이면 그 키를 **아예 안 넣으므로**
   *   아래 `put*` 은 전부 예전의 `wrap.appendChild` 그대로다(꺼짐 = DOM 바이트 동일 · 시험 Q2). 큐 상태는 이 함수 안 로컬이다 —
   *   `board` 도 시드도 서버도 안 건드린다(렌즈 선택 · 0415 §2-1). */
  (why || wrap).appendChild(copyHelp('board.cardHelp', t('board.cardHelp')));

  const entryEnabled = detailed && flag('v2EntryScreens') === true;
  const queueOn = !!labels.queue || entryEnabled;
  const qItems = [];   // 덮이는 카드(열리는 순서 = 등록 순서)
  let aggNode = null;  // 열린 집계 카드(낭독 모드 입장 면 · R4-14g)
  const qWrap = [];    // 마무리 막에서야 서는 구역(좌석 · 빈 자리 · 랭킹 · 전체 공유)
  let qSlot = null;
  if (queueOn) {
    qSlot = document.createElement('div');
    wrap.appendChild(qSlot);
  }
  /* `card` = 그 큐 항목이 그린 엔진 카드(집계 카드 등 엔진 카드가 아닌 항목은 null). S-1 마지막 카드가 「공개된 카드」를 모을 때만 읽는다. */
  const putItem = (parent, node, spicy, card = null) => {
    if (queueOn) {
      node.className = `${node.className} board-queue__item`;
      qItems.push({ id: `q${qItems.length}`, spicy, el: node, card });
    }
    parent.appendChild(node);
  };
  const putWrap = (parent, node) => {
    if (queueOn) {
      node.className = `${node.className} board-queue__wrap`;
      qWrap.push(node);
    }
    parent.appendChild(node);
  };

  // V6-4c 콤프 3d 재배치: 오늘의 케미 1위(강조 카드) → 자리 추천 → 역할 2열(분위기메이커·게임 우선).
  const best = cards.find((c) => c.kind === 'bestMatch');
  if (best) {
    const hero = document.createElement('div');
    hero.className = 'board-hero';
    // labels.topChemi 주입 시 콤프 케미 1위 카드(하트+페어+큰 점수+도트), 없으면 기존 BoardCard(하위호환).
    if (detailed && nameOf) {
      hero.appendChild(groupHero(best, board.ranking?.[0], people, nameOf));
    } else if (labels.topChemi) {
      const top = board && Array.isArray(board.ranking) ? board.ranking[0] : undefined;
      hero.appendChild(chemiHero(best, top, labels.topChemi, t));
    } else {
      hero.appendChild(renderBoardCard(best, board, labelOf, t, onShare));
    }
    putItem(wrap, hero, false, best);
  }

  const wrapIntro = document.createElement('section');
  wrapIntro.className = 'stack stack--tight board-wrap-intro';
  const wrapTitle = document.createElement('h2');
  wrapTitle.className = 't-h2';
  wrapTitle.textContent = t('board.wrapTitle');
  wrapIntro.append(wrapTitle, copyHelp('board.wrapHelp', t('board.wrapHelp')));
  if (queueOn && !detailed) putWrap(wrap, wrapIntro);
  if (detailed && labels.ranking) putWrap(wrap, groupRanking(board.ranking || [], labels.ranking));

  // 자리 추천(seating ring · 모임 전속) — bestMatch 직후(콤프 순서). labels.seating 주입 시에만.
  //   V6-4c: 최고 케미 이웃 페어(seatingPlan 인접 최고 점수)를 강조·동적 캡션(콤프 "{A}·{B} 이웃…").
  if (labels.seating) {
    const plan = (board && board.seatingPlan) || [];
    const scores = (board && board.pairScores) || {};
    const seatingLabels = { ...labels.seating };
    if (detailed) seatingLabels.title = t('result.group.seating');
    // 원형(마지막↔첫번째 포함) 인접 페어 중 pairScores 최고 = 강조 이웃 페어(순수·결정론).
    let bi = -1;
    let bs = -Infinity;
    for (let i = 0; i < plan.length; i++) {
      const j = (i + 1) % plan.length;
      if (plan.length < 2) break;
      const key = [plan[i], plan[j]].slice().sort().join('-');
      const s = scores[key];
      if (typeof s === 'number' && s > bs) {
        bs = s;
        bi = i;
      }
    }
    if (bi >= 0) {
      const j = (bi + 1) % plan.length;
      seatingLabels.highlight = { seats: [bi, j] };
      // 동적 캡션(콤프): 강조 페어 표시명. caption 주입 시 hint 대체(미주입 시 기존 hint 유지).
      if (typeof labels.seating.caption === 'function') {
        seatingLabels.hint = labels.seating.caption(
          labels.seating.nameOf(plan[bi]),
          labels.seating.nameOf(plan[j])
        );
      }
    }
    const seatEl = seatingSection(plan, seatingLabels);
    if (detailed && seatEl) {
      seatEl.className += ' v2-today-result__panel v2-group-result__seating';
      const seatingCard = cards.find(card => card.kind === 'seating');
      if (seatingCard?.line) Array.from(seatEl.children).find(child => child.className === 't-caption t-faint').textContent = seatingCard.line;
    }
    if (seatEl) putWrap(wrap, seatEl);
  }

  // 역할 2열(콤프: 분위기 메이커 · 게임 추천 선두). 나머지 카드(술값·MVP·리더 등)는 하위 유지(정보 손실 0).
  const ROLE_PRIORITY = detailed
    ? ['missionPair', 'leader', 'moodMaker', 'game', 'breaker', 'mvp', 'missionRole', 'whoPays']
    : ['moodMaker', 'game'];
  const rest = cards
    .filter((c) => c !== best && !(detailed && labels.seating && c.kind === 'seating'))
    .slice()
    .sort((a, b) => {
      const ra = ROLE_PRIORITY.indexOf(a.kind);
      const rb = ROLE_PRIORITY.indexOf(b.kind);
      return (ra < 0 ? 99 : ra) - (rb < 0 ? 99 : rb); // 안정정렬 → 우선 kind 선두, 나머지 원순서 보존
    });
  /* ★규칙 때문에 못 낸 카드는 **빈 자리 카드**로 자리를 지킨다(정본 `14c-2`).
   *   ⚠️ `board.skipped` 에 있는 것만이다 — 팩 부재로 skip 된 kind 는 여기 안 들어온다(엔진이 가른다). */
  const emptySlots = Array.isArray(board && board.skipped) ? board.skipped : [];
  /* ★집계 카드(정본 `14c`) — 규칙을 통과하면 문안을 값에서 만들고,
   *   **못 통과하면 빈 자리 카드**(`14c-2`)가 그 자리를 지킨다(조건 2ⓒ · 같은 사건의 두 얼굴). */
  const agg = board && board.aggregate;
  if (rest.length > 0 || emptySlots.length > 0 || agg) {
    const grid = document.createElement('div');
    grid.className = hasLongName(board, labels) ? 'board-roles board-roles--single' : 'board-roles';
    if (agg) {
      if (agg.shown) {
        aggNode = renderAggregateCard(agg, t);
        if (detailed) why.appendChild(aggNode);
        else putItem(grid, aggNode, false);
      }
      else {
        /* ⚠️집계 카드는 **인원 규칙이 없다**(`MIN_MEMBERS_BY_KIND` 에 `aggregate` 가 없다 →
         *   `minMembersFor` 폴백 2) — 그래서 memberCount 를 넘겨도 결원 판이 그대로 나온다.
         *   ★그 자리는 「규칙을 통과 못 했다」지 「인원이 모자라다」가 아니다. */
        if (detailed) why.appendChild(renderEmptySlotCard('aggregate', labelOf, t, { memberCount, locale: labels.locale }));
        else putWrap(grid, renderEmptySlotCard('aggregate', labelOf, t, { memberCount, locale: labels.locale }));
      }
    }
    for (const card of rest) {
      const rendered = renderBoardCard(card, board, labelOf, t, onShare);
      if (detailed && nameOf) {
        const chips = groupPeopleChips(card, people, nameOf);
        rendered.insertBefore(chips, rendered.children[1] || null);
      }
      putItem(grid, rendered, card.kind === QUEUE_SPICY_KIND, card);
    }
    for (const s of emptySlots) {
      putWrap(grid, renderEmptySlotCard(s.kind, labelOf, t, { memberCount, locale: labels.locale }));
    }
    wrap.appendChild(grid);
  }

  if (!queueOn && !detailed) wrap.appendChild(wrapIntro);

  /* R6b 이벤트 시작 */
  /* ★R6b(0430 §4-3 행 6 · 플래그 `boardEvent`) — `labels.event` 가 있을 때만 Event 14d(나무 판 구성) + 14j(3종)가 선다.
   *   호출부가 꺼짐이면 그 키를 **아예 안 넣으므로** 이 블록은 안 돈다(꺼짐 = DOM 바이트 동일 · 시험 E3). 판 전체 서술만 — 이름 0.
   *   큐가 서 있으면 putWrap 이라 마무리 막에서야 보인다. 「계속하기」는 14d 만 닫는다(마무리 막 뒤엔 큐 동기화가 다시 안 돈다). */
  if (labels.event) {
    /* ★FX-D(0431 §3 ⓖ) 14j 는 14d 가 선 판에서만 · 「계속하기」 뒤 한 장. 큐의 마무리 동기화가 14j 를 먼저 열지 않도록 putWrap 이 아니라 직접 붙인다(처음엔 hidden). */
    const eventRound = createEventRound(t, board);
    const eventCard = createEventCard(t, board && board.aggregate, {
      onSave: labels.event.onSave,
      keepState: labels.event.keepState,
      onContinue: (node) => {
        node.hidden = true;
        if (eventRound) {
          eventRound.hidden = false;
          if (flag('v2Art')) v2ArtRun(eventRound,eventRound,'fade',()=>{},{duration:160});
        }
      },
    });
    if (eventCard) {
      putWrap(wrap, eventCard);
      if (eventRound) wrap.appendChild(eventRound);
    }
  }
  /* R6b 이벤트 끝 */

  // 페어 랭킹 리더보드(F3) — labels.ranking 주입 시에만(모임 레시피). 보드 열기 시점 스냅샷.
  if (labels.ranking && !detailed) {
    putWrap(wrap, rankingSection((board && board.ranking) || [], labels.ranking));
  }

  if (detailed) {
    if (best?.reasons?.length) {
      // Existing localized evidence chips, kept inside the disclosure.
      const evidence = renderBoardCard(best, board, labelOf, t);
      why.appendChild(evidence);
    }
    putWrap(wrap, why);
  }

  // 전체 공유(단일 primary CTA).
  if (typeof onShare === 'function') {
    const share = document.createElement('button');
    share.type = 'button';
    share.className = 'btn btn--primary btn--block tap';
    share.textContent = labels.shareAll;
    share.addEventListener('click', () => onShare(board));
    putWrap(wrap, share);
  }

  if (queueOn) {
    /* 큐 상태 → 보임 반영. 상태는 여기 로컬이다(board · 시드 · 서버 무접촉). */
    /* ★D-B1(0430 · FX-B) — 같은 방 · 같은 시드로 다시 서면(공유 갔다 옴) 기기 메모리에서 진행을 복원한다. 새로고침 = 처음부터(알려진 한계 · 저장 0). */
    const memKey = queueMemoryKey(board);
    const tab = labels.keepInTab ? tabKeep(memKey, people.length) : null;
    const entryOrder = entryEnabled ? createGroupEntryOrder(t, qItems, qWrap, memKey, tab) : null;
    const state = entryOrder ? entryOrder.state : createQueueState(qItems, recallQueue(memKey) ?? tab?.get('queue'));
    let panel = null;
    /* ★R4-14b(행 9) — 새로 보이게 된 카드 하나에만 플립 3박자. 첫 동기화(아무것도 안 열림)엔 0 · 앞 카드의 플립은 끝낸다.
     *   순수 표시 — `board` · 시드 · 서버 무접촉. `labels.motion` 은 시험이 스케줄러를 주입하는 자리다. */
    const flipSeen = new Set(state.openedIds());   // 복원된 열린 카드는 이미 본 것 — 플립을 다시 안 건다
    const restoredAny = flipSeen.size > 0;
    let stopFlip = null;
    /* ★R4-14c(행 10) — Echo 캡션. 시드 = 엔진이 이미 낸 `board.seed`(새 축 0). 시드 · 방 id 가 없는 보드엔 안 선다(추측으로 안 채운다). */
    const echo = (Number.isInteger(board && board.seed) && board.roomId != null)
      ? createEcho(t, board, labels.motion || {}) : null;
    /* ★R6d(행 8 · 플래그 `boardSeal`) — `labels.seal` 이 있을 때만 봉인 카드(안 연 카드 하나 · 「오늘은 여기까지」). 꺼짐 = 키가 아예 없어 이 줄이 안 돈다(바이트 동일). 판 전체 대상 · 이름 0. */
    /* ★FX-SEAL(판정 0437 §4-2) — 봉인한 순간 다시 동기화해 큐 판 · 마무리 구역을 「다 연」 상태로 그린다(호출부 onSeal 은 그대로 먼저 · 새 글자 0). */
    const seal = labels.seal
      ? createSealCard(t, { ...labels.seal, onSeal: (n) => { if (typeof labels.seal.onSeal === 'function') labels.seal.onSeal(n); sync(); } })
      : null;
    const sealedNow = () => !!(seal && seal.isSealed());
    // Star joining sits at the very bottom of the board (approved P5 page, part 1); one phone, two people or more.
    // Off with the card backs below until long names wrap as drawn.
    const groupParts = flag('v2GroupParts') === true;
    const star = groupParts && people.length > 1 ? createStarJoin(t, people, memKey, tab) : null;
    if (star) wrap.appendChild(star);
    const pickNames = flag('v2GroupParts') === true ? people.map((p) => p.nickname) : [];
    const opened = pickNames.length ? document.createElement('div') : null;
    if (opened) opened.className = 'stack board-opened';
    const sync = () => {
      // Face-down picking lists opened cards newest first under the queue (approved P5 page, part 2).
      for (const id of opened ? state.snapshot().opened : []) {
        const it = qItems.find((x) => x.id === id);
        if (!it || it.el.parentNode === opened || !state.isShown(id)) continue;
        opened.insertBefore(it.el, opened.children[0] || null);
      }
      for (const it of qItems) {
        const shown = state.isShown(it.id);
        it.el.hidden = !shown;
        if (shown && !flipSeen.has(it.id)) {
          flipSeen.add(it.id);
          if (stopFlip) stopFlip();
          stopFlip = playFlip(it.el, labels.motion || {});
          if (echo) echo.onReveal();
        }
      }
      for (const n of qWrap) n.hidden = entryOrder?.pending() || (state.act() !== 3 && !sealedNow());
      if (star) star.hidden = !!entryOrder?.pending() || state.act() !== 3;   // every card opened; sealing is not enough
      if (panel) panel.update();
      /* ★S-1(0434 SEAL-TOP) 마지막 카드의 주인 — **공개된 카드만** 모아 엔진 순수 함수로 다시 센다(안 연 카드 = 봉인될 카드는 안 센다 · 집계 카드는 엔진 카드가 아니라 `card` 가 null).
       *   게이트로 가려진 카드(villain 「넘길게요」)도 isShown 이 거짓이라 안 센다. 계산은 엔진 · 이 줄은 모으기만 한다(타이브레이크 0 · rng 0). */
      if (seal) seal.update(state, { last: lastCardOwner(qItems.filter((it) => it.card && state.isShown(it.id)).map((it) => it.card)) });
      rememberQueue(memKey, state);
      tab?.set('queue', state.snapshot());
      // The host and guest screens add their end-of-session parts after the board; CSS hides those while open.
      if (entryOrder) wrap.setAttribute('data-session', !entryOrder.pending() && (state.act() === 3 || sealedNow()) ? 'done' : 'open');
    };
    /* ★DS-1(2/4 · 0432 ⑤) 개봉 둘 상태 — `labels.seal.released`(호출부가 플래그 `boardSeal` 아래서 다른 방의 개봉된 봉인에서 읽어 넘긴다)가 있을 때만 · 위에 선다(컴프 22h `unopened`). 카드 = 그 방 기록의 집계 근거로 그린 기존 집계 카드(글자 새로 0) · 못 그리면(범위 밖) 틀도 안 세운다. */
    const rel = labels.seal && labels.seal.released ? labels.seal.released : null;
    if (rel && rel.agg) {
      let relCard = null;
      try { relCard = renderAggregateCard({ shown: true, traitKey: rel.agg.traitKey, n: rel.agg.n, total: rel.agg.total, majority: rel.agg.majority }, t); } catch { relCard = null; }
      if (relCard) qSlot.appendChild(createReleasedSeal(t, { card: relCard, onOpen: rel.onOpen }).el);
    }
    panel = createQueuePanel(t, state, { memberCount, onChange: sync, ...(seal ? { isClosed: sealedNow } : {}), ...(groupParts ? { names: people.map((p) => p.nickname) } : {}) });
    qSlot.appendChild(panel.el);
    if (echo) qSlot.appendChild(echo.el);
    if (seal) qSlot.appendChild(seal.el);
    if (entryOrder) entryOrder.mount(qSlot, [panel.el, echo?.el, seal?.el], sync, sealedNow);
    if (opened) qSlot.appendChild(opened);
    sync();
    /* ★D-B2(0430 · FX-B) — 돌아온 판: 이탈 때 Echo 타이머를 끊었고 「판마다 1」은 안 소진됐으니, 복원된 마지막 공개를 기준으로 다시 건다(이미 떴던 판이면 onReveal 이 막는다). */
    if (echo && restoredAny) echo.onReveal();
    /* 라우트 이탈 정리 훅 — 호출부(app.js)가 정리 체인에 건다. 타이머를 끊을 뿐 상태는 건드리지 않는다. */
    wrap.disposeQueue = () => { if (echo) echo.dispose(); };
    /* ★R4-14g(행 11) → DS-1(0432 §4 ①) — 낭독 모드. 입구 = **열린 집계 카드 안 실제 버튼**(반입본 22c · 카드 탭 입구는 지어낸 것이라 지웠다). 낭독 페이지는 판 전체 서술(집계)뿐 · 이름 0. */
    const pages = recitalPages(board, t);
    if (aggNode && pages.length > 0) {
      const recital = createRecital(t, pages);
      wrap.appendChild(recital.el);
      /* 카드 본문은 이름을 덮지 않는다(D-B3(a)) — 이름은 버튼의 `aria-label`(「모임 성향, 큰 글씨로 함께 읽기」). 활성화(Enter · Space)는 실제 버튼이 기본으로 처리한다. */
      const entry = createRecitalEntry(t);
      aggNode.classList.add('board-card--aggregate-enter');   // 입구가 서면 카드가 한 줄 전폭 · 가운데 정렬(반입본 22c `.aggregate`)
      aggNode.appendChild(entry);
      entry.addEventListener('click', () => recital.open(entry));
    }
  }

  return wrap;
}
