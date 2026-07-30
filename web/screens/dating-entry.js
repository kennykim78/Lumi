// R3 step3 역주입 — DATING ENTRY(소개팅 진입 · 8d · date · 하트) 바인드 모듈. room-create.js 패턴 미러.
//
// 접근 = Option B(strangler). 승인된 컴프 마크업(dating-entry.static.js 픽셀 진실)을 소유하고,
// 고정 UI 라벨은 t() 로, 값(이니셜·표시명·생일·성별)은 ${ctx.*}(esc) 로 주입한다. 엔진 호출 0(진입 폼).
//
// D2(라우팅 현상유지): mount 함수·i18n 만 산출. app.js 라우터 연결은 step4.
//
// 프라이버시: selfGender 는 로컬 전용(identity.getSelfGender) — 서버/엔진/GA4 미유입.
//   상대 생일은 표시·수집만(불변 #5 강요 0) · 결과 계산은 step4/app.js 소관.
//   상대 birth 필드 = 컴프 플레이스홀더 위에 투명 <input type=date> 오버레이(픽셀 보존 + 기능).
//
// ── ctx 계약 (step4 라우터가 채움) ──────────────────────────────
//   selfInitial  string  내 아바타 이니셜
//   selfName     string  표시명
//   selfBirth    string  표시용 생년월일 "1996. 09. 08"
//   selfGender?  'female'|'male'|null  로컬 성별(배지 표시용)
//
// mountDatingEntry(container, ctx, handlers): innerHTML → data-act 배선.
//   handlers = { onBack, onEditInfo, onSoloStart, onSubmit(partnerBirth), chapterBlock? }.
//   chapterBlock = CW-C C-5 챕터 칩(11b) 엘리먼트([data-slot=chapter] 주입 · 선택).
//   partnerBirth = 'YYYY-MM-DD'(빈값 가능 · onSoloStart 은 상대 없이 반쪽 진입).

import { t } from '../i18nClient.js';
import { formatBirthDigits, digitsToISO } from '../ui/birthField.js';
import { mountBirthPicker } from '../ui/BirthPicker.js';

/** 생년월일 선택 패널 라벨(불변 #2 — BirthPicker 는 리터럴 0 이라 t() 주입 필수). */
function birthPickerLabels() {
  return {
    year: t('birth.yearLabel'),
    month: t('birth.monthLabel'),
    day: t('birth.dayLabel'),
    yearValue: t('birth.yearValue'),
    monthValue: t('birth.monthValue'),
    dayAria: t('birth.dayAria'),
    weekdays: [0, 1, 2, 3, 4, 5, 6].map((i) => t(`birth.weekday.${i}`)),
    openCta: t('birth.pickerOpen'),
    closeCta: t('birth.pickerClose'),
    panelAria: t('birth.pickerAria'),
    invalid: t('birth.invalid'),
  };
}

/* ── HTML 이스케이프(값 XSS 가드) ── */
function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** 성별 배지 마크업(성별 미설정 → 빈 문자열). 로컬 전용 값. */
function genderBadge(gender) {
  if (gender !== 'female' && gender !== 'male') return '';
  const label = t(gender === 'female' ? 'identity.gender.female' : 'identity.gender.male');
  return ` <span style="font-size:12px;color:var(--friend-gender-female-text);background:var(--situation-date);padding:2px 8px;border-radius:999px;font-weight:600;margin-left:2px;">${esc(label)}</span>`;
}

/**
 * 컴프 dating-entry(소개팅 진입 · date) 아트보드 마크업.
 * @param {object} ctx ctx 계약 참조
 * @returns {string}
 */
