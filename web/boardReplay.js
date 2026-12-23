/**
 * LUMI — 옛 파티 보드 「Replay 홈 카드 14e + 히스토리 목록 14i」 (web glue · 빌드리스 ESM)
 * 정본 = live 컴프 `14e` · `14i` + 반입본 `22d` · `22i`(0430 §4-3 행 7 · R6c · 플래그 `boardReplay`) · 진입 = `0421` §3 항 5 「ⓑ 사람 탭 머리 「지난 모임 ›」」.
 *
 * 규칙(반입본 그대로):
 *   · 저장 제안은 별도 배너가 아니라 **본문 자연문** · 거절 버튼도 동급 크기(같은 폭) · 하이라이트는 최대 2장.
 *   · 근거는 **판 구성(오행) · 인원 · 열린 시각**뿐 — 카드별 체류 시간 같은 행동 계측 0. 이름은 카드 · 목록 어디에도 안 쓴다.
 *   · 「이 멤버 저장」 = 저장 필드 **{id, nickname, birth(빈값)}** 뿐(이름 외 0 · 서버 요청 0 · 제3자 데이터 최소화).
 *   · 영구 보존 = 로컬 `lumi:history`(web/history.js) — 이 모듈은 그 기록을 **읽기만** 한다(쓰기는 호출부가 history.js 로).
 * 22d 에는 모션 규정이 없다 — 14b 박자(web/boardFlip.js)를 이 면에 걸지 않는다(새 값 0).
 * 이 모듈은 엔진 · 시드 · 서버에 닿지 않는다.
 *
 * @module web/boardReplay
 */
import { shiftDate } from './dateUtil.js';
import { aggregateTexts } from './boardAggregateText.js';
import { eventStands, eventTitleKey } from './boardEvent.js';
import { listPeople, savePerson } from './savedPeople.js';

const mk = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
};

/** 「어젯밤」으로 부를 수 있는 시(18~23). 그 밖은 시각 문구를 지어내지 않는다(인원만). */
const NIGHT_FROM = 18;

/**
 * 다음날 Replay 후보 — 어제 날짜 · 열린 시각이 있는 기록 · 거절 안 한 것 중 최신(목록은 최신순).
 * @param {object[]|undefined} list listHistory() 결과
 * @param {string} today 'YYYY-MM-DD'
 * @returns {object|null}
 */
export function replayCandidate(list, today) {
  const y = shiftDate(today, -1);
  const arr = Array.isArray(list) ? list : [];
  return arr.find((h) => h && h.date === y && Number.isFinite(h.openedAt) && h.replayDismissed !== true) || null;
}

/** 집계 근거 → 유효 여부(집계 카드 모듈이 받는 범위 2~10 · 알려진 원소). */
function validAgg(agg) {
  return !!agg && typeof agg.traitKey === 'string' && Number.isInteger(agg.n) && agg.n >= 2 && agg.n <= 10;
}

/**
 * 14e 카드(홈).
 * @param {(key: string, vars?: object) => string} t
 * @param {{memberNicknames?: string[], openedAt?: number, agg?: {traitKey: string, n: number, total?: number, majority?: boolean}}} snap
 * @param {{onSave?: () => void, onLater?: () => void}} [ctx]
 * @returns {HTMLElement}
 */
