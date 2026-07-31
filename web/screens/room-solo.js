// W-B step3 역주입 — ROOM SOLO 혼자 시작(컴프·room-solo) 바인드 모듈. today.js 패턴 미러.
//
// 접근 = Option B(strangler). 승인된 컴프 마크업(room-solo.static.js 픽셀 진실)을 소유하고,
// 고정 UI 라벨은 t() 로, 값(케미 유형·코드)은 ${ctx.*}(esc) 로 주입한다. 엔진 호출 0(표시).
// 소개팅 소프트 잠금 진입(F2): 본인만 방 생성 → 반쪽 결과 즉시 + 상대 초대 QR/코드 대기.
//
// 변환 규칙(room-solo.static.js → 이 파일):
//   · 목업 값(뱀·화(火)·371508) → ${ctx.*}(esc) / summon.selfTail 슬롯 {zodiac}{element}
//   · 고정 UI 라벨 → ${t(EXISTING_KEY)} (하드코딩 한글 0 · 불변 #2)
//   · 인라인 hex(#fff CTA) → var(--color-on-primary) · QR quiet 모듈(#fff) → var(--color-surface)
//   · QR = 컴프 플레이스홀더 SVG(step4 라우터가 qr.js 로 실 QR 주입 · 여기선 픽셀 자리표시)
//   · 하트 마스코트 = 컴프 인라인 SVG verbatim
//
// ── ctx 계약 (step4 라우터가 채움) ──────────────────────────────
//   zodiac    string  최고 케미 띠 라벨 (summon.selfTail 슬롯)
//   element   string  최고 케미 오행 라벨 (summon.selfTail 슬롯)
//   code      string  참여 코드 표시 (예 "371508")
//   situation string?  'date'|'bond'|null — 소프트잠금은 소개팅·친목 양쪽에서 진입한다.
//                      ★ 그라데이션 토큰(--situation-*)과 상단 태그 라벨만 분기(레이아웃·구조는 컴프 그대로).
//                      미지정 = 컴프 기본(소개팅 로즈) → 회귀 0.
//
// mountRoomSolo(container, ctx, handlers): innerHTML → data-act 배선 → refs 반환.
//   handlers = { onBack, onShareInvite }. (step4: onShareInvite = 초대 링크 공유.)
//   반환 { qrHost, inviteEl } — step4 라우터가 qrHost 에 실 QR 주입(플레이스홀더 교체·room-waiting 선례),
//   inviteEl = 초대 카드(코드·QR·공유) 노드 = 티저 잠금 탭의 스크롤 타깃.

import { t } from '../i18nClient.js';

/* 상황별 헤더 그라데이션(--situation-* 토큰 + 컴프 페이드 tail) · 태그 라벨. 컴프 기본 = date. */
const SITUATION_HEAD = {
  date: { grad: 'linear-gradient(var(--situation-date),rgba(248,227,234,0))', tagKey: 'couple.titleDate' },
  bond: { grad: 'linear-gradient(var(--situation-bond),rgba(230,240,226,0))', tagKey: 'couple.titleBond' },
};
function headOf(situation) {
  return SITUATION_HEAD[String(situation || '')] || SITUATION_HEAD.date;
}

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
 * 컴프 room-solo(혼자 시작 · 반쪽 잠금) 아트보드 마크업.
 * @param {object} ctx ctx 계약 참조
 * @returns {string}
 */
