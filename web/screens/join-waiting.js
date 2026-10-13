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
//   count    number   합류 인원(미지정 시 members.length)
//   waiting  boolean  아직 합류 중인 사람 있으면 펄스 행 노출(기본 true)
//
// mountJoinWaiting(container, ctx, handlers): innerHTML → data-act 배선.
//   handlers = { onOpenBoard, onAppBridge }. 여기선 호출만.
//   (onAppBridge = 게스트→본체 다리 "내 오늘 케미 보러 가기" · C1.)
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

/* 아바타 팔레트(컴프 색 순환 · 토큰만). */
const AVATARS = [
  { bg: 'var(--token-mid-bg)', fg: 'var(--element-earth)' },
  { bg: 'var(--token-good-bg)', fg: 'var(--element-wood)' },
  { bg: 'var(--token-caution-bg)', fg: 'var(--token-caution-fg)' },
  { bg: 'var(--situation-bored)', fg: 'var(--illus-number-label)' },
];

/** 로스터 한 행(호스트 배지 · "나" 배지). */
function joinRosterRow(m, i) {
  const av = AVATARS[i % AVATARS.length];
  let badge = '';
  if (m && m.isHost) {
    badge = ` <span style="font-size:12px;color:var(--color-text-muted);background:var(--situation-party);padding:2px 8px;border-radius:999px;font-weight:600;margin-left:4px;">${t('party.hostBadge')}</span>`;
  } else if (m && m.isMe) {
    badge = ` <span style="font-size:12px;color:var(--element-wood);font-weight:600;margin-left:2px;">${t('me')}</span>`;
  }
  return `<div style="display:flex;align-items:center;gap:12px;"><div style="width:40px;height:40px;border-radius:50%;background:${av.bg};color:${av.fg};display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:600;">${esc(m && m.initial)}</div><span style="font-size:15px;font-weight:500;flex:1;">${esc(m && m.name)}${badge}</span></div>`;
}

/** 아직 합류 중 펄스 행 — 함수로 둔다: 최상위 상수면 t() 가 import 시점(사전 적재 전)에 굳어 키 원문이 찍힌다(0355 J1). */
const waitingRow = () => `<div style="display:flex;align-items:center;gap:12px;"><div style="width:40px;height:40px;border-radius:50%;background:var(--color-surface-alt);display:flex;align-items:center;justify-content:center;gap:2.5px;">
                <span style="width:4px;height:4px;border-radius:50%;background:var(--friend-gender-unset-ring);animation:yeonaPulse 1.2s ease-in-out infinite;"></span><span style="width:4px;height:4px;border-radius:50%;background:var(--friend-gender-unset-ring);animation:yeonaPulse 1.2s ease-in-out infinite .2s;"></span><span style="width:4px;height:4px;border-radius:50%;background:var(--friend-gender-unset-ring);animation:yeonaPulse 1.2s ease-in-out infinite .4s;"></span>
              </div><span style="font-size:14px;color:var(--color-text-faint);flex:1;">${t('party.waitingMembers')}</span></div>`;

/**
 * 컴프 join-waiting(게스트 합류 대기) 아트보드 마크업.
 * @param {object} ctx ctx 계약 참조
 * @returns {string}
 */
