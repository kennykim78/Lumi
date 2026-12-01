// R3 step3 역주입 — WORK ENTRY(회사·업무 진입 · 8e · work · 블록) 바인드 모듈. room-create.js 패턴 미러.
//
// 접근 = Option B(strangler). 승인된 컴프 마크업(work-entry.static.js 픽셀 진실)을 소유하고,
// 고정 UI 라벨은 t() 로, 값(이니셜·표시명·생일)은 ${ctx.*}(esc) 로 주입한다. 엔진 호출 0(진입 폼).
//
// D2(라우팅 현상유지): mount 함수·i18n 만 산출. app.js 라우터 연결은 step4.
//
// focusTags(발표/협업/결정/집중) = 실제 소비되는 컨트롤(8e 배선). onSubmit(tags) → app.js doReveal(tags)
//    → web/workFocus.js: 격리 salt(work:focus:<focusKey>:…)로 할일/피할일/행동 멘트 픽 분기 +
//    선택 focus 섹션 상단 hoist(workSectionOrder). ★ 엔진 0수정(engine/ 는 읽기만) · URL 라우팅 없음.
//
// ── ctx 계약 (step4 라우터가 채움) ──────────────────────────────
//   selfInitial  string  내 아바타 이니셜
//   selfName     string  표시명
//   selfBirth    string  표시용 생년월일 "1990. 02. 17"
//
// mountWorkEntry(container, ctx, handlers): innerHTML → data-act 배선.
//   handlers = { onBack, onEditInfo, onSelectFocus(key, active, tags), onSubmit(tags) }.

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

/** focus 칩 4종(키·라벨 t()). scenario.work 미소비 — 표시·수집 전용. */
const FOCUS_CHIPS = [
  { key: 'present', labelKey: 'scenario.focus.present' },
  { key: 'collab', labelKey: 'scenario.focus.collab' },
  { key: 'decide', labelKey: 'scenario.focus.decide' },
  { key: 'focus', labelKey: 'scenario.focus.focus' },
];

const CHIP_ON = 'background:var(--situation-work);border:1.5px solid var(--color-primary);color:var(--color-text);font-size:13px;font-weight:600;padding:9px 14px;border-radius:999px;cursor:pointer;';
const CHIP_OFF = 'background:var(--color-surface);border:1px solid var(--color-border);color:var(--color-text-muted);font-size:13px;padding:9px 14px;border-radius:999px;cursor:pointer;';

/**
 * 컴프 work-entry(업무 진입 · work) 아트보드 마크업.
 * @param {object} ctx ctx 계약 참조
 * @returns {string}
 */
