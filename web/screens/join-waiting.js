// W-D step3 역주입 — JOIN WAITING 게스트 합류 대기(컴프·join-waiting) 바인드 모듈. room-solo.js 패턴 미러.
//
// 접근 = Option B(strangler). 승인된 컴프 마크업(join-waiting.static.js 픽셀 진실)을 소유하고,
// 고정 UI 라벨은 t() 로, 값(로스터)은 ${ctx.*}(esc) 로 주입한다. 엔진 호출 0(표시).
// 무설치 게스트(public/join.html)가 합류 완료 후 호스트가 보드를 열길 2~3초 폴링으로 기다리는 화면.
// 폴링은 ui/poller 소관 · 이 화면은 poller 상태(members·count·waiting)를 ctx 로 받아 렌더만.
//
// 변환 규칙(join-waiting.static.js → 이 파일):
//   · 목업 값(태호/민수/예나/지훈·4명·"나"·호스트) → ${ctx.*}(esc) / t('me') / t('party.hostBadge')
//   · 고정 UI 라벨 → ${t(EXISTING_KEY)} (하드코딩 한글 0 · 불변 #2)
//   · 인라인 hex(체크마크·CTA white) → var(--color-on-primary)
//   · 태양 마스코트 = 컴프 인라인 SVG verbatim
//
// ── ctx 계약 (step4 라우터가 채움) ──────────────────────────────
//   members  Array<{initial,name,isHost,isMe}>  현재 로스터(poller get 결과)
//   count    number   호환 인자. 표시 인원은 항상 members.length(RC39 B4).
//   waiting  boolean  아직 합류 중인 사람 있으면 빈 자리 노출(기본 true)
//   loading  boolean  첫 get 전에는 인원/로스터 대신 common.loading(기본 false)
//
// mountJoinWaiting(container, ctx, handlers): innerHTML → data-act 배선.
//   handlers = { onOpenBoard, onAppBridge }. 여기선 호출만.
//   (onAppBridge = 게스트→본체 다리 "내 오늘 케미 보러 가기" · C1.)
//
// ⚠️ i18n 갭(step4/i18n-agent 가 ko·vi 동시 추가): party.hostBadge = "호스트"

import { t } from '../i18nClient.js';
import { Mascot } from '../ui/mascot.js';
import { partyRosterRow } from '../ui/partyRoster.js';

