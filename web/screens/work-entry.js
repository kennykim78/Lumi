import { flag, v2ArtStyle, v2ArtRun } from '../flags.js';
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
//   loadFailed   boolean drawer text failed to load: keeps the frame and back, shows message and retry
//
// mountWorkEntry(container, ctx, handlers): innerHTML → data-act 배선.
//   handlers = { onBack, onEditInfo, onSelectFocus(key, active, tags), onSubmit(tags), onRetry() }.

import { t } from '../i18nClient.js';
import { sectionIcon } from '../ui/sectionIcon.js';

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

/* 서랍(플래그 v2Category4 · design_1215) — ctx.drawers 가 있을 때만 그린다. 서랍 하나 = 업무 태그 하나. */
const DRAWER_TONE = { present: 'work', collab: 'bond', decide: 'bored', focus: 'date', school: 'bond' };

function drawerNote(label, text) {
  if (!text) return '';
  return `<div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:14px 16px;"><strong style="display:block;font-size:14px;margin-bottom:4px;">${label}</strong><p style="margin:0;font-size:14px;line-height:1.6;">${esc(text)}</p></div>`;
}

/* 낮은 서랍 줄 + 회사/학교 탭(design_1215 04). 아이콘은 마운트 때 꽂는다. */
const DRAWER_ICON = { present: 'report-dialog', collab: 'report-overview', decide: 'report-signals', focus: 'domain-work', school: 'report-record' };
/* School drawers that open a chat (school entry mock 12/23 23:55). They carry one line instead of do/avoid. */
const SCHOOL_DRAWER = {
  class: { tone: 'work', icon: 'report-overview', labelKey: 'scenario.drawer.classTitle' },
  project: { tone: 'bored', icon: 'report-timeline', labelKey: 'scenario.drawer.projectTitle' },
  schoolmate: { tone: 'date', icon: 'report-dialog', labelKey: 'scenario.drawer.schoolmateTitle' },
};
const lineNote = (line) => `<div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:14px 16px;"><p style="margin:0;font-size:14px;line-height:1.6;">${esc(line)}</p></div>`;
const hasSchoolChats = (drawers) => drawers.some((d) => SCHOOL_DRAWER[d.key]);
const TAB_ON = 'background:var(--color-primary);border:1px solid var(--color-primary);color:var(--color-on-primary);';
const TAB_OFF = 'background:var(--color-surface);border:1px solid var(--color-border);color:var(--color-text);';
const TAB_BASE = 'min-height:44px;padding:10px 18px;border-radius:999px;font:inherit;font-size:15px;font-weight:600;cursor:pointer;';
const BOX = 'display:flex;flex-direction:column;gap:10px;padding:12px;border-radius:26px;background:linear-gradient(var(--home-hero-grad-start),var(--home-hero-grad-end));';

