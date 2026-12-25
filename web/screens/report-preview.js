// W-C step3 역주입 — REPORT PREVIEW 결제 전 목차 미리보기(컴프·report-preview) 바인드 모듈.
//
// 접근 = Option B(strangler). 승인된 컴프 마크업(report-preview.static.js 픽셀 진실)을 소유하고,
// 고정 UI 라벨은 t() 로, 값(가격)은 ${ctx.*}(esc) 로 주입한다. 엔진 호출 0.
// 결제 게이트 = 이 화면은 리포트에 담기는 목차(제목만)를 보여줄 뿐 본문은 0(페이월 경계 불변).
// ★ paywall boundary intact: 리포트 본문 문장 0 · 목차 라벨(제목)만 노출 → 결제 후 아카이브에서 열람.
//
// 변환 규칙(report-preview.static.js → 이 파일):
//   · 목업 값(₩4,900) → ${ctx.price}(report.price 슬롯)
//   · 고정 UI 라벨(목차 항목·페이월 카피·기기 고지) → ${t(EXISTING_KEY)} (하드코딩 한글 0 · 불변 #2)
//   · 인라인 hex 없음(체크·자물쇠는 border/토큰) · fade 그라데이션 rgba = 컴프 verbatim
//   · 목차 8항목 = report.section.* 기존 키 조합 — 본문 미포함
//     구분자 규약(컴프 6g): 한 섹션 안의 쌍 = ' · ' / 별개 섹션끼리 = ' / '
//
// ── ctx 계약 (step4 라우터가 채움) ──────────────────────────────
//   price     string   결제 금액 표시 (예 "₩4,900" · 서버 authoritative SSOT)
//   title     string?  상단바/기본 제목 오버라이드 (친구 진입 = "친구와의 관계 리포트")
//   eyebrow   string?  히어로 위 소제목(친구 진입 변형 · 부재면 미출력)
//   hero      string?  히어로 h1 오버라이드 ("민수와 나, 우정 리포트")
//   subtitle  string?  서브 카피 오버라이드 (우정 관점 문구)
//   ★ 컴프 6g 주석: 친구 진입 변형은 **헤더/서브만** 교체 — 본문·가격·목차는 완전 동일.
//
// mountReportPreview(container, ctx, handlers): innerHTML → data-act 배선.
//   handlers = { onBack, onPay }. (onPay = 결제 시작 → report.php PG.) 여기선 호출만.
//
// ⚠️ i18n 갭(step4/i18n-agent 가 ko·vi 동시 추가):
//   report.preview.itemPhases = "연애·친구·일로 본 우리"

import { t } from '../i18nClient.js';
import { isStorageBlocked } from '../identity.js';

/* ── HTML 이스케이프(값 XSS 가드) ── */
function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* 체크 아이콘(목차 항목 · primary 체크). */
const CHECK = `<span style="width:16px;height:16px;border-radius:50%;background:var(--report-toc-check-bg);display:inline-flex;align-items:center;justify-content:center;"><span style="width:6px;height:3px;border-left:1.5px solid var(--color-primary);border-bottom:1.5px solid var(--color-primary);transform:rotate(-45deg);margin-top:-1px;"></span></span>`;

/** 체크형 목차 행. */
function tocRow(label) {
  return `<div style="display:flex;align-items:center;gap:11px;">${CHECK}<span style="font-size:14px;flex:1;">${label}</span></div>`;
}

/**
 * 컴프 report-preview(결제 전 목차 미리보기) 아트보드 마크업.
 * @param {object} ctx ctx 계약 참조
 * @returns {string}
 */