export function joinWaitingHtml(ctx) {
  const c = ctx || {};
  const members = Array.isArray(c.members) ? c.members : [];
  const count = c.count != null ? c.count : members.length;
  const waiting = c.waiting !== false;
  const roster = members.map(joinRosterRow).join('') + (waiting ? waitingRow() : '');
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="background:linear-gradient(var(--situation-party),rgba(249,232,214,0));padding:34px 24px 8px;display:flex;flex-direction:column;align-items:center;gap:14px;">
          <span style="position:relative;width:56px;height:56px;display:inline-block;"><svg viewBox="0 0 54 54" width="56" height="56"><line x1="27" y1="10.5" x2="27" y2="3" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="38.67" y1="15.33" x2="43.97" y2="10.03" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="43.5" y1="27" x2="51" y2="27" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="38.67" y1="38.67" x2="43.97" y2="43.97" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="27" y1="43.5" x2="27" y2="51" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="15.33" y1="38.67" x2="10.03" y2="43.97" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="10.5" y1="27" x2="3" y2="27" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="15.33" y1="15.33" x2="10.03" y2="10.03" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><circle cx="27" cy="27" r="16" fill="var(--mascot-sun-body)"/><circle cx="21.25" cy="24.25" r="2.25" fill="var(--mascot-sun-ink)"/><circle cx="32.25" cy="24.25" r="2.25" fill="var(--mascot-sun-ink)"/><ellipse cx="19" cy="30" rx="3" ry="2" fill="var(--mascot-sun-cheek)"/><ellipse cx="35" cy="30" rx="3" ry="2" fill="var(--mascot-sun-cheek)"/><path d="M22 27 Q27 33 32 27" fill="none" stroke="var(--mascot-sun-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
          <div style="text-align:center;"><div style="display:inline-flex;align-items:center;gap:8px;margin-bottom:6px;"><span style="width:20px;height:20px;border-radius:50%;background:var(--element-wood);display:inline-flex;align-items:center;justify-content:center;"><span style="width:8px;height:4px;border-left:2px solid var(--color-on-primary);border-bottom:2px solid var(--color-on-primary);transform:rotate(-45deg);margin-top:-2px;"></span></span><h1 style="font-size:24px;font-weight:600;margin:0;letter-spacing:-0.02em;">${t('join.joined')}</h1></div><div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">${t('join.waiting')}</div></div>
        </div>
        <div style="padding:18px 24px 24px;display:flex;flex-direction:column;gap:16px;">
          <div style="background:var(--color-surface);border-radius:20px;padding:18px 20px;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;"><span style="font-size:15px;font-weight:600;">${t('party.rosterTitle')}</span><span style="font-size:12px;color:var(--color-text-muted);background:var(--situation-party);padding:3px 10px;border-radius:999px;font-weight:600;">${t('party.rosterCount', { count })}</span></div>
            <div style="display:flex;flex-direction:column;gap:12px;">${roster}</div>
          </div>
          <!-- ★★0156 조건 5ⓔ(감독 판정: **게스트는 「따라간다」가 맞다**) — 호스트가 열면 폴링이
               스스로 보드를 연다(실측 1.4초). 그래서 이 버튼은 **주 동선이 아니라 탈출구**다:
               자동 추종이 안 왔을 때만 쓰는 자리 ⇒ **가득 찬 원색 → 조용한 테두리**로 낮춘다.
               ⚠️**문구·자리·동작은 그대로**(새 문구 0 · 재배치 0) — 바뀐 것은 **무게**뿐이다. -->
          <button data-act="openBoard" style="width:100%;background:var(--color-surface);border:1px solid var(--color-border);color:var(--color-text-muted);font-size:15px;font-weight:600;padding:15px;border-radius:999px;cursor:pointer;">${t('party.openBoard')}</button>
          <button data-act="appBridge" style="width:100%;background:var(--color-surface);color:var(--color-text);font-size:15px;font-weight:600;padding:15px;border-radius:999px;cursor:pointer;">${t('join.appBridge')}</button>
        </div>
      </div>`;
}

/**
 * 컨테이너에 렌더 + data-act 배선.
 * @param {HTMLElement} container
 * @param {object} ctx joinWaitingHtml ctx 계약
 * @param {{onOpenBoard?:Function,onAppBridge?:Function}} [handlers]
 */
export function mountJoinWaiting(container, ctx, handlers = {}) {
  container.innerHTML = joinWaitingHtml(ctx);
  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="openBoard"]', handlers.onOpenBoard);
  wire('[data-act="appBridge"]', handlers.onAppBridge);
}
