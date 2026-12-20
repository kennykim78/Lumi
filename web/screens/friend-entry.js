// R3 step3 역주입 — FRIEND ENTRY(친목 진입 · 8c/8c2 · bond · 구름) 바인드 모듈. room-create.js 패턴 미러.
//
// 접근 = Option B(strangler). 승인된 컴프 마크업(friend-entry.static.js 픽셀 진실)을 소유하고,
// 고정 UI 라벨은 t() 로, 값은 ${ctx.*}(esc) 로 주입한다. 엔진 호출 0(진입 폼).
//
// 2 export(1 파일):
//   · friendEntryHtml/mountFriendEntry       = 8c "나와 친구"(내 정보 + 친구 생일 · 혼자 시작 위임)
//   · friendEntryPairHtml/mountFriendEntryPair = 8c2 "친구와 친구"(A·B 이중입력 · 제3자 displayOnly)
//
// D2(라우팅 현상유지): mount 함수·i18n 만 산출. app.js 라우터 연결은 step4.
//
// 프라이버시(8c2 제3자): displayOnly — save.php/room.php POST 호출 금지 · 저장·통지 0(불변 #5·제3자 최소화).
//   상대/친구 생일은 컴프 플레이스홀더 위 투명 <input type=date> 오버레이(픽셀 보존 + 기능).
//   모드 전환(8c↔8c2)은 onModeSwitch 로 부모(step4)가 소유 — 입력값 보존 정책도 부모 소관.
//
// ── ctx 계약 (step4 라우터가 채움) ──────────────────────────────
//  8c:  { selfInitial, selfName, selfBirth, friendBirth? }
//  8c2: { birthA?, birthB?, savedHint? }   savedHint = "태호 · 지훈 …"(표시명만 · id 미유입)
//
// mountFriendEntry(container, ctx, { onBack, onModeSwitch, onSoloStart, onSubmit(friendBirth) })
// mountFriendEntryPair(container, ctx, { onBack, onModeSwitch, onPickSaved, onSubmit(birthA, birthB) })

import { t } from '../i18nClient.js';
import { formatBirthDigits, digitsToISO, isoToDisplay, birthErrorLabels } from '../ui/birthField.js';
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
    pickYearMonthFirst: t('birth.pickYearMonthFirst'),
    ...birthErrorLabels(t), // C199 — 친구 칸: invalid · future · underMin(만 10)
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

const CLOUD_SVG =
  '<svg viewBox="0 0 54 54" width="60" height="52" role="img" aria-hidden="true"><rect x="4" y="20" width="46" height="24" rx="12" fill="var(--mascot-cloud-body)"/><circle cx="19" cy="23" r="11" fill="var(--mascot-cloud-body)"/><circle cx="38" cy="21" r="12" fill="var(--mascot-cloud-body)"/><circle cx="20.5" cy="28.5" r="2.5" fill="var(--mascot-cloud-ink)"/><circle cx="34.5" cy="28.5" r="2.5" fill="var(--mascot-cloud-ink)"/><path d="M23 31 Q27.5 36 32 31" fill="none" stroke="var(--mascot-cloud-ink)" stroke-width="2" stroke-linecap="round"/><ellipse cx="17" cy="33" rx="3" ry="2" fill="var(--mascot-cloud-cheek)" opacity="0.7"/><ellipse cx="38" cy="33" rx="3" ry="2" fill="var(--mascot-cloud-cheek)" opacity="0.7"/></svg>';

/** 모드 탭(나와 친구 ↔ 친구와 친구). active = 'self'|'pair'. */
function modeTabs(active) {
  const on = 'flex:1;text-align:center;background:var(--color-surface);color:var(--token-good-fg);font-size:13.5px;font-weight:600;padding:9px;border-radius:11px;box-shadow:var(--elevation-soft);cursor:pointer;';
  const off = 'flex:1;text-align:center;color:var(--color-text-muted);font-size:13.5px;font-weight:600;padding:9px;cursor:pointer;';
  return `<div style="background:var(--color-surface-alt);border-radius:14px;padding:4px;display:flex;gap:4px;">
            <span data-mode="self" style="${active === 'self' ? on : off}">${t('entry.friend.tabSelf')}</span>
            <span data-mode="pair" style="${active === 'pair' ? on : off}">${t('entry.friend.tabPair')}</span>
          </div>`;
}

