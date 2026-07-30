// W-E step3 역주입 — DAILY PEOPLE EMPTY(컴프 7c 오늘 잘 맞는 사람 · 빈 상태) 바인드 모듈.
// Layer E=상태/시스템. today.js 헤더 패턴(bored 그라데이션 + bleed 마진) 미러 → 프레임 정렬 동일.
//
// 접근 = Option B(strangler). 승인된 컴프 마크업(daily-people-empty.static.js 픽셀 진실)을 소유하고,
// 고정 UI 라벨만 t() 로 해소한다. 엔진 호출 0(빈 상태 = 저장/생일 부재 → 계산할 값 없음).
//
// 변환 규칙(daily-people-empty.static.js → 이 파일):
//   · "오늘"(back 헤더) → ${t('result.catToday')}
//   · "오늘 잘 맞는 사람" → ${t('people.todayTitle')}
//   · "생년월일을 넣으면 오늘 …" → ${t('people.todayEmpty')}(기존 키 우선 · 컴프 "가장" 근사)
//   · CTA → ${t('people.addFirstCta')}("첫 사람 저장하기")
//     ★ v7 E-1(§C-1): 이 CTA 의 동작은 addPerson 인데 라벨 키가 curious.selfGateCta("내 생일 넣기")
//       였다(도메인 오용 + 온보딩에서 이미 받은 생일 재요구). people.addFirstCta 신설로 교정.
//   · "한 명 더 저장하면 …"(nudge) → ${t('dailyPeople.nudgeOne')}
//   · 인라인 hex(#fff CTA) → var(--color-on-primary) · 별 fill var(--element-earth) → var(--mascot-star)
//     (정본 today.js/people-list.js 마스코트 별 토큰 관례 · light 동일값 · dark 정합)
//   · 외곽 = today.js bleed 마진(background 셸 소유) → 헤더 그라데이션 프레임 today 와 동일 정렬
//
// mountDailyPeopleEmpty(container, _ctx, handlers): innerHTML → back/addPerson 배선.
//   handlers = { onBack, onAddPerson }  (step4 주입: back=createResultView back / addPerson=self 생일 게이트.)

import { t } from '../i18nClient.js';

/* ── HTML 이스케이프(이름/유저텍스트 XSS 가드 · 패턴 정합) ── */
function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* 줄바꿈 유지 이스케이프(다행 카피 '\n' → <br>). 각 조각 esc → 안전. */
function escLines(v) {
  return String(v == null ? '' : v)
    .split('\n')
    .map(esc)
    .join('<br>');
}

/**
 * 컴프 7c(오늘 잘 맞는 사람 · 빈 상태) 마크업.
 * @returns {string}
 */
export function dailyPeopleEmptyHtml() {
  return `      <div style="display:flex;flex-direction:column;color:var(--color-text);margin-top:calc(-1 * var(--space-2xl));margin-inline:calc(-1 * var(--space-xl));">
        <div style="background:linear-gradient(var(--situation-bored),rgba(237,234,247,0));padding:32px 24px 6px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><button type="button" data-act="back" class="tap-hit" aria-label="${t('common.back')}" style="background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;font-size:24px;color:var(--color-text-muted);line-height:1;cursor:pointer;">‹</button><span style="font-size:13px;color:var(--color-text-muted);">${t('result.catToday')}</span><span style="width:18px;"></span></div>
        </div>
        <div style="padding:14px 24px 28px;display:flex;flex-direction:column;gap:18px;">
          <div style="font-size:15px;font-weight:600;">${t('people.todayTitle')}</div>
          <div style="background:var(--color-surface);border-radius:22px;padding:32px 24px;display:flex;flex-direction:column;align-items:center;gap:18px;text-align:center;">
            <span style="position:relative;width:70px;height:70px;display:inline-block;">
              <svg viewBox="0 0 54 54" width="70" height="70" aria-hidden="true"><rect x="46" y="0" width="8" height="8" rx="1.5" transform="rotate(45 50 4)" fill="var(--mascot-star)"/><circle cx="26" cy="28" r="21" fill="var(--mascot-moon-body)"/><path d="M16 25 Q20 30 24 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/><path d="M30 25 Q34 30 38 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/><ellipse cx="15.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><ellipse cx="38.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/><path d="M22 33 Q26 38 30 33" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/></svg>
              <span style="position:absolute;right:-4px;bottom:2px;width:22px;height:22px;border-radius:50%;background:var(--color-surface);display:inline-flex;align-items:center;justify-content:center;color:var(--color-text-faint);font-size:15px;font-weight:300;">+</span>
            </span>
            <div style="font-size:15px;color:var(--color-text-muted);line-height:1.55;">${escLines(t('people.todayEmpty'))}</div>
            <button data-act="addPerson" style="background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:15px;font-weight:600;padding:14px 26px;border-radius:999px;cursor:pointer;">${esc(t('people.addFirstCta'))}</button>
          </div>
          <div style="display:flex;align-items:center;gap:8px;font-size:12px;color:var(--color-text-faint);justify-content:center;"><span style="width:5px;height:5px;border-radius:50%;background:var(--mascot-moon-body);"></span>${esc(t('dailyPeople.nudgeOne'))}</div>
        </div>
      </div>
`;
}

/**
 * 컨테이너에 렌더 + 핸들러 배선.
 * @param {HTMLElement} container
 * @param {object} [_ctx] 미사용(빈 상태 고정)
 * @param {{onBack?:Function,onAddPerson?:Function}} [handlers]
 */
export function mountDailyPeopleEmpty(container, _ctx, handlers = {}) {
  container.innerHTML = dailyPeopleEmptyHtml();
  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="back"]', handlers.onBack);
  wire('[data-act="addPerson"]', handlers.onAddPerson);
}