function esc(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** 로스터 한 행(호스트 배지 · "나" 배지). */
function joinRosterRow(m, i) {
  return partyRosterRow(m, i, { host: t('party.hostBadge'), me: t('me') });
}

/** 아직 합류 중 빈 자리 — 함수로 둔다: 최상위 상수면 t() 가 import 시점(사전 적재 전)에 굳어 키 원문이 찍힌다(0355 J1). */
export const waitingRow = () => `<div class="party-roster__waiting" data-role="waitingRow"><i aria-hidden="true">+</i><span>${t('party.waitingMembers')}</span></div>`;

// Mockup frame 167: four-column seats. Scoped here; the shared roster row markup is unchanged.
export const SEAT_CSS = `<style>
.jw-seats.party-roster { padding: 18px 8px; }
.join-waiting__status[data-role="joinStatus"] { flex-wrap: wrap; justify-content: center; text-align: center; }
.jw-seats .party-roster__head { flex-wrap: wrap; padding: 0 10px; }
.jw-seats .party-roster__list { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(3.9em, 100%), 1fr)); align-items: start; gap: 10px 4px; }
.jw-seats .party-roster__row, .jw-seats .party-roster__waiting { flex-direction: column; flex-wrap: nowrap; justify-content: flex-start; gap: 6px; min-width: 0; text-align: center; }
.jw-seats .party-roster__avatar, .jw-seats .party-roster__waiting i { box-sizing: border-box; width: min(54px, 100%); height: auto; aspect-ratio: 1; flex: none; font-size: 20px; }
.jw-seats .party-roster__name { flex: none; min-width: 0; max-width: 100%; font-size: var(--type-label-size); line-height: var(--type-label-line); white-space: normal; overflow-wrap: anywhere; }
.jw-seats .party-roster__waiting i { display: flex; align-items: center; justify-content: center; border: 2px dashed var(--color-border-strong); border-radius: 50%; color: var(--color-text-muted); font-style: normal; font-size: 24px; }
.jw-seats .party-roster__waiting span { max-width: 100%; font-size: var(--type-caption-size); line-height: var(--type-caption-line); color: var(--color-text-muted); word-break: keep-all; overflow-wrap: anywhere; }
@media (prefers-reduced-motion: no-preference) { .jw-seats .party-roster__waiting i { animation: yeonaPulse 1.8s ease-in-out infinite; } }
</style>`;

/** Yeona's waiting lines; the next one shows every 8 s. Not a live region, so it is not read out each time. */
const LINES = ['join.waiting', 'party.waitingMembers'];
const LINE_MS = 8000;
const yeonaTalkHtml = (body) => `<div style="display:flex;align-items:center;gap:12px;">
            <span data-role="yeonaFace" style="flex:none;width:40px;height:40px;"></span>
            <div data-role="yeonaLine" aria-live="off" style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;text-align:left;"><span class="t-caption t-muted">${t('v2talk.yeona')}</span> ${body}</div>
          </div>`;

/**
 * 컴프 join-waiting(게스트 합류 대기) 아트보드 마크업.
 * @param {object} ctx ctx 계약 참조
 * @returns {string}
 */
export function joinWaitingHtml(ctx) {
  const c = ctx || {};
  const members = Array.isArray(c.members) ? c.members : [];
  const count = members.length;
  const waiting = c.waiting !== false;
  const canOpenBoard = !c.loading && c.canOpenBoard === true;
  const roster = members.map(joinRosterRow).join('') + (waiting ? waitingRow() : '');
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="background:linear-gradient(var(--situation-party),rgba(249,232,214,0));padding:34px 24px 8px;display:flex;flex-direction:column;align-items:center;gap:14px;">
          <span style="position:relative;width:56px;height:56px;display:inline-block;"><svg viewBox="0 0 54 54" width="56" height="56"><line x1="27" y1="10.5" x2="27" y2="3" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="38.67" y1="15.33" x2="43.97" y2="10.03" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="43.5" y1="27" x2="51" y2="27" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="38.67" y1="38.67" x2="43.97" y2="43.97" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="27" y1="43.5" x2="27" y2="51" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="15.33" y1="38.67" x2="10.03" y2="43.97" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="10.5" y1="27" x2="3" y2="27" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="15.33" y1="15.33" x2="10.03" y2="10.03" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><circle cx="27" cy="27" r="16" fill="var(--mascot-sun-body)"/><circle cx="21.25" cy="24.25" r="2.25" fill="var(--mascot-sun-ink)"/><circle cx="32.25" cy="24.25" r="2.25" fill="var(--mascot-sun-ink)"/><ellipse cx="19" cy="30" rx="3" ry="2" fill="var(--mascot-sun-cheek)"/><ellipse cx="35" cy="30" rx="3" ry="2" fill="var(--mascot-sun-cheek)"/><path d="M22 27 Q27 33 32 27" fill="none" stroke="var(--mascot-sun-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
          <div style="text-align:center;"><div style="display:inline-flex;align-items:center;gap:8px;margin-bottom:6px;"><span style="width:20px;height:20px;border-radius:50%;background:var(--element-wood);display:inline-flex;align-items:center;justify-content:center;"><span style="width:8px;height:4px;border-left:2px solid var(--color-on-primary);border-bottom:2px solid var(--color-on-primary);transform:rotate(-45deg);margin-top:-2px;"></span></span><h1 style="font-size:24px;font-weight:600;margin:0;letter-spacing:-0.02em;">${t('join.joined')}</h1></div></div>
        </div>
        <div style="padding:18px 24px 24px;display:flex;flex-direction:column;gap:16px;">
          ${c.loading ? `<div role="status" class="t-caption t-muted">${t('common.loading')}</div>` : `${SEAT_CSS}<div class="party-roster jw-seats" data-role="roster">
            <div class="party-roster__head"><span style="font-size:15px;font-weight:600;">${t('party.rosterTitle')}</span><span class="party-roster__count" data-role="rosterCount">${t('party.rosterCount', { count })}</span></div>
            <div class="party-roster__list">${roster}</div>
          </div>`}
          ${yeonaTalkHtml(waiting ? `<div data-role="joinStatus" class="join-waiting__status"><span>${t(LINES[(c.line || 0) % LINES.length])}</span></div>` : `<p class="join-waiting__status" data-role="readyHelp">${esc(t('join.readyHelp'))}</p>`)}
          <div class="t-caption t-muted" style="text-align:center;">${t('join.ttlGeneral')}</div>
          <!-- ★★0156 조건 5ⓔ(감독 판정: **게스트는 「따라간다」가 맞다**) — 호스트가 열면 폴링이
               스스로 보드를 연다(실측 1.4초). 그래서 이 버튼은 **주 동선이 아니라 탈출구**다:
               자동 추종이 안 왔을 때만 쓰는 자리 ⇒ **가득 찬 원색 → 조용한 테두리**로 낮춘다.
               ⚠️**문구·자리·동작은 그대로**(새 문구 0 · 재배치 0) — 바뀐 것은 **무게**뿐이다. -->
          <button data-act="openBoard"${canOpenBoard ? '' : ' disabled aria-disabled="true"'} class="join-waiting__action" style="width:100%;background:var(--color-surface);border:1px solid var(--color-border);color:var(--color-text-muted);font-size:15px;font-weight:600;padding:15px;border-radius:999px;cursor:pointer;">${t('party.openBoard')}</button>
        </div>
      </div>`;
}

/** A later room check changes only what moved, so focus and the other nodes stay. False = not drawn yet. */
function patchWaiting(container, html) {
  if (!container.querySelector?.('[data-role="roster"]')) return false;
  const next = container.ownerDocument.createElement('template');
  next.innerHTML = html;
  if (!next.content.querySelector('[data-role="roster"]')) return false;
  for (const sel of ['[data-role="yeonaLine"]', '[data-role="rosterCount"]', '.party-roster__list']) {
    const old = container.querySelector(sel);
    const fresh = next.content.querySelector(sel);
    if (old.innerHTML !== fresh.innerHTML) old.innerHTML = fresh.innerHTML;
  }
  const button = container.querySelector('[data-act="openBoard"]');
  const locked = next.content.querySelector('[data-act="openBoard"]').disabled;
  button.disabled = locked;
  if (locked) button.setAttribute('aria-disabled', 'true');
  else button.removeAttribute('aria-disabled');
  return true;
}

/**
 * 컨테이너에 렌더 + data-act 배선.
 * @param {HTMLElement} container
 * @param {object} ctx joinWaitingHtml ctx 계약
 * @param {{onOpenBoard?:Function}} [handlers] one button only (mock 167); the app bridge sits under the opened board
 */
export function mountJoinWaiting(container, ctx, handlers = {}) {
  container.lineArgs = [ctx, handlers];
  const html = joinWaitingHtml({ ...ctx, line: container.lineIndex });
  if (!container.lineTimer && typeof document !== 'undefined') {
    container.lineTimer = setInterval(() => {
      if (!container.isConnected) { clearInterval(container.lineTimer); container.lineTimer = null; return; }
      if (!container.querySelector('[data-role="joinStatus"]')) return;
      container.lineIndex = (container.lineIndex || 0) + 1;
      mountJoinWaiting(container, ...container.lineArgs);
    }, LINE_MS);
  }
  if (container.renderedHtml === html) return; // unchanged poll tick: keep the focused control
  if (container.renderedHtml && patchWaiting(container, html)) { container.renderedHtml = html; return; }
  const active = typeof document === 'undefined' ? null : document.activeElement;
  const held = active && container.contains?.(active) ? active : null;
  const act = held?.dataset?.act;
  const heading = held?.tagName === 'H1';
  container.innerHTML = container.renderedHtml = html;
  container.querySelector('[data-role="yeonaFace"]')?.append(Mascot({ kind: 'moon', size: 40 }));
  if (act) [...container.querySelectorAll('[data-act]')].find((el) => el.dataset.act === act)?.focus({ preventScroll: true });
  if (heading) { const h1 = container.querySelector('h1'); h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="openBoard"]', handlers.onOpenBoard);
}