export function workEntryHtml(ctx) {
  const c = ctx || {};
  // 초기 상태 = 전부 비선택(프리셀렉트 없음) → focusKey '' → 결과가 레거시와 바이트 동일(freeze).
  const chips = FOCUS_CHIPS.map(
    (ch) =>
      `<span data-focus="${ch.key}" role="button" aria-pressed="false" style="${CHIP_OFF}">${t(ch.labelKey)}</span>`
  ).join('');
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="background:linear-gradient(var(--situation-work),rgba(229,232,241,0));padding:30px 24px 8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><button type="button" data-act="back" class="tap-hit" aria-label="${t('common.back')}" style="background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;font-size:24px;color:var(--color-text-muted);line-height:1;cursor:pointer;">‹</button><span style="font-size:13px;color:var(--color-text-muted);">${t('entry.work.tag')}</span><span style="width:18px;"></span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:14px;margin-top:6px;">
            <span style="position:relative;width:58px;height:58px;flex:none;display:inline-block;"><svg viewBox="0 0 54 54" width="58" height="58" role="img" aria-hidden="true"><rect x="26" y="2" width="2" height="8" fill="var(--mascot-block-body)"/><circle cx="27" cy="4" r="4" fill="var(--mascot-star)"/><rect x="8" y="11" width="38" height="38" rx="13" fill="var(--mascot-block-body)"/><circle cx="20.5" cy="27.5" r="2.5" fill="var(--mascot-block-ink)"/><circle cx="33.5" cy="27.5" r="2.5" fill="var(--mascot-block-ink)"/><rect x="22" y="35" width="10" height="2" rx="1" fill="var(--mascot-block-ink)"/></svg></span>
            <div style="text-align:center;"><h1 style="font-size:23px;font-weight:600;margin:0 0 6px;letter-spacing:-0.02em;">${t('entry.work.title')}</h1><div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">${t('today.introWork')}</div><p class="t-body t-muted" data-copy-help="today.workEntryHelp">${esc(t('today.workEntryHelp'))}</p></div>
          </div>
        </div>
        <div style="padding:20px 24px 26px;display:flex;flex-direction:column;gap:16px;">
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:9px;">${t('settings.myInfo')}</div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:14px 18px;display:flex;align-items:center;gap:13px;">
              <div style="width:40px;height:40px;border-radius:50%;background:var(--situation-work);color:var(--color-primary);display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:600;flex:none;">${esc(c.selfInitial)}</div>
              <div style="flex:1;"><div style="font-size:15px;font-weight:600;">${esc(c.selfName)}</div><div style="font-size:13px;color:var(--color-text-muted);margin-top:1px;">${esc(c.selfBirth)}</div></div>
              <button type="button" class="act-reset tap-hit" data-act="editInfo" style="font-size:13px;color:var(--color-primary);font-weight:600;cursor:pointer;">${t('common.edit')}</button>
            </div>
          </div>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:8px;">${t('entry.work.focusLabel')} <span style="color:var(--color-text-faint);">${t('common.optional')}</span></div>
            <div data-role="chips" style="display:flex;flex-wrap:wrap;gap:8px;">${chips}</div>
          </div>
          <button data-act="submit" style="width:100%;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;">${t('entry.work.reveal')}</button>
          <div style="font-size:12px;color:var(--color-text-faint);text-align:center;">${t('entry.selfPrefillNote')}</div>
        </div>
      </div>`;
}

/**
 * 컨테이너에 렌더 + data-act/칩 토글 배선.
 * @param {HTMLElement} container
 * @param {object} ctx workEntryHtml ctx 계약
 * @param {{onBack?:Function,onEditInfo?:Function,onSelectFocus?:Function,onSubmit?:Function}} [handlers]
 * @returns {{ getFocusTags: () => string[] }} 수집된 focus 키(엔진 미배선 · 표시/수집 전용)
 */
export function mountWorkEntry(container, ctx, handlers = {}) {
  container.innerHTML = workEntryHtml(ctx);
  // 8e focus = **단일선택 · 프리셀렉트 없음**(qa 반증 D1~D4 수정).
  //   · 프리셀렉트('present')를 두면 사용자가 "협업"을 눌러도 primary 가 발표로 고정돼
  //     협업/결정/집중 풀이 도달 불가였고(죽은 칩), 기본 진입 결과가 조용히 레거시와 달라졌다.
  //   · 미선택(빈 Set) = focusKey '' = **레거시 바이트 동일**(freeze 계약이 실사용 경로에서 성립).
  //   · 단일선택이라 focusKey 는 항상 '' 또는 단일 값 → 격리 salt `work:focus:<값>` 문언과 일치.
  //     같은 칩 재탭 = 해제(선택 강요 0 · 불변 #5).
  const active = new Set();

  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="back"]', handlers.onBack);
  wire('[data-act="editInfo"]', handlers.onEditInfo);

  const chips = container.querySelectorAll('[data-focus]');
  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const key = chip.getAttribute('data-focus');
      const nowActive = !active.has(key);
      // 단일선택: 새 칩을 켜면 나머지는 전부 끈다(같은 칩 재탭 = 해제 → 미선택 복귀).
      active.clear();
      if (nowActive) active.add(key);
      chips.forEach((other) => {
        const on = active.has(other.getAttribute('data-focus'));
        other.setAttribute('style', on ? CHIP_ON : CHIP_OFF);
        other.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (typeof handlers.onSelectFocus === 'function') {
        handlers.onSelectFocus(key, nowActive, [...active]);
      }
    });
  });

  const submit = container.querySelector('[data-act="submit"]');
  if (submit) {
    submit.addEventListener('click', () => {
      if (typeof handlers.onSubmit === 'function') handlers.onSubmit([...active]);
    });
  }

  return { getFocusTags: () => [...active] };
}
