/**
 * LUMI — 옛 파티 보드 「낭독 모드」 (web glue · 빌드리스 ESM)
 * 정본 = live 컴프 `14g` + 반입본 `22c`(0429 §4 행 11 · 같은 플래그 `boardQueue` — 큐가 설 때만 불린다).
 *
 * 규칙(반입본 그대로): 큰 글씨(제목 46 · 부연 24 · 라벨 20px) · 한 화면 한 카드 · **판 전체 서술만** — 이름도 1/N 지목도 올리지 않는다
 *   (당사자 노출 금지 · 「누구」는 끝까지 등장하지 않는다) · 버튼 없이 **전면 탭 1회 = 다음 카드** · 「작게 보기」로 닫는다.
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

/**
 * 낭독 화면. 처음엔 숨김 · `open()` 이 첫 장을 띄운다. 전면 탭 = 다음 카드 · 마지막에서 한 번 더 = 닫힘 · 「작게 보기」 = 닫힘.
 * 탭 면과 「작게 보기」는 **형제**다(겹쳐 쌓는다) — 닫기 탭이 다음 카드로 새지 않는다.
 * @param {(key: string, vars?: object) => string} t
 * @param {{label: string, title: string, line: string}[]} pages
 * @param {{onClose?: () => void}} [ctx]
 * @returns {{el: HTMLElement, open: () => void, close: () => void}}
 */
export function createRecital(t, pages, ctx = {}) {
  if (!Array.isArray(pages) || pages.length === 0) throw new Error('recital: no pages');
  const el = mk('section', 'board-recital');
  el.hidden = true;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', t('board.recital.label'));

  const tapSurface = mk('button', 'board-recital__tap');
  tapSurface.type = 'button';
  tapSurface.setAttribute('aria-label', t('board.recital.hint'));   // D-B4: 글자 없는 전면 버튼의 접근 이름 = 보이는 안내(기존 키 · 새 키 0)

  const top = mk('div', 'board-recital__top');
  const count = mk('span', 'board-recital__count num');
  const close = mk('button', 'board-recital__close tap', t('board.recital.close'));
  close.type = 'button';
  top.append(count, close);

  const body = mk('div', 'board-recital__body');
  const label = mk('div', 'board-recital__label');
  const title = mk('div', 'board-recital__title');
  const line = mk('div', 'board-recital__line');
  body.append(label, title, line);

  const foot = mk('div', 'board-recital__foot');
  const segs = mk('div', 'board-recital__segs');
  const segEls = pages.map(() => mk('span', 'board-recital__seg'));
  segs.append(...segEls);
  foot.append(segs, mk('div', 'board-recital__hint', t('board.recital.hint')));

  el.append(tapSurface, top, body, foot);   // 탭 면이 맨 아래 · 나머지는 포인터를 통과시키고 「작게 보기」만 받는다

  let index = 0;
  const show = () => {
    const p = pages[index];
    count.textContent = `${index + 1} / ${pages.length}`;   // 숫자와 구분 기호뿐 — 글자가 없어 키를 안 만든다(슬롯틀 키는 copy-reach R3 가 막는다)
    label.textContent = p.label;
    title.textContent = p.title;
    line.textContent = p.line;
    segEls.forEach((s, i) => { s.className = `board-recital__seg board-recital__seg--${i < index ? 'done' : i === index ? 'current' : 'todo'}`; });
  };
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
  const closeIt = () => {
    if (el.hidden) return;
    el.hidden = true;
    releaseBackground();
    const back = returnTo; returnTo = null;
    if (back && typeof back.focus === 'function') back.focus();   // 입구로 포커스 복귀
    if (typeof ctx.onClose === 'function') ctx.onClose();
  };
  el.addEventListener('keydown', (e) => { if (e && e.key === 'Escape') closeIt(); });
  show();   // 숨김 상태에서도 첫 장이 서 있다(스크린리더 · 시험이 닫힌 채 읽어도 같은 글)
  tapSurface.addEventListener('click', () => {
    if (index + 1 < pages.length) { index += 1; show(); } else closeIt();
  });
  close.addEventListener('click', closeIt);
  return {
    el,
    /** @param {HTMLElement} [from] 닫을 때 포커스를 돌려줄 입구(없으면 열 때의 활성 요소) */
    open(from) {
      if (!el.hidden) return;
      index = 0; show();
      returnTo = from || globalThis.document.activeElement || null;
      el.hidden = false;
      inertBackground();
      tapSurface.focus();   // 포커스를 dialog 안으로
    },
    close: closeIt,
  };
}
