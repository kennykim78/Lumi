// 뼈대 공용 조각 — 표지 · 줄 · 상대 받는 칸 (판정 0282 §3 · 규칙 0278 §4)
//
// ★왜 한 곳인가 — 뼈대 면 넷이 **같은 표지 규약**을 쓴다. 규약이 면마다 갈리면
//   세는 자(web/skeletonTemp.js)와 하네스가 **면마다 다른 것을 찾아야** 한다.
//   ⇒ 속성 이름과 표지 꼴을 여기 한 자리에 둔다(⛔글자를 두 곳에 안 적는다).
//
// ⚠️★이 파일 주석에 backtick 을 안 쓴다 — qa-gate 의 screen literal 검사가
//   backtick 을 문자열 구분자로 읽어서 주석 속 한글을 노출 리터럴로 센다.

import { t } from '../i18nClient.js';
import { isStorageBlocked } from '../identity.js';
import { digitsToISO, formatBirthDigits } from '../ui/birthField.js';
import { callNameOf } from '../callName.js';
import { fieldError, revealFieldError } from '../ui/feedback/fieldError.js';

export function focusStepHeading(heading) {
  if (!heading) return;
  heading.setAttribute('tabindex', '-1');
  heading.style.outline = 'none';
  heading.focus({ preventScroll: true });
}

/**
 * ★★부르는 이름 다시 채우기 — 이름 칸이 있는 곳 전부(궁합 · 상대 보기 · 보드)가 이 한 손을 쓴다(판정 0336 §2-2 ② · 0334 §3 A3 꼴).
 *   생년월일 칸이 여덟 자리가 되면 그 생일로 저장된 이름을 읽어 이름 칸이 **비었거나 다시 채운 값**일 때만 채운다.
 *   ⇒ 제출 때 빈 칸은 **사람이 지웠다**만 뜻한다(저장 호출의 「비면 지운다」가 사람 손일 때만 돈다).
 *   ⛔사람이 친 이름은 안 덮는다 · 생일이 바뀌어 저장 값이 없으면 **다시 채운 값만** 지운다 · 저장 값 없음 + 손 안 댄 칸 = 아무것도 안 한다.
 *   읽기만 한다(네트워크 0 · 저장 0 · 시드 무접촉 · 이름은 계산 인자가 아니다). 잠금 web/v2CoupleNameRefill.test.js · web/v2PartnerDoor.test.js.
 *   ★키 규칙(0364 §12-8 ②): 다시 채우기가 읽는 키 == 제출 때 saveCallName 이 쓰는 키. 칸이 음력을 고를 수 있으면(상대 칸 · KR)
 *   호출부가 readBirth 를 줘서 그 칸의 제출 읽기와 같은 양력으로 읽는다(음력 글자를 양력으로 읽지 않는다).
 * @param {HTMLInputElement} birthInput 생년월일 칸
 * @param {HTMLInputElement} nameInput 부르는 이름 칸
 * @param {(text:string)=>string} [readBirth] 칸 글자 → 양력 ISO(못 읽으면 빈 글자) · 없으면 digitsToISO(앞 판 그대로)
 * @returns {() => void} 지금 칸 값으로 다시 채우기를 한 번 더 돈다(달력 · 윤달 고름은 input 사건을 안 내서 호출부가 부른다)
 */
export function wireNameRefill(birthInput, nameInput, readBirth = digitsToISO) {
  let refilled = false;
  nameInput.addEventListener('input', () => { refilled = false; });   // 사람 손이 닿으면 더는 다시 채운 값이 아니다
  const refresh = () => {
    const b = readBirth(birthInput.value);
    const saved = b ? callNameOf(b) : null;
    if (saved) {
      if (nameInput.value === '' || refilled) { nameInput.value = saved; refilled = true; }
    } else if (refilled) {
      nameInput.value = '';
      refilled = false;
    }
  };
  birthInput.addEventListener('input', refresh);
  return refresh;
}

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
 * @param {(text:string)=>string} [readBirth] 이름 다시 채우기의 생일 읽개(wireNameRefill 셋째 인자) · 없으면 digitsToISO
 */
