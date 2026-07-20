// R3(컴프 4b 개정) — ONBOARDING 내 정보 = **직접 입력 폼**(컴프 segments/4b.html 픽셀 진실).
//
// 변경(구 버전 = 그룹 카드/편집 리빌 행 → 신 버전 = 컴프 직접 입력):
//   생년월일 text input(placeholder YYYY.MM.DD) · 부를 이름 text input · 성별 3분할 세그먼트 ·
//   태어난 시간 select(선택) · 신뢰 카피 · [시작하기].
//
// 역할 경계: 이 모듈은 **입력 UI + 값 읽기(read())** 만 소유한다.
//   검증(형식·미래 차단·min/max)·13+ 연령 게이트·저장 키(lumi:selfBirth/selfName/selfGender/
//   selfBirthHour·lumi:ageConfirmed)는 전부 호스트(app.js renderOnboardingProfile)가 그대로 소유 —
//   기존 계약 불변(회귀 0). 엔진 호출 0.
//
// 변환 규칙:
//   · 목업 텍스트 → t(EXISTING_KEY) (하드코딩 한글/영문 리터럴 0 · 불변 #2)
//   · 인라인 hex → var(--token) (tokens.css · 인라인 hex 0)
//   · 커서 애니메이션(컴프 yeonaPulse)은 실제 caret 으로 대체(실입력 폼이므로 장식 불필요)
//
// ── ctx 계약 ────────────────────────────────────────────────
//   birth        string  프리필 생년월일 표시값 "1997.03.15" (없으면 '')
//   name         string  프리필 이름 (없으면 '')
//   gender       string  'male'|'female'|'other'|'' (프리필·미선택 = '')
//   hour         string  프리필 생시 select 값 ''|'0'..'23'
//   hourOptions  {value:string,label:string}[]  12 시진(호스트 buildHourOptions 유래)
//
// mountOnboarding(container, ctx, handlers) → { read() }
//   handlers = { onStart }. read() = { birth(정규화 전 원문), name, gender, hour } (호스트가 검증).

import { t } from '../i18nClient.js';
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

const FIELD_LABEL = 'font-size:13px;color:var(--color-text-muted);margin-bottom:9px;';
const TEXT_INPUT =
  'width:100%;box-sizing:border-box;background:var(--color-surface);border-radius:18px;' +
  'color:var(--color-text);outline:none;';

/** 성별 3분할 세그먼트 한 칸(선택 = primary 필드 · 비선택 = 서피스 아웃라인). */
function genderSeg(value, selected) {
  const on = value === selected;
  const style = on
    ? 'flex:1;text-align:center;background:var(--color-primary);color:var(--color-on-primary);border:1.5px solid var(--color-primary);border-radius:14px;padding:13px 0;font-size:15px;font-weight:600;min-height:48px;cursor:pointer;'
    : 'flex:1;text-align:center;background:var(--color-surface);color:var(--color-text-muted);border:1px solid var(--color-border);border-radius:14px;padding:13px 0;font-size:15px;min-height:48px;cursor:pointer;';
  return `<button type="button" data-act="gender" data-gender="${value}" aria-pressed="${on ? 'true' : 'false'}" style="${style}">${t(`gender.${value}`)}</button>`;
}

/**
 * 컴프 4b(내 정보 · 직접 입력) 아트보드 마크업.
 * @param {object} ctx ctx 계약 참조
 * @returns {string}
 */
