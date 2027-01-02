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
//   hostName     string  표시명(부를 이름 · 기본 이름)
//   hostBirth    string  표시용 생년월일 "1994. 07. 22"
//   hostHour?    number  생시(선택 · 표시 미사용, 미래 슬롯)
//
// mountRoomCreate(container, ctx, handlers): innerHTML → data-act 배선.
//   handlers = { onBack, onEditInfo, onEditNickname, onCreate, onJoinCode }.
//   (step4: onCreate = api/room.php create → 대기실 · onJoinCode = 코드 합류 폼.) 여기선 호출만.
//   onEditInfo = 내 정보 수정(#/settings) · onEditNickname = 방 별명 편집. onEditInfo 는 신규 optional(회귀 0).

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
  const nickname = c.hostName != null && c.hostName !== '' ? esc(c.hostName) : t('birth.nicknameShort');
  // The "room is gone" notice sits above this full-bleed screen; drop the pull-up so it is not covered.
  return `<div class="room-create" style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <style>#app .form-note[role="alert"] + .screen-bleed:has(> .room-create) { margin-top: 0; }</style>
        <div class="room-create__head" style="background:linear-gradient(var(--situation-party),rgba(249,232,214,0));padding:30px 24px 8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><button type="button" data-act="back" class="tap-hit" aria-label="${t('common.back')}" style="background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;font-size:24px;color:var(--color-text-muted);line-height:1;cursor:pointer;">‹</button><span style="font-size:13px;color:var(--party-muted-text);font-weight:600;">${t('party.title')}</span><span style="width:18px;"></span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:14px;margin-top:6px;">
            <span style="position:relative;width:60px;height:60px;flex:none;display:inline-block;"><svg viewBox="0 0 54 54" width="60" height="60" role="img" aria-hidden="true"><line x1="27" y1="10.5" x2="27" y2="3" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/><line x1="38.67" y1="15.33" x2="43.97" y2="10.03" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/><line x1="43.5" y1="27" x2="51" y2="27" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/><line x1="38.67" y1="38.67" x2="43.97" y2="43.97" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/><line x1="27" y1="43.5" x2="27" y2="51" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/><line x1="15.33" y1="38.67" x2="10.03" y2="43.97" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/><line x1="10.5" y1="27" x2="3" y2="27" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/><line x1="15.33" y1="15.33" x2="10.03" y2="10.03" stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/><circle cx="27" cy="27" r="16" fill="var(--mascot-sun-body)"/><circle cx="21.25" cy="24.25" r="2.25" fill="var(--mascot-sun-ink)"/><circle cx="32.25" cy="24.25" r="2.25" fill="var(--mascot-sun-ink)"/><ellipse cx="19" cy="30" rx="3" ry="2" fill="var(--mascot-sun-cheek)"/><ellipse cx="35" cy="30" rx="3" ry="2" fill="var(--mascot-sun-cheek)"/><path d="M22 27 Q27 33 32 27" fill="none" stroke="var(--mascot-sun-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
            <div style="text-align:center;"><h1 style="font-size:23px;font-weight:600;margin:0 0 6px;letter-spacing:-0.02em;">${t('party.boardTitle')}</h1><div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">${t('party.intro')}</div></div>
          </div>
        </div>
        <div class="room-create__body" style="padding:20px 24px 26px;display:flex;flex-direction:column;gap:16px;">
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:9px;">${t('settings.myInfo')}</div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:14px 18px;display:flex;flex-wrap:wrap;align-items:center;gap:13px;">
              <div style="width:40px;height:40px;border-radius:50%;background:var(--token-mid-bg);color:var(--home-hero-cta-bg);display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:600;flex:none;">${esc(c.hostInitial)}</div>
              <div style="flex:1 1 90px;min-width:0;overflow-wrap:anywhere;"><div style="font-size:15px;font-weight:600;">${esc(c.hostName)} <span style="font-size:12px;color:var(--party-muted-text);background:var(--situation-party);padding:2px 8px;border-radius:999px;font-weight:600;margin-left:2px;">${t('party.hostBadge')}</span></div><div style="font-size:13px;color:var(--color-text-muted);margin-top:1px;">${esc(c.hostBirth)}</div></div>
              <button type="button" data-act="editInfo" class="tap-hit" style="margin:0 0 0 auto;background:none;border:none;padding:0;font:inherit;color:inherit;text-align:center;font-size:13px;color:var(--home-hero-cta-bg);font-weight:600;cursor:pointer;">${t('common.edit')}</button>
            </div>
          </div>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:9px;">${t('party.roomNickname')} <span style="color:var(--color-text-faint);">${t('common.optional')}</span></div>
            <button type="button" data-act="editNickname" style="background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;width:100%;box-sizing:border-box;background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:15px 20px;display:flex;flex-wrap:wrap;gap:0 8px;align-items:center;cursor:pointer;"><span style="font-size:16px;flex:1 1 4em;min-width:0;overflow-wrap:anywhere;">${nickname}</span><span style="font-size:13px;color:var(--color-text-faint);">${t('party.defaultNickname')}</span></button>
          </div>
          <div class="room-create__hint">${t('party.hostTtlHint')}</div>
          <button data-act="create" class="room-create__submit" aria-label="${c.creating ? t('party.creating') : t('party.create')}" aria-busy="${c.creating ? 'true' : 'false'}" ${c.creating ? 'disabled' : ''}>${c.creating ? '<span class="room-state-dots" aria-hidden="true"><i></i><i></i><i></i></span>' : ''}<span role="status" aria-live="polite">${c.creating ? t('party.creating') : t('party.create')}</span></button>
          <div data-role="createStatus" class="room-create__status" role="status" ${c.error ? '' : 'hidden'}><span class="room-create__error-icon" aria-hidden="true">!</span><span>${esc(c.error)}</span></div>
          <button data-act="joinCode" class="room-create__join" ${c.creating ? 'disabled' : ''} style="width:100%;background:var(--color-surface);border:1px solid var(--color-border);color:var(--color-text);font-size:15px;font-weight:600;padding:14px;border-radius:999px;cursor:pointer;">${t('party.codeInput')}</button>
        </div>
      </div>`;
}

/**
 * 컨테이너에 렌더 + data-act 배선.
 * @param {HTMLElement} container
 * @param {object} ctx roomCreateHtml ctx 계약
 * @param {{onBack?:Function,onEditInfo?:Function,onEditNickname?:Function,onCreate?:Function,onJoinCode?:Function}} [handlers]
 */
export function mountRoomCreate(container, ctx, handlers = {}) {
  container.innerHTML = roomCreateHtml(ctx);
  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="back"]', handlers.onBack);
  wire('[data-act="editInfo"]', handlers.onEditInfo);
  wire('[data-act="editNickname"]', handlers.onEditNickname);
  wire('[data-act="create"]', handlers.onCreate);
  wire('[data-act="joinCode"]', handlers.onJoinCode);
}