export function targetForm(inputId, onGo, readBirth, helpKey) {
  const form = document.createElement('div');
  form.className = 'v2-skeleton__target';
  /* ★★**글자가 왔다**(2026-09-23 · 0293 · 7판 7e) — 제목 · 생년월일 · 부르는 이름 · 다음 · 저장 안내.
     ⇒ 이 칸은 더 이상 표지가 아니다(임시 targetForm 계열이 내려갔다).
     ⛔한글을 여기 안 적는다 — 전부 t(v2steps.*) 이고, 그 값이 컴프 7h 와 같은지는
     web/v2CompGlyphs.test.js 가 문다. ⚠️상호작용은 여전히 가장 단순한 한 가지다(칸 둘 + 버튼 하나). */
  form.appendChild(line('t-h2 v2-skeleton__target-title', t('v2steps.targetTitle')));
  if (helpKey) form.appendChild(line('t-body t-muted v2-skeleton__target-help', t(helpKey)));
  form.appendChild(line('t-caption v2-skeleton__target-label', t('v2steps.birthLabel')));
  const input = document.createElement('input');
  input.id = inputId;
  input.type = 'text';
  input.inputMode = 'numeric';
  input.maxLength = 10;
  input.className = 'v2-skeleton__target-input';
  /* ★★자동 점 넣기(판정 0401 §5 Q1-204 · OPEN-1 (204)) — 온보딩 생일 칸의 input 손과 같은 호출 꼴:
     숫자만 · 8 자리 · YYYY.MM.DD · 값이 같으면 다시 안 쓴다(커서 유지). 형식 함수 = birthField SSOT formatBirthDigits(새 형식 함수 0).
     ⛔이 손이 칸의 **첫** input 손이어야 한다 — 이름 다시 채우기(아래) · 피커 · 시 다시 채우기(부르는 면)가 점 든 값을 읽는다.
     잠금 web/v2PartnerBirthDots.test.js. */
  input.addEventListener('input', () => {
    const masked = formatBirthDigits(input.value);
    if (masked !== input.value) input.value = masked;
  });
  form.appendChild(input);

  /* ★**부르는 이름**(7e · 03장 한 줄): 선택 · 12자 · **기기 안에만** · ⛔계산 입력이 아니다. */
  form.appendChild(line('t-caption v2-skeleton__name-label', t('v2steps.nameLabel')));
  const name = document.createElement('input');
  name.id = `${inputId}-name`;
  name.type = 'text';
  name.maxLength = NAME_MAX;
  name.placeholder = t('v2steps.namePlaceholder');
  name.className = 'v2-skeleton__name-input';
  form.appendChild(name);
  form.refreshNameRefill = wireNameRefill(input, name, readBirth);   // ★셋째 인자 = 칸 글자 → 양력(없으면 앞 판 digitsToISO · 0364 §12-8) · 달력 고름이 바뀌면 호출부가 refreshNameRefill 을 부른다
  // ★저장된 부르는 이름 다시 채우기(0336 §2-2 ② · 궁합 · 상대 보기 둘 다)
  form.appendChild(line('t-caption v2-skeleton__name-help', t('v2steps.nameHelp')));
  form.appendChild(line('t-caption v2-skeleton__storage-note', t(isStorageBlocked() ? 'error.storageBlocked' : 'v2steps.storageNote')));

  const go = document.createElement('button');
  go.type = 'button';
  go.className = 'btn btn--primary v2-skeleton__go';
  go.textContent = t('v2steps.next');
  /* ⛔이름은 **두 번째 인자**로만 나간다 — 계산에 쓰는 자리(생일)와 **자리가 다르다**(제3조·03장). */
  go.addEventListener('click', () => onGo(input.value, name.value));
  // Enter in the name field does what the button does (not while an IME is still composing).
  name.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); onGo(input.value, name.value); } });
  form.appendChild(go);

  /* ★★안 읽힌 생일을 말하는 자리 = **그 생일 칸의 fieldError**(판정 0366 §16-2 1 · 1′ · design.md §10 계층 1 :314 · :324 form-note 흡수) —
     칸 바로 아래 · 아이콘 + 문구 · role=alert · aria-invalid · aria-describedby. 같은 칸 음력 오류(BirthPicker refreshValidity)와
     **한 노드**다(fieldError 가 같은 캡을 다시 쓴다 → 한 칸 한 문장이 구조로 선다). ⛔앞 판의 「다음」 바로 위 한 줄(v2-step__note)은 철회.
     ★처음엔 DOM 에 **없다**(누른 뒤에만 선다 → 첫 상태 폼은 앞 판과 같은 자식 · 같은 간격 · 0366 §14-3 X4).
     글자 = 부르는 면이 준다(기본 birth.fillAll · 없는 날 = birth.invalid · 미래 = birth.future · 하한 미달 = birth.underMin — C199 birthErrorKey).
     ★걷기는 **이 부품이 세운 문장만** 걷는다 — 피커가 같은 노드에 제 문장(음력 오류 · 피커 invalid)을 썼으면 그 문장은 피커 몫이다. */
  let shown = null;
  const capText = () => {
    const id = input.getAttribute('aria-describedby');
    const cap = id ? form.querySelector(`[id="${id}"]`) : null;
    const msg = cap ? cap.querySelector('.feedback-field-error__msg') : null;
    return msg ? msg.textContent : null;
  };
  form.showBirthNote = (text = t('birth.fillAll')) => { fieldError(input, text); shown = text; revealFieldError(input); };   // ★제출이 세운 순간에만 그 칸을 창 안으로 · 포커스(0366 §17-2 1 · 입력 중 실시간은 피커 몫 = 손 0)
  form.revealBirth = () => revealFieldError(input);   // ★피커가 이미 세운 오류를 제출이 본 순간 그 칸을 창 안으로 · 포커스(0366 §19-2 D1′ · 글자 · 키 0 · 입력 중 실시간 경로엔 안 부른다)
  form.hideBirthNote = () => {
    if (shown !== null && capText() === shown) fieldError(input, null);
    shown = null;
  };
  return form;
}

