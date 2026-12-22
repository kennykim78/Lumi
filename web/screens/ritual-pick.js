import { flag, v2ArtUrl, v2ArtStyle, v2ArtRun } from '../flags.js';
// 컴프 **13a 카드 덱 · 세 장 중 한 장 고르기** 바인드 모듈 (DW-2R W3 · 2026-08-11).
//
// ★ 이 화면의 캡션은 **카피가 아니라 계약이다** — 「셋 다 같은 뒷면이에요. 고른 순서만 오늘의 것이 돼요」.
//   ① 셋 다 같은 뒷면 → 세 장의 마크업이 **선택 상태를 빼면 바이트 동일**해야 한다(스모크가 잰다).
//   ② 고른 순서만    → 자리가 결과를 실제로 가른다(`web/ritualDeck.test.mjs` 가 전수로 잰다).
//   문구를 바꾸려면 두 검사를 같이 고친다.
//
// 충돌 판정(2026-08-11):
//   ① 스킵 부재  → **스킵 추가**. 13e 규율(동일 폭 아웃라인)을 정본으로 삼는다(계약 ③ 스킵 항상 가능).
//   ② 3택 충돌  → **비복원 추출**(`ritualDeck.drawDeck`). 독립 salt 13% 중복 → 0.
//   ③ 선택 2탭  → **별도 라우트 `#/ritual`**. 1d 진입 모듈 칩과 같은 표면에 안 뜬다(계약 ④).
//
// ctx: { cards: [{id,name}] 3장(자리순) }   handlers: { onBack, onOpen(slot), onSkip }

import { t } from '../i18nClient.js';
import { Mascot } from '../ui/mascot.js';

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** 카드 뒷면 하나. ★`selected` 외에는 **자리에 따라 달라지는 것이 없다**(캡션 계약 ①). */
function backHtml(slot, selected) {
  if (flag('v2Art')) {
    v2ArtStyle();
    return `<button type="button" class="v2-art-card v2-art-pick" data-act="pick" data-slot="${slot}" aria-pressed="${selected ? 'true' : 'false'}" aria-label="${esc(t('ritual.cardAria',{n:slot+1}))}"><img class="v2-art-card-image" src="${v2ArtUrl('card-b.svg')}" alt="" aria-hidden="true" width="159" height="191">${selected ? '<span class="v2-art-pick-badge">'+esc(t('ritual.thisOne'))+'</span>' : ''}</button>`;
  }
  const sel = selected
    ? 'border:2px solid var(--ritual-accent);transform:translateY(-10px);'
      + 'box-shadow:0 12px 24px rgba(124,116,168,.24);'
    : 'border:1px solid var(--ritual-back-border);box-shadow:0 6px 16px rgba(124,116,168,.14);';
  const badge = selected
    ? `<span style="position:absolute;bottom:-11px;left:50%;transform:translateX(-50%);`
      + `background:var(--ritual-accent);color:var(--color-on-primary);font-size:11px;font-weight:600;`
      + `padding:3px 10px;border-radius:var(--radius-pill);white-space:nowrap;">${esc(t('ritual.thisOne'))}</span>`
    : '';
  return `<button type="button" data-act="pick" data-slot="${slot}"
      aria-pressed="${selected ? 'true' : 'false'}" aria-label="${esc(t('ritual.cardAria', { n: slot + 1 }))}"
      style="width:104px;height:152px;padding:0;border-radius:var(--radius-lg);cursor:pointer;
      background:linear-gradient(160deg,var(--ritual-back-from),var(--ritual-back-to));${sel}
      display:flex;align-items:center;justify-content:center;position:relative;">
      <span style="position:absolute;inset:8px;border-radius:14px;border:1px dashed var(--ritual-dash);"></span>
      <span data-slot-mascot="${slot}" style="position:relative;display:inline-block;"></span>${badge}
    </button>`;
}

