// 첫 소개 3장 — 생일 입력 앞에 한 번만 선다. 언제든 건너뛸 수 있다.
//
// 플래그 features.introCards 가 true 일 때만 호스트(app.js runOnboarding)가 부른다. vn 은 문장이 아직 번역 전이라 꺼 둔다.
// 생일 입력 · 나이 확인은 이 화면 뒤에서 그대로 돈다(이 모듈은 아무것도 묻지 않고 아무 판정도 하지 않는다).
// 저장은 「봤다」 표시 하나(lumi: 접두 = 내 데이터 삭제에 함께 지워진다).
//
// 주의: 이 파일 주석에는 backtick 을 안 쓴다(qa-gate screen literal 검사).

import { t } from '../i18nClient.js';
import { Mascot } from '../ui/mascot.js';
import { diceShape } from '../rc41Tool.js';
import { ensureV2Styles, stepBar } from './v2-skeleton-bits.js';

/** 「소개를 이미 봤다」 저장 키. */
export const INTRO_SEEN_KEY = 'lumi:introSeen';

const TOTAL = 3;

/** 저장소가 막힌 기기에서는 안 본 것으로 읽는다(그때도 건너뛰기로 바로 지나갈 수 있다). */
export function introSeen(store) {
  try {
    // Read the global inside the try: with storage blocked the getter itself throws.
    return (store || globalThis.localStorage).getItem(INTRO_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    localStorage.setItem(INTRO_SEEN_KEY, '1');
  } catch {
    /* 저장 실패 = 다음에 한 번 더 보일 뿐이다 */
  }
}

function node(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text != null) n.textContent = text;
  return n;
}

/** 1장 — 그림 친구 셋 + 무엇을 하는 곳인지. */
function firstPage() {
  const faces = node('div', 'v2-intro__faces');
  faces.append(Mascot({ kind: 'moon', size: 84 }), Mascot({ kind: 'cloud', size: 72 }), Mascot({ kind: 'sun', size: 72 }));
  return [faces, node('p', 't-body t-muted v2-intro__text', t('intro.what.body'))];
}

/** 2장 — 그림 친구마다 볼 곳. 뜻은 글자가 든다(색과 그림은 거드는 것). */
function secondPage() {
  return [['moon', 'bored'], ['cloud', 'bond'], ['sun', 'party']].map(([kind, situation]) => {
    const row = node('div', 'v2-intro__row');
    row.setAttribute('data-situation', situation);
    const words = node('div', 'v2-intro__words');
    words.append(node('strong', '', t(`intro.guide.${kind}.name`)), node('span', '', t(`intro.guide.${kind}.line`)));
    row.append(Mascot({ kind, size: 52 }), words);
    return row;
  });
}

/** 3장 — 카드 뒷면 셋과 12면 주사위. 여기 것은 그림이라 누를 수 없다. */
function thirdPage() {
  const backs = node('div', 'v2-intro__backs');
  backs.setAttribute('aria-hidden', 'true');
  for (let i = 1; i <= 3; i += 1) {
    const back = node('span', 'v2-step__back');
    if (i === 2) back.setAttribute('data-picked', '1');
    back.append(node('span', 'v2-step__back-inner'), node('em', '', String(i)));
    backs.appendChild(back);
  }
  return [backs, diceShape().die, node('p', 't-body t-muted v2-intro__text', t('intro.try.body'))];
}

const PAGES = Object.freeze([
  Object.freeze({ title: 'intro.what.title', body: firstPage, next: 'common.next' }),
  Object.freeze({ title: 'intro.guide.title', body: secondPage, next: 'common.next' }),
  Object.freeze({ title: 'intro.try.title', body: thirdPage, next: 'intro.toBirth' }),
]);

/**
 * 소개 3장을 차례로 보여 준다. 마지막 버튼이나 건너뛰기를 누르면 「봤다」를 남기고 끝난다.
 * @param {HTMLElement} root #app
 * @returns {Promise<void>}
 */
export function showIntro(root) {
  ensureV2Styles(document, 'intro');
  return new Promise((resolve) => {
    let done = false;
    // One history entry per card after the first, so the phone Back shows the previous card.
    let depth = 0;
    const onPop = () => {
      if (done) { window.removeEventListener('popstate', onPop); resolve(); return; }
      depth = window.history.state?.lumiIntro || 0;
      draw(depth);
    };
    window.addEventListener('popstate', onPop);
    const finish = () => {
      if (done) return;
      done = true;
      markSeen();
      // Take the card entries away before the router starts.
      if (depth > 0) { window.history.go(-depth); return; }
      window.removeEventListener('popstate', onPop);
      resolve();
    };

    const draw = (at) => {
      const page = PAGES[at];
      const wrap = node('section', 'v2-steps v2-intro screen-bleed fade-in');
      wrap.setAttribute('data-intro-page', String(at + 1));

      const top = node('div', 'v2-intro__top');
      const skip = node('button', 'v2-intro__skip tap', t('intro.skip'));
      skip.type = 'button';
      skip.setAttribute('data-act', 'intro-skip');
      skip.addEventListener('click', finish);
      top.appendChild(skip);

      const title = node('h1', 'v2-intro__title', t(page.title));
      title.tabIndex = -1;

      const next = node('button', 'btn btn--primary btn--block tap v2-intro__next', t(page.next));
      next.type = 'button';
      next.setAttribute('data-act', 'intro-next');
      next.addEventListener('click', () => {
        if (done) return;
        if (at + 1 >= TOTAL) { finish(); return; }
        depth = at + 1;
        window.history.pushState({ ...window.history.state, lumiIntro: depth }, '');
        draw(depth);
      });

      wrap.append(top, stepBar(at + 1, TOTAL), title, ...page.body(), node('div', 'v2-intro__fill'), next);
      root.replaceChildren(wrap);
      window.scrollTo(0, 0);
      if (at > 0) title.focus({ preventScroll: true });
    };

    draw(0);
  });
}
