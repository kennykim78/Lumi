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
import { face, FACE_NAMES } from '../play/art/base.js';

function esc(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/* Group play art in the mock's seat order (heart, sun, sprout). 'cat' needs play-only colors, so it is left out. */
const SEAT_FACES = ['heart', 'sun', 'cloud', ...FACE_NAMES.filter((name) => !['heart', 'sun', 'cloud', 'cat'].includes(name))];

/** One seat (mock 167/168): a face, the name, "(me)". The host badge is read out but not drawn. */
// `from` is the mockup delay of the first seat (167: 2.77, 168: 0.69); each next seat is 0.73 later.
export function seatRow(m, i, me = m?.isMe, from = 2.77) {
  const name = String(m?.name ?? '').trim();
  const anonymous = m?.anonymous === true || !name;
  const host = m?.isHost ? `<span class="party-roster__host sr-only" data-role="hostBadge">${esc(t('party.hostBadge'))}</span>` : '';
  const label = esc(name || t('party.anonymousMember')) + (me ? ` (${esc(t('me'))})` : '');
  return `<div class="party-roster__row" data-role="member"><span class="party-roster__avatar" aria-hidden="true">${face(SEAT_FACES[i % SEAT_FACES.length], { width: 54, delay: (from + i * 0.73).toFixed(2) })}</span><span class="party-roster__name${anonymous ? ' party-roster__name--anonymous' : ''}" data-role="memberName">${label}</span>${host}</div>`;
}

const PERSON = '<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><circle cx="10" cy="6" r="4.2" fill="currentColor"/><path d="M2 19q0-8 8-8t8 8Z" fill="currentColor"/></svg>';

/** The head-count pill (mock 167/168): a person and the number; the sentence is read out. */
export const countInner = (count) => `${PERSON}<span aria-hidden="true" data-n="${count}"></span><span class="sr-only">${esc(t('party.rosterCount', { count }))}</span>`;

/** Top row: back, the room title and how many are in (mock 167/168). */
export function roomHeadHtml(count) {
  return `<div class="jw-head"><button type="button" class="jw-back tap" data-act="back" aria-label="${esc(t('common.back'))}">←</button><span class="jw-title">${esc(t('party.roomTitle'))}</span>${count}</div>`;
}

/** Back = browser back; with nothing behind (opened straight from a link), the given page. */
export function goBack(fallback) {
  if (history.length > 1) history.back();
  else location.assign(fallback);
}

/** 아직 합류 중 빈 자리 — 함수로 둔다: 최상위 상수면 t() 가 import 시점(사전 적재 전)에 굳어 키 원문이 찍힌다(0355 J1). */
// ROOM_FULL = PARTY_MAX_MEMBERS in api/room.php; a full room has no open place.
const ROOM_FULL = 12;
export const waitingRow = (count = 0) => count >= ROOM_FULL ? '' : `<div class="party-roster__waiting" data-role="waitingRow"><i aria-hidden="true">+</i><span class="party-roster__name t-muted">${t('party.seatWaiting')}</span></div>`;

// Mockup frame 167: four-column seats. Scoped here; the shared roster row markup is unchanged.
export const SEAT_CSS = `<style>
.jw-seats.party-roster { padding: 18px 8px; border-radius: 22px; }
.join-waiting__status[data-role="joinStatus"] { flex-wrap: wrap; justify-content: center; text-align: center; }
.jw-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 22px 20px 0; }
.jw-title { font-size: 16px; font-weight: 600; min-width: 0; }
.jw-head > .jw-count { margin-left: auto; }
@media (max-width: 220px) { .jw-head { flex-wrap: wrap; } .jw-title { white-space: nowrap; } }
.jw-head > .jw-count { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: 999px; background: var(--color-surface); color: var(--party-ink); font-size: 14px; line-height: 20px; font-weight: 600; }
.jw-count [data-n]::after { content: attr(data-n); }
.jw-talk { display: flex; align-items: center; gap: 12px; min-height: 64px; padding: 10px 16px; border-radius: 20px; background: color-mix(in srgb, var(--mascot-moon-body) 24%, var(--color-surface)); }
.jw-talk { flex-wrap: wrap; }
.jw-talk [data-role="yeonaLine"] { flex: 1 1 8em !important; }
.jw-talk .join-waiting__status { margin: 0; padding: 0; background: none; justify-content: flex-start; text-align: left; word-break: keep-all; overflow-wrap: anywhere; }
.jw-screen { min-height: 100vh; min-height: 100dvh; box-sizing: border-box; }
.jw-body { flex: 1; }
.jw-foot { margin-top: auto; }
.jw-back { width: 48px; height: 48px; flex: none; border-radius: 50%; border: 1px solid var(--color-border); background: var(--color-surface); color: var(--color-text); font-size: 20px; line-height: 1; cursor: pointer; }
.jw-seats .party-roster__list { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(max(3.9em, 23%), 100%), 1fr)); align-items: start; gap: 10px 4px; }
.jw-seats .party-roster__row, .jw-seats .party-roster__waiting { flex-direction: column; flex-wrap: nowrap; justify-content: flex-start; gap: 6px; min-width: 0; text-align: center; }
.jw-seats .party-roster__avatar, .jw-seats .party-roster__waiting i { box-sizing: border-box; width: min(54px, 100%); height: auto; aspect-ratio: 1; flex: none; font-size: 24px; }
.jw-seats .party-roster__avatar svg { width: 100%; height: 100%; }
.jw-seats .party-roster__host.sr-only { width: 1px; min-width: 0; height: 1px; min-height: 0; padding: 0; }
.jw-seats .party-roster__name { flex: none; min-width: 0; max-width: 100%; font-size: var(--type-label-size); line-height: var(--type-label-line); white-space: normal; overflow-wrap: anywhere; }
.jw-seats .party-roster__waiting i { display: flex; align-items: center; justify-content: center; border: 2px dashed var(--color-border-strong); border-radius: 50%; color: var(--color-text-muted); font-style: normal; font-size: 24px; }
.jw-seats .party-roster__waiting i { animation: jw-tw 1.8s ease-in-out infinite; }
.jw-seats .party-roster__avatar .mv { transform-origin: 50% 100%; animation: jw-sway 3.8s ease-in-out var(--d, 0s) infinite; }
@keyframes jw-sway { 0%, 100% { transform: rotate(-2.2deg); } 50% { transform: rotate(2.2deg) translateY(-1px); } }
@keyframes jw-tw { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
.jw-seats .party-roster__waiting .party-roster__name { font-weight: 400; }
/* Frames 167/168 spacing and type; the markup keeps the mirrored inline values. */
.jw-screen > div:first-of-type { gap: 14px !important; padding-bottom: 0 !important; }
.jw-screen .jw-talk .join-waiting__status { font-size: var(--type-body-size); line-height: var(--type-body-line); }
.jw-screen h1 { font-size: 22px !important; line-height: 31px; }
.jw-screen .jw-body { padding: 18px 20px 20px !important; gap: 18px !important; }
.jw-screen .join-waiting__action { font-size: 16px !important; line-height: 24px; font-weight: 500 !important; padding: 12px 16px !important; }
.jw-screen .join-waiting__action:not(:disabled) { color: var(--color-text) !important; border-color: var(--color-border-strong) !important; }
</style>`;

/** Yeona's waiting lines; the next one shows every 8 s. Not a live region, so it is not read out each time. */
const LINES = ['join.tauntLine', 'party.waitingMembers'];
const LINE_MS = 8000;
const yeonaTalkHtml = (body) => `<div class="jw-talk">
            <span data-role="yeonaFace" style="flex:none;width:40px;height:40px;"></span>
            <div data-role="yeonaLine" aria-live="off" style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;text-align:left;"><span class="sr-only">${t('v2talk.yeona')}</span> ${body}</div>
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
  const roster = members.map((m, i) => seatRow(m, i)).join('') + (waiting ? waitingRow(count) : '');
  const host = String(members.find((m) => m?.isHost)?.name ?? '').trim();
  const hostLine = waiting && host ? esc(t('join.hostStarts', { name: host })) : '';
  return `<div class="jw-screen" style="background:linear-gradient(180deg,var(--situation-party) 0,transparent 200px),var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="background:linear-gradient(var(--situation-party),rgba(249,232,214,0));padding:0 0 8px;display:flex;flex-direction:column;gap:18px;">
          ${SEAT_CSS}${roomHeadHtml(c.loading ? '' : `<span class="party-roster__count jw-count" data-role="rosterCount">${countInner(count)}</span>`)}
          <div style="text-align:center;padding:0 24px;">
            <h1 style="font-size:24px;font-weight:600;margin:0;letter-spacing:-0.02em;">${t('join.joined')}</h1>
            <p class="t-muted" data-role="hostStarts" style="margin:4px 0 0;word-break:keep-all;overflow-wrap:anywhere;">${hostLine}</p>
          </div>
        </div>
        <div class="jw-body" style="padding:18px 24px 24px;display:flex;flex-direction:column;gap:16px;">
          ${c.loading ? `<div role="status" class="t-caption t-muted">${t('common.loading')}</div>` : `<div class="party-roster jw-seats" data-role="roster" role="group" aria-label="${esc(t('party.rosterTitle'))}">
            <div class="party-roster__list">${roster}</div>
          </div>`}
          ${yeonaTalkHtml(waiting ? `<div data-role="joinStatus" class="join-waiting__status"><span>${t(LINES[(c.line || 0) % LINES.length])}</span></div>` : `<p class="join-waiting__status" data-role="readyHelp">${esc(t('join.readyHelp'))}</p>`)}
          <div class="t-caption t-muted" style="text-align:center;">${t('join.ttlGeneral')}</div>
          <!-- ★★0156 조건 5ⓔ(감독 판정: **게스트는 「따라간다」가 맞다**) — 호스트가 열면 폴링이
               스스로 보드를 연다(실측 1.4초). 그래서 이 버튼은 **주 동선이 아니라 탈출구**다:
               자동 추종이 안 왔을 때만 쓰는 자리 ⇒ **가득 찬 원색 → 조용한 테두리**로 낮춘다.
               대기 중 문구는 확정 시안 167 의 것이다. -->
          <button data-act="openBoard"${canOpenBoard ? '' : ' disabled aria-disabled="true"'} class="join-waiting__action jw-foot" style="width:100%;background:var(--color-surface);border:1px solid var(--color-border);color:var(--color-text-muted);font-size:15px;font-weight:600;padding:15px;border-radius:999px;cursor:pointer;">${t(waiting ? 'join.peekBoard' : 'party.openBoard')}</button>
        </div>
      </div>`;
}

/** A later room check changes only what moved, so focus and the other nodes stay. False = not drawn yet. */
function patchWaiting(container, html) {
  if (!container.querySelector?.('[data-role="roster"]')) return false;
  const next = container.ownerDocument.createElement('template');
  next.innerHTML = html;
  if (!next.content.querySelector('[data-role="roster"]')) return false;
  for (const sel of ['[data-role="hostStarts"]', '[data-role="yeonaLine"]', '[data-role="rosterCount"]', '.party-roster__list', '[data-act="openBoard"]']) {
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
 * @param {{onOpenBoard?:Function, onBack?:Function}} [handlers] one action button (mock 167); the app bridge sits under the opened board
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
  wire('[data-act="back"]', handlers.onBack || (() => goBack('index.html')));
}