export function ritualPickHtml(ctx) {
  const picked = Number.isInteger(ctx && ctx.picked) ? ctx.picked : 1;   // 컴프 = 가운데 선택 상태
  return `<div data-subject="self" style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
    <div style="background:linear-gradient(var(--situation-bored),rgba(237,234,247,0));padding:26px 24px 10px;">
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <button type="button" class="tap-hit" data-act="back" aria-label="${esc(t('common.back'))}"
          style="background:none;border:none;padding:0;font-size:24px;line-height:1;color:var(--color-text-muted);cursor:pointer;">‹</button>
        <span style="font-size:13px;color:var(--ritual-accent);font-weight:600;">${esc(t('ritual.today'))}</span>
        <span style="width:18px;"></span>
      </div>
      <div style="text-align:center;margin-top:14px;">
        <h1 style="font-size:23px;font-weight:600;margin:0 0 8px;letter-spacing:-0.02em;">${esc(t('ritual.pickTitle'))}</h1>
        <div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">${esc(t('ritual.pickSub'))}</div>
      </div>
    </div>
    <div style="padding:26px 24px 30px;display:flex;flex-direction:column;gap:22px;">
      <div data-slot="deck" style="display:flex;gap:14px;justify-content:center;">
        ${[0, 1, 2].map((s) => backHtml(s, s === picked)).join('')}
      </div>
      <div style="text-align:center;font-size:12.5px;color:var(--color-text-faint);line-height:1.6;">${esc(t('ritual.sameBack'))}</div>
      <button type="button" data-act="open" style="width:100%;background:var(--ritual-accent);border:none;
        color:var(--color-on-primary);font-size:16px;font-weight:600;padding:17px;border-radius:var(--radius-pill);cursor:pointer;">${esc(t('ritual.open'))}</button>
      <button type="button" data-act="skip" style="width:100%;background:var(--color-surface);
        border:1px solid var(--color-border);color:var(--color-text);font-size:15px;font-weight:600;
        padding:15px;border-radius:var(--radius-pill);cursor:pointer;margin-top:-12px;">${esc(t('ritual.skip'))}</button>
    </div>
  </div>`;
}

export function mountRitualPick(container, ctx, handlers = {}) {
  const c = { picked: 1, ...(ctx || {}) };
  let picked = c.picked;
  let artPicking = false;
  // Narrow screens: wrap the deck instead of squeezing cards under their badge.
  const fitDeck = (root) => {
    const deck = root.querySelector?.('[data-slot="deck"]');
    if (!deck?.style) return;
    Object.assign(deck.style, { flexWrap: 'wrap', rowGap: '28px' });
    for (const card of deck.querySelectorAll('[data-act="pick"]')) {
      Object.assign(card.style, { width: 'calc((100% - 28px) / 3)', minWidth: '64px', maxWidth: '104px', flex: 'none' });
    }
  };
  const render = () => {
    container.innerHTML = ritualPickHtml({ ...c, picked });
    for (const el of container.querySelectorAll('[data-slot-mascot]')) {
      el.appendChild(Mascot({ kind: 'moon', size: 44 }));
    }
    fitDeck(container);
  };
  render();
  container.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-act]');
    if (!b || !container.contains(b)) return;
    const act = b.getAttribute('data-act');
    if (artPicking && act === 'pick') return;   // 연출 중에도 열기·건너뛰기·뒤로는 된다
    if (act === 'pick') {
      picked = Number(b.getAttribute('data-slot')); render();
      if (flag('v2Art')) {
        artPicking = true;
        const chosen = container.querySelector('[data-act="pick"][data-slot="'+picked+'"]');
        v2ArtRun(chosen,chosen,'pick',()=>{ artPicking=false; chosen.focus(); });
      }
      return;
    }
    if (act === 'open') { handlers.onOpen && handlers.onOpen(picked); return; }
    if (act === 'skip') { handlers.onSkip && handlers.onSkip(); return; }
    if (act === 'back') { handlers.onBack && handlers.onBack(); }
  });
  return { get picked() { return picked; } };
}