function compactHtml(drawers) {
  const tabs = drawers.some((d) => d.key === 'school')
    ? `<div style="display:flex;justify-content:center;gap:8px;">${[['work', 'scenario.drawer.tabWork'], ['school', 'scenario.drawer.tabSchool']]
        .map(([tab, key], i) => `<button type="button" data-tab="${tab}" aria-pressed="${i === 0}" style="${TAB_BASE}${i === 0 ? TAB_ON : TAB_OFF}">${t(key)}</button>`).join('')}</div>`
    : '';
  const rows = drawers.map((d) => {
    const added = SCHOOL_DRAWER[d.key];
    const school = d.key === 'school' || !!added;
    // The exam drawer takes the exam chat's title once a class drawer sits beside it.
    const chip = added
      || (school ? { labelKey: hasSchoolChats(drawers) ? 'scenario.drawer.examTitle' : 'result.school.entry' } : FOCUS_CHIPS.find((ch) => ch.key === d.key));
    const notes = added
      ? lineNote(t(`scenario.drawer.${d.key}Line`))
      : `${drawerNote(t('scenario.drawer.doLabel'), d.doText)}
                  ${drawerNote(t('scenario.drawer.avoidLabel'), d.avoidText)}`;
    return `<div data-drawer="${esc(d.key)}" data-group="${school ? 'school' : 'work'}"${school ? ' hidden' : ''}>
              <button type="button" class="act-reset" data-role="face" aria-expanded="false" aria-controls="drawer-${esc(d.key)}" style="width:100%;box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;gap:12px;column-gap:clamp(6px,3.2vw,12px);min-height:60px;padding:10px 16px;border-radius:20px;background:var(--situation-${added ? added.tone : DRAWER_TONE[d.key]});box-shadow:0 5px 0 var(--color-border);cursor:pointer;"><span data-icon="${added ? added.icon : DRAWER_ICON[d.key]}" aria-hidden="true" style="flex:none;width:36px;height:36px;display:grid;place-items:center;color:var(--color-primary);"></span><span style="flex:1 1 4em;min-width:0;overflow-wrap:anywhere;text-align:left;font-size:16px;font-weight:600;">${t(chip.labelKey)}</span><span aria-hidden="true" style="flex:none;width:18px;height:18px;border-radius:50%;background:var(--color-surface);border:1px solid var(--home-hero-border);"></span></button>
              <div id="drawer-${esc(d.key)}" data-role="inside" hidden>
                <div style="display:flex;flex-direction:column;gap:8px;padding:14px 0 6px;">
                  ${notes}
                  <button type="button" class="act-reset" data-more="${esc(d.key)}" style="min-height:52px;border-radius:999px;background:var(--color-primary);color:var(--color-on-primary);font-size:16px;font-weight:600;text-align:center;cursor:pointer;">${t('scenario.drawer.more')}</button>
                </div>
              </div>
            </div>`;
  }).join('');
  return `${tabs}<div data-role="drawers" style="${BOX}">${rows}</div>`;
}

