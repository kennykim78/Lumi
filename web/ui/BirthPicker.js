/**
 * BirthPicker — 생년월일 선택 패널(연 select + 월 select + 일 그리드).
 *
 * 설계(아키텍트 계획 D1): **텍스트 input 이 SoT**, 이 컴포넌트는 컨트롤러다.
 *   선택 → `input.value = 'YYYY.MM.DD'` 쓰고 `input` 이벤트 dispatch(기존 마스킹 핸들러와 공존).
 *   역방향(타이핑) → `input` 이벤트 수신해 패널 동기화(`_syncing` 가드로 루프 차단).
 *   → 기존 읽기 경로(digitsToISO/read()) 마이그레이션 0건 · 시드 계약 birth='YYYY-MM-DD' 불변.
 *
 * 불변 경계:
 *   - #2 모듈 내 노출 문자열 리터럴 0 — 전부 `labels` 주입(호출부 t()).
 *   - #5 저장·엔진·네트워크 호출 0(선택은 표시만 · localStorage/fetch 미사용).
 *   - D5 minAge 로 일자를 비활성화하지 않는다(막다른 길 회피). disable 대상 = 미래 날짜뿐.
 *   - 무효 조합은 design.md §10 계층 1(인라인 fieldError)로만 알린다.
 *
 * COMP-PENDING(birth-picker): 패널 정식 시안 부재 → `data-comp-pending` 부착 + design-requests 등재.
 */
import {
  todayISO,
  isoToDisplay,
  isoToParts,
  partsToISO,
  birthYearOptions,
  daysInMonth,
  clampDay,
  monthGrid,
  isEligibleBirth,
} from './birthField.js';
import { fieldError } from './feedback/fieldError.js';

/** '{y}년 {m}월 {d}일' 류 라벨 치환(순수 · 노출 문자열은 labels 가 소유). */
function fillLabel(tpl, vars) {
  let out = String(tpl == null ? '' : tpl);
  for (const k of Object.keys(vars || {})) {
    out = out.split(`{${k}}`).join(String(vars[k]));
  }
  return out;
}

/**
 * @param {{
 *   input: HTMLInputElement,
 *   open?: 'auto'|boolean,
 *   asOf?: string,
 *   labels?: {
 *     year?:string, month?:string, day?:string,
 *     yearValue?:string, monthValue?:string, dayAria?:string,
 *     weekdays?:string[], openCta?:string, closeCta?:string,
 *     panelAria?:string, invalid?:string
 *   }
 * }} opts
 * @returns {{el:HTMLElement, sync:()=>void, destroy:()=>void}}
 */
