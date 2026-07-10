// W-D step3 역주입 — ROOM WAITING 호스트 대기실(컴프·room-waiting) 바인드 모듈. room-solo.js 패턴 미러.
//
// 접근 = Option B(strangler). 승인된 컴프 마크업(room-waiting.static.js 픽셀 진실)을 소유하고,
// 고정 UI 라벨은 t() 로, 값(코드·로스터·소환)은 ${ctx.*}(esc) 로 주입한다. 엔진 호출 0(표시).
// 호스트가 코드/QR 공유 → 참가자 합류를 2~3초 폴링으로 기다리는 대기실(B3 케미 보드 루프).
// 폴링 자체는 ui/poller 가 담당 · 이 화면은 poller 상태(members·count)를 ctx 로 받아 렌더만.
//
// 변환 규칙(room-waiting.static.js → 이 파일):
//   · 목업 값(482619·태호/민수/예나·3명·뱀·화(火)) → ${ctx.*}(esc) / summon.line 슬롯 {zodiac}{element}
//   · 고정 UI 라벨 → ${t(EXISTING_KEY)} (하드코딩 한글 0 · 불변 #2)
//   · 인라인 hex(QR quiet white·토글 knob) → var(--color-surface) · CTA white → var(--color-on-primary)
//   · QR = 컴프 플레이스홀더 SVG(step4 라우터가 qr.js 로 실 QR 주입 · 여기선 픽셀 자리표시)
//   · 태양 마스코트 = 컴프 인라인 SVG verbatim
//
// ── ctx 계약 (step4 라우터가 채움) ──────────────────────────────
//   code     string   참여 코드 표시 (예 "482619")
//   members  Array<{initial,name,isHost}>  현재 로스터(poller get 결과)
//   count    number   합류 인원(미지정 시 members.length)
//   summon   {zodiac,element}  호스트 최고 케미(summon.line 슬롯 · 미지정 시 소환 카드 생략)
//
// mountRoomWaiting(container, ctx, handlers): innerHTML → data-act 배선.
//   handlers = { onShareInvite, onToggleSpicy, onOpenBoard, onSummon }. 여기선 호출만.
//   (poller/재시도(onPoke)·결제(onPay)는 이 화면 마크업 밖 — ConnectionBanner/별 화면 소관.)
//
// ⚠️ i18n 갭(step4/i18n-agent 가 ko·vi 동시 추가): party.hostBadge = "호스트"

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

/* 아바타 팔레트(컴프 색 순환 · 토큰만). host 행은 index 0(태=mid/earth). */
const AVATARS = [
  { bg: 'var(--token-mid-bg)', fg: 'var(--element-earth)' },
  { bg: 'var(--token-good-bg)', fg: 'var(--element-wood)' },
  { bg: 'var(--token-caution-bg)', fg: 'var(--token-caution-fg)' },
  { bg: 'var(--situation-bored)', fg: 'var(--illus-number-label)' },
];

/** 로스터 한 행(아바타 + 이름 + 호스트 배지). */
function roomRosterRow(m, i) {
  const av = AVATARS[i % AVATARS.length];
  const badge = m && m.isHost
    ? ` <span style="font-size:12px;color:var(--color-text-muted);background:var(--situation-party);padding:2px 8px;border-radius:999px;font-weight:600;margin-left:4px;">${t('party.hostBadge')}</span>`
    : '';
  return `<div style="display:flex;align-items:center;gap:12px;"><div style="width:38px;height:38px;border-radius:50%;background:${av.bg};color:${av.fg};display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:600;">${esc(m && m.initial)}</div><span style="font-size:15px;font-weight:500;flex:1;">${esc(m && m.name)}${badge}</span></div>`;
}

