// R3 step3 역주입 — TODAY ENTRY(오늘 진입 · 8b · bored · 달) 바인드 모듈. room-create.js 패턴 미러.
//
// 접근 = Option B(strangler). 승인된 컴프 마크업(today-entry.static.js 픽셀 진실)을 소유하고,
// 고정 UI 라벨은 t() 로, 값(이니셜·표시명·생일)은 ${ctx.*}(esc) 로 주입한다. 엔진 호출 0(진입 폼).
//
// D2(라우팅 현상유지): 이 모듈은 mount 함수·i18n 만 산출한다. app.js 라우터 연결은 step4 소관.
// preview.html 하네스에서 직접 mount 테스트.
//
// ── ctx 계약 (step4 라우터가 채움) ──────────────────────────────
//   selfInitial  string  내 아바타 이니셜(표시명 첫 글자)
//   selfName     string  표시명(부를 이름)
//   selfBirth    string  표시용 생년월일 "1997. 03. 15"
//   selfHour?    number  생시(선택 · 표시 미사용, 미래 슬롯)
//
// mountTodayEntry(container, ctx, handlers): innerHTML → data-act 배선.
//   handlers = { onBack, onEditInfo, onAddHour, onSubmit, contextBlock? }.
//   contextBlock = CW-C C-3 Context 칩(11a) 엘리먼트([data-slot=context] 주입 · 선택).
//   onSubmit = 오늘 흐름 결과로 진입(step4: location.hash='#/today?s=bored'). 여기선 호출만.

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
 * 컴프 today-entry(오늘 진입 · bored) 아트보드 마크업.
 * @param {object} ctx ctx 계약 참조
 * @returns {string}
 */
export function todayEntryHtml(ctx) {
  const c = ctx || {};
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="background:linear-gradient(var(--situation-bored),rgba(237,234,247,0));padding:30px 24px 8px;position:relative;">
          <span style="position:absolute;left:64px;top:26px;width:5px;height:5px;background:var(--token-mid-fg);transform:rotate(45deg);border-radius:1px;opacity:.5;"></span>
          <span style="position:absolute;right:70px;top:40px;width:4px;height:4px;background:var(--token-caution-fg);transform:rotate(45deg);border-radius:1px;opacity:.5;"></span>
          <div style="display:flex;align-items:center;justify-content:space-between;"><button type="button" data-act="back" class="tap-hit" aria-label="${t('common.back')}" style="background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;font-size:24px;color:var(--color-text-muted);line-height:1;cursor:pointer;">‹</button><span style="font-size:13px;color:var(--color-text-muted);">${t('today.title')}</span><span style="width:18px;"></span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:14px;margin-top:6px;">
            <span style="position:relative;width:60px;height:60px;flex:none;display:inline-block;"><svg viewBox="0 0 54 54" width="60" height="60" role="img" aria-hidden="true"><rect x="46" y="0" width="8" height="8" rx="1.5" transform="rotate(45 50 4)" fill="var(--mascot-star)"/><circle cx="26" cy="28" r="21" fill="var(--mascot-moon-body)"/><path d="M16 25 Q20 30 24 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/><path d="M30 25 Q34 30 38 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/><ellipse cx="15.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><ellipse cx="38.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><path d="M22 33 Q26 38 30 33" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
            <div style="text-align:center;"><h1 style="font-size:23px;font-weight:600;margin:0 0 6px;letter-spacing:-0.02em;">${t('entry.today.title')}</h1><div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">${t('today.intro')}</div><p class="t-body t-muted" data-copy-help="today.entryHelp">${esc(t('today.entryHelp'))}</p></div>
          </div>
        </div>
        <div style="padding:20px 24px 26px;display:flex;flex-direction:column;gap:16px;">
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:9px;">${t('settings.myInfo')}</div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:14px 18px;display:flex;align-items:center;gap:13px;">
              <div style="width:40px;height:40px;border-radius:50%;background:var(--situation-bored);color:var(--illus-number-label);display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:600;flex:none;">${esc(c.selfInitial)}</div>
              <div style="flex:1;"><div style="font-size:15px;font-weight:600;">${esc(c.selfName)}</div><div style="font-size:13px;color:var(--color-text-muted);margin-top:1px;">${esc(c.selfBirth)}</div></div>
              <button type="button" class="act-reset tap-hit" data-act="editInfo" style="font-size:13px;color:var(--color-primary);font-weight:600;cursor:pointer;">${t('common.edit')}</button>
            </div>
          </div>
          <button type="button" class="act-reset" data-act="addHour" style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:14px 18px;display:flex;align-items:center;gap:12px;cursor:pointer;">
            <div style="flex:1;"><div style="font-size:14px;font-weight:500;">${t('entry.hourTitle')} <span style="color:var(--color-text-faint);font-weight:400;">${t('common.optional')}</span></div><div style="font-size:12px;color:var(--color-text-faint);margin-top:2px;">${t('entry.hourNote')}</div><p class="t-body t-muted" data-copy-help="entry.hourHelp">${esc(t('entry.hourHelp'))}</p></div>
            <span style="font-size:13px;color:var(--color-primary);font-weight:600;">${t('common.add')}</span>
          </button>
          <div data-slot="context"></div>
          <button data-act="submit" style="width:100%;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;">${t('today.reveal')}</button>
          <div style="font-size:12px;color:var(--color-text-faint);text-align:center;">${t('entry.selfPrefillNote')}</div>
        </div>
      </div>`;
}

/**
 * 컨테이너에 렌더 + data-act 배선.
 * @param {HTMLElement} container
 * @param {object} ctx todayEntryHtml ctx 계약
 * @param {{onBack?:Function,onEditInfo?:Function,onAddHour?:Function,onSubmit?:Function}} [handlers]
 */
export function mountTodayEntry(container, ctx, handlers = {}) {
  container.innerHTML = todayEntryHtml(ctx);
  // CW-C C-3: Context 칩(11a) 슬롯 주입. 블록은 app.js 가 web/ui/discovery.js 로 만들어 넘긴다
  //   (컴프 마크업 소유는 이 모듈, 상황 해석·재계산은 호출부 — 모듈은 엔진을 모른다).
  const contextSlot = container.querySelector('[data-slot="context"]');
  if (contextSlot && handlers.contextBlock) contextSlot.appendChild(handlers.contextBlock);
  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="back"]', handlers.onBack);
  wire('[data-act="editInfo"]', handlers.onEditInfo);
  wire('[data-act="addHour"]', handlers.onAddHour);
  wire('[data-act="submit"]', handlers.onSubmit);
}