export function createReplayCard(t, snap, ctx = {}) {
  const n = Array.isArray(snap.memberNicknames) ? snap.memberNicknames.length : 0;
  const hour = new Date(snap.openedAt).getHours();
  const metaText = hour >= NIGHT_FROM && hour <= 23
    ? t('board.replay.meta', { n, hour: hour % 12 || 12 })
    : t('board.replay.metaCount', { n });

  const el = mk('section', 'board-replay');
  const head = mk('div', 'board-replay__head');
  head.append(mk('div', 'board-replay__title', t('board.replay.title')), mk('div', 'board-replay__meta', metaText));
  el.append(head);

  if (validAgg(snap.agg)) {
    let aggTitle = null;
    try { aggTitle = aggregateTexts(snap.agg, t).title; } catch { aggTitle = null; }
    const tiles = mk('div', 'board-replay__tiles');
    const tile = (label, text) => {
      const box = mk('div', 'board-replay__tile');
      box.append(mk('span', 'board-replay__tile-label', label), mk('span', 'board-replay__tile-text', text));
      return box;
    };
    if (aggTitle) tiles.append(tile(t('board.recital.label'), aggTitle));
    // 구성 줄 = 「{total}명 중 {n}명이에요」 — 14d 와 같은 판정(`eventStands`: majority 참 · 저장된 total · 엔진이 인정한 {n,total}). 옛 기록(total · majority 없음)은 타일 0 · 인원 수(닉네임)에서 total 을 추측하지 않는다(FX-G).
    if (eventStands({ shown: true, ...snap.agg })) tiles.append(tile(t('board.event.badge'), t('board.event.composition', { total: snap.agg.total, n: snap.agg.n })));
    if (tiles.children.length > 0) el.append(tiles);
  }

  el.append(mk('div', 'board-replay__ask', t('board.replay.ask')));
  const actions = mk('div', 'board-replay__actions');
  const later = mk('button', 'board-replay__later tap', t('board.replay.later'));
  later.type = 'button';
  later.addEventListener('click', () => { if (typeof ctx.onLater === 'function') ctx.onLater(el); });
  const save = mk('button', 'board-replay__save tap', t('board.replay.save'));
  save.type = 'button';
  save.addEventListener('click', () => {
    if (save.disabled) return;
    save.disabled = true;   // 한 번만 — 눌린 뒤 비활성(새 글자 0)
    if (typeof ctx.onSave === 'function') ctx.onSave(el);
  });
  actions.append(later, save);
  el.append(actions);
  return el;
}

/**
 * 「이 멤버 저장」 — 이름만 로컬에 저장(서버 요청 0). 건너뜀: 익명 표시명 · 나 · 이미 저장한 이름 · 빈 이름 · 중복.
 * 저장 필드 = savePerson 이 만드는 {id, nickname, birth:''} 뿐(relation · 태그 · 생시 0).
 * @param {{memberNicknames?: string[]}} snap
 * @param {{anonLabel?: string, selfName?: string|null}} [opts]
 * @returns {{saved: string[]}}
 */
export function saveReplayMembers(snap, opts = {}) {
  const anon = opts.anonLabel || '';
  const self = opts.selfName && opts.selfName !== 'skip' ? String(opts.selfName) : '';
  // 수정 전 이름도 이미 저장한 사람으로 본다(이름을 고친 사람이 옛 이름으로 또 생기지 않게).
  const have = new Set(listPeople().flatMap((p) => (p ? [p.nickname, ...(p.pastNames || [])] : [])).filter(Boolean));
  const saved = [];
  for (const raw of Array.isArray(snap && snap.memberNicknames) ? snap.memberNicknames : []) {
    const name = typeof raw === 'string' ? raw.trim() : '';
    if (!name || have.has(name) || name === self) continue;
    if (anon && (name === anon || name.startsWith(`${anon} `))) continue;
    savePerson({ nickname: name }, { local: true });
    have.add(name);
    saved.push(name);
  }
  return { saved };
}

/**
 * 14i 목록(+ 빈 상태). 행 전체가 링크(우측 › 는 CSS 어포던스) · 저장 CTA 0 · 이름 0.
 * @param {(key: string, vars?: object) => string} t
 * @param {object[]} list listHistory() 결과(최신순)
 * @param {{dateLabel: (iso: string) => string}} ctx
 * @returns {HTMLElement}
 */
