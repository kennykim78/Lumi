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
import { peopleFromRaw } from '../engine/person.js';

/** 카드 kind → i18n 키(정적 매핑 — 템플릿 리터럴 키 회피, contract 정적 검증 가능). */
const KIND_KEY = {
  bestMatch: 'card.bestMatch',
  villain: 'card.villain',
  whoPays: 'card.whoPays',
  seating: 'card.seating',
  mvp: 'card.mvp',
  leader: 'card.leader',
  game: 'card.game',
};

/**
 * 방 멤버로 결정론 보드를 계산(memo 캐시). 호스트·게스트 동일 결과.
 * @param {object} room Room(members: RawMember[] 또는 Person[])
 * @param {object} pack 엔진 소비 팩({ chemistry, relationship })
 * @param {{closeFriends?: boolean}} opts closeFriends=true 일 때만 villain
 * @returns {import('../engine/types.d.ts').ChemistryBoard}
 */
export function computeBoard(room, pack, opts = {}) {
  const closeFriends = opts.closeFriends === true;
  // 멤버 id 정렬로 캐시 키 안정(append 순서 무관). closeFriends 는 카드 구성이 달라지므로 키에 포함.
  const sortedIds = peopleFromRaw(room.members || [])
    .map((m) => m.id)
    .sort()
    .join(',');
  const key = `board:${room.id}:${sortedIds}:${closeFriends ? 'cf' : 'std'}`;
  return memo(key, () => generateBoard(room, pack, { closeFriends }));
}

/**
 * 카드 title(kind 라벨) 리졸버 생성. 호출부의 t() 를 감싸 BoardCard 에 넘긴다.
 * @param {(key:string)=>string} t i18n t()
 * @returns {(kind:string)=>string}
 */
function kindLabeler(t) {
  return (kind) => t(KIND_KEY[kind] || 'card.bestMatch');
}

/**
 * 보드 섹션(가로 스와이프 카드 + 전체 공유 버튼) 렌더.
 * @param {object} board ChemistryBoard(computeBoard 결과)
 * @param {object} labels 라벨 묶음(전부 t() 값 — 하드코딩 0)
 * @param {(key:string)=>string} labels.t i18n t()(kind 라벨용)
 * @param {string} labels.title 보드 제목(t('board.title'))
 * @param {string} labels.shareAll 전체 공유 버튼(t('board.shareAll'))
 * @param {string} labels.empty 카드 0개 폴백(t('board.empty'))
 * @param {(board:object, card?:object)=>void} [onShare] 공유 진입(card 미지정=전체)
 * @returns {HTMLElement}
 */
export function BoardView(board, labels, onShare) {
  const t = labels.t;
  const labelOf = kindLabeler(t);

  const wrap = document.createElement('section');
  wrap.className = 'stack board-view';
  wrap.setAttribute('aria-label', labels.title);

  const head = document.createElement('h2');
  head.className = 't-h2';
  head.textContent = labels.title;
  wrap.appendChild(head);

  const cards = (board && Array.isArray(board.cards)) ? board.cards : [];

  if (cards.length === 0) {
    // 팩 404 등으로 카드 0 → graceful 안내(크래시 0).
    const empty = document.createElement('p');
    empty.className = 't-caption t-faint';
    empty.textContent = labels.empty;
    wrap.appendChild(empty);
    return wrap;
  }

  // 가로 스와이프 행(design.md §4.3 · .row-scroll).
  const row = document.createElement('div');
  row.className = 'row-scroll';
  for (const card of cards) {
    row.appendChild(
      BoardCard({
        card,
        title: labelOf(card.kind),
        onShareTap: typeof onShare === 'function' ? (c) => onShare(board, c) : undefined,
      })
    );
  }
  wrap.appendChild(row);

  // 전체 공유(단일 primary CTA).
  if (typeof onShare === 'function') {
    const share = document.createElement('button');
    share.type = 'button';
    share.className = 'btn btn--primary btn--block tap';
    share.textContent = labels.shareAll;
    share.addEventListener('click', () => onShare(board));
    wrap.appendChild(share);
  }

  return wrap;
}
