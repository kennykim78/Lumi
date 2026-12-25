// R3(컴프 4b 개정) — ONBOARDING 내 정보 = **직접 입력 폼**(컴프 segments/4b.html 픽셀 진실).
//
// 변경(구 버전 = 그룹 카드/편집 리빌 행 → 신 버전 = 컴프 직접 입력):
//   생년월일 text input(placeholder YYYY.MM.DD) · 부를 이름 text input · 성별 3분할 세그먼트 ·
//   태어난 시간 select(선택) · 신뢰 카피 · [시작하기].
//
// 역할 경계: 이 모듈은 **입력 UI + 값 읽기(read())** 만 소유한다.
//   검증(형식·미래 차단·min/max)·연령 게이트·저장 키(lumi:selfBirth/selfName/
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
//   hour         string  프리필 생시 select 값 ''|'0'..'23'
//   hourOptions  {value:string,label:string}[]  12 시진(호스트 buildHourOptions 유래)
//   calendar     BirthPicker calendar 옵션|null  「나」 생일 달력(양력·음력 · 표 없는 나라 = null · 판정 0360 §9 Q-1)
//
// mountOnboarding(container, ctx, handlers) → { read() }
//   handlers = { onStart }. read() = { birth(정규화 전 원문), entry({text,cal,leap}), name, hour } (호스트가 검증).
//   ★생일 읽기는 entry → web/lunarCalendar.js readBirthEntry 하나(음력 칸을 digitsToISO 로 바로 읽지 않는다 · 0360 §10-5).
//   ⛔ 성별 칸은 **없앴다**(지시 `0164` §3) — 받아 놓고 아무 데도 안 쓰던 값이다.

import { t } from '../i18nClient.js';
import { isStorageBlocked } from '../identity.js';
import { mountBirthPicker } from '../ui/BirthPicker.js';
import { Mascot } from '../ui/mascot.js';
import { birthErrorLabels } from '../ui/birthField.js';
import { fieldError, revealFieldError } from '../ui/feedback/fieldError.js';
import { foldOptional, textFieldValue } from '../ui/OptionalFold.js';

/**
 * ★접힌 행 값 요약(판 RC31-U 20d · 판정 0396 §2-3) — 이름 = 칸 값 그대로 · 시 = 3상태 계약대로:
 *   'unknown'(「몰라요」 고름 = 명시적 모름) → saju.hourUnknown(18a 설정 행 값 · 흐린 unset) · ''(손 안 댐) → 값 0.
 *   ⛔시진 값('0'..'22')은 값 0 — 이 칸의 기존 표기는 saju.hourOptions(「진시 (07–09시)」)라 판 20d 「9시」 꼴과 다르다
 *   = 0396 §2-3 멈춤 칸(두 화면이 다른 꼴 → 감독). 지금 온보딩은 프리필 0(호스트 ctx hour '')이라 접힌 채 시진 값이 서는 길이 없다.
 * @param {'name'|'hour'} key
 * @param {{value?:string}|null} field
 * @returns {{text:string, unset?:boolean}|null}
 */
export function onbFoldValue(key, field) {
  if (key === 'name') return textFieldValue(field);
  if (key === 'hour') return field && field.value === 'unknown' ? { text: t('saju.hourUnknown'), unset: true } : null;
  throw new Error(`onboarding: unknown fold row ${key}`);
}

