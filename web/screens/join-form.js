// R3(V6-6 배선) — JOIN FORM 무설치 합류(컴프·join-form 5a) 바인드 모듈.
//
// 접근 = Option B(strangler). 승인된 컴프 마크업(join-form.static.js 픽셀 진실)을 소유하되,
// step3 역주입 = 표시 카드를 **기능형 필드**로 배선한다(참여코드·생일 오버레이·닉네임 입력).
// 고정 UI 라벨은 t() 로, 값은 ${ctx.*}(esc) 로 주입. 엔진 호출 0(폼).
// 게스트 무설치 합류 진입(불변 #4 게스트 온보딩 면제 · public/join.html 규약).
//
// 상호작용(컴프 탭편집 → 기능형):
//   · 참여코드: 딥링크(코드 알려짐)=텍스트 표시 · 수동입력(showCodeInput)=input
//   · 생일: 숫자키패드 직접 기입 numeric text 입력(YYYY.MM.DD 자동 포맷 · datepicker 없음 · birthField SSOT)
//   · 닉네임(선택): 카드형 input
//
// ★★2026-08-26(지시 `0096` 조건 3) — **합류 방식이 둘이 됐다**(Kenny 「둘 다」 · RC16 ①).
//   `code` = 각자 자기 기기에서(원격 방) · `pass` = 이 기기를 돌려 쓰기(한자리에 같이 · 정본 `5a-2`).
//   ★**앞 단계를 늘리지 않는다** — 폼 **안의** 세그먼트다(컴프가 그렇게 그렸다). 새 화면·새 라우트 0.
//   ⚠️ `pass` 는 **코드 필드가 없다** — 이 기기가 이미 그 방에 있다(호스트 기기).
//
// ── ctx 계약 ──────────────────────────────────────────────────
//   code           string   참여 코드 표시(딥링크 · 예 "482619"). showCodeInput 면 무시.
//   showCodeInput  boolean  코드 수동입력 필드 노출(딥링크 아님)
//   min / max      string   생일 범위 'YYYY-MM-DD'(미래·비정상 차단 · 호출자 주입)
//   mode           'code'|'pass'  합류 방식(기본 'code' — ★미지정이면 기존 동작 그대로)
//   showModes      boolean  세그먼트 노출(기본 = mode 가 주어졌을 때만 · 회귀 0)
//   ordinal        number   `pass` 순번 — 「(N번째 사람)」의 **틀 값**(리터럴 아님 · `join.pass.ordinal`)
//
// mountJoinForm(container, ctx, handlers): innerHTML → 배선.
//   handlers = { onJoin(read), onMode(mode) }. onJoin = api/room.php join(호출자 소관).
//   반환 { read, showError(msg), busy(bool), reset() }.
//   ★`reset()` — **넣은 값을 화면에서 지운다**(「넣은 값은 다음 사람에게 안 보여요」의 실행).

import { t } from '../i18nClient.js';
import { formatBirthDigits, digitsToISO, isEligibleBirth, selfBirthVerdict, birthErrorLabels } from '../ui/birthField.js';
import { mountBirthPicker } from '../ui/BirthPicker.js';
import { fieldError, revealFieldError } from '../ui/feedback/fieldError.js';