/** birth 입력 박스(숫자 키패드 직접 기입 · datepicker 없음). role = data-role 값. */
function birthOverlayBox(role, { primaryBorder, prefill } = {}) {
  const border = primaryBorder ? '1.5px solid var(--color-primary)' : '1px solid var(--color-border)';
  // 프리필(#/couple?p= 프리셀렉트 계약) 시 표시문자열 'YYYY.MM.DD' 로 value 세팅 → read()·검증 통과.
  const valAttr = prefill ? ` value="${esc(isoToDisplay(prefill))}"` : '';
  return `<label style="display:block;background:var(--color-surface);border:${border};border-radius:18px;padding:15px 20px;"><input type="text" inputmode="numeric" pattern="[0-9.]*" maxlength="10" data-role="${role}"${valAttr} placeholder="YYYY.MM.DD" aria-label="${esc(t('entry.friend.friendBirth'))}" style="width:100%;border:none;background:transparent;outline:none;font-size:26px;font-weight:300;color:var(--color-text);padding:0;min-height:44px;letter-spacing:0.5px;"></label><div data-birth-picker="${role}"></div>`;
}

/* ─────────────────────────  8c · 나와 친구  ───────────────────────── */

/**
 * 컴프 friend-entry(친목 진입 · 나와 친구) 마크업.
 * @param {object} ctx { selfInitial, selfName, selfBirth, friendBirth? }
 * @returns {string}
 */
