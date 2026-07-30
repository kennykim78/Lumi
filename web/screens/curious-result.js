// R3 step3 — CURIOUS RESULT(컴프 6f "그 사람의 오늘") 바인드 모듈.
// today.js/people-detail.js 패턴 미러 — Option B(strangler): 이 모듈이 승인된 컴프 마크업
// (step1 curious-result.static.js 픽셀 진실)을 소유, ctx 데이터만 주입. 로직·시드·프라이버시는
// 100% 라우터(showCuriousResult)가 소유 — 이 모듈은 순수 표시.
//
// ★ 재정의(v7 CW-A E-2 · lumi-ux-realign-v1 §B "주어 격자"): 이 화면의 주어는 **그 사람(솔로)**.
//   관계(나×상대) 분석 본문은 couple(3a/3c) 전속 → 이 모듈은 관계 점수·등급·복사 CTA를
//   **구조적으로 표현할 수 없다**(ctx 계약에 아예 없음). 관계로 가는 길은 푸터 링크 1개뿐.
//
// ★ 프라이버시(불변): 이 화면은 room/report/신규 POST 호출 0(일방향 조회) · 공유 버튼 없음
//   (당사자 노출 금지) · 타깃 생일/내부 id 미노출. 표시명 폴백은 라우터가 전담.
//
// 변환 규칙(curious-result.static.js → 이 파일):
//   · 목업 텍스트 → ${ctx.*} (esc())
//   · 고정 UI 라벨 → ${t(KEY)}
//   · 인라인 hex → var(--token)
//   · 프레임/하단탭 드롭
//
// ── ctx 계약 (step4 라우터가 showCuriousResult 에서 채움) ──────────────────
//   header      {avatarInitial, name, sub, band}
//                 name = t('curious.headerName',{name}) · sub = t('curious.headerSub')
//                 band = **타깃 본인의 솔로 데일리 밴드**(관계 밴드 아님) — 아바타 톤에만 사용.
//                 ★ 점수(숫자)는 계약에 없음 — 컴프가 삭제(2인칭 관찰에 관계 점수 금지).
//   privacyNote string  t('curious.privacyNote')
//   temp        {title,body}  title=t('curious.tempTitle')·body=타깃 overall 관찰 라인
//   flow        {title,body}  title=t('curious.flowTitle')·body=타깃 타임라인 요약 1줄
//   timing      {title,body}  title=t('curious.timingTitle')·body=타임라인 기반 관찰 힌트
//   ctaLabel    string  t('curious.toCouple') "나와의 케미 보기"
//   footerNote  string  t('curious.footerNote')
//
// mountCurious(container, ctx, handlers): innerHTML=curiousResultHtml → 핸들러 배선.
//   handlers = { onBack, onToCouple }

import { t } from '../i18nClient.js';

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const BAND_FG = { good: '--token-good-fg', mid: '--token-mid-fg', caution: '--token-caution-fg' };
const BAND_BG = { good: '--token-good-bg', mid: '--token-mid-bg', caution: '--token-caution-bg' };
function bandFg(b) {
  return `var(${BAND_FG[b] || '--token-good-fg'})`;
}
function bandBg(b) {
  return `var(${BAND_BG[b] || '--token-good-bg'})`;
}

/**
 * 컴프 6f 아트보드 마크업 문자열.
 * @param {object} ctx 상단 ctx 계약 참조
 * @returns {string}
 */
export function curiousResultHtml(ctx) {
  const c = ctx || {};
  const h = c.header || {};
  const temp = c.temp || {};
  const flow = c.flow || {};
  const timing = c.timing || {};

  return `      <div data-subject="target" style="display:flex;flex-direction:column;color:var(--color-text);margin-top:calc(-1 * var(--space-2xl));margin-inline:calc(-1 * var(--space-xl));">
        <div style="padding:32px 24px 4px;display:flex;align-items:center;justify-content:space-between;"><button type="button" data-act="back" class="tap-hit" aria-label="${t('common.back')}" style="background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;font-size:24px;color:var(--color-text-muted);line-height:1;cursor:pointer;">‹</button><span style="font-size:13px;color:var(--color-text-muted);">${t('curious.resultTitle')}</span><span style="width:18px;"></span></div>
        <div style="padding:14px 24px 26px;display:flex;flex-direction:column;gap:16px;">
          <!-- 헤더: 상대가 주인공(2인칭 관찰 · 관계 점수 없음) -->
          <div style="display:flex;align-items:center;gap:14px;">
            <div style="width:56px;height:56px;border-radius:50%;background:${bandBg(h.band)};color:${bandFg(h.band)};display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:600;">${esc(h.avatarInitial)}</div>
            <div><div style="font-size:22px;font-weight:600;">${esc(h.name)}</div><div style="font-size:13px;color:var(--color-text-muted);margin-top:2px;">${esc(h.sub)}</div></div>
          </div>
          <div style="font-size:12px;color:var(--color-text-faint);">${esc(c.privacyNote)}</div>
          <!-- 카드 3장 고정 · 시각화 없음(1d 도넛과 다른 가벼운 밀도) -->
          <div style="background:var(--color-surface-sunken);border-radius:18px;padding:18px;">
            <div style="font-size:12px;color:var(--color-text-faint);font-weight:600;margin-bottom:8px;">${esc(temp.title)}</div>
            <div data-anchor="hero" style="font-size:15px;line-height:1.6;">${esc(temp.body)}</div>
          </div>
          <div style="background:var(--color-surface-sunken);border-radius:18px;padding:18px;">
            <div style="font-size:12px;color:var(--color-text-faint);font-weight:600;margin-bottom:8px;">${esc(flow.title)}</div>
            <div style="font-size:15px;line-height:1.6;">${esc(flow.body)}</div>
          </div>
          <div style="background:var(--curious-accent-bg);border-radius:18px;padding:18px;">
            <div style="font-size:12px;color:var(--curious-accent-fg);font-weight:600;margin-bottom:8px;">${esc(timing.title)}</div>
            <div style="font-size:15px;line-height:1.6;">${esc(timing.body)}</div>
          </div>
          <!-- 푸터: 관계 화면으로 이어지는 CTA 1개(관계 내용은 이 화면에 없음) -->
          <button data-act="toCouple" type="button" style="width:100%;box-sizing:border-box;background:var(--token-good-fg);border:none;color:var(--color-bg);font-size:15px;font-weight:600;padding:15px;border-radius:999px;cursor:pointer;text-align:center;">${esc(c.ctaLabel)}</button>
          <div style="font-size:12px;color:var(--color-text-faint);text-align:center;">${esc(c.footerNote)}</div>
        </div>
      </div>
`;
}

/**
 * 컨테이너에 렌더 + 핸들러 배선.
 * @param {HTMLElement} container
 * @param {object} ctx  curiousResultHtml ctx 계약
 * @param {{onBack?:Function,onToCouple?:Function}} [handlers]
 */
export function mountCurious(container, ctx, handlers = {}) {
  container.innerHTML = curiousResultHtml(ctx);
  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="back"]', handlers.onBack);
  wire('[data-act="toCouple"]', handlers.onToCouple);
}