/** 생년월일 선택 패널 라벨(불변 #2 — BirthPicker 는 리터럴 0 이라 t() 주입 필수). */
function birthPickerLabels(ctx) {
  /* C199 — 「나」 칸: 하한(10) 미달도 기존 나이 문장 onboarding.tooYoung({age: 그 나라 하한}) · 하한은 호스트가 ctx.minAge 로 준다(없으면 그릴 때 터진다). */
  const selfMinAge = () => {
    if (!ctx || typeof ctx.minAge !== 'number') throw new Error('onboarding: ctx.minAge missing (C199)');
    return ctx.minAge;
  };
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
    pickYearMonthFirst: t('birth.pickYearMonthFirst'),
    ...birthErrorLabels(t, { selfMinAge }),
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

/* 라벨 줄 높이 = 판 4b .lb 그대로(선언 없음 = 글꼴 기본 · 0360 O1 판 대조 · 앞 판은 본문 줄 높이를 물려 받아 5px 컸다). */
const FIELD_LABEL = 'font-size:13px;line-height:normal;color:var(--color-text-muted);margin-bottom:9px;';
const TEXT_INPUT =
  'width:100%;box-sizing:border-box;background:var(--color-surface);border-radius:18px;' +
  'color:var(--color-text);outline:none;';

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
        <div class="onb-content" style="display:flex;flex-direction:column;gap:22px;">
          <h1 style="font-size:26px;font-weight:600;margin:0;letter-spacing:-0.02em;line-height:1.35;">${esc(c.copy?.title || t('onboarding.title'))}</h1>
          <p class="t-body t-muted" data-copy-help="onboarding.intro">${c.copy ? esc(c.copy.intro) : esc(t('onboarding.intro'))}</p>
          <div class="onb-birth">
            <label class="onb-birth__label" for="onb-birth">${t('birth.label')}</label>
            <input id="onb-birth" data-role="birth" type="text" inputmode="numeric" autocomplete="bday" maxlength="10"
              value="${esc(c.birth)}" placeholder="${t('birth.hintFormat')}"
              style="${TEXT_INPUT}border:1.5px solid var(--color-primary);padding:18px 20px;padding-inline:min(20px,calc(50vw - 110px));font-size:30px;line-height:1.3;font-weight:300;letter-spacing:0.02em;">
            <p class="t-caption t-muted" data-role="birthExample" style="margin:6px 0 0;">${esc(t('birth.hint'))}</p>
            <div data-birth-picker="birth"></div>
            ${c.calendar ? `<p class="t-body t-muted" data-copy-help="onboarding.calendarHelp">${esc(t('onboarding.calendarHelp'))}</p>` : ''}
          </div>
          <div data-block="name">
            <p class="t-body t-muted" data-copy-help="onboarding.nameHelp">${esc(t('onboarding.nameHelp'))}</p>
            <label style="${FIELD_LABEL}display:block;" for="onb-name">${t('onboarding.nameRow')}</label>
            <input id="onb-name" data-role="name" type="text" autocomplete="off" maxlength="20"
              value="${esc(c.name)}" placeholder="${t('onboarding.namePlaceholder')}"
              style="${TEXT_INPUT}border:1px solid var(--color-border);padding:16px 18px;font-size:var(--type-input-size);">
          </div>
          <div data-block="hour">
            <p class="t-body t-muted" data-copy-help="onboarding.hourHelp">${esc(t('onboarding.hourHelp'))}</p>
            <label style="${FIELD_LABEL}display:block;" for="onb-hour">${t('onboarding.hourRow')} <span style="color:var(--color-text-faint);">${t('common.optional')}</span></label>
            <select id="onb-hour" data-role="hour"
              style="${TEXT_INPUT}border:1px solid var(--color-border);padding:16px 18px;font-size:var(--type-input-size);line-height:var(--type-input-line);height:58px;min-height:48px;cursor:pointer;">
              ${options}
            </select>
          </div>
          <div class="onb-dock" data-role="dock">
            <div style="font-size:13px;line-height:normal;color:var(--color-text-faint);text-align:center;">${t(isStorageBlocked() ? 'error.storageBlocked' : 'onboarding.trust')}</div>
            <button data-act="start" type="button" style="width:100%;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;">${c.copy ? esc(c.copy.cta) : t('onboarding.cta')}</button>
            ${c.copy ? `<button data-act="later" type="button" style="width:100%;min-height:48px;background:none;border:none;color:var(--color-text-muted);font-size:15px;cursor:pointer;">${esc(c.copy.later)}</button>` : ''}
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

/* 「창이 줄었다(키보드)」 문턱 — 판 RC29-S 20b 키보드 틀(.kb 높이 260)보다 작게 잡아 주소창 접힘·펼침(약 56)은
   키보드로 안 읽고 키보드 창 축소는 놓치지 않는다(판정 0395 §2-3 · 새 상수 하나). */
const KEYBOARD_SHRINK_MIN_PX = 150;

/**
 * ★키보드 창 축소 판 — 판 20b 각주 「키보드가 열리면 고정 묶음은 키보드 뒤로 간다 · 끌어올리지 않는다」를
 * 창이 줄어드는 판(인앱 웹뷰 등)에서도 지킨다(판정 0395 §2-3 · 등재 (195)): 창이 처음 높이보다 문턱 넘게 줄었고 ∧
 * 묶음 밖 내용 입력 칸에 포커스가 있으면 묶음을 숨긴다(hidden · 자리 0 = 키보드 뒤와 같은 결과).
 * 포커스가 빠지거나 창이 돌아오면 hidden 을 지워 처음 렌더 그대로(키보드 없는 판 = 묶음 바이트 손 0).
 * 잠금 web/onbDockKeyboard.test.js.
 * @param {HTMLElement} container
 */
function hideDockBehindKeyboard(container) {
  const dock = container.querySelector('[data-role="dock"]');
  if (!dock || typeof window === 'undefined') return;
  let baseH = window.innerHeight;
  let baseW = window.innerWidth;
  const isField = (el) => !!el && container.contains(el) && !dock.contains(el) && /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName);
  const update = (focused) => {
    const hide = baseH - window.innerHeight > KEYBOARD_SHRINK_MIN_PX && isField(focused);
    if (dock.hidden !== hide) dock.hidden = hide;
  };
  const onResize = () => {
    if (!dock.isConnected) { window.removeEventListener('resize', onResize); return; }
    // 회전(폭이 바뀜) · 창이 더 커짐 = 새 처음 높이.
    if (window.innerWidth !== baseW || window.innerHeight > baseH) { baseW = window.innerWidth; baseH = window.innerHeight; }
    update(document.activeElement);
  };
  window.addEventListener('resize', onResize);
  container.addEventListener('focusin', (e) => update(e.target));
  container.addEventListener('focusout', (e) => update(e.relatedTarget));
}