export function onboardingHtml(ctx) {
  const c = ctx || {};
  const hourOpts = Array.isArray(c.hourOptions) ? c.hourOptions : [];
  const hourValue = String(c.hour == null ? '' : c.hour);
  // 생시 3상태 계약(BirthInput 선례 · 뭉개면 안 됨):
  //   '' = 미선택(placeholder) → 미저장(강요 0 · 불변 #5)
  //   'unknown' = "몰라요"(질문했으나 모름) → 1급 신호로 저장 → 사주 카드 재프롬프트 억제
  //   '0'..'23' = 시진
  const options = [
    { value: '', label: t('birth.hourLabel') },
    { value: 'unknown', label: t('onboarding.hourUnknownValue') },
    ...hourOpts,
  ]
    .map(
      (o) =>
        `<option value="${esc(o.value)}"${String(o.value) === hourValue ? ' selected' : ''}>${esc(o.label)}</option>`
    )
    .join('');

  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="padding:40px 24px 28px;display:flex;flex-direction:column;gap:22px;">
          <h1 style="font-size:26px;font-weight:600;margin:0;letter-spacing:-0.02em;line-height:1.35;">${t('onboarding.title')}</h1>
          <div>
            <label style="${FIELD_LABEL}display:block;" for="onb-birth">${t('birth.label')}</label>
            <input id="onb-birth" data-role="birth" type="text" inputmode="numeric" autocomplete="bday" maxlength="10"
              value="${esc(c.birth)}" placeholder="${t('birth.hintFormat')}"
              style="${TEXT_INPUT}border:1.5px solid var(--color-primary);padding:18px 20px;font-size:30px;font-weight:300;letter-spacing:0.02em;">
            <div data-birth-picker="birth"></div>
          </div>
          <div>
            <label style="${FIELD_LABEL}display:block;" for="onb-name">${t('onboarding.nameRow')}</label>
            <input id="onb-name" data-role="name" type="text" autocomplete="off" maxlength="20"
              value="${esc(c.name)}" placeholder="${t('onboarding.namePlaceholder')}"
              style="${TEXT_INPUT}border:1px solid var(--color-border);padding:16px 18px;font-size:16px;">
          </div>
          <div>
            <div style="${FIELD_LABEL}" id="onb-gender-label">${t('onboarding.genderRow')} <span style="color:var(--color-text-faint);">${t('common.optional')}</span></div>
            <div role="group" aria-labelledby="onb-gender-label" style="display:flex;gap:8px;">
              ${genderSeg('female', c.gender)}
              ${genderSeg('male', c.gender)}
              ${genderSeg('other', c.gender)}
            </div>
          </div>
          <div>
            <label style="${FIELD_LABEL}display:block;" for="onb-hour">${t('onboarding.hourRow')} <span style="color:var(--color-text-faint);">${t('common.optional')}</span></label>
            <select id="onb-hour" data-role="hour"
              style="${TEXT_INPUT}border:1px solid var(--color-border);padding:16px 18px;font-size:16px;min-height:48px;cursor:pointer;">
              ${options}
            </select>
          </div>
          <div style="display:flex;flex-direction:column;gap:14px;margin-top:6px;">
            <div style="font-size:13px;color:var(--color-text-faint);text-align:center;">${t('onboarding.trust')}</div>
            <button data-act="start" type="button" style="width:100%;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;">${t('onboarding.cta')}</button>
          </div>
        </div>
      </div>`;
}

/** 입력 중 자동 마스킹: 숫자만 → YYYY.MM.DD(표시). 값 파싱/검증은 호스트. */
function maskBirth(raw) {
  const d = String(raw || '').replace(/\D/g, '').slice(0, 8);
  if (d.length <= 4) return d;
  if (d.length <= 6) return `${d.slice(0, 4)}.${d.slice(4)}`;
  return `${d.slice(0, 4)}.${d.slice(4, 6)}.${d.slice(6)}`;
}

/**
 * 컨테이너에 렌더 + 배선. 성별 세그먼트는 모듈 내부 상태(aria-pressed)로 관리 —
 * 재마운트 없이 토글하므로 입력 중인 텍스트가 보존된다(회귀 방지).
 * @param {HTMLElement} container
 * @param {object} ctx onboardingHtml ctx 계약
 * @param {{onStart?:Function}} [handlers]
 * @returns {{read: () => {birth:string, name:string, gender:string, hour:string}, focusBirth: () => void}}
 */
export function mountOnboarding(container, ctx, handlers = {}) {
  container.innerHTML = onboardingHtml(ctx);

  const birthEl = container.querySelector('[data-role="birth"]');
  const nameEl = container.querySelector('[data-role="name"]');
  const hourEl = container.querySelector('[data-role="hour"]');
  const segs = Array.from(container.querySelectorAll('[data-act="gender"]'));

  if (birthEl) {
    birthEl.addEventListener('input', () => {
      const masked = maskBirth(birthEl.value);
      if (masked !== birthEl.value) birthEl.value = masked;
    });
    // 생일 단독 hero 화면 → 패널 항상 펼침(open:true · D3). 텍스트 input 이 SoT 라
    // read().birth 는 여전히 **원문 표시문자열**이고 호스트 검증(normalizeBirth·13+ 게이트)은 무접촉.
    mountBirthPicker(container.querySelector('[data-birth-picker="birth"]'), {
      input: birthEl,
      open: true,
      labels: birthPickerLabels(),
    });
  }

  // 성별 세그먼트: 같은 칸 재탭 = 해제(선택 강요 0 · 불변 #5). 값은 read() 시 DOM 에서 읽는다.
  const paint = () => {
    for (const b of segs) {
      const on = b.getAttribute('aria-pressed') === 'true';
      b.style.background = on ? 'var(--color-primary)' : 'var(--color-surface)';
      b.style.color = on ? 'var(--color-on-primary)' : 'var(--color-text-muted)';
      b.style.border = on ? '1.5px solid var(--color-primary)' : '1px solid var(--color-border)';
      b.style.fontWeight = on ? '600' : '400';
    }
  };
  for (const b of segs) {
    b.addEventListener('click', () => {
      const wasOn = b.getAttribute('aria-pressed') === 'true';
      for (const other of segs) other.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-pressed', wasOn ? 'false' : 'true');
      paint();
    });
  }

  const start = container.querySelector('[data-act="start"]');
  if (start && typeof handlers.onStart === 'function') start.addEventListener('click', handlers.onStart);

  return {
    read() {
      const on = segs.find((b) => b.getAttribute('aria-pressed') === 'true');
      return {
        birth: birthEl ? birthEl.value.trim() : '',
        name: nameEl ? nameEl.value.trim() : '',
        gender: on ? on.dataset.gender : '',
        hour: hourEl ? hourEl.value : '',
      };
    },
    focusBirth() {
      if (birthEl && typeof birthEl.focus === 'function') birthEl.focus();
    },
  };
}
