/**
 * OptionalFold — 선택 칸 접힘(판 RC29-S 20a ⓐ collapsible · 20b · 판정 0394 §2-1 · §2-3).
 *
 *   선택 칸 여럿(부르는 이름 · 태어난 시)을 **접힌 행**으로 시작한다 — 4e 설정 행 꼴(흰 카드 · 행 사이 hairline · ›)을
 *   그대로 쓴다(base.css settings-card · settings-row · 새 값 0). 행을 누르면 **그 행 자리에** 원래 칸이 펼쳐진다.
 *   ⓐ 안: 상태 분기 0 — 생일 칸을 채워도 행은 접힌 채다(누를 때까지 · 19i-2 손잡이 약속과 같은 뜻 · ⓑ auto 아님).
 *   한 번 편 칸은 다시 접지 않는다(판이 다시 접는 손을 안 그렸다 · 짓지 않는다).
 *
 * 불변 경계:
 *   - #2 노출 글자 리터럴 0 — 행 글자는 호출부가 t() 로 준다(label · optional).
 *   - 칸 노드는 **옮기기만** 한다(사건 · id · 값 · 차례 그대로) · 접힌 칸도 DOM 에 남는다(hidden) — 읽기 · 다시 채우기 손이 그대로 돈다.
 *   - 저장 · 엔진 · 네트워크 0.
 *   - 모르면 터진다: 칸이 없거나 · 같은 부모의 이어진 형제가 아니면 던진다(조용히 일부만 접으면 판과 또 어긋난다).
 *
 * ★값 든 접힘(판 RC31-U 20c · 20d · 판정 0396 §2-3 · (194)) — 칸에 값이 들어 있으면 접힌 행 › 앞에 값 요약을 흐린 글씨로 둔다
 *   (18a 설정 행 값과 같은 틀 = base.css settings-row__value(muted) · 모름 = settings-row__value--unset(faint) · 새 값 0).
 *   값 = 호출부의 value() 가 준다({text, unset?} | null · null = 값 칸 0 = 앞 판 바이트 꼴). 접힘 모듈은 글자를 고르지 않는다.
 *   갱신 = 칸들의 부모에서 input · change · click 사건을 듣고 접힌 행만 다시 칠한다 — 다시 채움 손(wireNameRefill · hour.refill)은
 *   모두 생일 칸 사건 · 피커 누름 안에서 돈다(대상 먼저 → 부모 차례 = 다시 채운 뒤에 칠한다). 손은 그대로 · 접힘을 부르지 않는다.
 *   값 칸은 행 안 인라인 span 하나(글꼴 · 줄 높이 상속) — 행 수 · 행 높이 식은 그대로(잠금 web/v2SmallScreenStructure.test.js SE).
 */

/**
 * 글자 칸(이름) 값 요약 — 사용자 값 그대로(앞뒤 공백만 뺌) · 비면 null.
 * @param {{value?:string}|null} input
 * @returns {{text:string}|null}
 */
export function textFieldValue(input) {
  const v = input && typeof input.value === 'string' ? input.value.trim() : '';
  return v ? { text: v } : null;
}

/** 바깥이 읽는 이름 — 시험 · 측정기가 이 이름으로 찾는다. */
export const FOLD_ROLE = 'optFold';
export const FOLD_ROW_ACT = 'optRow';

/**
 * @param {Array<{key:string, label:string, optional:string, field:HTMLElement,
 *   value?:()=>({text:string, unset?:boolean}|null)}>} items 위에서 아래 차례
 * @returns {{el:HTMLElement, open:(key:string)=>void, isOpen:(key:string)=>boolean, refresh:()=>void}}
 */
export function foldOptional(items) {
  if (!Array.isArray(items) || !items.length) throw new Error('OptionalFold: no items');
  for (const it of items) {
    if (!it || !it.field || !it.key) throw new Error('OptionalFold: item needs key and field');
    if (it.value !== undefined && typeof it.value !== 'function') throw new Error(`OptionalFold: value of ${it.key} must be a function`);
  }
  const parent = items[0].field.parentNode;
  if (!parent) throw new Error('OptionalFold: field has no parent');
  for (let i = 0; i < items.length; i += 1) {
    if (items[i].field.parentNode !== parent) throw new Error('OptionalFold: fields are not siblings');
    if (i > 0 && items[i - 1].field.nextElementSibling !== items[i].field) throw new Error('OptionalFold: fields are not adjacent');
  }

  const el = document.createElement('div');
  el.className = 'opt-fold';
  el.setAttribute('data-role', FOLD_ROLE);
  parent.insertBefore(el, items[0].field);

  const state = items.map((it) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'settings-row settings-row--tap tap';
    row.setAttribute('data-act', FOLD_ROW_ACT);
    row.setAttribute('data-row', it.key);
    row.setAttribute('aria-expanded', 'false');
    const label = document.createElement('span');
    label.className = 'settings-row__label';
    label.appendChild(document.createTextNode(`${it.label} `));
    const opt = document.createElement('span');
    opt.className = 't-faint';
    opt.textContent = it.optional;
    label.appendChild(opt);
    const chev = document.createElement('span');
    chev.className = 'settings-row__chevron';
    chev.setAttribute('aria-hidden', 'true');
    chev.textContent = '›';
    row.append(label, chev);
    const val = document.createElement('span');
    return { key: it.key, field: it.field, row, chev, val, value: it.value || null, open: false };
  });

  /* 값 칠하기 — 값이 있으면 › 바로 앞에 · 없으면 값 칸을 뺀다(빈 칸 = 앞 판 꼴). */
  const paint = (s) => {
    const v = s.value ? s.value() : null;
    if (v && typeof v.text === 'string' && v.text) {
      s.val.className = v.unset ? 'settings-row__value settings-row__value--unset' : 'settings-row__value';
      s.val.textContent = v.text;
      if (s.val.parentNode !== s.row) s.row.insertBefore(s.val, s.chev);
    } else if (s.val.parentNode) {
      s.val.remove();
    }
  };
  const refresh = () => { for (const s of state) if (!s.open) paint(s); };

  /* 차례대로 놓는다 — 이어진 접힌 행은 카드 한 장 · 편 칸은 제자리 · 접힌 칸은 hidden 으로 그 뒤에 남는다. */
  const arrange = () => {
    const out = [];
    let card = null;
    const parked = [];
    for (const s of state) {
      if (s.open) {
        card = null;
        s.field.hidden = false;
        out.push(s.field);
        continue;
      }
      if (!card) {
        card = document.createElement('div');
        card.className = 'settings-card';
        out.push(card);
      }
      card.appendChild(s.row);
      s.field.hidden = true;
      parked.push(s.field);
    }
    el.replaceChildren(...out, ...parked);
  };

  const open = (key) => {
    const s = state.find((x) => x.key === key);
    if (!s) throw new Error(`OptionalFold: unknown row ${key}`);
    if (s.open) return;
    s.open = true;
    s.row.setAttribute('aria-expanded', 'true');
    arrange();
    const focusable = s.field.querySelector('input, select') || s.field.querySelector('button, textarea');
    if (focusable && typeof focusable.focus === 'function') focusable.focus();
  };
  for (const s of state) s.row.addEventListener('click', () => open(s.key));
  for (const type of ['input', 'change', 'click']) parent.addEventListener(type, refresh);
  arrange();
  refresh();

  return { el, open, isOpen: (key) => !!(state.find((x) => x.key === key) || {}).open, refresh };
}