export function datingEntryHtml(ctx) {
  const c = ctx || {};
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="background:linear-gradient(var(--situation-date),rgba(248,227,234,0));padding:30px 24px 8px;position:relative;">
          <span style="position:absolute;left:70px;top:28px;width:5px;height:5px;background:var(--mascot-heart-antenna);transform:rotate(45deg);border-radius:1px;opacity:.5;"></span>
          <div style="display:flex;align-items:center;justify-content:space-between;"><button type="button" data-act="back" class="tap-hit" aria-label="${t('common.back')}" style="background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;font-size:24px;color:var(--color-text-muted);line-height:1;cursor:pointer;">‹</button><span style="font-size:13px;color:var(--color-text-muted);">${t('entry.date.tag')}</span><span style="width:18px;"></span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:14px;margin-top:6px;">
            <span style="position:relative;width:60px;height:60px;flex:none;display:inline-block;"><svg viewBox="0 0 54 54" width="60" height="60" role="img" aria-hidden="true"><circle cx="25" cy="4" r="3" fill="var(--mascot-heart-body)"/><circle cx="29" cy="4" r="3" fill="var(--mascot-heart-body)"/><rect x="24" y="4" width="6" height="6" rx="1" transform="rotate(45 27 7)" fill="var(--mascot-heart-body)"/><circle cx="27" cy="32" r="20" fill="var(--mascot-heart-body)"/><circle cx="19.5" cy="30.5" r="2.5" fill="var(--mascot-heart-ink)"/><circle cx="34.5" cy="30.5" r="2.5" fill="var(--mascot-heart-ink)"/><ellipse cx="15" cy="35.5" rx="4" ry="2.5" fill="var(--mascot-heart-cheek)"/><ellipse cx="39" cy="35.5" rx="4" ry="2.5" fill="var(--mascot-heart-cheek)"/><path d="M23 36 Q27 40 31 36" fill="none" stroke="var(--mascot-heart-ink)" stroke-width="2" stroke-linecap="round"/></svg></span>
            <div style="text-align:center;"><h1 style="font-size:23px;font-weight:600;margin:0 0 6px;letter-spacing:-0.02em;">${t('entry.date.title')}</h1><div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">${t('couple.introDate')}</div></div>
          </div>
        </div>
        <div style="padding:20px 24px 26px;display:flex;flex-direction:column;gap:14px;">
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:8px;">${t('settings.myInfo')}</div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:14px 18px;display:flex;align-items:center;gap:13px;">
              <div style="width:40px;height:40px;border-radius:50%;background:var(--situation-date);color:var(--color-primary);display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:600;flex:none;">${esc(c.selfInitial)}</div>
              <div style="flex:1;"><div style="font-size:15px;font-weight:600;">${esc(c.selfName)}${genderBadge(c.selfGender)}</div><div style="font-size:13px;color:var(--color-text-muted);margin-top:1px;">${esc(c.selfBirth)}</div></div>
              <span data-act="editInfo" role="button" style="font-size:13px;color:var(--color-primary);font-weight:600;cursor:pointer;">${t('common.edit')}</span>
            </div>
          </div>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:8px;">${t('entry.date.partnerBirth')} <span style="color:var(--color-text-faint);">${t('common.optional')}</span></div>
            <div style="background:var(--color-surface);border:1.5px solid var(--color-primary);border-radius:18px;padding:15px 20px;"><input type="text" inputmode="numeric" pattern="[0-9.]*" maxlength="10" data-role="partnerBirth" placeholder="YYYY.MM.DD" aria-label="${esc(t('entry.date.partnerBirth'))}" style="width:100%;border:none;background:transparent;outline:none;font-size:26px;font-weight:300;color:var(--color-text);padding:0;letter-spacing:0.5px;"></div>
            <div data-birth-picker="partnerBirth"></div>
          </div>
          <div data-slot="chapter"></div>
          <button data-act="submit" style="width:100%;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;margin-top:2px;">${t('entry.reveal')}</button>
          <button data-act="soloStart" style="width:100%;background:var(--color-surface);border:1px solid var(--color-border);color:var(--color-text);font-size:15px;font-weight:600;padding:14px;border-radius:999px;cursor:pointer;">${t('couple.softStart')}</button>
          <div style="font-size:12px;color:var(--color-text-faint);text-align:center;">${t('entry.date.soloNote')}</div>
        </div>
      </div>`;
}

/**
 * 컨테이너에 렌더 + data-act 배선 + 상대 생일 오버레이 반영.
 * @param {HTMLElement} container
 * @param {object} ctx datingEntryHtml ctx 계약
 * @param {{onBack?:Function,onEditInfo?:Function,onSoloStart?:Function,onSubmit?:Function}} [handlers]
 * @returns {{ readPartnerBirth: () => string }}
 */
export function mountDatingEntry(container, ctx, handlers = {}) {
  container.innerHTML = datingEntryHtml(ctx);
  // CW-C C-5: 챕터 렌즈 칩(11b) 슬롯 주입. 블록 생성·salt 해석은 호출부(app.js + web/chapter.js).
  const chapterSlot = container.querySelector('[data-slot="chapter"]');
  if (chapterSlot && handlers.chapterBlock) chapterSlot.appendChild(handlers.chapterBlock);
  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="back"]', handlers.onBack);
  wire('[data-act="editInfo"]', handlers.onEditInfo);

  const birthInput = container.querySelector('[data-role="partnerBirth"]');
  // datepicker 제거(PC·모바일) → 숫자 키패드 직접 기입. input 이벤트에서 'YYYY.MM.DD' 자동 포맷.
  const readPartnerBirth = () => (birthInput ? digitsToISO(birthInput.value) : '');
  if (birthInput) {
    birthInput.addEventListener('input', () => {
      birthInput.value = formatBirthDigits(birthInput.value);
    });
    // 연·월 select + 일 그리드 패널을 자리표에 주입(컴프 카드 마크업 무수정 · D2).
    mountBirthPicker(container.querySelector('[data-birth-picker="partnerBirth"]'), {
      input: birthInput,
      labels: birthPickerLabels(),
    });
  }

  wire('[data-act="soloStart"]', handlers.onSoloStart);
  const submit = container.querySelector('[data-act="submit"]');
  if (submit) {
    submit.addEventListener('click', () => {
      if (typeof handlers.onSubmit === 'function') handlers.onSubmit(readPartnerBirth());
    });
  }

  return { readPartnerBirth };
}