export function roomSoloHtml(ctx) {
  const c = ctx || {};
  const head = headOf(c.situation);
  const tail = t('summon.selfTail', { zodiac: esc(c.zodiac), element: esc(c.element) });
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="background:${head.grad};padding:30px 24px 6px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><button type="button" data-act="back" class="tap-hit" aria-label="${t('common.back')}" style="background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;font-size:24px;color:var(--color-text-muted);line-height:1;cursor:pointer;">‹</button><span style="font-size:13px;color:var(--color-text-muted);">${t(head.tagKey)}</span><span style="width:18px;"></span></div>
        </div>
        <div style="padding:14px 24px 26px;display:flex;flex-direction:column;gap:18px;">
          <div style="font-size:18px;font-weight:600;letter-spacing:-0.02em;">${t('couple.halfResult')}</div>
          <!-- half-result summon teaser -->
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;padding:20px;display:flex;align-items:center;gap:16px;">
            <span style="position:relative;width:56px;height:56px;flex:none;display:inline-block;"><svg viewBox="0 0 54 54" width="56" height="56"><circle cx="25" cy="4" r="3" fill="var(--mascot-heart-body)"/><circle cx="29" cy="4" r="3" fill="var(--mascot-heart-body)"/><rect x="24" y="4" width="6" height="6" rx="1" transform="rotate(45 27 7)" fill="var(--mascot-heart-body)"/><circle cx="27" cy="32" r="20" fill="var(--mascot-heart-body)"/><circle cx="19.5" cy="30.5" r="2.5" fill="var(--mascot-heart-ink)"/><circle cx="34.5" cy="30.5" r="2.5" fill="var(--mascot-heart-ink)"/><ellipse cx="15" cy="35.5" rx="4" ry="2.5" fill="var(--mascot-heart-cheek)"/><ellipse cx="39" cy="35.5" rx="4" ry="2.5" fill="var(--mascot-heart-cheek)"/><path d="M23 36 Q27 40 31 36" fill="none" stroke="var(--mascot-heart-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
            <div style="flex:1;"><div style="font-size:13px;color:var(--color-text-muted);margin-bottom:4px;">${t('summon.selfType')}</div><div style="font-size:17px;font-weight:600;line-height:1.4;">${t('summon.selfLead')}<br><span style="color:var(--token-caution-fg);">${tail}</span></div></div>
          </div>
          <div style="font-size:13.5px;color:var(--color-text-muted);line-height:1.6;text-align:center;">${t('couple.locked')}</div>
          <!-- partner invite QR/code -->
          <div data-role="invite" style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:22px;padding:22px;display:flex;flex-direction:column;align-items:center;gap:12px;">
            <div style="font-size:13px;color:var(--color-text-muted);">${t('party.codeLabel')}</div>
            <div style="font-family:ui-monospace,Menlo,monospace;font-size:34px;font-weight:500;letter-spacing:0.14em;line-height:1;">${esc(c.code)}</div>
            <div data-region="qr" style="background:var(--color-surface);border:1px solid var(--room-qr-box-border);border-radius:14px;padding:9px;">
              <svg width="96" height="96" viewBox="0 0 116 116" style="display:block;"><g fill="var(--color-text)"><path d="M8 8h30v30h-30z"/><rect x="14" y="14" width="18" height="18" fill="var(--color-surface)"/><rect x="19" y="19" width="8" height="8"/><path d="M78 8h30v30h-30z"/><rect x="84" y="14" width="18" height="18" fill="var(--color-surface)"/><rect x="89" y="19" width="8" height="8"/><path d="M8 78h30v30h-30z"/><rect x="14" y="84" width="18" height="18" fill="var(--color-surface)"/><rect x="19" y="89" width="8" height="8"/><rect x="50" y="10" width="6" height="6"/><rect x="60" y="10" width="6" height="6"/><rect x="50" y="20" width="6" height="6"/><rect x="66" y="24" width="6" height="6"/><rect x="10" y="50" width="6" height="6"/><rect x="20" y="50" width="6" height="6"/><rect x="10" y="62" width="6" height="6"/><rect x="24" y="66" width="6" height="6"/><rect x="50" y="50" width="6" height="6"/><rect x="62" y="50" width="6" height="6"/><rect x="72" y="56" width="6" height="6"/><rect x="88" y="52" width="6" height="6"/><rect x="98" y="60" width="6" height="6"/><rect x="52" y="62" width="6" height="6"/><rect x="60" y="72" width="6" height="6"/><rect x="74" y="72" width="6" height="6"/><rect x="86" y="78" width="6" height="6"/><rect x="98" y="88" width="6" height="6"/><rect x="52" y="86" width="6" height="6"/><rect x="66" y="90" width="6" height="6"/><rect x="78" y="96" width="6" height="6"/><rect x="90" y="98" width="6" height="6"/><rect x="60" y="100" width="6" height="6"/></g></svg>
            </div>
            <button data-act="shareInvite" style="width:100%;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:15px;font-weight:600;padding:14px;border-radius:999px;cursor:pointer;margin-top:2px;">${t('party.shareLink')}</button>
            <div style="font-size:12px;color:var(--color-text-faint);text-align:center;">${t('couple.inviteHint')}</div>
          </div>
          <div style="display:flex;align-items:center;justify-content:center;gap:8px;font-size:13px;color:var(--color-text-faint);"><span style="display:flex;gap:3px;"><span style="width:5px;height:5px;border-radius:50%;background:var(--friend-gender-unset-ring);animation:yeonaPulse 1.2s ease-in-out infinite;"></span><span style="width:5px;height:5px;border-radius:50%;background:var(--friend-gender-unset-ring);animation:yeonaPulse 1.2s ease-in-out infinite .2s;"></span><span style="width:5px;height:5px;border-radius:50%;background:var(--friend-gender-unset-ring);animation:yeonaPulse 1.2s ease-in-out infinite .4s;"></span></span>${t('couple.waitingPartner')}</div>
        </div>
      </div>`;
}

/**
 * 컨테이너에 렌더 + data-act 배선.
 * @param {HTMLElement} container
 * @param {object} ctx roomSoloHtml ctx 계약
 * @param {{onBack?:Function,onShareInvite?:Function}} [handlers]
 * @returns {{qrHost:HTMLElement|null, inviteEl:HTMLElement|null}} 실 QR 주입·스크롤 타깃 refs
 */
export function mountRoomSolo(container, ctx, handlers = {}) {
  container.innerHTML = roomSoloHtml(ctx);
  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="back"]', handlers.onBack);
  wire('[data-act="shareInvite"]', handlers.onShareInvite);
  return {
    qrHost: container.querySelector('[data-region="qr"]'),
    inviteEl: container.querySelector('[data-role="invite"]'),
  };
}
