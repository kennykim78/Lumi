// W-E step3 역주입 — CONNECTION BANNER(컴프 오프라인 상태) 바인드 모듈. Layer E=상태/시스템.
//
// 접근 = Option B(strangler). 승인된 컴프 마크업(connection-banner.static.js 픽셀 진실)을 소유하고,
// 고정 UI 라벨만 t() 로 해소한다. 엔진 호출 0. 유일 핸들러 = onRetry(폴러 poke) → 재연결 시도.
// (라이브 파티 배너는 ui/ConnectionBanner.js — 이 모듈은 컴프 화면 카탈로그용 표시 버전.)
//
// 변환 규칙(connection-banner.static.js → 이 파일):
//   · "연결이 불안정해요…" → ${t('offline.partyUnstable')} · "다시 시도" → ${t('offline.retry')}
//   · 인라인 hex(#fff 아이콘) → var(--color-on-primary) (tokens.css · 인라인 hex 0)
//   · 컴프 하단 디자인 주석 캡션("color만으로… 복구되면 자동으로 사라져요")은 DROP:
//     프로덕션 UI 문자열이 아닌 접근성 설계 근거 주석 → i18n 키 부재 → 하드코딩 0 유지(불변 #2).
//     라이브 ui/ConnectionBanner.js 도 이 캡션을 렌더하지 않음(정합).
//   · 접근성: color만으로 의미전달 금지 → "!" 아이콘 배지 + 문구를 항상 함께 노출(§design.md 유지).
//
// mountConnectionBanner(container, _ctx, handlers): innerHTML → 재시도 버튼에 onRetry 배선.
//   handlers = { onRetry }  (step4가 poller.poke() 주입 · 복구 시 호출부가 hide → 자동 재개.) 여기선 호출만.

import { t } from '../i18nClient.js';

/**
 * 컴프 오프라인 배너 마크업(경고 아이콘 + 문구 + 재시도).
 * @returns {string}
 */
export function connectionBannerHtml() {
  return `<div style="background:var(--color-bg);border-radius:28px;padding:24px;display:flex;flex-direction:column;gap:16px;">
        <div role="status" aria-live="polite" style="background:var(--token-caution-bg);border-radius:18px;padding:16px 18px;display:flex;flex-direction:column;gap:12px;">
          <div style="display:flex;align-items:flex-start;gap:11px;">
            <span aria-hidden="true" style="width:20px;height:20px;border-radius:50%;background:var(--token-caution-fg);color:var(--color-on-primary);display:inline-flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;margin-top:1px;">!</span>
            <span style="font-size:14px;line-height:1.5;color:var(--color-text-muted);flex:1;">${t('offline.partyUnstable')}</span>
          </div>
          <button data-act="retry" style="align-self:flex-start;background:var(--color-surface);border:none;color:var(--color-text-muted);font-size:13px;font-weight:600;padding:9px 18px;border-radius:999px;cursor:pointer;">${t('offline.retry')}</button>
        </div>
      </div>`;
}

/**
 * 컨테이너에 렌더 + 재시도 배선.
 * @param {HTMLElement} container
 * @param {object} [_ctx] 미사용(순수 상태 화면)
 * @param {{onRetry?:Function}} [handlers]
 */
export function mountConnectionBanner(container, _ctx, handlers = {}) {
  container.innerHTML = connectionBannerHtml();
  const retry = container.querySelector('[data-act="retry"]');
  if (retry && typeof handlers.onRetry === 'function') {
    retry.addEventListener('click', handlers.onRetry);
  }
}