/**
 * 컨테이너에 렌더 + 배선. 성별 세그먼트는 모듈 내부 상태(aria-pressed)로 관리 —
 * 재마운트 없이 토글하므로 입력 중인 텍스트가 보존된다(회귀 방지).
 * @param {HTMLElement} container
 * @param {object} ctx onboardingHtml ctx 계약
 * @param {{onStart?:Function}} [handlers]
 * @returns {{read: () => {birth:string, entry:{text:string,cal:string,leap:(boolean|null)}, name:string, hour:string},
 *   focusBirth: () => void, validateBirth: () => string, showBirthError: (message:string) => void}}
 */
export function mountOnboarding(container, ctx, handlers = {}) {
  container.innerHTML = onboardingHtml(ctx);
  // The later birth form (mock 12/25 screen 7).
  const title = ctx?.copy ? container.querySelector('h1') : null;
  if (title) {
    title.classList.add('mascot-beside');
    title.appendChild(Mascot({ kind: 'moon', size: 40 }));
  }

  const birthEl = container.querySelector('[data-role="birth"]');
  const nameEl = container.querySelector('[data-role="name"]');
  const hourEl = container.querySelector('[data-role="hour"]');

  let picker = null;
  if (birthEl) {
    birthEl.addEventListener('input', () => {
      const masked = maskBirth(birthEl.value);
      if (masked !== birthEl.value) birthEl.value = masked;
    });
    // ★RC25-M 안 B(17a · 17b · 판정 0360 §10-7) — 처음 펼침(10c) · 유효한 날이 정해지면 접혀 「달력으로 고르기」 한 줄 ·
    //   다시 누르면 펼침 · sticky 0. 텍스트 input 이 SoT 라 read().birth 는 여전히 **원문 표시문자열**.
    //   양력·음력 고르기 · 음력 달 패널 · 윤달 줄은 calendar 옵션이 있을 때만(표 없는 나라 = 칸 없음).
    picker = mountBirthPicker(container.querySelector('[data-birth-picker="birth"]'), {
      input: birthEl,
      // The later birth form (it has its own copy) starts with the calendar folded, as in the mock.
      open: ctx && ctx.copy ? 'auto' : 'collapsible',
      foldOnDone: !!(ctx && ctx.copy),
      labels: birthPickerLabels(ctx),
      calendar: (ctx && ctx.calendar) || null,
    });
  }

  /* ★★선택 칸 접힘(판 RC29-S 20b · 판정 0394 §2-3) — 20a 상대 칸과 같은 무늬: 부르는 이름 · 태어난 시를 접힌 두 행으로.
     접힌 「부르는 이름」 = 「부르는 이름 (선택)」(기존 onboarding.nameRow + common.optional · 새 글자 0 · 비우면 「나」 = 선택).
     행을 누르면 그 자리에 원래 칸이 펼쳐진다 · 칸은 옮기기만(read() · id 그대로). 사이 = 내용 사이 22(판 20b .scr gap). */
  const nameBlock = container.querySelector('[data-block="name"]');
  const hourBlock = container.querySelector('[data-block="hour"]');
  if (nameBlock && hourBlock) {
    /* ★값 든 접힘(판 RC31-U 20d · 0396 §2-3) — 칸 값이 접힌 행 › 앞에 흐리게 선다(onbFoldValue). 잠금 web/v2SmallScreenStructure.test.js SE. */
    const fold = foldOptional([
      { key: 'name', label: t('onboarding.nameRow'), optional: t('common.optional'), field: nameBlock, value: () => onbFoldValue('name', nameEl) },
      { key: 'hour', label: t('onboarding.hourRow'), optional: t('common.optional'), field: hourBlock, value: () => onbFoldValue('hour', hourEl) },
    ]);
    fold.el.style.cssText = 'display:flex;flex-direction:column;gap:22px;';
  }

  const start = container.querySelector('[data-act="start"]');
  if (start && typeof handlers.onStart === 'function') start.addEventListener('click', handlers.onStart);
  const later = container.querySelector('[data-act="later"]');
  if (later && typeof handlers.onLater === 'function') later.addEventListener('click', handlers.onLater);

  hideDockBehindKeyboard(container);

  return {
    read() {
      return {
        birth: birthEl ? birthEl.value.trim() : '',
        entry: picker ? picker.entry() : { text: birthEl ? birthEl.value : '', cal: 'solar', leap: null },
        name: nameEl ? nameEl.value.trim() : '',
        hour: hourEl ? hourEl.value : '',
      };
    },
    focusBirth() {
      if (birthEl && typeof birthEl.focus === 'function') birthEl.focus();
    },
    /** 생일 칸을 다시 검사해 인라인 오류 줄을 세운다(음력 오류 두 줄 · 피커 소유). */
    validateBirth() {
      return picker ? picker.validate() : 'none';
    },
    /** 0443 UX #14 — 빈칸·덜 적음 오류도 다른 생일 오류와 같은 자리(칸 바로 아래)·같은 꼴(fieldError)로 세운다. */
    showBirthError(message) {
      fieldError(birthEl, message);
      revealFieldError(birthEl);
    },
  };
}
