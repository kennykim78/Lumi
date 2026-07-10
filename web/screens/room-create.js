// W-B step3 역주입 — ROOM CREATE 새 모임 생성(컴프·room-create) 바인드 모듈. today.js 패턴 미러.
//
// 접근 = Option B(strangler). 승인된 컴프 마크업(room-create.static.js 픽셀 진실)을 소유하고,
// 고정 UI 라벨은 t() 로, 값(호스트 이니셜·생일·닉네임)은 ${ctx.*}(esc) 로 주입한다. 엔진 호출 0(폼).
// 호스트가 방을 만드는 진입(W7-1 party kind · api/room.php create 는 step4 onCreate 가 소유).
//
// 변환 규칙(room-create.static.js → 이 파일):
//   · 목업 값(태·1994. 07. 22) → ${ctx.*} (esc)
//   · 고정 UI 라벨 → ${t(EXISTING_KEY)} (하드코딩 한글 0 · 불변 #2)
//   · 인라인 hex(#fff CTA) → var(--color-on-primary) (인라인 hex 0)
//   · 태양 마스코트 = 컴프 인라인 SVG verbatim
//
// ── ctx 계약 (step4 라우터가 채움) ──────────────────────────────
//   hostInitial  string  호스트 아바타 이니셜(표시명 첫 글자)
//   hostBirth    string  표시용 생년월일 "1994. 07. 22"
//   nickname     string  부를 이름(선택 · 미입력은 힌트 대체는 step4 소관)
//
// mountRoomCreate(container, ctx, handlers): innerHTML → data-act 배선.
//   handlers = { onBack, onEditNickname, onCreate, onJoinCode }.
//   (step4: onCreate = api/room.php create → 대기실 · onJoinCode = 코드 합류 폼.) 여기선 호출만.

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
 * 컴프 room-create(새 모임 생성) 아트보드 마크업.
 * @param {object} ctx ctx 계약 참조
 * @returns {string}
 */
export function roomCreateHtml(ctx) {
  const c = ctx || {};
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="background:linear-gradient(var(--situation-party),rgba(249,232,214,0));padding:32px 24px 6px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><span data-act="back" style="font-size:24px;color:var(--color-text-muted);line-height:1;cursor:pointer;">‹</span><span style="font-size:13px;color:var(--color-text-muted);">${t('party.title')}</span><span style="width:18px;"></span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:12px;margin-top:6px;">
            <span style="position:relative;width:60px;height:60px;display:inline-block;"><svg viewBox="0 0 54 54" width="60" height="60"><line x1="27" y1="10.5" x2="27" y2="3" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="38.67" y1="15.33" x2="43.97" y2="10.03" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="43.5" y1="27" x2="51" y2="27" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="38.67" y1="38.67" x2="43.97" y2="43.97" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="27" y1="43.5" x2="27" y2="51" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="15.33" y1="38.67" x2="10.03" y2="43.97" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="10.5" y1="27" x2="3" y2="27" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="15.33" y1="15.33" x2="10.03" y2="10.03" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><circle cx="27" cy="27" r="16" fill="var(--mascot-sun-body)"/><circle cx="21.25" cy="24.25" r="2.25" fill="var(--mascot-sun-ink)"/><circle cx="32.25" cy="24.25" r="2.25" fill="var(--mascot-sun-ink)"/><ellipse cx="19" cy="30" rx="3" ry="2" fill="var(--mascot-sun-cheek)"/><ellipse cx="35" cy="30" rx="3" ry="2" fill="var(--mascot-sun-cheek)"/><path d="M22 27 Q27 33 32 27" fill="none" stroke="var(--mascot-sun-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
            <div style="text-align:center;"><h1 style="font-size:24px;font-weight:600;margin:0 0 6px;letter-spacing:-0.02em;">${t('party.title')}</h1><div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">${t('party.intro')}</div></div>
          </div>
        </div>
        <div style="padding:22px 24px 26px;display:flex;flex-direction:column;gap:16px;">
          <div style="background:var(--color-surface);border-radius:18px;padding:14px 18px;display:flex;align-items:center;gap:12px;">
            <div style="width:38px;height:38px;border-radius:50%;background:var(--token-mid-bg);color:var(--element-earth);display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:600;">${esc(c.hostInitial)}</div>
            <div style="flex:1;"><div style="font-size:15px;font-weight:600;">${t('party.hostLabel')}</div><div style="font-size:12px;color:var(--color-text-muted);margin-top:1px;">${esc(c.hostBirth)}</div></div>
            <span style="font-size:12px;color:var(--element-wood);background:var(--token-good-bg);padding:4px 10px;border-radius:999px;font-weight:600;">${t('party.myBirthBadge')}</span>
          </div>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:9px;">${t('birth.nickname')} <span style="color:var(--color-text-faint);">${t('common.optional')}</span></div>
            <div data-act="editNickname" role="button" style="background:var(--color-surface);border-radius:18px;padding:15px 20px;display:flex;align-items:center;cursor:pointer;"><span style="font-size:16px;flex:1;color:var(--color-text-faint);">${esc(c.nickname != null && c.nickname !== '' ? c.nickname : t('birth.nicknameShort'))}</span></div>
          </div>
          <div style="font-size:12px;color:var(--color-text-faint);text-align:center;">${t('party.hostBirthHint')}</div>
          <button data-act="create" style="width:100%;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;">${t('party.create')}</button>
          <div style="text-align:center;font-size:12px;color:var(--color-text-faint);margin-top:2px;">${t('party.haveCode')}</div>
          <button data-act="joinCode" style="width:100%;background:var(--color-surface);border:none;color:var(--color-text);font-size:15px;font-weight:600;padding:14px;border-radius:999px;cursor:pointer;">${t('party.join')}</button>
        </div>
      </div>`;
}

/**
 * 컨테이너에 렌더 + data-act 배선.
 * @param {HTMLElement} container
 * @param {object} ctx roomCreateHtml ctx 계약
 * @param {{onBack?:Function,onEditNickname?:Function,onCreate?:Function,onJoinCode?:Function}} [handlers]
 */
export function mountRoomCreate(container, ctx, handlers = {}) {
  container.innerHTML = roomCreateHtml(ctx);
  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="back"]', handlers.onBack);
  wire('[data-act="editNickname"]', handlers.onEditNickname);
  wire('[data-act="create"]', handlers.onCreate);
  wire('[data-act="joinCode"]', handlers.onJoinCode);
}