export function reportPreviewHtml(ctx) {
  const c = ctx || {};
  const sec = 'report.section';
  /* 목차 8항목 — 제목만(본문 0). 조합 항목은 · 구분자로 기존 키 합성. */
  const toc =
    tocRow(t(`${sec}.hero`)) +
    tocRow(t(`${sec}.breakdown`)) +
    tocRow(t(`${sec}.summary`)) +
    tocRow(`${t(`${sec}.strengths`)} · ${t(`${sec}.frictions`)}`) +
    tocRow(t('report.preview.itemPhases')) +
    tocRow(`${t(`${sec}.dialog`)} · ${t('report.reasons.title')}`) +
    tocRow(`${t(`${sec}.forecastWeek`)} / ${t(`${sec}.forecastMonth`)}`);
  // 친구 진입 변형(컴프 6g 우측 패널): 헤더/서브만 우정 맥락으로 교체 — 목차·가격·본문 동일.
  const title = c.title || t('report.title');
  const hero = c.hero || t('report.title');
  const subtitle = c.subtitle || t('report.subtitle');
  const eyebrow = c.eyebrow
    ? `<div style="font-size:12px;color:var(--token-good-fg);font-weight:700;letter-spacing:0.02em;margin-bottom:6px;">${esc(c.eyebrow)}</div>`
    : '';
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="padding:32px 24px 4px;display:flex;align-items:center;justify-content:space-between;"><button type="button" data-act="back" class="tap-hit" aria-label="${t('common.back')}" style="background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;font-size:24px;color:var(--color-text-muted);line-height:1;cursor:pointer;">‹</button><span style="font-size:13px;color:var(--color-text-muted);">${esc(title)}</span><span style="width:18px;"></span></div>
        <div style="padding:14px 24px 26px;display:flex;flex-direction:column;gap:18px;">
          <div>${eyebrow}<h1 style="font-size:24px;font-weight:600;margin:0 0 6px;letter-spacing:-0.02em;">${esc(hero)}</h1><div style="font-size:14px;color:var(--color-text-muted);">${esc(subtitle)}</div></div>
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;position:relative;overflow:hidden;">
            <div style="font-size:12px;color:var(--color-text-faint);font-weight:600;margin-bottom:14px;letter-spacing:0.02em;">${t('report.preview.title')}</div>
            <div style="display:flex;flex-direction:column;gap:11px;">
              ${toc}
              <div style="display:flex;align-items:center;gap:11px;"><span style="width:16px;height:16px;border-radius:50%;background:var(--token-mid-bg);display:inline-flex;align-items:center;justify-content:center;"><span style="width:3px;height:3px;border-radius:50%;background:var(--element-earth);"></span></span><span style="font-size:14px;flex:1;">${t('report.section.hourHabit')}</span><span style="font-size:11px;color:var(--element-earth);background:var(--token-mid-bg);padding:2px 8px;border-radius:999px;font-weight:600;">${t('report.hourHabit.badge')}</span></div>
            </div>
            <div style="position:absolute;left:0;right:0;bottom:0;height:60px;background:linear-gradient(rgba(255,255,255,0),var(--color-surface));"></div>
          </div>
          <div style="font-size:13px;color:var(--color-text-muted);line-height:1.6;text-align:center;">${t('report.preview.hint')}</div>
          <div style="display:flex;align-items:center;justify-content:center;gap:8px;font-size:12.5px;color:var(--color-text-faint);"><span style="position:relative;width:13px;height:14px;display:inline-block;"><span style="position:absolute;left:1px;bottom:0;width:11px;height:8px;border-radius:2px;background:var(--report-meta-faint);"></span><span style="position:absolute;left:3px;top:0;width:7px;height:8px;border:1.5px solid var(--report-meta-faint);border-bottom:none;border-radius:5px 5px 0 0;"></span></span>${t('report.preview.lockedTeaser')}</div>
          <button data-act="pay" style="width:100%;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;">${t('report.price', { price: esc(c.price) })}</button>
          <div style="font-size:12px;color:var(--color-text-faint);text-align:center;line-height:1.5;">${t(isStorageBlocked() ? 'error.storageBlocked' : 'report.deviceNoticeBinding')}</div>
        </div>
      </div>`;
}

/**
 * 컨테이너에 렌더 + data-act 배선.
 * @param {HTMLElement} container
 * @param {object} ctx reportPreviewHtml ctx 계약
 * @param {{onBack?:Function,onPay?:Function}} [handlers]
 */
export function mountReportPreview(container, ctx, handlers = {}) {
  container.innerHTML = reportPreviewHtml(ctx);
  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="back"]', handlers.onBack);
  wire('[data-act="pay"]', handlers.onPay);
}
