import { flag, v2ArtRun } from './flags.js';
/**
 * LUMI — 옛 파티 보드 「낭독 모드」 (web glue · 빌드리스 ESM)
 * 정본 = 반입본 RC36-Z r3 `22c`(0432 §4 ① · 0431 §3-1 · DS-1) — 같은 플래그 `boardQueue` — 큐가 설 때만 불린다.
 *
 * 규칙(반입본 그대로): 큰 글씨(제목 46 · 부연 24 · 라벨 20px) · **한 장**(쪽 번호 · 진행 막대 · 「다음 카드」 안내 · 전면 탭 면 0 · 본문 탭 무동작 ·
 *   좌측 스와이프 가로채기 0) · **판 전체 서술만** — 이름도 1/N 지목도 올리지 않는다(당사자 노출 금지 · 「누구」는 끝까지 등장하지 않는다) ·
 *   끝 안내 「함께 읽을 이야기는 여기까지예요」 · 닫기 = 「작게 보기」 · 「보드로 돌아가기」 · 입구 = 집계 카드 안 **실제 버튼**(책 아이콘 aria-hidden).
 *
 * ★낭독 페이지는 **판 전체 서술인 카드만**이다 = 집계 카드(「비슷한 사람이 많이 모였어요」). 나머지 카드(케미 1위 · 술값 · 게임 · MVP …)는
 *   **지목 카드라 멤버 이름이 문장에 들어간다** — 이름 없는 낭독 문장은 컴프에 없다(지어내지 않는다).
 * 이 모듈은 보드 · 시드 · 서버 · 저장에 닿지 않는다 · 열림 상태는 이 화면의 메모리뿐이다.
 *
 * @module web/boardRecital
 */
import { aggregateTexts } from './boardAggregateText.js';

/**
 * 보드 → 낭독 페이지(글자 해소 끝난 값). 집계가 안 뜬 판 · 집계 없는 판은 [].
 * ★글자는 `aggregateTexts` 가 만든 것뿐이다 — 멤버 id · 이름은 이 함수가 보드에서 읽지 않는다.
 * @param {{aggregate?: {shown: boolean, traitKey: string, n: number}}} board
 * @param {(key: string, vars?: object) => string} t
 * @returns {{label: string, title: string, line: string}[]}
 */
export function recitalPages(board, t) {
  const agg = board && board.aggregate;
  if (!agg || agg.shown !== true) return [];
  const text = aggregateTexts(agg, t);
  return [{ label: t('board.recital.label'), title: text.title, line: text.line }];
}

const mk = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
};

const SVG_NS = 'http://www.w3.org/2000/svg';
/** 책 아이콘 경로 — 반입본 22c `.read-entry svg` 그대로(24 격자 · 선 1.6). */
const BOOK_PATH = 'M12 5v15M12 5C9 3 5 3 2 4v14c4-1 7 0 10 2 3-2 6-3 10-2V4c-3-1-7-1-10 1Z';

/**
 * 낭독 입구 버튼 — 열린 집계 카드 **안**의 실제 `<button>`(반입본 22c `.read-entry`). 카드 자체는 버튼이 아니다.
 * 접근 이름 = 「모임 성향, 큰 글씨로 함께 읽기」(`aria-label`) · 책 아이콘은 `aria-hidden` · 보이는 글자 「큰 글씨로 함께 읽기」.
 * @param {(key: string, vars?: object) => string} t
 * @returns {HTMLButtonElement}
 */
