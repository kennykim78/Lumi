// W-D step3 역주입 — ROOM WAITING 호스트 대기실(컴프·room-waiting) 바인드 모듈. room-solo.js 패턴 미러.
//
// 접근 = Option B(strangler). 승인된 컴프 마크업(room-waiting.static.js 픽셀 진실)을 소유하고,
// 고정 UI 라벨은 t() 로, 값(코드·로스터)은 ${ctx.*}(esc) 로 주입한다. 엔진 호출 0(표시).
// 호스트가 코드/QR 공유 → 참가자 합류를 2~3초 폴링으로 기다리는 대기실(B3 케미 보드 루프).
// 폴링 자체는 ui/poller 가 담당 · 이 화면은 poller 상태(members·count)를 ctx 로 받아 렌더만.
//
// 변환 규칙(room-waiting.static.js → 이 파일):
//   · 목업 값(482619·태호/민수/예나·3명) → ${ctx.*}(esc)
//   · 고정 UI 라벨 → ${t(EXISTING_KEY)} (하드코딩 한글 0 · 불변 #2)
//   · 인라인 hex(QR quiet white·토글 knob) → var(--color-surface) · CTA white → var(--color-on-primary)
//   · QR = 컴프 플레이스홀더 SVG(step4 라우터가 qr.js 로 실 QR 주입 · 여기선 픽셀 자리표시)
//
// ── ctx 계약 (step4 라우터가 채움) ──────────────────────────────
//   code     string   참여 코드 표시 (예 "482619")
//   members  Array<{initial,name,isHost}>  현재 로스터(poller get 결과)
//   count    number   호환 인자. 표시 인원은 항상 members.length(RC39 B4).
//   (summon 이 넘어와도 읽지 않는다 — 소환 상자는 REC_BUILD_1224 B4 에서 뺐다.)
//
// mountRoomWaiting(container, ctx, handlers): innerHTML → data-act 배선(이벤트 위임).
//   handlers = { onShareInvite, onToggleSpicy, onOpenBoard }. 여기선 호출만.
//   (poller/재시도(onPoke)·결제(onPay)는 이 화면 마크업 밖 — ConnectionBanner/별 화면 소관.)
//   ★ 반환 API(6b 재설계 배선) — 라이브 대기실은 폴링으로 로스터/카운트가 실시간 갱신되고
//     spicy 토글은 상태(knob)를 반영해야 하므로, 셸은 1회 렌더하되 반응 영역만 패치한다:
//       update({members,count})  로스터·카운트 영역만 재렌더(셸/토글/QR/버튼 불변)
//       setSpicy(on)                    친한친구 토글 knob·트랙·aria 상태 반영
//       lockSpicy()                     보드를 연 뒤 토글 잠금(disabled · 안내 줄 교체)
//       { qrHost, openBtn, toggleEl }   실 QR 주입·보드열기 게이트·매운맛 옵트아웃 숨김용 ref
//     data-act 는 컨테이너 위임.
//
// ⚠️ i18n 갭(step4/i18n-agent 가 ko·vi 동시 추가): party.hostBadge = "호스트"

import { t } from '../i18nClient.js';
import { SEAT_CSS, waitingRow, seatRow, roomHeadHtml, goBack, countInner } from './join-waiting.js';

/* ── HTML 이스케이프(값 XSS 가드) ── */
function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const FLAME = '<svg viewBox="0 0 48 48" width="30" height="30" aria-hidden="true" style="flex:none"><path d="M24 4q14 13 14 25 0 14-14 14T10 29q0-7 5-12 2 5 5 5 5-7 4-18Z" fill="var(--mascot-sun-cheek)"/><path d="M24 24q7 7 7 12 0 6-7 6t-7-6q0-5 7-12Z" fill="var(--wood)"/></svg>';