export function createReplayList(t, list, ctx) {
  const arr = Array.isArray(list) ? list.filter((h) => h && h.roomId) : [];
  const root = mk('section', 'board-replay-list');
  if (arr.length === 0) {
    const empty = mk('div', 'board-replay-empty');
    empty.append(
      mk('span', 'board-replay-empty__glyph'),
      mk('div', 'board-replay-empty__title', t('board.replay.emptyTitle')),
      mk('div', 'board-replay-empty__hint', t('board.replay.emptyHint')),
    );
    const start = mk('a', 'btn btn--primary tap', t('board.replay.emptyStart'));
    start.setAttribute('href', '#/party');
    empty.append(start);
    root.append(empty);
    return root;
  }
  root.append(mk('div', 'board-replay-list__head', t('board.replay.listHead')));
  for (const h of arr) {
    const n = Array.isArray(h.memberNicknames) ? h.memberNicknames.length : 0;
    let title = null;
    // 행 제목(22i 각주 · 0432 RB-9 · FX-G) = 그 판에 14d 가 섰으면 22f Event 제목 · 아니면 집계 제목(제목 갈래는 저장된 `majority` — 모르면 B) · 둘 다 없으면 「{n}명 모임」.
    // 14d 성립은 저장된 기록만으로 다시 계산한다 — `eventStands` 한 곳(majority 참 · total · 엔진 판정 · 카드와 같은 함수). agg 는 집계가 뜬 판에만 저장된다(history.js).
    if (validAgg(h.agg)) {
      if (eventStands({ shown: true, ...h.agg })) title = t(eventTitleKey(h.agg.traitKey));
      else { try { title = aggregateTexts(h.agg, t).title; } catch { title = null; } }
    }
    if (!title) title = t('history.memberCountTitle', { count: n });
    const row = mk('a', 'board-replay-row tap');
    row.setAttribute('href', `#/history/${encodeURIComponent(h.roomId)}`);
    const body = mk('div', 'board-replay-row__body');
    body.append(
      mk('div', 'board-replay-row__title', title),
      mk('div', 'board-replay-row__meta', t('board.replay.rowMeta', { date: ctx.dateLabel(h.date), n })),
    );
    const thumb = mk('span', 'board-replay-row__thumb');
    thumb.setAttribute('aria-hidden', 'true');
    row.append(thumb, body);
    root.append(row);
  }
  return root;
}

/** 사람 탭 머리 「지난 모임 ›」 링크(탭 추가 0 · 늘 닿음). */
export function createHistoryEntry(t) {
  const a = mk('a', 'board-replay-entry tap', t('board.replay.entry'));
  a.setAttribute('href', '#/history');
  return a;
}

/**
 * 홈 배치 — 케미 보드(모임 궁합) 바로 아래(본문 묶음의 둘째 자식 · 19f 다시 열기 행보다 위). 큰 칸 위에는 인사만.
 * @param {{firstElementChild?: {children: ArrayLike<any>}|null}} container 홈 컨테이너(mountHome 뒤)
 * @param {{nodeType?: number, style?: object}|null} node
 * @returns {boolean} 끼웠는가
 */
export function placeReplayRow(container, node) {
  if (!node || typeof node.nodeType !== 'number') return false;
  const body = container && container.firstElementChild && container.firstElementChild.children[1];
  if (!body) return false;
  if (node.style) node.style.margin = '0';
  body.insertBefore(node, body.children[1] || null);
  return true;
}

/**
 * 사람 탭 머리 배치 — 「+」 왼쪽에 같은 줄 묶음으로(컴프 22i ⓑ `.hr2`).
 * @param {{parentNode?: any}|null} addEl 머리의 「+」 요소
 * @param {object} linkEl
 * @param {() => any} [makeWrap]
 * @returns {boolean}
 */
export function placeHistoryEntry(addEl, linkEl, makeWrap = () => document.createElement('span')) {
  const parent = addEl && addEl.parentNode;
  if (!parent || !linkEl) return false;
  const wrap = makeWrap();
  wrap.className = 'board-replay-entry-wrap';
  parent.insertBefore(wrap, addEl);
  wrap.append(linkEl, addEl);
  return true;
}
