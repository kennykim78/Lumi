// 컴프 **13f 두 사람의 카드 · 상대 대기** 바인드 모듈 (DW-2R R3 · 2026-08-12 · 지시 0009 조건 1).
//
// ★**서버가 안 붙는다.** 결정 B(지시 0009 §2) — **고지를 고치는 대신 화면을 맞춘다.**
//   가는 것 = 「골랐다」 **여부** + 시각(고지가 명시적으로 허용) · 안 가는 것 = `slot`·카드 이름·관찰문.
//   이 모듈은 **상대의 카드를 그리지 않는다** — 뒤집힌 자리와 상태만 그린다.
//
// ★컴프 주석이 계약이다: **「같은 형태, 상태만 다름」 · 「재촉 문구 없음」**.
//   델타는 **정확히 3종** — 컬러↔무채 · 실선↔대시 · **뜬 눈↔감은 눈**.
//   `13a` 의 검사 축을 그대로 쓴다(`room-ritual-wait.test.mjs` · **새 검사 만들지 않는다**).
//
// 판정(`ART_REVIEW['13f']`): ① 충돌 아님(`6c` 도 컴프가 「반쪽 결과」를 그렸다 · 대상이 다르다) ·
//   ② `13a` 축 재사용 · ③ **이 화면에서는 「링크」 어휘**(`party.ttlNotice` 는 방 — 표면이 다르면 주어도 다르다) ·
//   ④ **표시명만**(생일·내부 id 미유입 — 아래 `nameOf` 경로 하나로 좁혔다).
//
// ctx: { selfName, partnerName, resent?:boolean }   handlers: { onResend }

import { t } from '../i18nClient.js';

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** 눈 뜬 마스코트(내 카드) — `13a`/`13b` 와 같은 얼굴. */
function openEyes() {
  return '<span style="position:relative;width:44px;height:44px;display:inline-block;">'
    + '<span style="position:absolute;inset:0;border-radius:50%;background:var(--mascot-moon-body);"></span>'
    + '<span style="position:absolute;left:13px;top:19px;width:4px;height:4px;border-radius:50%;background:var(--ritual-accent);"></span>'
    + '<span style="position:absolute;left:27px;top:19px;width:4px;height:4px;border-radius:50%;background:var(--ritual-accent);"></span>'
    + '<span style="position:absolute;left:17px;top:24px;width:10px;height:6px;'
    + 'border-bottom:2px solid var(--ritual-accent);border-radius:0 0 10px 10px;"></span></span>';
}

/** ★감은 눈(상대 카드) — **가로선 둘**. 「기다린다」를 그림으로 말하고 **문구로 재촉하지 않는다**. */
function closedEyes() {
  return '<span style="position:relative;width:44px;height:44px;display:inline-block;opacity:.55;">'
    + '<span style="position:absolute;inset:0;border-radius:50%;background:var(--ritual-wait-face);"></span>'
    + '<span style="position:absolute;left:12px;top:21px;width:8px;height:2px;border-radius:2px;background:var(--ritual-wait-ink);"></span>'
    + '<span style="position:absolute;left:25px;top:21px;width:8px;height:2px;border-radius:2px;background:var(--ritual-wait-ink);"></span></span>';
}

/**
 * 카드 한 장. ★`mine` 외에 갈리는 것은 **선언된 3종뿐**이다(칠·보더 형태·눈).
 * 치수(`118×170`)·라운드(`22px`)·정렬은 **양쪽 동일** — 그게 「같은 형태」다.
 */
function cardHtml(mine, label) {
  const skin = mine
    ? 'background:linear-gradient(165deg,var(--ritual-face-from),var(--ritual-face-to));'
      + 'border:1px solid var(--ritual-face-border);box-shadow:0 10px 22px rgba(124,116,168,.16);'
    : 'background:linear-gradient(160deg,var(--ritual-wait-from),var(--ritual-wait-to));'
      + 'border:1px dashed var(--ritual-wait-border);';
  const tilt = mine ? 'rotate(-6deg) translateX(10px)' : 'rotate(6deg) translateX(-10px)';
  const fg = mine ? 'var(--ritual-accent)' : 'var(--ritual-wait-label)';
  return `<div data-card="${mine ? 'self' : 'partner'}" style="width:118px;height:170px;border-radius:22px;${skin}
      display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;transform:${tilt};">
      ${mine ? openEyes() : closedEyes()}
      <div style="font-size:12.5px;font-weight:600;color:${fg};">${esc(label)}</div>
    </div>`;
}

export function ritualWaitHtml(ctx) {
  const c = ctx || {};
  // ★표시명만 — `nameOf` 로 이미 걸러진 값이 들어온다(생일·내부 id 는 이 모듈에 **인자로도 안 온다**).
  const self = c.selfName || t('people.anonymous');
  const partner = c.partnerName || t('people.anonymous');
  return `<div data-subject="pair" style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
    <div style="background:linear-gradient(var(--situation-date),rgba(248,227,234,0));padding:26px 24px 8px;text-align:center;">
      <h1 style="font-size:21px;font-weight:600;margin:0 0 7px;letter-spacing:-0.02em;">${esc(t('ritual.pairTitle'))}</h1>
      <div style="font-size:14px;color:var(--color-text-muted);">${esc(self)} &amp; ${esc(partner)}</div>
    </div>
    <div style="padding:20px 24px 28px;display:flex;flex-direction:column;gap:22px;">
      <div style="display:flex;align-items:center;justify-content:center;">
        ${cardHtml(true, t('ritual.pairPicked', { name: self }))}
        ${cardHtml(false, t('ritual.pairWaiting', { name: partner }))}
      </div>
      <div style="text-align:center;">
        <div style="font-size:16.5px;font-weight:600;line-height:1.5;">${esc(t('ritual.pairHeadline'))}</div>
        <div style="font-size:13.5px;color:var(--color-text-muted);line-height:1.65;margin-top:7px;">${esc(t('ritual.pairSub', { name: partner }))}<br>${esc(t('ritual.pairNoPeek'))}</div>
      </div>
      <div style="background:var(--color-surface-sunken);border-radius:16px;padding:13px 16px;
        display:flex;align-items:center;gap:10px;">
        <span class="ritual-wait-dot" style="width:6px;height:6px;border-radius:50%;background:var(--ritual-accent);flex:none;"></span>
        <span style="font-size:12.5px;color:var(--color-text-muted);flex:1;">${esc(t('ritual.pairLinkTtl'))}</span>
        <button type="button" data-act="resend" style="background:none;border:none;padding:0;cursor:pointer;
          font-size:12.5px;color:var(--ritual-accent);font-weight:600;">${esc(t('ritual.pairResend'))}</button>
      </div>
    </div>
  </div>`;
}

export function mountRitualWait(container, ctx, handlers = {}) {
  container.innerHTML = ritualWaitHtml(ctx);
  container.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-act="resend"]');
    if (b && container.contains(b)) handlers.onResend && handlers.onResend();
  });
}
