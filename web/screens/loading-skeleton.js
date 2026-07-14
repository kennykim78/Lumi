// W-E step3 역주입 — LOADING SKELETON(컴프 로딩 상태) 바인드 모듈. Layer E=상태/시스템.
//
// 접근 = Option B(strangler). 승인된 컴프 마크업(loading-skeleton.static.js 픽셀 진실)을 소유하고,
// 고정 UI 라벨만 t() 로 해소한다. 엔진 호출 0 · 데이터 슬롯 0 · 핸들러 0(순수 표시·자동 전이).
//
// 변환 규칙(loading-skeleton.static.js → 이 파일):
//   · "불러오는 중…" → ${t('common.loading')} (하드코딩 한글 0 · 불변 #2)
//   · 인라인 hex 0(컴프 전량 --color-* 토큰) · yeonaShimmer 애니메이션 verbatim 보존
//
// mountLoadingSkeleton(container): innerHTML 만. 로드 완료 시 라우터가 실 콘텐츠로 교체(step4).

import { t } from '../i18nClient.js';

/**
 * 컴프 로딩 스켈레톤 마크업(4행 shimmer + 안내).
 * @returns {string}
 */
export function loadingSkeletonHtml() {
  return `<div style="background:var(--color-bg);border-radius:28px;padding:24px;display:flex;flex-direction:column;gap:14px;">
        <div style="height:140px;background:var(--color-surface-alt);border-radius:18px;position:relative;"><span style="position:absolute;inset:0;background:linear-gradient(90deg,transparent,var(--color-surface),transparent);opacity:.55;transform:translateX(-100%);animation:yeonaShimmer 1.4s ease-in-out infinite;"></span></div>
        <div style="height:88px;background:var(--color-surface-alt);border-radius:18px;position:relative;"><span style="position:absolute;inset:0;background:linear-gradient(90deg,transparent,var(--color-surface),transparent);opacity:.55;transform:translateX(-100%);animation:yeonaShimmer 1.4s ease-in-out infinite .2s;"></span></div>
        <div style="height:88px;background:var(--color-surface-alt);border-radius:18px;position:relative;"><span style="position:absolute;inset:0;background:linear-gradient(90deg,transparent,var(--color-surface),transparent);opacity:.55;transform:translateX(-100%);animation:yeonaShimmer 1.4s ease-in-out infinite .4s;"></span></div>
        <div style="height:88px;background:var(--color-surface-alt);border-radius:18px;position:relative;"><span style="position:absolute;inset:0;background:linear-gradient(90deg,transparent,var(--color-surface),transparent);opacity:.55;transform:translateX(-100%);animation:yeonaShimmer 1.4s ease-in-out infinite .6s;"></span></div>
        <div style="font-size:12px;color:var(--color-text-faint);text-align:center;margin-top:2px;">${t('common.loading')}</div>
      </div>`;
}

/**
 * 컨테이너에 렌더(순수 표시 · 로드 완료 시 라우터가 교체).
 * @param {HTMLElement} container
 */
export function mountLoadingSkeleton(container) {
  container.innerHTML = loadingSkeletonHtml();
}