/** 태양 마스코트(소환 카드용 · 컴프 verbatim). */
const SUMMON_SUN = `<svg viewBox="0 0 54 54" width="32" height="32"><line x1="27" y1="10.5" x2="27" y2="3" stroke="var(--illus-curry-body)" stroke-width="3" stroke-linecap="round"/><line x1="38.67" y1="15.33" x2="43.97" y2="10.03" stroke="var(--illus-curry-body)" stroke-width="3" stroke-linecap="round"/><line x1="43.5" y1="27" x2="51" y2="27" stroke="var(--illus-curry-body)" stroke-width="3" stroke-linecap="round"/><line x1="38.67" y1="38.67" x2="43.97" y2="43.97" stroke="var(--illus-curry-body)" stroke-width="3" stroke-linecap="round"/><line x1="27" y1="43.5" x2="27" y2="51" stroke="var(--illus-curry-body)" stroke-width="3" stroke-linecap="round"/><line x1="15.33" y1="38.67" x2="10.03" y2="43.97" stroke="var(--illus-curry-body)" stroke-width="3" stroke-linecap="round"/><line x1="10.5" y1="27" x2="3" y2="27" stroke="var(--illus-curry-body)" stroke-width="3" stroke-linecap="round"/><line x1="15.33" y1="15.33" x2="10.03" y2="10.03" stroke="var(--illus-curry-body)" stroke-width="3" stroke-linecap="round"/><circle cx="27" cy="27" r="16" fill="var(--mascot-sun-body)"/><circle cx="21.25" cy="24.25" r="2.25" fill="var(--mascot-sun-ink)"/><circle cx="32.25" cy="24.25" r="2.25" fill="var(--mascot-sun-ink)"/><path d="M22 28 Q27 33 32 28" fill="none" stroke="var(--mascot-sun-ink)" stroke-width="2" stroke-linecap="round"/></svg>`;

/** QR 플레이스홀더(step4 실 QR 주입 · quiet 모듈 = var(--color-surface)). */
const QR_SVG = `<svg width="116" height="116" viewBox="0 0 116 116" style="display:block;"><g fill="var(--color-text)"><path d="M8 8h30v30h-30z"/><rect x="14" y="14" width="18" height="18" fill="var(--color-surface)"/><rect x="19" y="19" width="8" height="8"/><path d="M78 8h30v30h-30z"/><rect x="84" y="14" width="18" height="18" fill="var(--color-surface)"/><rect x="89" y="19" width="8" height="8"/><path d="M8 78h30v30h-30z"/><rect x="14" y="84" width="18" height="18" fill="var(--color-surface)"/><rect x="19" y="89" width="8" height="8"/><rect x="50" y="10" width="6" height="6"/><rect x="60" y="10" width="6" height="6"/><rect x="50" y="20" width="6" height="6"/><rect x="66" y="24" width="6" height="6"/><rect x="10" y="50" width="6" height="6"/><rect x="20" y="50" width="6" height="6"/><rect x="10" y="62" width="6" height="6"/><rect x="24" y="66" width="6" height="6"/><rect x="50" y="50" width="6" height="6"/><rect x="62" y="50" width="6" height="6"/><rect x="72" y="56" width="6" height="6"/><rect x="88" y="52" width="6" height="6"/><rect x="98" y="60" width="6" height="6"/><rect x="52" y="62" width="6" height="6"/><rect x="60" y="72" width="6" height="6"/><rect x="74" y="72" width="6" height="6"/><rect x="86" y="78" width="6" height="6"/><rect x="98" y="88" width="6" height="6"/><rect x="52" y="86" width="6" height="6"/><rect x="66" y="90" width="6" height="6"/><rect x="78" y="96" width="6" height="6"/><rect x="90" y="98" width="6" height="6"/><rect x="60" y="100" width="6" height="6"/></g></svg>`;

/**
 * 컴프 room-waiting(호스트 대기실) 아트보드 마크업.
 * @param {object} ctx ctx 계약 참조
 * @returns {string}
 */
