// 뼈대 공용 조각 — 표지 · 줄 · 상대 받는 칸 (판정 0282 §3 · 규칙 0278 §4)
//
// ★왜 한 곳인가 — 뼈대 면 넷이 **같은 표지 규약**을 쓴다. 규약이 면마다 갈리면
//   세는 자(web/skeletonTemp.js)와 하네스가 **면마다 다른 것을 찾아야** 한다.
//   ⇒ 속성 이름과 표지 꼴을 여기 한 자리에 둔다(⛔글자를 두 곳에 안 적는다).
//
// ⚠️★이 파일 주석에 backtick 을 안 쓴다 — qa-gate 의 screen literal 검사가
//   backtick 을 문자열 구분자로 읽어서 주석 속 한글을 노출 리터럴로 센다.

import { t } from '../i18nClient.js';

/** ★바깥이 읽는 자리 — 임시 표지의 속성 이름(하네스·자가 이 상수를 수입한다). */
export const SKELETON_ATTR = 'data-skeleton';

/** ★바깥이 읽는 자리 — 어느 걸음까지 섰나(완주 하네스가 이 이름으로 찾는다). */
export const STEP_ATTR = 'data-step';

/** 한 줄 블록 — 값은 팩에서 온 글자다(textContent 라 마크업이 안 실린다). */
export function line(cls, value) {
  const p = document.createElement('p');
  p.className = cls;
  p.textContent = value;
  return p;
}

/**
 * ★임시 표지 — 글자 대신 **슬롯 이름 그대로**(0278 §4).
 * ⛔이건 문구가 아니다. 목록(web/skeletonTemp.js)이 이 id 로 센다.
 * @param {string} id 임시 목록의 id
 * @param {string} slot 자리 이름(09장 슬롯 이름 · 또는 그 자리를 가리키는 말)
 */
export function mark(id, slot) {
  const p = line('v2-step__temp', `[{${slot}}]`);
  p.setAttribute(SKELETON_ATTR, id);
  return p;
}

/**
 * ★상대를 받는 칸 — 컴프가 **안 그린 상호작용**이라 가장 단순한 한 가지로 잇는다
 * (생년월일 한 칸 + 버튼 하나 · 0278 §4). ⛔저장된 사람 고르기 갈래를 지어내지 않는다.
 *
 * ★**임시 id 를 더 받지 않는다**(2026-09-23 · `0293`) — 7판이 글자를 줘서 **표지가 없다**.
 * @param {string} inputId 칸의 id(하네스가 이 이름으로 찾는다)
 * @param {(digits:string, name:string)=>void} onGo 사람이 눌렀을 때 — 받은 것은 **타이핑된 그대로**다
 *   (둘째 인자 = **부르는 이름** · ⛔계산 인자와 **자리가 다르다** · 03장)
 */
export function targetForm(inputId, onGo) {
  const form = document.createElement('div');
  form.className = 'v2-skeleton__target';
  /* ★★**글자가 왔다**(2026-09-23 · 0293 · 7판 7e) — 제목 · 생년월일 · 부르는 이름 · 다음 · 저장 안내.
     ⇒ 이 칸은 더 이상 표지가 아니다(임시 targetForm 계열이 내려갔다).
     ⛔한글을 여기 안 적는다 — 전부 t(v2steps.*) 이고, 그 값이 컴프 7h 와 같은지는
     web/v2CompGlyphs.test.js 가 문다. ⚠️상호작용은 여전히 가장 단순한 한 가지다(칸 둘 + 버튼 하나). */
  form.appendChild(line('t-h2 v2-skeleton__target-title', t('v2steps.targetTitle')));
  form.appendChild(line('t-caption v2-skeleton__target-label', t('v2steps.birthLabel')));
  const input = document.createElement('input');
  input.id = inputId;
  input.type = 'text';
  input.inputMode = 'numeric';
  input.maxLength = 10;
  input.className = 'v2-skeleton__target-input';
  form.appendChild(input);

  /* ★**부르는 이름**(7e · 03장 한 줄): 선택 · 6자 · **기기 안에만** · ⛔계산 입력이 아니다. */
  form.appendChild(line('t-caption v2-skeleton__name-label', t('v2steps.nameLabel')));
  const name = document.createElement('input');
  name.id = `${inputId}-name`;
  name.type = 'text';
  name.maxLength = NAME_MAX;
  name.placeholder = t('v2steps.namePlaceholder');
  name.className = 'v2-skeleton__name-input';
  form.appendChild(name);
  form.appendChild(line('t-caption v2-skeleton__name-help', t('v2steps.nameHelp')));
  form.appendChild(line('t-caption v2-skeleton__storage-note', t('v2steps.storageNote')));

  const go = document.createElement('button');
  go.type = 'button';
  go.className = 'btn btn--primary v2-skeleton__go';
  go.textContent = t('v2steps.next');
  /* ⛔이름은 **두 번째 인자**로만 나간다 — 계산에 쓰는 자리(생일)와 **자리가 다르다**(제3조·03장). */
  go.addEventListener('click', () => onGo(input.value, name.value));
  form.appendChild(go);
  return form;
}

/** ★부르는 이름 한도 — 7판 7g 「부르는 이름 6자」(⛔수를 두 곳에 안 적는다). */
export const NAME_MAX = 6;
