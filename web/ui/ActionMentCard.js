// 조사 해소는 web/localeText 의 얇은 어댑터를 재사용(신규 조사 로직 금지).
import { applyLocaleText } from '../localeText.js';

/**
 * ActionMentCard — "지금 바로 하면 되는 한마디"(W2-4 · N1 행동 카드).
 *
 * 카테고리별 실전 멘트를 상대 표시명으로 채워 보여주고, 원탭 [복사]로 바로 쓸 수 있게 한다.
 * 예: "민수에게 '오늘 점심 어때?' 보내보세요" + [복사].
 *
 * 불변 #2: 노출 문자열 전부 주입(t() 라벨 · 콘텐츠 팩 멘트) — 자체 리터럴 0.
 *   멘트 본문(mentText/copyText)은 content/{locale}/scenario.json 셀,
 *   버튼/제목 라벨은 호출부가 signal.action 키군(title·copy·copied·copyAria) 값으로 주입한다.
 *
 * 조사 파이프라인 재사용(신규 조사 로직 금지):
 *   콘텐츠 셀은 이름 자리에 {A}/{NAME} 슬롯 + 한국어 조사쌍 마커(은/는·이/가·(이)랑…)를 담는다.
 *   → 이 컴포넌트가 {A}/{NAME}→표시명 치환 후, web/localeText.applyLocaleText 로
 *     locale==='ko' 일 때만 locale/ko/particles.resolveParticles 를 태워 조사를 해소한다.
 *   ko 가 아니면 마커가 없으므로 원문 통과(vi 스텁).
 *
 * 계약 3-③(카테고리 리드 동사): 멘트 톤은 콘텐츠 셀이 카테고리별로 소유
 *   (회사=결정한다·친구=논다·오늘=연결한다 — .Lumi_doc/lumi-signal-map.md).
 *   category 는 스타일 훅/분석 귀속용 data 속성으로만 쓰고 표시 텍스트로 노출하지 않는다.
 *
 * 순수 렌더: 네트워크/스토리지 없음. 복사만 navigator.clipboard(폴백: textarea+execCommand).
 * DOM 엘리먼트를 반환(다른 ui/*.js 카드 컴포넌트 패턴).
 *
 * @param {object} opts
 * @param {string} [opts.displayName] 상대 표시명(닉네임 등) — {A}/{NAME} 치환값. 없으면 슬롯 제거.
 * @param {string} opts.mentText 멘트 템플릿(슬롯 {A}/{NAME} + 조사쌍 마커 포함 가능)
 * @param {string} [opts.copyText] 실제 복사 문자열(따옴표 안 멘트). 없으면 mentText 를 복사.
 * @param {string} [opts.locale] 콘텐츠 로케일(i18nClient.getLanguage()) — 조사 해소 분기
 * @param {string} [opts.title] 카드 제목 t('signal.action.title') 값(없으면 제목 생략)
 * @param {string} [opts.copyLabel] 복사 버튼 라벨 t('signal.action.copy')
 * @param {string} [opts.copiedLabel] 복사 완료 라벨 t('signal.action.copied')
 * @param {string} [opts.copyAriaLabel] 복사 버튼 aria-label t('signal.action.copyAria')
 * @param {string} [opts.category] 카테고리 키(bored/work/friend…) — data 속성/분석 귀속만
 * @param {(category:string)=>void} [opts.onCopy] 복사 성공 콜백(호출부 분석 등)
 * @returns {HTMLElement}
 */
export function ActionMentCard({
  displayName = '',
  mentText = '',
  copyText = '',
  locale = 'ko',
  title = '',
  copyLabel = '',
  copiedLabel = '',
  copyAriaLabel = '',
  category = '',
  onCopy,
} = {}) {
  const el = document.createElement('article');
  el.className = 'card action-ment-card';
  if (category) el.dataset.category = category;

  // 카드 제목(선택) — 신호/자산 어휘(호출부 t() 주입). 색만 의미전달 금지 → 텍스트.
  if (title) {
    const titleEl = document.createElement('span');
    titleEl.className = 'action-ment-card__title t-caption t-muted';
    titleEl.textContent = title;
    el.appendChild(titleEl);
  }

  // 표시 멘트: 슬롯 치환 → 조사 해소(순서 고정 — 치환으로 받침이 확정된 뒤 해소).
  const shownLine = resolveDisplay(mentText, displayName, locale);
  const line = document.createElement('p');
  line.className = 'action-ment-card__line t-body';
  line.textContent = shownLine;
  el.appendChild(line);

  // 복사 대상: copyText 우선(따옴표 안 멘트), 없으면 표시 멘트 전체. 동일 파이프라인 통과.
  const copyPayload = resolveDisplay(copyText || mentText, displayName, locale);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn btn--ghost action-ment-card__copy tap';
  btn.textContent = copyLabel;
  if (copyAriaLabel) btn.setAttribute('aria-label', copyAriaLabel);

  // 복사 완료 피드백(스크린리더) — 시각 라벨 토글 + aria-live 상태 병행.
  const status = document.createElement('span');
  status.className = 'sr-only';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  let revertTimer = null;
  btn.addEventListener('click', async () => {
    const ok = await copyToClipboard(copyPayload);
    if (!ok) return; // 실패는 무음(graceful) — 멘트가 화면에 남아 수동 복사 가능
    btn.textContent = copiedLabel || copyLabel;
    status.textContent = copiedLabel || '';
    if (typeof onCopy === 'function') onCopy(category);
    if (revertTimer) clearTimeout(revertTimer);
    revertTimer = setTimeout(() => {
      btn.textContent = copyLabel;
      status.textContent = '';
    }, 2000);
  });

  el.append(btn, status);
  return el;
}

/**
 * {A}/{NAME} 슬롯을 표시명으로 치환한 뒤 로케일 조사 해소.
 * 슬롯→이름(받침 확정) → applyLocaleText(조사쌍 해소) 순서 고정.
 * @param {string} text
 * @param {string} name
 * @param {string} locale
 * @returns {string}
 */
function resolveDisplay(text, name, locale) {
  return applyLocaleText(fillName(text, name), locale);
}

/** {A}/{NAME} 슬롯 → 표시명. 표시명 부재 시 슬롯 제거(잔존 마커 방지). */
function fillName(text, name) {
  if (text == null) return '';
  return String(text).replace(/\{(?:A|NAME)\}/g, name || '');
}

/**
 * 클립보드 복사: navigator.clipboard 우선, 미지원/실패 시 textarea+execCommand 폴백.
 * @param {string} text
 * @returns {Promise<boolean>} 성공 여부
 */
export async function copyToClipboard(text) {
  if (!text) return false;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // clipboard 실패 → 폴백으로 진행(무음)
  }
  try {
    if (typeof document === 'undefined') return false;
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'absolute';
    ta.style.left = '-9999px';
    const previous = document.activeElement;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    previous?.focus?.({ preventScroll: true });
    return ok;
  } catch {
    return false;
  }
}

export default ActionMentCard;