/**
 * ★★**뒤로 가는 손 — 면 머리의 공용 부품**(2026-09-28 · `0311 §3 4-4` · 컴프 7j `icon-back`).
 * 보드(`24ea57f`)가 먼저 세운 누를 수 있는 단추를 궁합 · 상대 보기가 **같이** 쓴다(⛔면마다 따로 짓지 않는다).
 * ⛔어디로 가는지는 **부르는 면**이 정한다(면마다 돌아갈 자리가 다르다) — 이 부품은 단추만 짓는다.
 * 옷은 공용 머리 층(`v2-head.css`)이 든다.
 */
export function backButton() {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'v2-steps__back';
  b.textContent = t('v2steps.back');
  b.setAttribute('aria-label', t('common.back'));
  return b;
}

/** ★부르는 이름 한도 — 7판 7g 「부르는 이름 6자」(⛔수를 두 곳에 안 적는다). */
export const NAME_MAX = 12;

/**
 * ★★v2 면의 옷을 **v2 면에서만** 읽힌다(0299 1-ⓐ · 0303 2-1).
 *
 * ⛔index.html 에 심지 않는다 — 심으면 v1 화면도 그 파일을 받는다(금지: v1 무접촉).
 *   여기서 붙이면 v2 라우트를 연 사람만 받는다. 두 번 불러도 한 번만 붙는다.
 * ⚠️예외 하나(0395 §2-7 · OPEN-1 (196)): v1 사람 탭(`people-list.js` mountPeopleList)도 21b 「오늘의 관계 ›」 행 때문에
 *   이 두 장을 싣는다 — 「v1 무접촉」은 그 탭에서 참이 아니다(이름 붙은 비용 · 사람 탭 CSS 2장 추가 요청 수락).
 *   v2 토큰엔 다크 블록이 없어 그 행 글자색은 v2 토큰으로 못박았다(물려받기 0 · 잠금 web/v2BoardEntryInk.test.js).
 *
 * ⚠️이 자가 안 보는 것: 파일이 실제로 **내려왔는가**(404 면 화면은 그냥 옷이 없다) ·
 *   v1 이 우연히 같은 선택자를 쓰는가(전부 v2- 접두라 안 겹친다).
 */