export function createRecitalEntry(t) {
  const btn = mk('button', 'btn btn--ghost board-recital__entry');
  btn.type = 'button';
  btn.setAttribute('aria-label', t('board.recital.enterName'));
  btn.setAttribute('aria-haspopup', 'dialog');
  const svg = typeof document.createElementNS === 'function' ? document.createElementNS(SVG_NS, 'svg') : mk('svg');
  svg.setAttribute('class', 'board-recital__entry-icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = typeof document.createElementNS === 'function' ? document.createElementNS(SVG_NS, 'path') : mk('path');
  path.setAttribute('d', BOOK_PATH);
  svg.appendChild(path);
  btn.append(svg, mk('span', null, t('board.recital.enter')));
  return btn;
}

/**
 * 낭독 화면(**한 장**). 처음엔 숨김 · `open()` 이 띄운다. 닫기 = 「작게 보기」 · 「보드로 돌아가기」 · Esc. 본문 탭은 아무 일도 안 한다.
 * @param {(key: string, vars?: object) => string} t
 * @param {{label: string, title: string, line: string}[]} pages 정확히 한 장(집계 카드 하나 — 판 전체 서술은 하나뿐)
 * @param {{onClose?: () => void}} [ctx]
 * @returns {{el: HTMLElement, open: () => void, close: () => void}}
 */
export function createRecital(t, pages, ctx = {}) {
  if (!Array.isArray(pages) || pages.length === 0) throw new Error('recital: no pages');
  if (pages.length !== 1) throw new Error('recital: one page only');
  const p = pages[0];
  const el = mk('section', 'board-recital');
  el.hidden = true;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', t('board.recital.enterName'));

  const top = mk('div', 'board-recital__top');
  const close = mk('button', 'board-recital__close tap', t('board.recital.close'));
  close.type = 'button';
  top.append(close);

  const body = mk('div', 'board-recital__body');
  body.append(
    mk('div', 'board-recital__label', p.label),
    mk('div', 'board-recital__title', p.title),
    mk('div', 'board-recital__line', p.line),
  );

  const foot = mk('div', 'board-recital__foot');
  const back = mk('button', 'board-recital__back tap', t('board.recital.back'));
  back.type = 'button';
  foot.append(mk('p', 't-body board-recital__help', t('board.recital.help')), mk('p', 'board-recital__end', t('board.recital.end')), back);

  el.append(top, body, foot);

  /* ★D-B4(0430) 배경 inert — 열려 있는 동안 dialog 의 형제(조상의 형제까지 · body 직전까지)를 inert 로 둔다. 이미 inert 였던 것은 닫을 때 풀지 않는다. */
  let inerted = [];
  let returnTo = null;
  const inertBackground = () => {
    for (let n = el; n && n.parentNode && n !== globalThis.document.body; n = n.parentNode) {
      for (const sib of n.parentNode.children || []) {
        if (sib === n || sib.inert === true) continue;
        sib.inert = true;
        inerted.push(sib);
      }
    }
  };
  const releaseBackground = () => { for (const s of inerted) s.inert = false; inerted = []; };
  /* ★FX-F ③ D2 — 본문(div) 탭으로 포커스가 body 로 가도 Esc 가 닫도록, **열려 있는 동안만** 문서 단위로도 듣는다(닫히면 뗀다 · 새 글자 0). */
  const docEsc = (e) => { if (e && e.key === 'Escape') closeIt(); };
  const docOf = () => { const d = globalThis.document; return d && typeof d.addEventListener === 'function' ? d : null; };
  const closeIt = () => {
    if (el.hidden) return;
    el.hidden = true;
    const d = docOf();
    if (d) d.removeEventListener('keydown', docEsc);
    releaseBackground();
    const backTo = returnTo; returnTo = null;
    if (backTo && typeof backTo.focus === 'function') backTo.focus();   // 입구로 포커스 복귀
    if (typeof ctx.onClose === 'function') ctx.onClose();
  };
  el.addEventListener('keydown', (e) => { if (e && e.key === 'Escape') closeIt(); });
  close.addEventListener('click', closeIt);
  back.addEventListener('click', closeIt);
  return {
    el,
    /** @param {HTMLElement} [from] 닫을 때 포커스를 돌려줄 입구(없으면 열 때의 활성 요소) */
    open(from) {
      if (!el.hidden) return;
      returnTo = from || globalThis.document.activeElement || null;
      el.hidden = false;
      inertBackground();
      const d = docOf();
      if (d) d.addEventListener('keydown', docEsc);
      if (flag('v2Art')) v2ArtRun(el,el,'fade',()=>{},{duration:140});
      close.focus();   // 포커스를 dialog 안(첫 버튼 「작게 보기」)으로
    },
    close: closeIt,
  };
}
