// v2 공유 버튼 — 판 RC24-L 16a(오늘 ④ 끝) · 16b(궁합 ⓒ 끝) · 16e(시트 없음 → 저장 + 토스트) · 판정 0352 §10-5 D4-3.
//
// ★플래그 features.v2Share 가 true 일 때만 선다(false = DOM 0 · locale/kr = true(0354 F · K-018 ①) · locale/vn = false · web/flags.js 기본 false).
//   0352 회차는 문 닫힌 채 착지했고, 0354 F 가 KR 만 켰다(VN 은 vi 의 _v2 팩이 없어 꺼둠).
// ★누르면: buildV2*Share(화면이 이미 보인 그 한 문장 + 그 면이 그린 plan 의 날짜) → renderV2ShareCard → shareOrDownload.
//   결과 shared = 토스트 feedback.shared · downloaded = 토스트 feedback.saved · cancelled = 토스트 0.
//   ⛔shareTitle · shareText 를 넘기지 않는다(시트에 글자 · 링크가 같이 나가는 길 0 · 이미지 하나).
//   ⛔api/share.php 0 · 서버 쓰기 0 · 저장 0 · 계측 0(K-016 전 · web/analytics.js import 0 · v1 today_share · trackCardShareTap 재사용 0).
// ★일하는 동안 disabled + aria-busy(두 번 눌러 이미지 둘 · 시트 둘 0). 실패(던짐) = 토스트 share.failed(던진 글자는 0) + 버튼 살림.
// ★받는 손 = 문장 하나 + 날짜 하나뿐이다. 사람 · 트레이스 · 결과 객체를 받을 자리가 없다(프라이버시 · 16f 표).
//
// ⚠️이 파일 주석에 backtick 을 안 쓴다 — qa-gate 의 screen literal 검사가 backtick 을 문자열 구분자로 읽는다.
// ⚠️던지는 글자에 한글을 안 쓴다(screen literal 검사).

import { t, getLanguage, LOCALE_TAG } from '../i18nClient.js';
import { flag } from '../flags.js';
import { buildV2TodayShare, buildV2CoupleShare } from '../v2Share.js';
import { renderV2ShareCard, shareDateLabel } from '../v2ShareCard.js';
import { shareOrDownload } from '../share.js';
import { toast } from '../ui/feedback/toast.js';

/** 플래그 이름 하나 — 읽는 쪽(시험)이 이 상수를 수입한다. */
export const V2_SHARE_FLAG = 'v2Share';

/** 내려받기 파일 이름(사람이 읽는 글자 아님 · 기존 공유 경로와 같은 꼴). */
const FILE_NAME = Object.freeze({ today: 'yeona-today.png', couple: 'yeona-couple.png' });

/** 끝난 뒤 이만큼은 누름을 무시한다 — 작업(캔버스 그리기)이 메인 스레드를 막는 동안 쌓인 키가 끝나자마자 한 번 더 돌던 길(0355 qa-fix). */
export const SHARE_COOLDOWN_MS = 500;

const DEFAULT_DEPS = Object.freeze({
  buildToday: buildV2TodayShare,
  buildCouple: buildV2CoupleShare,
  render: renderV2ShareCard,
  share: shareOrDownload,
  toast,
  canvas: () => document.createElement('canvas'),
  now: () => performance.now(),   // 단조 시계 — 벽시계(Date)는 기기 시계가 뒤로 가면 버튼을 한동안 죽인다

});
let deps = DEFAULT_DEPS;

/** Chat results share their first sentence, never the conversation or a result object. */
export function chatShareSentence(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  const sentence = trimmed.match(/^(.+?[.!?。！？]+[”’"'」』)]*)(?:\s|$)/su)?.[1] || trimmed;
  // A missing substitution or a date is not a shareable result sentence.
  if (/[{}]/u.test(sentence) || /\d{4}\s*(?:[-./년])\s*\d{1,2}\s*(?:[-./월])\s*\d{1,2}/u.test(sentence)) return '';
  return sentence;
}

export function chatShareButton(kind, resultSentence, date) {
  const sentence = chatShareSentence(resultSentence);
  if (!sentence) return null;
  const btn = v2ShareButton(kind, sentence, date);
  if (btn) btn.setAttribute('data-act', 'share');
  return btn;
}

/** 시험 전용 — 손 바꿔 끼우기(스파이). 인자 없이 부르면 원래대로. */
export function _setV2ShareDepsForTest(over) {
  deps = over ? Object.freeze({ ...DEFAULT_DEPS, ...over }) : DEFAULT_DEPS;
}

/**
 * 버튼 하나를 만든다 — 플래그가 꺼져 있으면 null(DOM 0).
 * @param {'today'|'couple'} kind
 * @param {string} sentence 화면이 이미 보인 한 문장(오늘 {final} · 궁합 {story})
 * @param {string} date 그 면이 그린 plan 의 날짜 YYYY-MM-DD(탭 시각 아님)
 * @returns {HTMLButtonElement|null}
 */
export function v2ShareButton(kind, sentence, date) {
  if (kind !== 'today' && kind !== 'couple') throw new Error(`v2ShareButton: unknown kind ${kind}`);
  if (!flag(V2_SHARE_FLAG)) return null;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = kind === 'couple' ? 'v2-share-btn v2-share-btn--couple' : 'v2-share-btn';
  btn.setAttribute('data-role', 'share');
  btn.setAttribute('data-subject', 'meta');
  btn.textContent = t('common.share');
  let doneAt = -Infinity;
  btn.addEventListener('click', async () => {
    if (btn.disabled || deps.now() - doneAt < SHARE_COOLDOWN_MS) return;
    /* disabled 가 포커스를 빼앗는다 → 누를 때 버튼에 포커스가 있었으면 끝나고 돌려준다(0355 a11y · 링은 :focus-visible 이 가른다 —
       크로미움은 마우스 누름도 버튼을 포커스하지만 링은 안 뜬다) · 포커스가 다른 데 있던 누름은 안 끌어온다. */
    const hadFocus = document.activeElement === btn;
    btn.disabled = true;
    btn.setAttribute('aria-busy', 'true');
    try {
      const built = kind === 'today' ? deps.buildToday({ final: sentence, date }) : deps.buildCouple({ story: sentence, date });
      const lang = getLanguage();
      const labels = {
        label: t(built.labelKey),
        cta: t('share.sheet.cardCtaAction'),
        date: shareDateLabel(built.date, LOCALE_TAG[lang] || lang),
      };
      const canvas = deps.canvas();
      deps.render(canvas, built, labels);
      const result = await deps.share(canvas, { fileName: FILE_NAME[kind] });
      if (result === 'shared') deps.toast(t('feedback.shared'));
      else if (result === 'downloaded') deps.toast(t('feedback.imageDownloaded'));
    } catch {
      // Never show the thrown text; say it failed and to try again (the button stays). A user cancel is not an error.
      deps.toast(t('share.failed'), { failed: true });
    } finally {
      btn.disabled = false;
      btn.removeAttribute('aria-busy');
      doneAt = deps.now();
      if (hadFocus) btn.focus();
    }
  });
  return btn;
}
