// W-B step3 역주입 — ONBOARDING 내 정보(컴프 4b·onboarding-info) 바인드 모듈. today.js 패턴 미러.
//
// 접근 = Option B(strangler). 승인된 컴프 마크업(onboarding-info.static.js 픽셀 진실)을 소유하고,
// 고정 UI 라벨은 t() 로, 값(생일·이름·성별·생시)은 ${ctx.*}(esc) 로 주입한다. 엔진 호출 0(폼).
//
// 변환 규칙(onboarding-info.static.js → 이 파일):
//   · 목업 값(1997.03.15·나·선택 안 함·몰라요) → ${ctx.*} (esc HTML 이스케이프)
//   · 고정 UI 라벨 → ${t(EXISTING_KEY)} (하드코딩 한글 0 · 불변 #2)
//   · 인라인 hex(#fff CTA) → var(--color-on-primary) (tokens.css · 인라인 hex 0)
//
// ── ctx 계약 (step4 라우터가 채움) ──────────────────────────────
//   birth   string  표시용 생년월일 "1997.03.15" (미입력 = 힌트 대체는 step4 소관)
//   name    string  부르는 이름(기본 t('me') "나")
//   gender  string  성별 표시 라벨(미선택 = t('gender.unset'))
//   hour    string  태어난 시 표시 라벨(모름 = t('onboarding.hourUnknownValue'))
//
// mountOnboarding(container, ctx, handlers): innerHTML → data-act 배선.
//   handlers = { onEditBirth, onEditName, onEditGender, onEditHour, onStart }.
//   (step4 주입: 각 편집 컨트롤 열기 / onStart = setSelfBirth·confirmAge 후 홈.) 여기선 호출만.

import { t } from '../i18nClient.js';

/* ── HTML 이스케이프(값 XSS 가드 · today.js 패턴 정합) ── */
function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * 컴프 4b(내 정보) 아트보드 마크업.
 * @param {object} ctx ctx 계약 참조
 * @returns {string}
 */
export function onboardingHtml(ctx) {
  const c = ctx || {};
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="padding:44px 24px 28px;display:flex;flex-direction:column;gap:28px;">
          <h1 style="font-size:26px;font-weight:600;margin:0;letter-spacing:-0.02em;line-height:1.35;">${esc(t('onboarding.title'))}</h1>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:10px;">${t('birth.label')}</div>
            <div data-act="editBirth" role="button" style="background:var(--color-surface);border:1.5px solid var(--color-primary);border-radius:18px;padding:22px 20px;display:flex;align-items:baseline;gap:8px;cursor:pointer;">
              <span style="font-size:34px;font-weight:300;letter-spacing:0.02em;">${esc(c.birth)}</span>
              <span style="font-size:13px;color:var(--color-text-faint);margin-left:auto;">${t('onboarding.edit')}</span>
            </div>
          </div>
          <div style="background:var(--color-surface);border-radius:20px;">
            <div data-act="editName" role="button" style="padding:16px 20px;display:flex;align-items:center;cursor:pointer;"><span style="font-size:15px;flex:1;">${t('onboarding.nameRow')}</span><span style="font-size:15px;color:var(--color-text-muted);">${esc(c.name)}</span><span style="color:var(--color-text-faint);font-size:17px;margin-left:12px;">›</span></div>
            <div style="height:1px;background:var(--color-border);"></div>
            <div data-act="editGender" role="button" style="padding:16px 20px;display:flex;align-items:center;cursor:pointer;"><span style="font-size:15px;flex:1;">${t('onboarding.genderRow')}</span><span style="font-size:15px;color:var(--color-text-faint);">${esc(c.gender)}</span><span style="color:var(--color-text-faint);font-size:17px;margin-left:12px;">›</span></div>
            <div style="height:1px;background:var(--color-border);"></div>
            <div data-act="editHour" role="button" style="padding:16px 20px;display:flex;align-items:center;cursor:pointer;"><span style="font-size:15px;flex:1;">${t('onboarding.hourRow')}</span><span style="font-size:15px;color:var(--color-text-faint);">${esc(c.hour)}</span><span style="color:var(--color-text-faint);font-size:17px;margin-left:12px;">›</span></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:16px;margin-top:8px;">
            <div style="font-size:13px;color:var(--color-text-faint);text-align:center;">${t('onboarding.trust')}</div>
            <button data-act="start" style="width:100%;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;">${t('onboarding.cta')}</button>
          </div>
        </div>
      </div>`;
}

/**
 * 컨테이너에 렌더 + data-act 배선.
 * @param {HTMLElement} container
 * @param {object} ctx onboardingHtml ctx 계약
 * @param {{onEditBirth?:Function,onEditName?:Function,onEditGender?:Function,onEditHour?:Function,onStart?:Function}} [handlers]
 */
export function mountOnboarding(container, ctx, handlers = {}) {
  container.innerHTML = onboardingHtml(ctx);
  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="editBirth"]', handlers.onEditBirth);
  wire('[data-act="editName"]', handlers.onEditName);
  wire('[data-act="editGender"]', handlers.onEditGender);
  wire('[data-act="editHour"]', handlers.onEditHour);
  wire('[data-act="start"]', handlers.onStart);
}