/** Frame 168: QR beside the code, seats like the guest screen, one primary button when play is shown. */
const HOST_CSS = `<style>
.room-waiting__card { padding: 16px !important; }
.room-waiting .room-waiting__body { padding-top: 14px !important; padding-inline: 20px !important; }
.room-waiting__title { margin: 0; font-size: 22px; line-height: 31px; font-weight: 600; text-align: center; word-break: keep-all; }
#app .room-waiting .room-waiting__share { width: auto !important; align-self: center; border: 0 !important; background: none !important; color: var(--color-text-muted) !important; text-decoration: underline; }
.room-waiting__codes { display: flex; flex-direction: column; align-items: center; gap: 8px; }
.room-waiting__entry { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 14px 20px; max-width: 100%; }
.room-waiting [data-region="qr"] { padding: 0 !important; border: 0 !important; }
.room-waiting [data-region="qr"] canvas { display: block; width: 112px !important; height: 112px !important; max-width: 100%; }
#app .room-waiting .room-waiting__code { font-family: ui-monospace, Menlo, Consolas, monospace !important; font-size: 27px !important; line-height: 1.2 !important; font-weight: 600 !important; letter-spacing: 0.06em !important; }
.room-waiting [role="switch"] { min-height: 58px; padding: 6px 14px !important; gap: 10px !important; }
.room-waiting [role="switch"] > div > div:first-child { font-weight: 600 !important; }
.room-waiting [aria-checked="false"] [data-role="track"] { background: var(--color-border-strong) !important; }
/* Narrower than 360: a smaller QR and tighter spacing keep the code beside it (mock-group frame 168). Too narrow still wraps. */
@media (max-width: 359px) {
  .room-waiting__card { padding: 16px 8px !important; }
  .room-waiting__entry { gap: 8px; }
  .room-waiting [data-region="qr"] canvas { width: 100px !important; height: 100px !important; }
}
.room-waiting__play:not([hidden]) ~ .room-waiting__open:not([aria-disabled="true"]) { min-height: 44px; padding: 8px 14px !important; background: none !important; color: var(--color-text-muted) !important; border: 0 !important; font-size: 14px !important; text-decoration: underline; text-underline-offset: 4px; width: auto !important; }
/* The two text links share one line, so the fixed dock covers less of the room. */
#app .room-waiting .room-waiting__dock { flex-direction: row; flex-wrap: wrap; justify-content: center; gap: 4px; padding-inline: 20px; padding-bottom: 8px; }
#app .room-waiting .room-waiting__share { font-weight: 400 !important; }
.room-waiting__dock > .room-waiting__reason, .room-waiting__dock > .room-waiting__play { flex: 0 0 100%; }
/* Short phones: tighter spacing keeps the close friends row above the dock with up to four people. */
@media (max-height: 820px) {
  #app .room-waiting .room-waiting__body { padding-top: 10px !important; gap: 10px !important; }
  #app .room-waiting .room-waiting__card { padding-block: 12px !important; gap: 8px !important; }
  #app .room-waiting .jw-seats.party-roster { padding-block: 10px; }
  /* Four people and the open place keep one row where it fits, instead of a second row under the dock. */
  #app .room-waiting .jw-seats .party-roster__list:has(> :nth-child(5):last-child) { grid-template-columns: repeat(auto-fill, minmax(min(3.9em, 100%), 1fr)); }
}
</style>`;

/** QR 플레이스홀더(step4 실 QR 주입 · quiet 모듈 = var(--color-surface)). */
const QR_SVG = `<svg width="116" height="116" viewBox="0 0 116 116" style="display:block;"><g fill="var(--color-text)"><path d="M8 8h30v30h-30z"/><rect x="14" y="14" width="18" height="18" fill="var(--color-surface)"/><rect x="19" y="19" width="8" height="8"/><path d="M78 8h30v30h-30z"/><rect x="84" y="14" width="18" height="18" fill="var(--color-surface)"/><rect x="89" y="19" width="8" height="8"/><path d="M8 78h30v30h-30z"/><rect x="14" y="84" width="18" height="18" fill="var(--color-surface)"/><rect x="19" y="89" width="8" height="8"/><rect x="50" y="10" width="6" height="6"/><rect x="60" y="10" width="6" height="6"/><rect x="50" y="20" width="6" height="6"/><rect x="66" y="24" width="6" height="6"/><rect x="10" y="50" width="6" height="6"/><rect x="20" y="50" width="6" height="6"/><rect x="10" y="62" width="6" height="6"/><rect x="24" y="66" width="6" height="6"/><rect x="50" y="50" width="6" height="6"/><rect x="62" y="50" width="6" height="6"/><rect x="72" y="56" width="6" height="6"/><rect x="88" y="52" width="6" height="6"/><rect x="98" y="60" width="6" height="6"/><rect x="52" y="62" width="6" height="6"/><rect x="60" y="72" width="6" height="6"/><rect x="74" y="72" width="6" height="6"/><rect x="86" y="78" width="6" height="6"/><rect x="98" y="88" width="6" height="6"/><rect x="52" y="86" width="6" height="6"/><rect x="66" y="90" width="6" height="6"/><rect x="78" y="96" width="6" height="6"/><rect x="90" y="98" width="6" height="6"/><rect x="60" y="100" width="6" height="6"/></g></svg>`;