export function roomWaitingHtml(ctx) {
  const c = ctx || {};
  const members = Array.isArray(c.members) ? c.members : [];
  const count = c.count != null ? c.count : members.length;
  const roster = members.map(roomRosterRow).join('');
  const summon = c.summon && (c.summon.zodiac != null || c.summon.element != null)
    ? `<div data-act="summon" role="button" style="background:var(--situation-party);border-radius:18px;padding:15px 18px;display:flex;align-items:center;gap:12px;cursor:pointer;">
            <span style="position:relative;width:32px;height:32px;display:inline-block;">${SUMMON_SUN}</span>
            <div style="flex:1;"><div style="font-size:14px;font-weight:600;color:var(--mascot-sun-ink);">${t('summon.waitCta')}</div><div style="font-size:12px;color:var(--color-text-muted);margin-top:2px;">${t('summon.line', { zodiac: esc(c.summon.zodiac), element: esc(c.summon.element) })}</div></div>
            <span style="color:var(--element-earth);font-size:17px;">›</span>
          </div>`
    : '';
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="padding:26px 24px 24px;display:flex;flex-direction:column;gap:18px;">
          <div style="background:var(--color-surface);border-radius:22px;padding:22px;display:flex;flex-direction:column;align-items:center;gap:14px;">
            <div style="font-size:13px;color:var(--color-text-muted);">${t('party.codeLabel')}</div>
            <div style="font-family:ui-monospace,Menlo,monospace;font-size:40px;font-weight:500;letter-spacing:0.16em;line-height:1;">${esc(c.code)}</div>
            <div style="background:var(--color-surface);border-radius:16px;padding:10px;">${QR_SVG}</div>
            <button data-act="shareInvite" style="width:100%;background:var(--color-surface);color:var(--color-text);font-size:14px;font-weight:600;padding:12px;border-radius:999px;cursor:pointer;">${t('party.shareLink')}</button>
            <div style="font-size:12px;color:var(--color-text-faint);text-align:center;">${t('party.qrHint')}<br>${t('party.ttlNotice')}</div>
          </div>
          <div style="background:var(--color-surface);border-radius:20px;padding:18px 20px;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;"><span style="font-size:15px;font-weight:600;">${t('party.rosterTitle')}</span><span style="font-size:12px;color:var(--color-text-muted);background:var(--situation-party);padding:3px 10px;border-radius:999px;font-weight:600;">${t('party.rosterCount', { count })}</span></div>
            <div style="display:flex;flex-direction:column;gap:12px;">${roster}</div>
          </div>
          <div data-act="toggleSpicy" role="button" style="background:var(--color-surface);border-radius:18px;padding:14px 18px;display:flex;align-items:center;gap:14px;cursor:pointer;"><div style="flex:1;"><div style="font-size:15px;font-weight:500;">${t('party.closeFriends')}</div><div style="font-size:12px;color:var(--color-text-faint);margin-top:2px;">${t('party.closeFriendsHint')}</div></div><span style="width:44px;height:26px;border-radius:999px;background:var(--color-surface-alt);position:relative;"><span style="position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:var(--color-surface);box-shadow:0 1px 2px rgba(0,0,0,0.12);"></span></span></div>
          <button data-act="openBoard" style="width:100%;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;">${t('party.openBoard')}</button>
          ${summon}
        </div>
      </div>`;
}

/**
 * 컨테이너에 렌더 + data-act 배선.
 * @param {HTMLElement} container
 * @param {object} ctx roomWaitingHtml ctx 계약
 * @param {{onShareInvite?:Function,onToggleSpicy?:Function,onOpenBoard?:Function,onSummon?:Function}} [handlers]
 */
export function mountRoomWaiting(container, ctx, handlers = {}) {
  container.innerHTML = roomWaitingHtml(ctx);
  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="shareInvite"]', handlers.onShareInvite);
  wire('[data-act="toggleSpicy"]', handlers.onToggleSpicy);
  wire('[data-act="openBoard"]', handlers.onOpenBoard);
  wire('[data-act="summon"]', handlers.onSummon);
}
