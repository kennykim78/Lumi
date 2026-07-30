// R6b step4 배선 — REPORT ARCHIVE(컴프 6h) **셸** 바인드 모듈.
//
// 접근 = Option B(strangler) · **껍데기 + 본문 합성**.
//   이 모듈은 컴프 6h 의 상단바(‹ · 중앙 타이틀 · 공유)와 본문 컨테이너(패딩·간격)만 소유한다.
//   ★ 본문은 절대 소유하지 않는다 — 유료 리포트 본문은 `web/ui/ReportView.js`(15섹션 5그룹 ·
//     freeze 계약)가 유일 소유자다. 구판 모듈이 들고 있던 5개 텍스트 슬롯(overview/phases/
//     signals/dialog/record)은 15섹션 → 5문단 **후퇴**라 R6b 에서 제거했다.
//     (계획 `_workspace/34_r6_plan.md` §3-1 "후퇴 -12섹션" · 승인 D1 = 안 A 승격)
//
// 변환 규칙(report-archive.static.js → 이 파일):
//   · 고정 UI 라벨 → ${t(EXISTING_KEY)} (하드코딩 한글 0 · 불변 #2)
//   · 인라인 hex 0 — 색/치수는 토큰 변수만
//   · ‹ / 공유는 <button>(키보드 도달) · 터치 타깃은 **단일 기준 48px** — 텍스트 버튼은 .tap,
//     글리프 단독(‹)은 .tap-hit(::after 히트 확장 · 행 높이 불변). 인라인 44px 는 제거(숫자 2개 금지)
//
// ── ctx 계약 ─────────────────────────────────────────────────────
//   (없음) 헤더 라벨은 전부 t() 고정. 동적 값(상대 표시명·점수·본문)은 본문 슬롯의
//   ReportView 가 소유 → 이 모듈에 PII·리포트 값이 진입하지 않는다.
//
// mountReportArchive(container, handlers) → **본문 슬롯 엘리먼트 반환**.
//   handlers = { onBack, onShare }. 라우터가 반환된 슬롯에 ReportView 노드를 넣는다.
//   ★ claimToken·pairKey 는 이 모듈에 전달되지 않는다(DOM·URL 노출 0).
//
// 주어 격자(§A): `#/report` = ['pair','link'] → 루트에 data-subject="pair".

import { t } from '../i18nClient.js';

/**
 * 컴프 6h 셸 마크업(상단바 + 빈 본문 슬롯).
 * @param {{shareable?:boolean}} [ctx] shareable=false 면 공유 버튼 미노출(재계산 불가 구레코드)
 * @returns {string}
 */
export function reportArchiveShellHtml(ctx) {
  const shareable = !ctx || ctx.shareable !== false;
  const shareBtn = shareable
    ? `<button type="button" data-act="share" class="tap" style="background:none;border:none;font-size:13px;color:var(--color-primary);font-weight:600;cursor:pointer;padding:11px 4px;">${t('result.share')}</button>`
    : `<span style="width:18px;"></span>`;
  return `<div data-subject="pair" style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="padding:22px 20px 4px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <button type="button" data-act="back" class="tap-hit" aria-label="${t('common.back')}" style="background:none;border:none;font-size:24px;color:var(--color-text-muted);line-height:1;cursor:pointer;">&lsaquo;</button>
          <span style="font-size:13px;color:var(--color-text-muted);">${t('report.review.title')}</span>
          ${shareBtn}
        </div>
        <div data-slot="body" style="padding:14px 24px 26px;display:flex;flex-direction:column;gap:14px;"></div>
      </div>`;
}

/**
 * 컨테이너에 셸 렌더 + data-act 배선 후 **본문 슬롯**을 돌려준다.
 * @param {HTMLElement} container
 * @param {{shareable?:boolean}} [ctx]
 * @param {{onBack?:Function,onShare?:Function}} [handlers]
 * @returns {HTMLElement|null} 본문 슬롯(ReportView 를 넣을 자리)
 */
export function mountReportArchive(container, ctx, handlers = {}) {
  container.innerHTML = reportArchiveShellHtml(ctx);
  const wire = (sel, fn) => {
    const node = container.querySelector(sel);
    if (node && typeof fn === 'function') node.addEventListener('click', fn);
  };
  wire('[data-act="back"]', handlers.onBack);
  wire('[data-act="share"]', handlers.onShare);
  return container.querySelector('[data-slot="body"]');
}
