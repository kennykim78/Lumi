/**
 * LUMI — 옛 파티 보드 「Event 카드 14d + Event 3종 14j」 (web glue · 빌드리스 ESM)
 * 정본 = live 컴프 `14d` · `14j` + 반입본 `22f` · `22g`(0430 §4-3 행 6 · R6b · 플래그 `boardEvent`).
 *
 * 규칙(반입본 그대로): **판 전체 서술만** — 이름 칩 줄 없음 · 1/N 지목 없음(빠진 한 사람의 이름이 드러나던 칩 줄을 삭제) ·
 *   빈도 · 확률 · 모집단 표현 없음 · 3종은 **시각 구분 없음**(텍스트만 다르다 · 색 · 아이콘 · 희귀 배지 0) · 매운맛 게이트 밖(일반 · 0415 N5).
 * 14d 는 **원소 다섯 전부**에서 선다(EV5 · 반입본 RC37-Z 22f · 제목 다섯 + 구성 줄 「{total}명 중 {n}명이에요」 · 캡션 줄 없음 · 보드 면에 오행 이름 0 — 0434 §6-3).
 * ★FX-D(0431 §3 ⓖ) 14j 는 **14d 가 선 판에서만 · 「계속하기」 뒤** 한 장 — 3종 중 판 seed(`board.seed` 읽기만)로 하나(`seed % 3`). 14d 가 안 선 판엔 14j 도 없다(0411 §4 행 5 「한 몸」).
 * ★FX-D(0431 §3 ⓔ) 「이 결과 저장」 = 「이 판을 남겨 두기」: 이 모듈은 호출부가 준 `onSave`(→ 'kept' | 'full')를 한 번 부르고 결과 글자(「남겨 뒀어요」 · 「더 남겨 둘 수 없어요」)로 바꿀 뿐이다.
 * ★FX-G(0435 §3) 14d 는 **`majority === true` 일 때만** 선다(제목이 「많은 날」 이라 집계 제목 A 와 같은 문장이 닿는 자리 — 2·2·2·2·2 에는 안 선다) ·
 *   그리고 엔진 `aggregateVerdict` 를 **다시 불러** 여집합(reverse_pointing)을 거른다(웹에 문턱 수 사본 0). 값을 모르면(`majority` · `total` 없음) 14d 0 — 판정은 `eventStands` 한 곳.
 * 이 모듈은 보드 · 서버 · 저장에 닿지 않는다(seed 는 읽기만 · 엔진은 순수 함수 `aggregateVerdict` 를 부르기만 한다).
 *
 * @module web/boardEvent
 */

import { aggregateVerdict } from '../engine/aggregate.js';
import { toast } from './ui/feedback/toast.js';

const mk = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
};

/** 원소 다섯 각각의 제목 키(RC37-Z 22f · 리터럴 — 키 사용 감사가 읽는 꼴). 키 이름 = 엔진 `topElementTally` 원소 키 그대로. */
const EVENT_TITLE_KEY = Object.freeze({
  wood: 'board.event.title.wood',
  fire: 'board.event.title.fire',
  earth: 'board.event.title.earth',
  metal: 'board.event.title.metal',
  water: 'board.event.title.water',
});

/** 14d 가 서는 원소 = 다섯 전부(알려진 원소만 · 모르는 원소는 카드 0). */
export const isEventTrait = (traitKey) => typeof traitKey === 'string' && Object.hasOwn(EVENT_TITLE_KEY, traitKey);

/** 14d 제목 키(모르는 원소면 터진다 · 폴백 0). */
export function eventTitleKey(traitKey) {
  if (!isEventTrait(traitKey)) throw new Error(`board event: unknown element "${traitKey}"`);
  return EVENT_TITLE_KEY[traitKey];
}

/**
 * 14d 가 서는가 — 집계 카드가 서 있고(`shown`) · 알려진 원소 · `majority === true`(참/거짓이 아니면 거짓 · 모르면 안 선다) · `total` 이 정수이고 엔진이 양쪽 ≥ 2 로 인정한 판.
 * 라이브 보드 객체 · 저장 기록(`snap.agg`) 둘 다 이 한 함수로 가른다(둘이 다른 말을 하지 않게).
 * @param {{shown?: boolean, traitKey?: string, n?: number, total?: number, majority?: boolean}|null|undefined} agg
 */
export function eventStands(agg) {
  if (!agg || agg.shown !== true || agg.majority !== true || !isEventTrait(agg.traitKey)) return false;
  if (!Number.isInteger(agg.n) || agg.n < 2 || !Number.isInteger(agg.total) || agg.total < agg.n) return false;
  return aggregateVerdict(agg.n, agg.total).ok;
}

