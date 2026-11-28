/**
 * BirthPicker — 생년월일 선택 패널(연 select + 월 select + 일 그리드).
 *
 * 설계(아키텍트 계획 D1): **텍스트 input 이 SoT**, 이 컴포넌트는 컨트롤러다.
 *   선택 → `input.value = 'YYYY.MM.DD'` 쓰고 `input` 이벤트 dispatch(기존 마스킹 핸들러와 공존).
 *   역방향(타이핑) → `input` 이벤트 수신해 패널 동기화(`_syncing` 가드로 루프 차단).
 *   → 기존 읽기 경로(digitsToISO/read()) 마이그레이션 0건 · 시드 계약 birth='YYYY-MM-DD' 불변.
 *
 * ★★음력을 읽는 칸 전용 두 가지(판 RC25-M 17a~17c-6 · 판정 `0360` §10-3 ⑤ · §10-7 · §10-10) —
 *   쓰는 곳: 「나」 칸(온보딩 · 설정)과 v2 궁합의 상대 칸(KR 표 있는 나라 · 0364 DD).
 *   **옵션을 안 주면 옛 동작 그대로**(방 · join · 수동추가 피커 = 음력 칸 0):
 *   · `open: 'collapsible'`(안 B) — 처음 펼침(정해진 값이 있으면 접힘) · 날 칸 누름 / 숫자 8 자리 완성이
 *     **유효할 때만** 접힘 · 접히면 「달력으로 고르기」 한 줄 · 다시 누르면 펼침 · 펼친 동안 「접기」 줄 없음.
 *     오류가 생기는 순간 접지 않는다 · 이미 접혀 있으면 그대로(17c-5).
 *   · `calendar` — 양력 · 음력 고르기(트랙 2 열) · 음력 달 패널(29/30 · 요일 줄 없음 · 1 일이 첫 칸) ·
 *     음력이고 그해 그달에 윤달이 있을 때만 윤달 줄(트랙 3 열 · 17c-6) · 음력 오류 두 줄(인라인).
 *     ⛔음력 칸의 글자를 양력으로 읽지 않는다 — 읽기는 `entry()` → `web/lunarCalendar.js readBirthEntry` 하나(§10-5).
 *     양력 ↔ 음력을 바꿔도 칸 글자는 지우지 않는다(뜻만 바뀌고 다시 검사) · 해·달이 바뀌면 윤달 답 초기화.
 *
 * 불변 경계:
 *   - #2 모듈 내 노출 문자열 리터럴 0 — 전부 `labels` 주입(호출부 t()).
 *   - #5 저장·엔진·네트워크 호출 0(선택은 표시만 · localStorage/fetch 미사용).
 *   - D5 minAge 로 일자를 비활성화하지 않는다(막다른 길 회피). disable 대상 = 미래 날짜뿐.
 *   - 무효 조합은 design.md §10 계층 1(인라인 fieldError)로만 알린다.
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
  birthReason,
  birthErrorLabel,
  assertBirthErrorLabels,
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

let uid = 0;

/** 고르기 트랙(양력·음력 2 열 · 윤달 3 열) — 같은 컴포넌트 꼴(§10-10 「둘을 한 컴포넌트로」). */
function makeTrack(groupLabel, options, onPick) {
  const track = document.createElement('div');
  track.className = 'birth-picker__track';
  track.setAttribute('role', 'radiogroup');
  if (groupLabel && groupLabel.id) track.setAttribute('aria-labelledby', groupLabel.id);
  else if (groupLabel) track.setAttribute('aria-label', String(groupLabel));
  if (options.length === 3) track.classList.add('birth-picker__track--3');
  /* ARIA radio 꼴(0360 §13 D3) — 로빙 tabindex: 고른 칸 0 · 없으면 첫 칸 0 · 나머지 -1 (탭 정지 1).
     ←↑ 이전 · →↓ 다음(끝에서 감쌈) = 초점 + 고름(누름과 같은 onPick). Space/Enter 는 버튼 기본(click). */
  const rove = () => {
    let at = buttons.findIndex((b) => b.getAttribute('aria-checked') === 'true');
    if (at < 0) at = 0;
    buttons.forEach((b, i) => { b.tabIndex = i === at ? 0 : -1; });
  };
  const buttons = options.map((o, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'birth-picker__opt tap-hit'; // 판 44 칸 · 누르는 자리만 48(§7.5 A1 · .tap-hit)
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', 'false');
    b.dataset.value = o.value;
    b.textContent = o.label == null ? '' : String(o.label);
    b.addEventListener('click', () => onPick(o.value));
    b.addEventListener('keydown', (ev) => {
      const step = (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') ? 1
        : (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') ? -1 : 0;
      if (!step) return;
      ev.preventDefault();
      const next = buttons[(i + step + buttons.length) % buttons.length];
      next.focus();
      onPick(next.dataset.value);
    });
    track.appendChild(b);
    return b;
  });
  rove();
  return {
    el: track,
    set(value) {
      for (const b of buttons) b.setAttribute('aria-checked', b.dataset.value === value ? 'true' : 'false');
      rove();
    },
  };
}

/**
 * @param {{
 *   input: HTMLInputElement,
 *   open?: 'auto'|'collapsible'|boolean,
 *   foldOnDone?: boolean,
 *   asOf?: string,
 *   labels?: {
 *     year?:string, month?:string, day?:string,
 *     yearValue?:string, monthValue?:string, dayAria?:string,
 *     weekdays?:string[], openCta?:string, closeCta?:string,
 *     panelAria?:string, pickYearMonthFirst?:string, invalid?:string, future?:string, underMin?:string|(() => string)
 *   },
 *   calendar?: {
 *     table: object, lunar: {readBirthEntry, lunarMonthView, LUNAR_YEARS}, cal?: 'solar'|'lunar', leap?: boolean|null,
 *     labels: { group:string, solar:string, lunar:string, leapQuestion:string, leapCaption:string,
 *               leapNo:string, leapYes:string, leapUnknown:string, lunarInvalid:string, lunarOutOfRange:string }
 *   }|null
 * }} opts
 * @returns {{el:HTMLElement, sync:()=>void, destroy:()=>void,
 *   entry:()=>{text:string, cal:'solar'|'lunar', leap:boolean|null}, validate:()=>'ok'|'error'|'none'}}
 */
export function BirthPicker(opts = {}) {
  const input = opts.input;
  const labels = opts.labels || {};
  assertBirthErrorLabels(labels); // C199 — invalid 만 주고 future · underMin 이 없으면 생성 때 던진다
  const asOf = opts.asOf || todayISO();
  const openMode = opts.open === undefined ? 'auto' : opts.open;
  const foldOnDone = opts.foldOnDone === true;
  const calOpt = opts.calendar && opts.calendar.table ? opts.calendar : null;
  const calLabels = calOpt ? calOpt.labels || {} : {};

  const el = document.createElement('div');
  el.className = 'birth-picker';
  if (calOpt) el.classList.add('birth-picker--self');

  // ── 토글(open:'auto' · 'collapsible' 에서만 노출) ──────────────────
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = calOpt ? 'birth-picker__toggle tap tap-hit' : 'birth-picker__toggle tap';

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

  const pending = document.createElement('div');
  pending.className = 'birth-picker__pending';
  pending.setAttribute('role', 'note');
  const pendingIcon = document.createElement('span');
  pendingIcon.className = 'birth-picker__pending-icon';
  pendingIcon.setAttribute('aria-hidden', 'true');
  pendingIcon.textContent = '!';
  const pendingText = document.createElement('span');
  pendingText.textContent = labels.pickYearMonthFirst == null ? '' : String(labels.pickYearMonthFirst);
  pending.append(pendingIcon, pendingText);
  panel.append(selects, pending, weekdays, grid);

  // ── 상태 ────────────────────────────────────────────────────────
  /** @type {{y:number|null,m:number|null,d:number|null}} */
  const state = { y: null, m: null, d: null };
  let expanded = openMode === true || openMode === 'collapsible';
  let syncing = false; // R6 루프 가드(마스킹 ↔ 동기화)
  let cal = calOpt && calOpt.cal === 'lunar' ? 'lunar' : 'solar';
  let leap = calOpt && (calOpt.leap === true || calOpt.leap === false) ? calOpt.leap : null;
  let leapYM = null; // 윤달 답이 붙은 해·달 — 바뀌면 답을 비운다
  /* `calendar.leap` undefined = 아직 안 답함 · null = 「몰라요」(설정 다시 열기에서 복원) · true/false. */
  let leapAnswered = !!calOpt && cal === 'lunar' && calOpt.leap !== undefined;
  const table = calOpt ? calOpt.table : null;
  /* 음력 함수 묶음은 **호출부가 준다**(`web/lunarCalendar.js` 모듈) — 이 컴포넌트가 직접 수입하면 음력 칸이 없는
     피커(join · 상대 · 수동추가)까지 표 · 엔진 음력 모듈을 받아 온다(게스트 join diff 0 · 0360 §3 O1 ⑤). */
  const L = calOpt ? calOpt.lunar : null;
  if (calOpt && (!L || typeof L.readBirthEntry !== 'function' || typeof L.lunarMonthView !== 'function' || !L.LUNAR_YEARS)) {
    throw new TypeError('BirthPicker: calendar needs lunar { readBirthEntry, lunarMonthView, LUNAR_YEARS }');
  }

  // ── 달력 고르기(양력·음력) + 윤달 줄 — calendar 옵션일 때만 ─────────────
  let calTrack = null;
  let leapWrap = null;
  let leapTrack = null;
  let leapLive = null;
  if (calOpt) {
    calTrack = makeTrack(calLabels.group, [
      { value: 'solar', label: calLabels.solar },
      { value: 'lunar', label: calLabels.lunar },
    ], (v) => setCal(v));
    calTrack.el.classList.add('birth-picker__calendar');

    leapWrap = document.createElement('div');
    leapWrap.className = 'birth-picker__leap';
    /* 윤달 줄 읽어 주기(§3 O1 ⑥ · 0360 §13 D2) — 줄 자신에 aria-live 를 달면 새로 붙는 노드를 낭독기가 놓친다.
       피커가 서는 때부터 늘 DOM 에 있는 시각 숨김 live 노드에 질문 글자를 넣고 뺀다(레이아웃 0 · `.sr-only`). */
    leapLive = document.createElement('span');
    leapLive.className = 'sr-only';
    leapLive.setAttribute('aria-live', 'polite');
    leapLive.setAttribute('aria-atomic', 'true');
    const q = document.createElement('p');
    q.className = 'birth-picker__leap-q';
    q.id = `birth-leap-q-${++uid}`;
    q.textContent = calLabels.leapQuestion == null ? '' : String(calLabels.leapQuestion);
    const cap = document.createElement('p');
    cap.className = 'birth-picker__leap-caption';
    cap.textContent = calLabels.leapCaption == null ? '' : String(calLabels.leapCaption);
    leapTrack = makeTrack(q, [
      { value: 'no', label: calLabels.leapNo },
      { value: 'yes', label: calLabels.leapYes },
      { value: 'unknown', label: calLabels.leapUnknown },
    ], (v) => setLeap(v === 'yes' ? true : v === 'no' ? false : null, true));
    leapWrap._parts = [q, cap, leapTrack.el];
    el.append(calTrack.el, toggle, panel, leapWrap, leapLive);
  } else {
    el.append(toggle, panel);
  }

  // 옵션 채우기(연도 = 내림차순 · 월 1..12)
  function fillYears() {
    yearSel.replaceChildren();
    const blankYear = document.createElement('option');
    blankYear.value = '';
    blankYear.textContent = labels.year == null ? '' : String(labels.year);
    yearSel.appendChild(blankYear);
    let years = birthYearOptions(asOf);
    /* 음력 연 범위 = 표(1940~2030) ∩ 지금 피커 연 범위 — 표 밖은 숫자로만 닿는다(§10-3 ③). */
    if (cal === 'lunar') years = years.filter((y) => y >= L.LUNAR_YEARS.min && y <= L.LUNAR_YEARS.max);
    for (const y of years) {
      const o = document.createElement('option');
      o.value = String(y);
      o.textContent = fillLabel(labels.yearValue == null ? '{y}' : labels.yearValue, { y });
      yearSel.appendChild(o);
    }
  }
  fillYears();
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
    } else if (openMode === 'collapsible') {
      toggle.hidden = expanded; // 펼친 동안 「접기」 줄 없음(17b)
    } else {
      toggle.hidden = false;
    }
    panel.hidden = !expanded;
    toggle.textContent = expanded
      ? (labels.closeCta == null ? '' : String(labels.closeCta))
      : (labels.openCta == null ? '' : String(labels.openCta));
    toggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  }

  const lunarMode = () => cal === 'lunar' && !!table;

  /** 자리 표시 31 칸(QA-013 계약 · 음력 달도 같은 모양 — 날 수는 연·월이 정해진 뒤에 선다). */
  function pendingCells() {
    for (let d = 1; d <= 31; d += 1) {
      const sp = document.createElement('span');
      sp.className = 'birth-picker__day birth-picker__day--pending';
      sp.setAttribute('aria-hidden', 'true');
      sp.textContent = String(d);
      grid.appendChild(sp);
    }
  }

  function dayButton(cell, disabled) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'birth-picker__day tap';
    b.textContent = String(cell);
    b.dataset.day = String(cell);
    if (disabled) b.disabled = true;
    b.setAttribute('aria-pressed', state.d === cell ? 'true' : 'false');
    if (labels.dayAria) {
      b.setAttribute('aria-label', fillLabel(labels.dayAria, { y: state.y, m: state.m, d: cell }));
    }
    b.addEventListener('click', onDayClick);
    grid.appendChild(b);
  }

  function renderGrid() {
    grid.replaceChildren();
    /* RC39 17c-r2: 양·음력 모두 연/월 전에는 안내 하나. 임의 날짜 기본값은 넣지 않는다. */
    pending.hidden = !!(state.y && state.m);
    grid.hidden = !pending.hidden;
    weekdays.hidden = !pending.hidden || lunarMode();
    if (!state.y || !state.m) {
      return;
    }
    if (lunarMode()) {
      const view = L.lunarMonthView(table, state.y, state.m);
      if (!view) { pendingCells(); return; }
      for (let d = 1; d <= view.days; d += 1) {
        // D5: 미래 날짜만 비활성 — 그 음력 날의 (평달) 양력이 오늘 뒤면.
        const r = L.readBirthEntry({ text: partsToISO({ y: state.y, m: state.m, d }), cal: 'lunar', leap: null }, table);
        dayButton(d, r.status === 'ok' && r.birth > asOf);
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
      const iso = partsToISO({ y: state.y, m: state.m, d: cell });
      // D5: 미래 날짜만 비활성(연령 게이트로는 막지 않는다).
      dayButton(cell, iso > asOf);
    }
  }

  /** 윤달 줄 — 음력이고 그해 그달에 윤달이 있을 때만(03장 §2). 해·달이 바뀌면 답을 비운다. */
  function renderLeap() {
    if (!leapWrap) return;
    const ym = state.y && state.m ? `${state.y}-${state.m}` : null;
    if (ym && leapYM && ym !== leapYM) { leap = null; leapAnswered = false; } // 다른 해·달 = 다른 물음
    if (ym) leapYM = ym;
    const view = lunarMode() && ym ? L.lunarMonthView(table, state.y, state.m) : null;
    const show = !!(view && view.hasLeap);
    const shown = leapWrap.childNodes.length > 0;
    if (show && !shown) {
      leapWrap.append(...leapWrap._parts);
      leapLive.textContent = calLabels.leapQuestion == null ? '' : String(calLabels.leapQuestion);
    } else if (!show && shown) {
      leapWrap.replaceChildren();
      leapLive.textContent = '';
    }
    leapWrap.hidden = !show;
    /* 안 고름 = checked 0(17c ③) · 「몰라요」를 누름 = 그 칸(17c-6) — 둘 다 값은 null(§10-3 ⑤). */
    leapTrack.set(leap === true ? 'yes' : leap === false ? 'no' : (leapAnswered ? 'unknown' : ''));
  }

  /** 지금 칸의 판정 — 'ok' | 'error' | 'none'(빈칸 · 덜 친 칸). 오류 줄도 여기서 세운다. */
  function refreshValidity() {
    if (lunarMode()) {
      const r = L.readBirthEntry({ text: input ? input.value : '', cal: 'lunar', leap }, table);
      if (r.status === 'lunarInvalid') { fieldError(input, calLabels.lunarInvalid); return 'error'; }
      if (r.status === 'lunarOutOfRange') { fieldError(input, calLabels.lunarOutOfRange); return 'error'; }
      if (r.status !== 'ok') { fieldError(input, null); return 'none'; }
      const lr = labels.invalid ? birthReason(r.birth, { asOf }) : 'ok';
      if (lr !== 'ok') { fieldError(input, birthErrorLabel(labels, lr, r.birth)); return 'error'; } // C199 — 사유별 글자
      fieldError(input, null);
      return 'ok';
    }
    /* 칸 글자 8 자리가 실재하지 않는 날(1995.02.30 등)이면 state 는 비어 있어도 판정은 칸 글자로(0360 §13 D1). */
    const typed = input ? isoToParts(input.value) : null;
    const iso = partsToISO(state) || (typed ? partsToISO(typed) : '');
    if (!iso) {
      fieldError(input, null);
      return 'none';
    }
    const reason = labels.invalid ? birthReason(iso, { asOf }) : 'ok';
    if (reason !== 'ok') { fieldError(input, birthErrorLabel(labels, reason, iso)); return 'error'; } // C199 — 사유별 글자(invalid · future · underMin) · 0443 #15 없는 날은 그 달 일수까지 말한다
    fieldError(input, null);
    return 'ok';
  }

  /** 안 B — 유효한 날이 정해지면 접는다(오류면 그대로 · 17b 노트).
   *  ★`foldOnDone`(open 'auto' 전용 · 판 RC29-S 20a · 판정 0394 §2-1) — 처음 접힘 · 칸 포커스로 펼침은 'auto' 그대로 두고,
   *   유효한 날이 정해지는 순간만 안 B 처럼 접는다(20a 생일 입력 뒤 = 「달력으로 고르기」 한 줄). 옵션을 안 주면 옛 동작 그대로. */
  function collapseIfDone(verdict) {
    const folds = openMode === 'collapsible' || (openMode === 'auto' && foldOnDone);
    if (!folds || !expanded || verdict !== 'ok') return false;
    expanded = false;
    applyExpanded();
    return true;
  }

  /** 텍스트 input(SoT)에 커밋 + input 이벤트 발화. */
  function commit() {
    const iso = partsToISO(state);
    if (!iso || !input) return 'none';
    syncing = true;
    try {
      input.value = isoToDisplay(iso);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    } finally {
      syncing = false;
    }
    renderLeap();
    return refreshValidity();
  }

  function onDayClick(ev) {
    const day = Number(ev.currentTarget.dataset.day);
    if (!day) return;
    state.d = day;
    for (const b of grid.querySelectorAll('.birth-picker__day')) {
      b.setAttribute('aria-pressed', Number(b.dataset.day) === day ? 'true' : 'false');
    }
    const verdict = commit();
    if (collapseIfDone(verdict) && !toggle.hidden) toggle.focus(); // 누른 칸이 사라진다 → 펼침 줄로
  }

  function lunarDayMax(y, m) {
    const view = L.lunarMonthView(table, y, m);
    return view ? view.days : 0;
  }

  function onSelectChange() {
    state.y = yearSel.value ? Number(yearSel.value) : null;
    state.m = monthSel.value ? Number(monthSel.value) : null;
    if (state.y && state.m && state.d) {
      if (lunarMode()) {
        const max = lunarDayMax(state.y, state.m);
        state.d = max ? Math.min(state.d, max) : state.d;
      } else {
        state.d = clampDay(state.y, state.m, state.d); // 1/31 → 2월 보정
      }
    } else if (state.d && (!state.y || !state.m)) {
      // 연·월 미확정이면 일자 유지(그리드 미렌더).
    }
    renderGrid();
    if (state.y && state.m && state.d) commit();
    else { renderLeap(); refreshValidity(); }
  }

  /** input.value → 패널 상태 반영(프리필·타이핑 동기화). */
  function sync() {
    const parts = input ? isoToParts(input.value) : null;
    /* 칸 글자가 8 자리가 아니면(지우는 중 · 덜 적음) 날 칸은 비운다 — 안 비우면 앞서 고른 날의 강조와 오류가 남는다(0360 §13 D5). */
    if (!parts) state.d = null;
    if (parts) {
      state.y = parts.y;
      state.m = parts.m;
      if (lunarMode()) {
        /* ⛔음력 칸은 고치지 않는다(자동 고침 0) — 그 달에 없는 날이면 칸에 표시만 안 하고 오류 줄이 말한다. */
        const max = parts.m >= 1 && parts.m <= 12 ? lunarDayMax(parts.y, parts.m) : 0;
        if (!max) { state.m = parts.m >= 1 && parts.m <= 12 ? parts.m : null; state.d = null; }
        else state.d = parts.d >= 1 && parts.d <= max ? parts.d : null;
      } else {
        /* ⛔양력도 자동 고침 0(0360 §13 D1) — 그 달에 없는 날이면 날 칸을 비우고(강조 0) 칸 글자는 그대로 둔다.
           오류 줄은 refreshValidity() 가 칸 글자로 말한다. 깎기(clampDay)는 select 를 바꿀 때(onSelectChange)만. */
        const max = daysInMonth(parts.y, parts.m);
        if (!max) { state.m = null; state.d = null; }
        else state.d = parts.d >= 1 && parts.d <= max ? parts.d : null;
      }
    }
    yearSel.value = state.y ? String(state.y) : '';
    // 목록 밖 해(음력 1938 등)면 선택이 사라져 빈칸이 된다 — '' 를 다시 넣어 「연」 안내를 고른다. 입력값·연도 범위는 그대로.
    if (yearSel.value === '') yearSel.value = '';
    monthSel.value = state.m ? String(state.m) : '';
    renderGrid();
    renderLeap();
    return refreshValidity();
  }

  function onInputEvent() {
    if (syncing) return; // R6: 자기 커밋 반향 무시
    const verdict = sync();
    const digits = String(input.value || '').replace(/\D/g, '');
    if (digits.length === 8) collapseIfDone(verdict); // 8 자리 완성 · 유효할 때만
  }

  function onFocus() {
    if (openMode !== 'auto' || expanded) return;
    expanded = true;
    applyExpanded();
  }

  function onToggle() {
    expanded = !expanded;
    applyExpanded();
    if (openMode === 'collapsible' && expanded) yearSel.focus(); // 펼침 줄이 숨는다 → 패널 첫 칸으로
  }

  /** 양력 ↔ 음력 — 칸 글자는 그대로 · 뜻만 바뀌고 다시 검사(§10-3 ⑤). */
  function setCal(next) {
    if (!calOpt || (next !== 'solar' && next !== 'lunar') || next === cal) { if (calTrack) calTrack.set(cal); return; }
    cal = next;
    calTrack.set(cal);
    fillYears();
    sync();
  }

  function setLeap(next, byUser) {
    leap = next;
    if (byUser) leapAnswered = true;
    renderLeap();
    refreshValidity();
  }

  yearSel.addEventListener('change', onSelectChange);
  monthSel.addEventListener('change', onSelectChange);
  toggle.addEventListener('click', onToggle);
  if (input) {
    input.addEventListener('input', onInputEvent);
    input.addEventListener('focus', onFocus);
  }

  if (calTrack) calTrack.set(cal);
  const initial = sync();
  /* 안 B 처음 = 펼침 · 단 정해진 값(설정 다시 열기 · 프리필)이면 접힌 채로 연다. */
  if (openMode === 'collapsible' && initial === 'ok') expanded = false;
  applyExpanded();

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

  return {
    el,
    sync,
    destroy,
    /** 칸 그대로 — 읽기는 호출부가 `readBirthEntry(entry(), table)` 로(§10-5 · 직행 `digitsToISO` 0). */
    entry() {
      return { text: input ? input.value : '', cal: calOpt ? cal : 'solar', leap: calOpt && cal === 'lunar' ? leap : null };
    },
    /** 지금 칸을 다시 검사하고 오류 줄을 세운다. */
    validate() {
      return refreshValidity();
    },
  };
}

/**
 * HTML 문자열 패턴 호출부용 — 자리표 `<div data-birth-picker="ROLE">` 에 마운트(D2).
 * @param {HTMLElement} hostEl 자리표 엘리먼트
 * @param {object} opts BirthPicker 옵션
 * @returns {ReturnType<typeof BirthPicker>|null}
 */
export function mountBirthPicker(hostEl, opts = {}) {
  if (!hostEl || !opts.input) return null;
  const picker = BirthPicker(opts);
  hostEl.replaceChildren(picker.el);
  return picker;
}