/** 생년월일 선택 패널 라벨(불변 #2 — BirthPicker 는 리터럴 0 이라 t() 주입 필수). */
function birthPickerLabels(ctx) {
  /* C199 — 손님 본인 칸(「나」): 하한(10) 미달도 기존 나이 문장 onboarding.tooYoung({age: 그 나라 하한}) ·
     하한은 호스트(join.js)가 ctx.selfMinAge() 로 준다(없으면 그릴 때 터진다). */
  const selfMinAge = () => {
    if (!ctx || typeof ctx.selfMinAge !== 'function') throw new Error('join-form: ctx.selfMinAge missing (C199)');
    return ctx.selfMinAge();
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

const SUN_SVG = `<svg viewBox="0 0 54 54" width="64" height="64" role="img" aria-hidden="true"><line x1="27" y1="10.5" x2="27" y2="3" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="38.67" y1="15.33" x2="43.97" y2="10.03" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="43.5" y1="27" x2="51" y2="27" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="38.67" y1="38.67" x2="43.97" y2="43.97" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="27" y1="43.5" x2="27" y2="51" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="15.33" y1="38.67" x2="10.03" y2="43.97" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="10.5" y1="27" x2="3" y2="27" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><line x1="15.33" y1="15.33" x2="10.03" y2="10.03" stroke="var(--illus-curry-body)" stroke-width="2.6" stroke-linecap="round"/><circle cx="27" cy="27" r="16" fill="var(--mascot-sun-body)"/><circle cx="21.25" cy="24.25" r="2.25" fill="var(--mascot-sun-ink)"/><circle cx="32.25" cy="24.25" r="2.25" fill="var(--mascot-sun-ink)"/><ellipse cx="19" cy="30" rx="3" ry="2" fill="var(--mascot-sun-cheek)"/><ellipse cx="35" cy="30" rx="3" ry="2" fill="var(--mascot-sun-cheek)"/><path d="M22 27 Q27 33 32 27" fill="none" stroke="var(--mascot-sun-ink)" stroke-width="2" stroke-linecap="round"/></svg>`;

/**
 * 컴프 join-form(무설치 합류) 아트보드 마크업(기능형 필드).
 * @param {object} ctx ctx 계약 참조
 * @returns {string}
 */
/**
 * 합류 방식 세그먼트(정본 `5a`·`5a-2` 공통 · 2분할).
 * ★라벨·부연 **넷 전부 `t()`** — 리터럴 0(불변 #2). 값은 `data-mode` 로만 오간다.
 */
function modeSegment(mode) {
  /* ⚠️★**키를 조립하지 않는다**(2026-08-26 실측). 첫 판은 `t(\`join.mode.${id}\`)` 였는데,
   *   정적 축(`comp-block-coverage`·`lumi-contract`)은 **리터럴 키만** 본다 →
   *   멀쩡히 그리는 문구가 **「미렌더」로 잡혔다**(5a 블록 4/6).
   *   ★**동적 키는 화면에는 보이고 우리 자에는 안 보인다** — 이번 회차의 축과 같은 계열이다
   *   (「있다」와 「닿는다」의 사촌: **닿는데 우리가 못 본다**). ⇒ 네 키를 **그대로 적는다.** */
  const cell = (id, on, label, hint) => `<button type="button" data-act="mode" data-mode="${id}" aria-pressed="${on}"
      style="flex:1 1 6.5em;min-width:0;min-height:56px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;
      border:1px solid ${on ? 'var(--color-border)' : 'transparent'};cursor:pointer;border-radius:14px;padding:8px 6px;background:${on ? 'var(--color-surface)' : 'transparent'};">
      <span style="font-size:var(--type-label-size);line-height:var(--type-label-line);font-weight:600;color:${on ? 'var(--color-text)' : 'var(--color-text-muted)'};">${label}</span>
      <span style="font-size:var(--type-caption-size);line-height:var(--type-caption-line);color:var(--color-text-muted);">${hint}</span>
    </button>`;
  return `<div data-role="modes" role="group" aria-label="${esc(t('join.mode.aria'))}"
      style="display:flex;flex-wrap:wrap;gap:4px;background:var(--color-surface-sunken);border-radius:16px;padding:4px;">
      ${cell('code', mode !== 'pass', t('join.mode.device'), t('join.mode.codeHint'))}${
  cell('pass', mode === 'pass', t('join.mode.pass'), t('join.mode.passHint'))}
    </div>`;
}

export function joinFormHtml(ctx) {
  const c = ctx || {};
  const mode = c.mode === 'pass' ? 'pass' : 'code';
  const pass = mode === 'pass';
  // ★`pass` 는 코드 필드가 **없다** — 이 기기가 이미 그 방에 있다(정본 `5a-2` · 「코드 입력 없음」).
  const showCode = !pass && (c.showCodeInput || c.code);
  // 코드: 수동입력 or 딥링크 표시.
  const codeField = c.showCodeInput
    ? `<div data-field="code">
        <input class="join-form__code" data-role="code" inputmode="numeric" autocomplete="off" aria-label="${esc(t('join.codeInput'))}" aria-describedby="join-code-hint" placeholder="">
        <div class="join-form__code-hint" data-role="codeHint" id="join-code-hint">${esc(t('join.codeHint'))}</div>
      </div>`
    : `<div class="join-form__code" style="padding:0 var(--space-xs);overflow-wrap:anywhere;">${esc(c.code)}</div>`;
  return `<div class="join-form" style="background:var(--color-bg);display:flex;flex-direction:column;color:var(--color-text);">
        <div class="join-form__header">
          <div style="display:flex;flex-direction:column;align-items:center;gap:12px;margin-top:6px;">
            <span class="join-form__sun">${SUN_SVG}</span>
            <div style="text-align:center;"><h1 style="font-size:var(--type-h1-size);line-height:var(--type-h1-line);font-weight:600;margin:0 0 6px;letter-spacing:-0.02em;">${t('join.title')}</h1><div style="font-size:var(--type-body-size);color:var(--color-text-muted);line-height:var(--type-body-line);">${pass ? t('join.pass.intro') : t('join.intro')}</div>${pass ? `<div style="font-size:14px;color:var(--color-text-muted);line-height:1.5;">${t('join.pass.localOnly')}</div>` : ''}</div>
          </div>
        </div>
        <div class="join-form__body">
          <div class="join-form__ttl"><span aria-hidden="true"></span>${c.showCodeInput && !pass ? t('join.ttlGeneral') : t('party.ttlNotice')}</div>
          ${/* ★★2026-08-26 회차 중 수정 — 첫 판은 `c.showModes || c.mode` 였다.
              `mode` 는 호출부가 **늘 넘긴다**(기본 `'code'`)라 **`showModes` 가 무시됐고**,
              방을 모르는 상태(코드 수동 입력)에서도 「이 기기를 돌려 쓰기」가 떴다.
              ★그걸 고르면 **코드 필드가 사라지는데 넣을 방이 없다 — 막다른 길**이다.
              ⇒ `showModes` **하나로만** 판단한다. `round-walk` 하네스가 이 자리를 잡았다. */
  c.showModes ? modeSegment(mode) : ''}
          ${
            showCode
              ? `<div>
            <div style="font-size:13px;color:var(--color-text-muted);margin-bottom:9px;">${t('join.codeInput')}</div>
            ${codeField}
          </div>`
              : ''
          }
          <div>
            <div class="join-form__label">${t('birth.label')}</div>
            <label class="join-form__birth">
              <input type="text" inputmode="numeric" pattern="[0-9.]*" maxlength="10" data-role="birth" placeholder="${esc(t('birth.hintFormat'))}" aria-label="${esc(t('birth.label'))}" style="width:100%;border:none;background:transparent;outline:none;font-size:30px;font-weight:300;letter-spacing:0.02em;color:var(--color-text);padding:0;">
            </label>
            <p class="t-caption t-muted" data-role="birthExample" style="margin:6px 0 0;">${esc(t('birth.hint'))}</p>
            <div data-birth-picker="birth"></div>
          </div>
          <div>
            <div class="join-form__label">${pass ? `${t('birth.nickname')} <span style="color:var(--color-text-soft);">${
  /* ★**틀이다** — 「(2번째 사람)」의 2 는 **순번**이고 방마다·차례마다 다르다.
   *   리터럴로 박으면 `template-literal` 축이 말한 그 오독이 된다(컴프의 값을 값으로 읽기). */
  t('join.pass.ordinal').replace('{n}', String(c.ordinal || 2))
}</span>` : t('join.nameOptional')}</div>
            <label class="join-form__name">
              <input data-role="nick" autocomplete="off" maxlength="20" aria-label="${esc(t('birth.nickname'))}" placeholder="${esc(t('join.nameExample'))}" style="width:100%;border:none;background:transparent;font-size:var(--type-input-size);line-height:var(--type-input-line);color:var(--color-text);outline:none;">
            </label>
          </div>
          ${
  /* ★★2026-08-26(지시 `0098` 조건 3) — **매운맛 고지**. 정본 `5a`·`5a-2` 둘 다에 있다.
   *   ⚠️★**고지만이다.** 컴프의 블록에는 「좋아요, 같이 할게요」·「나는 빼 주세요」 **버튼 둘**이
   *   더 있는데, 그건 **개인 옵트아웃 컨트롤**이고 Kenny 가 **「보류 유지」로 결정**했다(2026-08-26).
   *   ★**말은 렌더링뿐이고 옵트아웃은 멤버 단위 상태다** — 발주 `0098 §2②` 가 가른 그 둘이다.
   *   ⇒ 안 만든다. 그리고 **죽은 버튼도 안 그린다**(`design.md §10` 무반응 탭 금지).
   * ⚠️ 방이 매운맛일 때만 뜬다(`ctx.spicy`) — 「이 방은 …」이라 **방을 알아야** 참이 된다. */
  c.spicy
    ? `<div style="background:var(--color-surface);border-radius:18px;padding:16px 20px;display:flex;flex-direction:column;gap:8px;">
            <span style="font-size:14.5px;font-weight:700;letter-spacing:-0.01em;">${t('join.spicy.title')}</span>
            <div style="font-size:13px;color:var(--color-text-muted);line-height:1.6;">${t('join.spicy.body')}</div>
          </div>`
    : ''
}
          <div style="display:flex;flex-direction:column;gap:14px;margin-top:4px;">
            <div data-role="note" style="font-size:var(--type-caption-size);line-height:var(--type-caption-line);color:var(--color-text-muted);text-align:center;" hidden></div>
            <div data-role="note-escape" style="text-align:center;" hidden></div>
            <div style="font-size:var(--type-caption-size);line-height:var(--type-caption-line);color:var(--color-text-muted);text-align:center;">${t('join.privacyNote').replace(/\S*·\S*/g, '<span style="white-space:nowrap;">$&</span>')}</div>
            <button data-act="join" class="join-form__submit">${pass ? t('join.pass.submit') : t('join.submit')}</button>
            ${pass ? `<button data-act="pass-done" style="width:100%;min-height:48px;background:transparent;border:none;color:var(--color-text-muted);font-size:14px;padding:6px;cursor:pointer;">${t('join.pass.done')}</button>` : ''}
            ${c.showCodeInput && !pass ? `<a class="join-form__home" href="index.html#/">${t('common.goHome')}</a>` : ''}
          </div>
        </div>
      </div>`;
}

/** Large text: v2-room.css shrinks the birth digits when the field is too narrow for them. Own marker, so the room screens still add theirs on top. */
function ensureLargeTextStyles() {
  const doc = typeof document !== 'undefined' ? document : null;
  if (!doc || !doc.head || typeof doc.head.querySelector !== 'function') return;
  if (doc.head.querySelector('link[data-join-style]')) return;
  const link = doc.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('../../public/assets/v2-room.css', import.meta.url).href;
  link.setAttribute('data-join-style', '');
  doc.head.appendChild(link);
}

/**
 * 컨테이너에 렌더 + 필드 배선.
 * @param {HTMLElement} container
 * @param {object} ctx joinFormHtml ctx 계약
 * @param {{onJoin?:Function}} [handlers] onJoin(read) — 합류 버튼 클릭 시 호출.
 * @returns {{read:()=>{code:string,birth:string,nickname:string}, showError:(msg:string)=>void, busy:(b:boolean)=>void}}
 */
export function mountJoinForm(container, ctx, handlers = {}) {
  ensureLargeTextStyles();
  container.innerHTML = joinFormHtml(ctx);
  const q = (sel) => container.querySelector(sel);
  const birthInput = q('[data-role="birth"]');
  const nickInput = q('[data-role="nick"]');
  const codeInput = q('[data-role="code"]'); // 수동입력 모드만 존재
  const codeHint = q('[data-role="codeHint"]');
  if (codeInput) codeInput.addEventListener('input', () => {
    fieldError(codeInput, null);
    if (codeHint) {
      codeHint.hidden = false;
      codeInput.setAttribute('aria-describedby', codeHint.id);
    }
  });
  const note = q('[data-role="note"]');
  const joinBtn = q('[data-act="join"]');
  const doneBtn = q('[data-act="pass-done"]'); // pass mode only
  for (const input of [codeInput, birthInput, nickInput]) {
    input?.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' || event.isComposing) return;
      event.preventDefault();
      joinBtn?.click();
    });
  }
  let busy = false;
  // 제출 시 사용하는 나이 판정으로 버튼 상태만 동기화한다. 빈칸·불완전 입력의 오류 안내는 유지.
  const syncJoinDisabled = () => {
    const birth = birthInput ? digitsToISO(birthInput.value) : '';
    const young = !!birth && selfBirthVerdict(birth, ctx.selfMinAge()) === 'tooYoung';
    if (joinBtn) joinBtn.disabled = busy || young;
    return { birth, young };
  };

  // datepicker 제거(PC·모바일) → 숫자 키패드 직접 기입. input 이벤트에서 'YYYY.MM.DD' 자동 포맷.
  let picker = null;
  if (birthInput) {
    birthInput.addEventListener('input', () => {
      birthInput.value = formatBirthDigits(birthInput.value);
      const { birth, young } = syncJoinDisabled();
      // 0361 L1 — 칸 입력 때 아래 노트는 걷힌다(빠져나갈 길이 떠 있는 서버 오류 노트는 그대로).
      const slot = q('[data-role="note-escape"]');
      if (note && (!slot || slot.hidden)) { note.hidden = true; note.textContent = ''; }
      // 달력 하한(10세)은 넘지만 나라 하한 미달이면, 기존 제출 시 나이 안내를 입력 때 보여 준다.
      if (note && young && isEligibleBirth(birth, { minAge: 10 })) {
        note.textContent = t('onboarding.tooYoung', { age: ctx.selfMinAge() });
        note.hidden = false;
      }
    });
    // 연·월 select + 일 그리드 패널을 자리표에 주입(컴프 카드 마크업 무수정 · D2).
    picker = mountBirthPicker(q('[data-birth-picker="birth"]'), {
      input: birthInput,
      labels: birthPickerLabels(ctx),
      foldOnDone: true, // a full valid date folds the calendar so the join button stays near
    });
    syncJoinDisabled();
  }

  const api = {
    read: () => {
      const birth = birthInput ? digitsToISO(birthInput.value) : '';
      return {
        code: codeInput ? codeInput.value.replace(/\D/g, '') :String((ctx && ctx.code) || '').trim(),
        birth, // 'YYYY-MM-DD'(엔진 계약) · 미완성 입력이면 ''
        nickname: nickInput ? nickInput.value.trim() : '',
        valid: isEligibleBirth(birth, { minAge: 10 }), // 형식·미래·연도·만10세 하한
      };
    },
    /**
     * 폼 안 안내 문구.
     *
     * ★**빠져나갈 길 자리**(`[data-role="note-escape"]`) — 실측(`0103`): `room_full` 은
     *   「가득 찼어요」라고 말하지만 딥링크 폼에는 **코드 입력칸도 홈 링크도 없어서**
     *   거기서 갈 데가 없었다(갈 수 있는 곳 **0개**). ⚠️사라짐 화면으로 보내면 **거짓말**이다 —
     *   방은 살아 있다. 그래서 **폼은 그대로 두고 빠져나갈 길만** 연다.
     *   ⚠️★그 설명을 **마크업 안 HTML 주석**으로 적었다가 템플릿 리터럴이 백틱에서 끊겼다
     *   (`Unexpected identifier 'room_full'` · 폼이 통째로 안 떴다). ⇒ 설명은 **JS 주석 자리**에.
     *
     * ★두 번째 인자는 **빠져나갈 길**(0104 조건 2) — 있으면 문구 아래
     *   링크 하나를 낸다. 안 주면 **지금까지와 바이트 동일**(회귀 0).
     * @param {string} msg
     * @param {{href:string,label:string}} [escape] 갈 수 있는 곳(예: 홈)
     */
    showError: (msg, escape) => {
      if (!note) return;
      note.hidden = false;
      note.textContent = msg;
      const slot = q('[data-role="note-escape"]');
      if (!slot) return;
      slot.replaceChildren();
      if (!escape || !escape.href || !escape.label) { slot.hidden = true; return; }
      const a = document.createElement('a');
      a.className = 'btn btn--ghost btn--block tap';
      a.href = escape.href;
      a.textContent = escape.label;
      slot.appendChild(a);
      slot.hidden = false;
    },
    /** 5a-r1: 코드 안내를 같은 자리의 필드 오류로 교체한다. */
    showCodeError: (msg) => {
      if (!codeInput) return;
      if (codeHint) codeHint.hidden = true;
      fieldError(codeInput, msg);
      revealFieldError(codeInput);
    },
    /** RC39 2-14 — 필드 오류는 생일 바로 아래, 일반 서버 오류는 showError에 남긴다. */
    showBirthError: (msg) => {
      if (note) { note.hidden = true; note.textContent = ''; }
      const slot = q('[data-role="note-escape"]');
      if (slot) { slot.replaceChildren(); slot.hidden = true; }
      fieldError(birthInput, msg);
      revealFieldError(birthInput);
    },
    /** 피커의 구체 오류 문구를 유지하고 제출 시 오류 칸을 보여 준다. */
    birthInlineUp: () => {
      const up = !!picker && picker.validate() === 'error';
      if (up && note) { note.hidden = true; note.textContent = ''; }
      if (up) revealFieldError(birthInput);
      return up;
    },
    busy: (b) => {
      busy = !!b;
      if (joinBtn) joinBtn.setAttribute('aria-busy', String(busy));
      syncJoinDisabled();
      // Leaving while a person is being sent would lose them; being too young does not lock "done".
      if (doneBtn) doneBtn.disabled = busy;
      // Switching the mode redraws the form and would drop the person being sent.
      for (const m of container.querySelectorAll('[data-act="mode"]')) m.disabled = busy;
      // Disabling the button dropped focus to body; give it back once it is usable again.
      if (!busy && joinBtn && !joinBtn.disabled && typeof document !== 'undefined' && document.activeElement === document.body) {
        joinBtn.focus({ preventScroll: true });
      }
    },
    /**
     * ★★**넣은 값을 화면에서 지운다**(정본 `5a-2` 「넣은 값은 다음 사람에게 안 보여요」).
     *   ⚠️ **`value` 를 비우는 것만으로는 부족하다** — 생일 피커가 고른 값을 들고 있으면
     *   패널을 다시 열었을 때 앞사람 값이 보인다. 그래서 `input` 이벤트로 **컨트롤러까지** 동기화한다.
     *   ★그리고 이 함수는 **로컬 상태를 지우는 것**이지 서버에서 지우는 것이 아니다 —
     *   합류 자체는 이미 방에 들어갔고, 그 사실은 `join.privacyNote` 가 말한다.
     */
    reset: () => {
      for (const input of [birthInput, nickInput]) {
        if (!input) continue;
        input.value = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      if (note) { note.hidden = true; note.textContent = ''; }
      const slot = q('[data-role="note-escape"]');
      if (slot) { slot.replaceChildren(); slot.hidden = true; }   // 앞사람의 빠져나갈 길도 같이 지운다
      if (birthInput) birthInput.focus();
    },
  };

  if (joinBtn && typeof handlers.onJoin === 'function') {
    joinBtn.addEventListener('click', () => {
      if (note) note.hidden = true;
      handlers.onJoin(api.read());
    });
  }
  // 합류 방식 세그먼트 — 값은 `data-mode` 로만 오간다(호출자가 다시 그린다).
  if (typeof handlers.onMode === 'function') {
    for (const b of container.querySelectorAll('[data-act="mode"]')) {
      b.addEventListener('click', () => handlers.onMode(b.getAttribute('data-mode')));
    }
  }
  if (doneBtn && typeof handlers.onPassDone === 'function') {
    doneBtn.addEventListener('click', () => {
      // A typed, unsent person is handed over so that "done" does not drop them.
      const typed = !!(birthInput?.value.trim() || nickInput?.value.trim());
      handlers.onPassDone(typed);
    });
  }
  return api;
}