function drawersHtml(drawers) {
  if (flag('v2Category4')) return compactHtml(drawers);
  if (flag('v2Art')) v2ArtStyle();
  const rows = drawers.map((d) => {
    const chip = d.key === 'school' ? { labelKey: 'result.school.entry' } : FOCUS_CHIPS.find((ch) => ch.key === d.key);
    if (flag('v2Art')) return `<div data-drawer="${esc(d.key)}" class="v2-art-drawer">
              <div id="drawer-label-${esc(d.key)}" class="v2-art-drawer-label">${t(chip.labelKey)}</div>
              <div class="v2-art-cabinet">
                <div class="v2-art-drawer-note" aria-hidden="true"><svg viewBox="0 0 40 40"><circle class="v2-art-face" cx="20" cy="20" r="17"/><circle class="v2-art-face-ink" cx="14" cy="18" r="2"/><circle class="v2-art-face-ink" cx="26" cy="18" r="2"/><path class="v2-art-face-mouth" d="M15 25q5 5 10 0"/></svg><span class="v2-art-paper-line"></span></div>
                <button type="button" class="v2-art-drawer-front" data-role="face" aria-labelledby="drawer-label-${esc(d.key)}" aria-expanded="false" aria-controls="drawer-${esc(d.key)}"><span class="v2-art-handle" aria-hidden="true"></span></button>
              </div>
              <div id="drawer-${esc(d.key)}" data-role="inside" hidden>
                <div style="display:flex;flex-direction:column;gap:8px;padding:10px 0 2px;">
                  ${drawerNote(t('scenario.drawer.doLabel'), d.doText)}
                  ${drawerNote(t('scenario.drawer.avoidLabel'), d.avoidText)}
                  <button type="button" class="act-reset" data-more="${esc(d.key)}" style="min-height:52px;border-radius:999px;background:var(--color-primary);color:var(--color-on-primary);font-size:16px;font-weight:600;text-align:center;cursor:pointer;">${t('scenario.drawer.more')}</button>
                </div>
              </div>
            </div>`;
    return `<div data-drawer="${esc(d.key)}">
              <button type="button" class="act-reset" data-role="face" aria-expanded="false" aria-controls="drawer-${esc(d.key)}" style="width:100%;box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:64px;padding:16px 20px;border-radius:20px;background:var(--situation-${DRAWER_TONE[d.key]});cursor:pointer;"><span style="font-size:16px;font-weight:600;">${t(chip.labelKey)}</span><span aria-hidden="true" style="flex:none;width:18px;height:18px;border-radius:50%;background:var(--color-surface);border:1px solid var(--home-hero-border);"></span></button>
              <div id="drawer-${esc(d.key)}" data-role="inside" hidden>
                <div style="display:flex;flex-direction:column;gap:8px;padding:10px 0 2px;">
                  ${drawerNote(t('scenario.drawer.doLabel'), d.doText)}
                  ${drawerNote(t('scenario.drawer.avoidLabel'), d.avoidText)}
                  <button type="button" class="act-reset" data-more="${esc(d.key)}" style="min-height:52px;border-radius:999px;background:var(--color-primary);color:var(--color-on-primary);font-size:16px;font-weight:600;text-align:center;cursor:pointer;">${t('scenario.drawer.more')}</button>
                </div>
              </div>
            </div>`;
  }).join('');
  return `<div data-role="drawers" style="display:flex;flex-direction:column;gap:10px;padding:12px;border-radius:26px;background:linear-gradient(var(--home-hero-grad-start),var(--home-hero-grad-end));">${rows}</div>`;
}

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
      `<button type="button" class="act-reset tap-hit" data-focus="${ch.key}" aria-pressed="false" style="${CHIP_OFF}">${t(ch.labelKey)}</button>`
  ).join('');
  const failed = c.loadFailed === true; // drawer text did not load: same frame, message and retry
  const drawers = !failed && Array.isArray(c.drawers) && c.drawers.length ? c.drawers : null;
  const drawerFrame = failed || !!drawers;
  const title = drawerFrame ? t('scenario.drawer.title') : t('entry.work.title');
  const helpKey = drawers ? 'scenario.drawer.help' : 'today.workEntryHelp';
  const intro = drawerFrame ? '' : `<div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">${t('today.introWork')}</div>`;
  // With the school chat drawers the school tab has its own help line; the work tab keeps this one.
  const helpSwap = drawers && flag('v2Category4') && hasSchoolChats(drawers)
    ? ` data-help-work="${esc(t('scenario.drawer.help'))}" data-help-school="${esc(t('scenario.drawer.schoolHelp'))}"` : '';
  const help = failed ? '' : `<p class="t-body t-muted" data-copy-help="${helpKey}"${helpSwap}>${drawers ? esc(t('scenario.drawer.help')) : esc(t('today.workEntryHelp'))}</p>`;
  const body = failed
    ? `<p class="form-note" role="alert">${t('v2steps.packMissing')}</p>
          <button type="button" data-act="retry" class="btn btn--primary tap">${t('common.retry')}</button>`
    : drawers
    ? drawersHtml(drawers)
    : `<div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:8px;">${t('entry.work.focusLabel')} <span style="color:var(--color-text-faint);">${t('common.optional')}</span></div>
            <div data-role="chips" style="display:flex;flex-wrap:wrap;gap:8px;">${chips}</div>
          </div>
          <button data-act="submit" style="width:100%;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;">${t('entry.work.reveal')}</button>`;
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="background:linear-gradient(var(--situation-work),rgba(229,232,241,0));padding:30px 24px 8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><button type="button" data-act="back" class="tap-hit" aria-label="${t('common.back')}" style="background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;font-size:24px;color:var(--color-text-muted);line-height:1;cursor:pointer;">‹</button><span style="font-size:13px;color:var(--color-text-muted);">${drawerFrame ? t('home.four.work') : t('entry.work.tag')}</span><span style="width:18px;"></span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:14px;margin-top:6px;">
            <span style="position:relative;width:58px;height:58px;flex:none;display:inline-block;"><svg viewBox="0 0 54 54" width="58" height="58" role="img" aria-hidden="true"><rect x="26" y="2" width="2" height="8" fill="var(--mascot-block-body)"/><circle cx="27" cy="4" r="4" fill="var(--mascot-star)"/><rect x="8" y="11" width="38" height="38" rx="13" fill="var(--mascot-block-body)"/><circle cx="20.5" cy="27.5" r="2.5" fill="var(--mascot-block-ink)"/><circle cx="33.5" cy="27.5" r="2.5" fill="var(--mascot-block-ink)"/><rect x="22" y="35" width="10" height="2" rx="1" fill="var(--mascot-block-ink)"/></svg></span>
            <div style="text-align:center;"><h1 style="font-size:23px;font-weight:600;margin:0 0 6px;letter-spacing:-0.02em;">${title}</h1>${intro}${help}</div>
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
          ${body}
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
  const retry = ctx?.loadFailed ? container.querySelector('[data-act="retry"]') : null;
  if (retry) {
    retry.addEventListener('click', () => {
      retry.disabled = true;
      handlers.onRetry?.();
    });
    retry.focus?.();
  }

  // 서랍 — 한 번에 하나만 열린다. 「자세한 결과 보기」는 그 태그로 기존 제출 길을 탄다.
  const drawers = container.querySelectorAll('[data-drawer]');
  let artDrawing = false;
  drawers.forEach((drawer) => {
    const face = drawer.querySelector('[data-role="face"]');
    face.addEventListener('click', () => {
      if (artDrawing) return;
      const open = face.getAttribute('aria-expanded') !== 'true';
      if (flag('v2Art') && drawer.querySelector('.v2-art-cabinet')) {
        artDrawing=true;
        drawers.forEach(other=>{ other.querySelector('[data-role="face"]').disabled=true; });
        const cabinet=drawer.querySelector('.v2-art-cabinet');
        v2ArtRun(cabinet,cabinet,'drawer',()=>{
          drawers.forEach(other=>{
            const on=open && other===drawer;
            const button=other.querySelector('[data-role="face"]'); button.disabled=false;
            button.setAttribute('aria-expanded',String(on));
            other.querySelector('[data-role="inside"]').hidden=!on;
            other.querySelector('.v2-art-cabinet').classList.toggle('v2-art-drawer-open',on);
          });
          artDrawing=false;
        },{open});
        return;
      }
      drawers.forEach((other) => {
        const on = open && other === drawer;
        other.querySelector('[data-role="face"]').setAttribute('aria-expanded', on ? 'true' : 'false');
        const inside = other.querySelector('[data-role="inside"]');
        inside.hidden = !on;
        if (on && flag('v2Category4') && !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
          inside.animate?.([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], 220);
        }
      });
    });
    drawer.querySelector('[data-more]').addEventListener('click', () => {
      if (typeof handlers.onSubmit === 'function') {
        const key = drawer.getAttribute('data-drawer');
        if (key === 'school') handlers.onSubmit(['focus'], 'school');
        else if (SCHOOL_DRAWER[key]) handlers.onSubmit([key], 'school');
        else handlers.onSubmit([key]);
      }
    });
  });

  container.querySelectorAll('[data-icon]').forEach((slot) => slot.appendChild(sectionIcon(slot.getAttribute('data-icon'), { size: 32 })));
  const tabs = container.querySelectorAll('[data-tab]');
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const name = tab.getAttribute('data-tab');
      const help = container.querySelector('[data-copy-help]');
      const swapped = help?.getAttribute(`data-help-${name}`);
      if (swapped) help.textContent = swapped;
      tabs.forEach((other) => {
        const on = other === tab;
        other.setAttribute('aria-pressed', String(on));
        other.setAttribute('style', TAB_BASE + (on ? TAB_ON : TAB_OFF));
      });
      drawers.forEach((drawer) => {
        drawer.hidden = drawer.getAttribute('data-group') !== name;
        drawer.querySelector('[data-role="face"]').setAttribute('aria-expanded', 'false');
        drawer.querySelector('[data-role="inside"]').hidden = true;
      });
    });
  });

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