const rosterOf = (members) => members.map((m, i) => seatRow(m, i, m?.isHost, 0.69)).join('') + waitingRow(members.length);

/**
 * 컴프 room-waiting(호스트 대기실) 아트보드 마크업.
 * 반응 영역은 data-region 표식(roster·count)을 달아 update()가 패치한다.
 * @param {object} ctx ctx 계약 참조
 * @returns {string}
 */
export function roomWaitingHtml(ctx) {
  const c = ctx || {};
  const members = Array.isArray(c.members) ? c.members : [];
  const count = members.length;
  const roster = rosterOf(members);
  const dockPad = `padding-bottom:${c.play ? 240 : 160}px !important;`; // room for the fixed dock
  const pill = '<span data-region="count" data-role="rosterCount" class="party-roster__count jw-count">' + countInner(count) + '</span>';
  return `<div class="room-waiting" style="background:linear-gradient(180deg,var(--situation-party) 0,transparent 200px),var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        ${SEAT_CSS}${roomHeadHtml(pill)}
        <div class="room-waiting__body" style="padding:26px 24px 24px;display:flex;flex-direction:column;gap:18px;${dockPad}">
          <h2 class="room-waiting__title">${t('party.inviteTitle')}</h2>
          <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:22px;padding:22px;display:flex;flex-direction:column;align-items:center;gap:14px;" class="room-waiting__card">
            <div class="room-waiting__entry">
            <div data-region="qr" style="background:var(--color-surface);border:1px solid var(--room-qr-box-border);border-radius:16px;padding:10px;">${QR_SVG}</div>
            <div class="room-waiting__codes">
            <div class="sr-only">${t('party.codeLabel')}</div>
            <div data-role="roomCode" class="room-waiting__code" style="font-family:ui-monospace,Menlo,monospace;font-size:40px;font-weight:500;letter-spacing:0.16em;line-height:1;">${esc(c.code)}</div>
            </div>
            </div>
            <div class="room-waiting__hint" style="text-align:center;">${t('party.ttlNotice')}</div>
          </div>
          ${HOST_CSS}<div class="party-roster jw-seats" data-role="roster" role="group" aria-label="${esc(t('party.rosterTitle'))}">
            <div data-region="roster" class="party-roster__list">${roster}</div>
          </div>
          <button type="button" class="act-reset" data-act="toggleSpicy" role="switch" aria-checked="false" style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:14px 18px;display:flex;align-items:center;gap:14px;cursor:pointer;">${FLAME}<div style="flex:1;"><div style="font-size:15px;font-weight:500;">${t('party.closeFriends')}</div><div data-role="hint" class="sr-only" style="font-size:12px;color:var(--color-text-faint);margin-top:2px;">${t('party.closeFriendsHint')}</div></div><span data-role="track" style="width:44px;height:26px;border-radius:999px;background:var(--color-surface-alt);position:relative;flex:none;transition:background 0.15s;"><span data-role="knob" style="position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:var(--color-surface);box-shadow:0 1px 2px rgba(0,0,0,0.12);transition:left 0.15s;"></span></span></button>
        </div>
        <div class="room-waiting__dock" data-alone="${count < 2}">
          <p id="room-waiting-need-two" data-role="needTwo" class="room-waiting__reason" role="status" aria-live="polite" ${count >= 2 ? 'hidden' : ''}>${t('party.needTwo')}</p>
          ${c.play ? '<button type="button" data-act="play" class="room-waiting__open room-waiting__play" hidden></button>\n          ' : ''}<button type="button" data-act="openBoard" class="room-waiting__open" aria-disabled="${count < 2}" ${count < 2 ? 'aria-describedby="room-waiting-need-two"' : ''} style="width:100%;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;">${t('party.openBoard')}</button>
          <button type="button" data-act="shareInvite" class="room-waiting__share" style="width:100%;background:var(--color-surface);border:1px solid var(--color-border);color:var(--color-text);font-size:14px;font-weight:600;padding:12px;border-radius:999px;cursor:pointer;">${t('party.sendInvite')}</button>
        </div>
      </div>`;
}