export function BirthPicker(opts = {}) {
  const input = opts.input;
  const labels = opts.labels || {};
  const asOf = opts.asOf || todayISO();
  const openMode = opts.open === undefined ? 'auto' : opts.open;

  const el = document.createElement('div');
  el.className = 'birth-picker';
  el.setAttribute('data-comp-pending', 'birth-picker');

  // ── 토글(open:'auto' 에서만 노출) ───────────────────────────────
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'birth-picker__toggle tap';

  // ── 패널 ────────────────────────────────────────────────────────
  const panel = document.createElement('div');
  panel.className = 'birth-picker__panel';
  panel.setAttribute('role', 'group');
  if (labels.panelAria) panel.setAttribute('aria-label', labels.panelAria);

  const selects = document.createElement('div');
  selects.className = 'birth-picker__selects';
  const yearSel = document.createElement('select');
  yearSel.className = 'input birth-picker__year';
  if (labels.year) yearSel.setAttribute('aria-label', labels.year);
  const monthSel = document.createElement('select');
  monthSel.className = 'input birth-picker__month';
  if (labels.month) monthSel.setAttribute('aria-label', labels.month);
  selects.append(yearSel, monthSel);

  const weekdays = document.createElement('div');
  weekdays.className = 'birth-picker__weekdays';
  weekdays.setAttribute('aria-hidden', 'true');
  const wd = Array.isArray(labels.weekdays) ? labels.weekdays : [];
  for (let i = 0; i < 7; i += 1) {
    const c = document.createElement('span');
    c.className = 'birth-picker__weekday';
    c.textContent = wd[i] == null ? '' : String(wd[i]);
    weekdays.appendChild(c);
  }

  const grid = document.createElement('div');
  grid.className = 'birth-picker__grid';

  panel.append(selects, weekdays, grid);
  el.append(toggle, panel);

  // ── 상태 ────────────────────────────────────────────────────────
  /** @type {{y:number|null,m:number|null,d:number|null}} */
  const state = { y: null, m: null, d: null };
  let expanded = openMode === true;
  let syncing = false; // R6 루프 가드(마스킹 ↔ 동기화)

  // 옵션 채우기(연도 = 내림차순 · 월 1..12)
  const blankYear = document.createElement('option');
  blankYear.value = '';
  blankYear.textContent = labels.year == null ? '' : String(labels.year);
  yearSel.appendChild(blankYear);
  for (const y of birthYearOptions(asOf)) {
    const o = document.createElement('option');
    o.value = String(y);
    o.textContent = fillLabel(labels.yearValue == null ? '{y}' : labels.yearValue, { y });
    yearSel.appendChild(o);
  }
  const blankMonth = document.createElement('option');
  blankMonth.value = '';
  blankMonth.textContent = labels.month == null ? '' : String(labels.month);
  monthSel.appendChild(blankMonth);
  for (let m = 1; m <= 12; m += 1) {
    const o = document.createElement('option');
    o.value = String(m);
    o.textContent = fillLabel(labels.monthValue == null ? '{m}' : labels.monthValue, { m });
    monthSel.appendChild(o);
  }

  function applyExpanded() {
    if (openMode === true) {
      expanded = true;
      toggle.hidden = true;
    } else if (openMode === false) {
      expanded = false;
      toggle.hidden = true;
    } else {
      toggle.hidden = false;
    }
    panel.hidden = !expanded;
    toggle.textContent = expanded
      ? (labels.closeCta == null ? '' : String(labels.closeCta))
      : (labels.openCta == null ? '' : String(labels.openCta));
    toggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  }

  function renderGrid() {
    grid.replaceChildren();
    /* ★★QA-013(2026-09-02 · 지시 0156 조건 1ⓒ) — **연/월 전에는 격자가 통째로 비었다.**
     *   요일 머리만 있고 아래가 **빈 화면**이라, 사용자는 「고장」으로 읽는다(실측: `if (!y || !m) return`).
     *   ⇒ **날짜 자리를 미리 그린다**(비활성 · 31칸). 무엇이 채워질 자리인지 **모양으로** 말한다.
     *   ⚠️★**기본값을 넣지 않는다** — 생년월일에 임의 기본값을 넣으면 **안 고른 값이 제출**될 수 있다.
     *   ⚠️**새 문구 0** — 숫자와 비활성 상태만 쓴다(스크린리더에는 안 읽힌다 · `aria-hidden`). */
    if (!state.y || !state.m) {
      for (let d = 1; d <= 31; d += 1) {
        const sp = document.createElement('span');
        sp.className = 'birth-picker__day birth-picker__day--pending';
        sp.setAttribute('aria-hidden', 'true');
        sp.textContent = String(d);
        grid.appendChild(sp);
      }
      return;
    }
    const cells = monthGrid(state.y, state.m);
    for (const cell of cells) {
      if (cell == null) {
        const sp = document.createElement('span');
        sp.className = 'birth-picker__spacer';
        sp.setAttribute('aria-hidden', 'true');
        grid.appendChild(sp);
        continue;
      }
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'birth-picker__day tap';
      b.textContent = String(cell);
      b.dataset.day = String(cell);
      const iso = partsToISO({ y: state.y, m: state.m, d: cell });
      // D5: 미래 날짜만 비활성(연령 게이트로는 막지 않는다).
      if (iso > asOf) b.disabled = true;
      b.setAttribute('aria-pressed', state.d === cell ? 'true' : 'false');
      if (labels.dayAria) {
        b.setAttribute('aria-label', fillLabel(labels.dayAria, { y: state.y, m: state.m, d: cell }));
      }
      b.addEventListener('click', onDayClick);
      grid.appendChild(b);
    }
  }

  function refreshValidity() {
    const iso = partsToISO(state);
    if (!iso) {
      fieldError(input, null);
      return;
    }
    if (labels.invalid && !isEligibleBirth(iso, { asOf })) fieldError(input, labels.invalid);
    else fieldError(input, null);
  }

  /** 텍스트 input(SoT)에 커밋 + input 이벤트 발화. */
  function commit() {
    const iso = partsToISO(state);
    if (!iso || !input) return;
    syncing = true;
    try {
      input.value = isoToDisplay(iso);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    } finally {
      syncing = false;
    }
    refreshValidity();
  }

  function onDayClick(ev) {
    const day = Number(ev.currentTarget.dataset.day);
    if (!day) return;
    state.d = day;
    for (const b of grid.querySelectorAll('.birth-picker__day')) {
      b.setAttribute('aria-pressed', Number(b.dataset.day) === day ? 'true' : 'false');
    }
    commit();
  }

  function onSelectChange() {
    state.y = yearSel.value ? Number(yearSel.value) : null;
    state.m = monthSel.value ? Number(monthSel.value) : null;
    if (state.y && state.m && state.d) {
      state.d = clampDay(state.y, state.m, state.d); // 1/31 → 2월 보정
    } else if (state.d && (!state.y || !state.m)) {
      // 연·월 미확정이면 일자 유지(그리드 미렌더).
    }
    renderGrid();
    if (state.y && state.m && state.d) commit();
    else refreshValidity();
  }

  /** input.value → 패널 상태 반영(프리필·타이핑 동기화). */
  function sync() {
    const parts = input ? isoToParts(input.value) : null;
    if (parts) {
      state.y = parts.y;
      state.m = parts.m;
      state.d = parts.d && parts.m ? clampDay(parts.y, parts.m, parts.d) : null;
      if (!daysInMonth(parts.y, parts.m)) { state.m = null; state.d = null; }
    }
    yearSel.value = state.y ? String(state.y) : '';
    monthSel.value = state.m ? String(state.m) : '';
    renderGrid();
    refreshValidity();
  }

  function onInputEvent() {
    if (syncing) return; // R6: 자기 커밋 반향 무시
    sync();
  }

  function onFocus() {
    if (openMode !== 'auto' || expanded) return;
    expanded = true;
    applyExpanded();
  }

  function onToggle() {
    expanded = !expanded;
    applyExpanded();
  }

  yearSel.addEventListener('change', onSelectChange);
  monthSel.addEventListener('change', onSelectChange);
  toggle.addEventListener('click', onToggle);
  if (input) {
    input.addEventListener('input', onInputEvent);
    input.addEventListener('focus', onFocus);
  }

  applyExpanded();
  sync();

  function destroy() {
    yearSel.removeEventListener('change', onSelectChange);
    monthSel.removeEventListener('change', onSelectChange);
    toggle.removeEventListener('click', onToggle);
    if (input) {
      input.removeEventListener('input', onInputEvent);
      input.removeEventListener('focus', onFocus);
    }
    el.remove();
  }

  return { el, sync, destroy };
}

/**
 * HTML 문자열 패턴 호출부용 — 자리표 `<div data-birth-picker="ROLE">` 에 마운트(D2).
 * @param {HTMLElement} hostEl 자리표 엘리먼트
 * @param {object} opts BirthPicker 옵션
 * @returns {{el:HTMLElement, sync:()=>void, destroy:()=>void}|null}
 */
export function mountBirthPicker(hostEl, opts = {}) {
  if (!hostEl || !opts.input) return null;
  const picker = BirthPicker(opts);
  hostEl.replaceChildren(picker.el);
  return picker;
}