const V2_STYLES = Object.freeze(['tokens-v2.css', 'v2-today.css']);
/**
 * ★면마다 **제 옷 한 장**을 더 받는다(2026-09-27 · `0307 §2` 2) — 궁합·보드·리포트.
 * ⛔토큰과 공용 층은 위 둘이 들고, 이 목록은 **그 면의 색과 자리**만 더한다.
 */
export const FACE_STYLES = Object.freeze({
  couple: 'v2-couple.css',
  board: 'v2-board.css',
  report: 'v2-report.css',
  intro: 'v2-intro.css',
});
/**
 * ★★**면 머리 공용 층**(2026-09-28 · `0311 §3 4-3`) — 뒤로 단추 + 면 이름 규칙 한 벌. 보드 · 궁합(상대 보기 포함)이 받는다.
 * ⛔오늘 · 리포트 면은 안 받는다(그 면의 머리는 다른 부품이다 — 받게 하면 그 면의 화면이 이 회차에 조용히 바뀐다).
 * 면 옷 **앞**에 붙는다(면 옷이 머리 위에 제 색을 얹을 수 있게).
 */
export const HEAD_STYLE = 'v2-head.css';
export const HEAD_FACES = Object.freeze(['couple', 'board', 'report']);
/**
 * @param {Document} doc
 * @param {string} [face] `FACE_STYLES` 의 열쇠 — 주면 그 면의 옷을 **한 장 더** 붙인다(머리 쓰는 면은 `HEAD_STYLE` 도).
 */
export function ensureV2Styles(doc = document, face = '') {
  /* ★★**옷을 놓을 자리가 없는 문서가 있다** — 최소 DOM 판(0278-walk)의 대역은 head 도 querySelector 도 없다.
     그 판은 **흐름만** 재고 옷은 안 본다(옷은 진짜 브라우저 판이 캡처로 든다).
     ⇒ 터뜨리지 않고 **안 붙였다고 돌려준다**. ⛔조용한 폴백이 아니다 — 부르는 쪽이 값으로 알 수 있다. */
  if (!doc || !doc.head || typeof doc.querySelector !== 'function') return false;
  /* ⛔모르는 면 이름은 **조용히 넘기지 않는다** — 없는 옷을 부르면 그 면은 알몸으로 서고
     아무도 안 운다(그게 「조용한 폴백」이다).
     ⚠️던지는 글자에 **한글을 안 쓴다** — 이 경로(web/screens)는 노출 문자열을 전부 t() 경유로 두고
     qa 의 screen literal 검사가 **문자열 안 한글을 위반으로 센다**(오류 문구도 예외가 없다).
     ⛔그 검사에 예외를 파지 않았다 — 자를 넓혀 초록을 만드는 길이기 때문이다. */
  if (face && !FACE_STYLES[face]) throw new Error(`ensureV2Styles: unknown face — ${face}`);
  const extra = face ? [...(HEAD_FACES.includes(face) ? [HEAD_STYLE] : []), FACE_STYLES[face]] : [];
  for (const name of [...V2_STYLES, ...extra]) {
    if (doc.querySelector(`link[data-v2-style="${name}"]`)) continue;
    const link = doc.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL(`../../public/assets/${name}`, import.meta.url).href;
    link.setAttribute('data-v2-style', name);
    doc.head.appendChild(link);
  }
  return true;
}

/**
 * ★걸음 표시 — 컴프의 **네 칸**(찬 칸 / 안 찬 칸). ⛔글자 0 — 옷이지 문구가 아니다.
 * @param {number} at 지금 걸음(1..total)
 * @param {number} total 전부(오늘 면은 4)
 */
export function stepBar(at, total = 4) {
  const bar = document.createElement('div');
  bar.className = 'v2-step__bar';
  bar.setAttribute('aria-hidden', 'true');
  for (let i = 1; i <= total; i += 1) {
    const seg = document.createElement('span');
    if (i <= at) seg.setAttribute('data-filled', '1');
    bar.appendChild(seg);
  }
  return bar;
}