/**
 * 컨테이너에 렌더 + data-act 배선(이벤트 위임) + 반응 API 반환.
 * @param {HTMLElement} container
 * @param {object} ctx roomWaitingHtml ctx 계약
 * @param {{onShareInvite?:Function,onToggleSpicy?:Function,onOpenBoard?:Function}} [handlers]
 * @returns {{update:(next?:object)=>void, setSpicy:(on:boolean)=>void, qrHost:HTMLElement, openBtn:HTMLElement, toggleEl:HTMLElement}}
 */
export function mountRoomWaiting(container, ctx, handlers = {}) {
  container.innerHTML = roomWaitingHtml({ ...ctx, play: !!handlers.onPlay });
  const q = (sel) => container.querySelector(sel);
  const playBtn = handlers.onPlay ? q('[data-act="play"]') : null;
  const rosterHost = q('[data-region="roster"]');
  const countBadge = q('[data-region="count"]');
  const qrHost = q('[data-region="qr"]');
  // What the mount drew: an unchanged room check must not rebuild the rows (the page is a live region).
  if (rosterHost) rosterHost.renderedHtml = rosterOf(Array.isArray(ctx?.members) ? ctx.members : []);
  if (countBadge && ctx?.members?.length) countBadge.renderedCount = ctx.members.length;
  const openBtn = q('[data-act="openBoard"]');
  const gateNote = q('[data-role="needTwo"]');
  const dock = q('.room-waiting__dock');
  // A room is mounted with no members before the first check answers: that is "not read yet", not "nobody".
  let known = (ctx?.members || []).length > 0;
  const setGate = (enough) => {
    openBtn.setAttribute('aria-disabled', enough ? 'false' : 'true');
    gateNote.hidden = enough || !known;
    dock.dataset.alone = String(!enough);
    if (enough || !known) openBtn.removeAttribute('aria-describedby');
    else openBtn.setAttribute('aria-describedby', gateNote.id);
  };
  setGate((ctx?.members || []).length >= 2);
  if (!known && countBadge) countBadge.textContent = t('common.loading');
  const toggleEl = q('[data-act="toggleSpicy"]');
  const knob = toggleEl ? toggleEl.querySelector('[data-role="knob"]') : null;
  const track = toggleEl ? toggleEl.querySelector('[data-role="track"]') : null;

  // 이벤트 위임.
  const map = {
    shareInvite: handlers.onShareInvite,
    toggleSpicy: handlers.onToggleSpicy,
    openBoard: handlers.onOpenBoard,
    play: handlers.onPlay,
    back: handlers.onBack || (() => goBack('#/')),
  };
  container.addEventListener('click', (e) => {
    const act = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!act || !container.contains(act)) return;
    if (act === openBtn && openBtn.getAttribute('aria-disabled') === 'true') {
      e.preventDefault();
      if (!known) return;
      gateNote.hidden = false;
      gateNote.setAttribute('tabindex', '-1');
      gateNote.focus({ preventScroll: true });
      return;
    }
    const fn = map[act.getAttribute('data-act')];
    if (typeof fn === 'function') fn();
  });

  return {
    playBtn,
    qrHost,
    openBtn,
    gateNote,
    setGate,
    toggleEl,
    /** 반응 영역(로스터·카운트)만 패치 — 셸/토글/QR/버튼 불변. */
    update(next = {}) {
      const members = Array.isArray(next.members) ? next.members : [];
      const count = members.length;
      known = true;
      setGate(count >= 2);
      const rosterHtml = rosterOf(members);
      if (rosterHost && rosterHost.renderedHtml !== rosterHtml) rosterHost.innerHTML = rosterHost.renderedHtml = rosterHtml;
      if (countBadge && countBadge.renderedCount !== count) countBadge.innerHTML = countInner(countBadge.renderedCount = count);
    },
    /** 친한친구 토글 상태 반영(knob 위치·트랙 색·aria). */
    setSpicy(on) {
      if (toggleEl) toggleEl.setAttribute('aria-checked', on ? 'true' : 'false');
      if (knob) knob.style.left = on ? '21px' : '3px';
      if (track) track.style.background = on ? 'var(--color-primary)' : 'var(--color-surface-alt)';
    },
    /** 보드를 연 뒤: 더 못 바꾼다 — 스위치를 끄고(disabled) 안내 줄을 바꾼다. */
    lockSpicy() {
      if (!toggleEl) return;
      toggleEl.disabled = true;
      toggleEl.style.cursor = 'default';
      const hint = toggleEl.querySelector('[data-role="hint"]');
      if (hint) { hint.textContent = t('party.closeFriendsLocked'); hint.classList.remove('sr-only'); } // why it cannot change
    },
  };
}
