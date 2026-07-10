// W-B step3 역주입 — JOIN FORM 무설치 합류(컴프·join-form) 바인드 모듈. today.js 패턴 미러.
//
// 접근 = Option B(strangler). 승인된 컴프 마크업(join-form.static.js 픽셀 진실)을 소유하고,
// 고정 UI 라벨은 t() 로, 값(참여 코드·생일·닉네임)은 ${ctx.*}(esc) 로 주입한다. 엔진 호출 0(폼).
// 게스트 무설치 합류 진입(불변 #4 게스트 온보딩 면제 · public/join.html 규약).
//
// 변환 규칙(join-form.static.js → 이 파일):
//   · 목업 값(4826 19·1997.03.15·민수) → ${ctx.*} (esc)
//   · 고정 UI 라벨 → ${t(EXISTING_KEY)} (하드코딩 한글 0 · 불변 #2)
//   · 인라인 hex(#fff CTA) → var(--color-on-primary) (인라인 hex 0)
//   · "yeona.app/join" = 브랜드/URL 락업(splash.js ye●na 선례 · 번역 대상 아님) → 리터럴 보존
//   · 태양 마스코트 = 컴프 인라인 SVG verbatim(컴프 4화면 규칙: 공용 Mascot 미사용)
//
// ── ctx 계약 (step4 라우터가 채움) ──────────────────────────────
//   code      string  참여 코드 표시(딥링크/입력 · 예 "482619")
//   birth     string  표시용 생년월일 "1997.03.15"
//   nickname  string  부를 이름(선택 · 미입력은 힌트 대체는 step4 소관)
//
// mountJoinForm(container, ctx, handlers): innerHTML → data-act 배선.
//   handlers = { onEditBirth, onEditNickname, onJoin }. (step4: onJoin = api/room.php join.) 여기선 호출만.

import { t } from '../i18nClient.js';

/* ── HTML 이스케이프(값 XSS 가드) ── */
function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * 컴프 join-form(무설치 합류) 아트보드 마크업.
 * @param {object} ctx ctx 계약 참조
 * @returns {string}
 */
export function joinFormHtml(ctx) {
  const c = ctx || {};
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="background:linear-gradient(var(--situation-party),rgba(249,232,214,0));padding:16px 24px 6px;">
          <div style="display:flex;justify-content:center;margin-bottom:8px;"><span style="display:inline-flex;align-items:center;gap:7px;background:var(--color-surface);border-radius:999px;padding:6px 13px;font-family:ui-monospace,Menlo,monospace;font-size:12px;color:var(--color-text-muted);"><span style="width:11px;height:6px;border:1.6px solid var(--element-earth);border-radius:99px;transform:rotate(-40deg);display:inline-block;"></span>yeona.app/join</span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:12px;margin-top:6px;">
            <span style="position:relative;width:64px;height:64px;display:inline-block;"><svg viewBox="0 0 54 54" width="64" height="64"><line x1="27" y1="10.5" x2="27" y2="3" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="38.67" y1="15.33" x2="43.97" y2="10.03" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="43.5" y1="27" x2="51" y2="27" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="38.67" y1="38.67" x2="43.97" y2="43.97" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="27" y1="43.5" x2="27" y2="51" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="15.33" y1="38.67" x2="10.03" y2="43.97" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="10.5" y1="27" x2="3" y2="27" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="15.33" y1="15.33" x2="10.03" y2="10.03" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><circle cx="27" cy="27" r="16" fill="var(--mascot-sun-body)"/><circle cx="21.25" cy="24.25" r="2.25" fill="var(--mascot-sun-ink)"/><circle cx="32.25" cy="24.25" r="2.25" fill="var(--mascot-sun-ink)"/><ellipse cx="19" cy="30" rx="3" ry="2" fill="var(--mascot-sun-cheek)"/><ellipse cx="35" cy="30" rx="3" ry="2" fill="var(--mascot-sun-cheek)"/><path d="M22 27 Q27 33 32 27" fill="none" stroke="var(--mascot-sun-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
            <div style="text-align:center;"><h1 style="font-size:24px;font-weight:600;margin:0 0 6px;letter-spacing:-0.02em;">${t('join.title')}</h1><div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">${t('join.intro')}</div></div>
          </div>
        </div>
        <div style="padding:22px 24px 26px;display:flex;flex-direction:column;gap:18px;">
          <div style="display:flex;align-items:center;justify-content:center;gap:8px;font-size:12px;color:var(--color-text-faint);text-align:center;"><span style="width:5px;height:5px;border-radius:50%;background:var(--element-earth);flex:none;"></span>${t('party.ttlNotice')}</div>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:9px;">${t('join.codeInput')}</div>
            <div style="background:var(--color-surface);border:1.5px solid var(--color-border);border-radius:18px;padding:16px 20px;display:flex;justify-content:center;gap:12px;">
              <span style="font-family:ui-monospace,Menlo,monospace;font-size:30px;font-weight:500;letter-spacing:0.12em;color:var(--color-text);">${esc(c.code)}</span>
            </div>
          </div>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:9px;">${t('birth.label')}</div>
            <div data-act="editBirth" role="button" style="background:var(--color-surface);border:1.5px solid var(--color-primary);border-radius:18px;padding:18px 20px;display:flex;align-items:baseline;gap:8px;cursor:pointer;">
              <span style="font-size:30px;font-weight:300;letter-spacing:0.02em;">${esc(c.birth)}</span>
              <span style="font-size:13px;color:var(--color-text-faint);margin-left:auto;">${t('onboarding.edit')}</span>
            </div>
          </div>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:9px;">${t('birth.nickname')} <span style="color:var(--color-text-faint);">${t('common.optional')}</span></div>
            <div data-act="editNickname" role="button" style="background:var(--color-surface);border-radius:18px;padding:15px 20px;display:flex;align-items:center;cursor:pointer;">
              <span style="font-size:16px;flex:1;">${esc(c.nickname)}</span><span style="font-size:13px;color:var(--color-text-faint);">${t('birth.nicknameShort')}</span>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:14px;margin-top:4px;">
            <div style="font-size:12px;color:var(--color-text-faint);text-align:center;">${t('join.privacyNote')}</div>
            <button data-act="join" style="width:100%;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;">${t('join.submit')}</button>
          </div>
        </div>
      </div>`;
}

/**
 * 컨테이너에 렌더 + data-act 배선.
 * @param {HTMLElement} container
 * @param {object} ctx joinFormHtml ctx 계약
 * @param {{onEditBirth?:Function,onEditNickname?:Function,onJoin?:Function}} [handlers]
 */
export function mountJoinForm(container, ctx, handlers = {}) {
  container.innerHTML = joinFormHtml(ctx);
  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="editBirth"]', handlers.onEditBirth);
  wire('[data-act="editNickname"]', handlers.onEditNickname);
  wire('[data-act="join"]', handlers.onJoin);
}