export function friendEntryHtml(ctx) {
  const c = ctx || {};
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="background:linear-gradient(var(--situation-bond),rgba(230,240,226,0));padding:30px 24px 8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><button type="button" data-act="back" class="tap-hit" aria-label="${t('common.back')}" style="background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;font-size:24px;color:var(--color-text-muted);line-height:1;cursor:pointer;">‹</button><span style="font-size:13px;color:var(--color-text-muted);">${t('couple.partnerBond')}</span><span style="width:18px;"></span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:14px;margin-top:6px;">
            <span style="position:relative;width:66px;height:56px;flex:none;display:inline-block;">${CLOUD_SVG}</span>
            <div style="text-align:center;"><h1 style="font-size:23px;font-weight:600;margin:0 0 6px;letter-spacing:-0.02em;">${t('couple.titleBond')}</h1><div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">${t('couple.introBond')}</div></div>
          </div>
        </div>
        <div style="padding:20px 24px 26px;display:flex;flex-direction:column;gap:14px;">
          ${modeTabs('self')}
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:8px;display:flex;align-items:center;gap:6px;"><span style="width:16px;height:16px;border-radius:50%;background:var(--token-good-bg);color:var(--token-good-fg);display:inline-flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;">${t('entry.friend.selfBadge')}</span>${t('settings.myInfo')}</div>
            <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:18px;padding:14px 18px;display:flex;align-items:center;gap:13px;">
              <div style="width:40px;height:40px;border-radius:50%;background:var(--token-good-bg);color:var(--token-good-fg);display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:600;flex:none;">${esc(c.selfInitial)}</div>
              <div style="flex:1;"><div style="font-size:15px;font-weight:600;">${esc(c.selfName)}</div><div style="font-size:13px;color:var(--color-text-muted);margin-top:1px;">${esc(c.selfBirth)}</div></div>
              <button type="button" class="act-reset tap-hit" data-act="editInfo" style="font-size:13px;color:var(--color-primary);font-weight:600;cursor:pointer;">${t('common.edit')}</button>
            </div>
          </div>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:8px;display:flex;align-items:center;gap:6px;"><span style="width:16px;height:16px;border-radius:50%;background:var(--color-surface-alt);color:var(--color-text-faint);display:inline-flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;">${t('entry.friend.friendBadge')}</span>${t('entry.friend.friendBirth')}</div>
            ${birthOverlayBox('friendBirth', { primaryBorder: true, prefill: c.friendBirth })}
          </div>
          <button data-act="submit" style="width:100%;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;margin-top:2px;">${t('entry.reveal')}</button>
          <div style="display:flex;align-items:center;gap:12px;"><span style="flex:1;height:1px;background:var(--color-border);"></span><span style="font-size:12px;color:var(--color-text-faint);">${t('common.or')}</span><span style="flex:1;height:1px;background:var(--color-border);"></span></div>
          <button data-act="soloStart" style="width:100%;background:var(--color-surface);border:1px solid var(--color-border);color:var(--color-text);font-size:15px;font-weight:600;padding:14px;border-radius:999px;cursor:pointer;">${t('couple.softStart')}</button>
          <div style="font-size:12px;color:var(--color-text-faint);text-align:center;">${t('entry.friend.soloNote')}</div>
        </div>
      </div>`;
}

function wireBirthOverlay(container, role, onInput) {
  const input = container.querySelector(`[data-role="${role}"]`);
  let picker = null;
  // datepicker 제거(PC·모바일) → 숫자 키패드 직접 기입. input 이벤트에서 'YYYY.MM.DD' 자동 포맷.
  if (input) {
    input.addEventListener('input', () => {
      input.value = formatBirthDigits(input.value);
      if (typeof onInput === 'function') onInput(); // 0362 F3 — 칸 입력 때 폼 노트 숨김
    });
    // 연·월 select + 일 그리드 패널을 자리표에 주입(컴프 카드 마크업 무수정 · D2).
    // 8c(friendBirth)·8c2(birthA·birthB) 3인스턴스가 이 경로 하나로 자동 커버된다.
    picker = mountBirthPicker(container.querySelector(`[data-birth-picker="${role}"]`), {
      input,
      labels: birthPickerLabels(),
    });
  }
  const read = () => (input ? digitsToISO(input.value) : '');
  /** 칸을 다시 검사해 피커 인라인 오류를 세운다 → 'ok' | 'error' | 'none'(0362 F3: 'error' 면 폼 노트 0). */
  read.validate = () => (picker ? picker.validate() : 'none');
  return read;
}

function wireModeTabs(container, handlers) {
  container.querySelectorAll('[data-mode]').forEach((tab) => {
    tab.addEventListener('click', () => {
      if (typeof handlers.onModeSwitch === 'function') {
        handlers.onModeSwitch(tab.getAttribute('data-mode'));
      }
    });
  });
}

/**
 * 8c 컨테이너 렌더 + 배선.
 * @param {HTMLElement} container
 * @param {object} ctx friendEntryHtml ctx
 * @param {{onBack?:Function,onModeSwitch?:Function,onEditInfo?:Function,onSoloStart?:Function,onSubmit?:Function}} [handlers]
 * @returns {{ readFriendBirth: () => string }}
 */
export function mountFriendEntry(container, ctx, handlers = {}) {
  container.innerHTML = friendEntryHtml(ctx);
  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="back"]', handlers.onBack);
  wire('[data-act="editInfo"]', handlers.onEditInfo);
  wire('[data-act="soloStart"]', handlers.onSoloStart);
  wireModeTabs(container, handlers);
  const readFriendBirth = wireBirthOverlay(container, 'friendBirth', handlers.onBirthInput);
  const submit = container.querySelector('[data-act="submit"]');
  if (submit) {
    submit.addEventListener('click', () => {
      if (typeof handlers.onSubmit === 'function') handlers.onSubmit(readFriendBirth());
    });
  }
  return { readFriendBirth, validateBirth: () => readFriendBirth.validate() };
}

/* ─────────────────────────  8c2 · 친구와 친구  ───────────────────────── */

const CLOUD_A_SVG =
  '<svg viewBox="0 0 54 54" width="52" height="44" role="img" aria-hidden="true"><rect x="4" y="20" width="46" height="24" rx="12" fill="var(--mascot-cloud-body)"/><circle cx="19" cy="23" r="11" fill="var(--mascot-cloud-body)"/><circle cx="38" cy="21" r="12" fill="var(--mascot-cloud-body)"/><circle cx="20.5" cy="28.5" r="2.5" fill="var(--mascot-cloud-ink)"/><circle cx="34.5" cy="28.5" r="2.5" fill="var(--mascot-cloud-ink)"/><path d="M23 31 Q27.5 36 32 31" fill="none" stroke="var(--mascot-cloud-ink)" stroke-width="2" stroke-linecap="round"/></svg>';
const CLOUD_B_SVG =
  '<svg viewBox="0 0 54 54" width="46" height="40" role="img" aria-hidden="true"><rect x="4" y="20" width="46" height="24" rx="12" fill="var(--illus-friend-animal2)"/><circle cx="19" cy="23" r="11" fill="var(--illus-friend-animal2)"/><circle cx="38" cy="21" r="12" fill="var(--illus-friend-animal2)"/><circle cx="20.5" cy="28.5" r="2.5" fill="var(--illus-friend-animal2-ink)"/><circle cx="34.5" cy="28.5" r="2.5" fill="var(--illus-friend-animal2-ink)"/><path d="M23 31 Q27.5 36 32 31" fill="none" stroke="var(--illus-friend-animal2-ink)" stroke-width="2" stroke-linecap="round"/></svg>';

/**
 * 컴프 friend-entry-pair(친구끼리 · 제3자 displayOnly) 마크업.
 * @param {object} ctx { birthA?, birthB?, savedHint? }
 * @returns {string}
 */
export function friendEntryPairHtml(ctx) {
  const c = ctx || {};
  const savedRow =
    c.savedHint != null && c.savedHint !== ''
      ? `<button type="button" class="act-reset" data-act="pickSaved" style="width:100%;margin-top:8px;background:var(--color-surface-alt);border-radius:14px;padding:10px 14px;display:flex;align-items:center;gap:8px;cursor:pointer;"><span style="font-size:12px;color:var(--color-text-faint);flex:1;">${t('entry.pickSaved')}</span><span style="font-size:12px;color:var(--token-good-fg);font-weight:600;">${esc(c.savedHint)}</span></button>`
      : '';
  return `<div style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div style="background:linear-gradient(var(--situation-bond),rgba(230,240,226,0));padding:30px 24px 8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;"><button type="button" data-act="back" class="tap-hit" aria-label="${t('common.back')}" style="background:none;border:none;padding:0;margin:0;font:inherit;color:inherit;text-align:inherit;font-size:24px;color:var(--color-text-muted);line-height:1;cursor:pointer;">‹</button><span style="font-size:13px;color:var(--color-text-muted);">${t('couple.partnerBond')}</span><span style="width:18px;"></span></div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:14px;margin-top:6px;">
            <span style="position:relative;width:78px;height:56px;flex:none;display:inline-block;">
              <span style="position:absolute;left:0;top:4px;width:52px;height:44px;display:inline-block;">${CLOUD_A_SVG}</span>
              <span style="position:absolute;right:0;top:0;width:46px;height:40px;display:inline-block;">${CLOUD_B_SVG}</span>
            </span>
            <div style="text-align:center;"><h1 style="font-size:23px;font-weight:600;margin:0 0 6px;letter-spacing:-0.02em;">${t('entry.friend.pairTitle')}</h1><div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">${t('entry.friend.pairSub')}</div></div>
          </div>
        </div>
        <div style="padding:20px 24px 26px;display:flex;flex-direction:column;gap:14px;">
          ${modeTabs('pair')}
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:8px;display:flex;align-items:center;gap:6px;"><span style="width:16px;height:16px;border-radius:50%;background:var(--token-good-bg);color:var(--token-good-fg);display:inline-flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;">${t('entry.friend.aLabel')}</span>${t('entry.friend.pairBirthA')}</div>
            ${birthOverlayBox('birthA', { primaryBorder: true, prefill: c.birthA })}
            ${savedRow}
          </div>
          <div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:8px;display:flex;align-items:center;gap:6px;"><span style="width:16px;height:16px;border-radius:50%;background:var(--token-good-bg);color:var(--token-good-fg);display:inline-flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;">${t('entry.friend.bLabel')}</span>${t('entry.friend.pairBirthB')}</div>
            ${birthOverlayBox('birthB', { primaryBorder: false, prefill: c.birthB })}
          </div>
          <button data-act="submit" style="width:100%;background:var(--color-primary);border:none;color:var(--color-on-primary);font-size:16px;font-weight:600;padding:17px;border-radius:999px;cursor:pointer;margin-top:2px;">${t('entry.friend.pairReveal')}</button>
          <div style="font-size:12px;color:var(--color-text-faint);text-align:center;">${t('entry.friend.pairNote')}</div>
        </div>
      </div>`;
}

/**
 * 8c2 컨테이너 렌더 + 배선. 제3자 displayOnly(저장·POST·통지 0).
 * @param {HTMLElement} container
 * @param {object} ctx friendEntryPairHtml ctx
 * @param {{onBack?:Function,onModeSwitch?:Function,onPickSaved?:Function,onSubmit?:Function}} [handlers]
 * @returns {{ readBirthA: () => string, readBirthB: () => string }}
 */
export function mountFriendEntryPair(container, ctx, handlers = {}) {
  container.innerHTML = friendEntryPairHtml(ctx);
  const wire = (sel, fn) => {
    const el = container.querySelector(sel);
    if (el && typeof fn === 'function') el.addEventListener('click', fn);
  };
  wire('[data-act="back"]', handlers.onBack);
  wire('[data-act="pickSaved"]', handlers.onPickSaved);
  wireModeTabs(container, handlers);
  const readBirthA = wireBirthOverlay(container, 'birthA', handlers.onBirthInput);
  const readBirthB = wireBirthOverlay(container, 'birthB', handlers.onBirthInput);
  const submit = container.querySelector('[data-act="submit"]');
  if (submit) {
    submit.addEventListener('click', () => {
      if (typeof handlers.onSubmit === 'function') handlers.onSubmit(readBirthA(), readBirthB());
    });
  }
  /** 두 칸 모두 검사(둘 다 인라인을 세운다) → 하나라도 'error' 면 'error'. */
  const validateBirth = () => {
    const a = readBirthA.validate();
    const b = readBirthB.validate();
    return a === 'error' || b === 'error' ? 'error' : a === 'ok' && b === 'ok' ? 'ok' : 'none';
  };
  /** 칸마다 따로(0362 F3T D1 — 노트 숨김은 칸 단위). 두 칸 모두 검사해 둘 다 인라인을 세운다. */
  const validateSlots = () => ({ a: readBirthA.validate(), b: readBirthB.validate() });
  return { readBirthA, readBirthB, validateBirth, validateSlots };
}