/** 3종 키 쌍(리터럴 — 키 사용 감사가 읽는 꼴). */
const ROUND_KEYS = Object.freeze([
  ['board.event.rounds.1.title', 'board.event.rounds.1.caption'],
  ['board.event.rounds.2.title', 'board.event.rounds.2.caption'],
  ['board.event.rounds.3.title', 'board.event.rounds.3.caption'],
]);

/**
 * 14d 카드 — `eventStands`(집계가 뜬 판 · `majority === true` · 엔진이 인정한 `{n, total}`)일 때만. 아니면 null.
 * @param {(key: string, vars?: object) => string} t
 * @param {{shown?: boolean, traitKey?: string, n?: number, total?: number, majority?: boolean}} agg
 * @param {{onSave?: () => ('kept'|'full'|void), keepState?: 'kept'|'full'|'open', onContinue?: (el: HTMLElement) => void}} [ctx]
 * @returns {HTMLElement|null}
 */
export function createEventCard(t, agg, ctx = {}) {
  if (!eventStands(agg)) return null;
  const el = mk('section', 'board-event');
  const head = mk('div', 'board-event__head');
  head.append(mk('span', 'board-event__badge', t('board.event.badge')), mk('span', 'board-event__count', t('board.event.composition', { total: agg.total, n: agg.n })));
  el.append(
    head,
    mk('div', 'board-event__title', t(eventTitleKey(agg.traitKey))),
  );
  const saveHelp = mk('p', 't-body board-event__help board-event__save-help', t('board.event.help'));
  el.append(mk('p', 't-body board-event__continue-help', t('board.event.continueHelp')), saveHelp);
  const actions = mk('div', 'board-event__actions');
  const save = mk('button', 'board-event__save tap', t('board.event.save'));
  save.type = 'button';
  /** 완료 상태 — 글자를 바꾸고 비활성(한 번만). 가득 = 다른 글자. */
  const settle = (state) => {
    saveHelp.hidden = true;
    save.textContent = t(state === 'full' ? 'board.event.keepFull' : 'board.event.kept');
    save.disabled = true;
  };
  if (ctx.keepState === 'kept' || ctx.keepState === 'full') settle(ctx.keepState);   // 다시 연 판 · 남길 자리가 없는 판 — 눌러 보기 전에 보인다
  save.addEventListener('click', () => {
    if (save.disabled) return;
    save.disabled = true;   // 한 번만 — 눌린 뒤 비활성
    saveHelp.hidden = true;
    const result = typeof ctx.onSave === 'function' ? ctx.onSave() : undefined;
    if (result === 'failed') {   // not stored: say so and let the player press again
      save.disabled = false;
      saveHelp.hidden = false;
      toast(t('error.saveFailed'), { failed: true });
      return;
    }
    settle(result === 'full' ? 'full' : 'kept');
  });
  const cont = mk('button', 'board-event__continue tap', t('board.event.continue'));
  cont.type = 'button';
  cont.addEventListener('click', () => { if (typeof ctx.onContinue === 'function') ctx.onContinue(el); });
  actions.append(save, cont);
  el.append(actions);
  return el;
}

/**
 * 14j — 같은 틀 3종 중 **한 장**(텍스트만 다르다). 고르는 것 = 판 seed(`board.seed` 정수 · `seed % 3` — 결정론 · 같은 판 같은 장). seed 가 정수가 아니면 null(추측으로 채우지 않는다).
 * 처음엔 `hidden` — 호출부(boardView)가 14d 의 「계속하기」 때 연다. 14d 가 안 선 판에서는 호출 자체가 없다(0431 §3 ⓖ).
 * @param {(key: string, vars?: object) => string} t
 * @param {{seed?: number}|null} board
 * @returns {HTMLElement|null}
 */
export function createEventRound(t, board) {
  const seed = board && board.seed;
  if (!Number.isInteger(seed)) return null;
  const [titleKey, captionKey] = ROUND_KEYS[((seed % ROUND_KEYS.length) + ROUND_KEYS.length) % ROUND_KEYS.length];
  const row = mk('div', 'board-event-rounds');
  row.hidden = true;
  const card = mk('div', 'board-event-round');
  card.append(
    mk('span', 'board-event-round__badge', t('board.event.tag')),
    mk('span', 'board-event-round__title', t(titleKey)),
    mk('span', 'board-event-round__caption', t(captionKey)),
  );
  row.append(card);
  return row;
}
