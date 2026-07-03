/**
 * BirthInput — 한 사람의 생년월일(+선택 닉네임) 입력 그룹.
 * 불변 #5: 선입력 강요 금지 — 궁합/합류에 필요한 최소 입력만. 저장 없음(2a).
 * 불변 #2: 모든 노출 문자열은 t() 값으로 주입(하드코딩 0).
 *
 * date 는 <input type="date"> — 로케일 무관 value = 'YYYY-MM-DD'(엔진 birth 계약).
 * read() 로 { birth, nickname } 를 반환(엔진 personFromRaw 입력 shape).
 *
 * @param {object} opts
 * @param {string} opts.groupLabel  이 사람 그룹 라벨(예: t('couple.personA'))
 * @param {string} opts.birthLabel  생년월일 라벨(t('birth.label'))
 * @param {string} [opts.birthHint] placeholder(t('birth.hint'))
 * @param {string} [opts.nicknameLabel] 닉네임 라벨(t('birth.nickname'))
 * @param {string} [opts.nicknameHint] 닉네임 placeholder(t('birth.nicknameHint'))
 * @param {boolean} [opts.showNickname=true]  닉네임 필드 노출 여부
 * @param {string} [opts.min]  생일 하한 'YYYY-MM-DD'(기본 1900-01-01) — 미래/5자리 연도 차단
 * @param {string} [opts.max]  생일 상한 'YYYY-MM-DD'(호출자가 오늘 주입 — 미래 입력 차단)
 * @returns {{ el: HTMLElement, read: () => {birth:string, nickname:string},
 *            isValid: () => boolean, focus: () => void }}
 */
export function BirthInput({
  groupLabel,
  birthLabel,
  birthHint = '',
  nicknameLabel = '',
  nicknameHint = '',
  showNickname = true,
  min = '1900-01-01',
  max = '',
}) {
  const group = document.createElement('div');
  group.className = 'person-group';

  if (groupLabel) {
    const heading = document.createElement('span');
    heading.className = 't-h2';
    heading.textContent = groupLabel;
    group.appendChild(heading);
  }

  // 생년월일 필드.
  const birthField = document.createElement('label');
  birthField.className = 'field';
  const birthCaption = document.createElement('span');
  birthCaption.className = 'field__label';
  birthCaption.textContent = birthLabel;
  const birthInput = document.createElement('input');
  birthInput.type = 'date';
  birthInput.className = 'input';
  birthInput.setAttribute('aria-label', birthLabel);
  if (birthHint) birthInput.setAttribute('placeholder', birthHint);
  // 범위 검증(불변: 미래·비정상 연도 차단). max 는 호출자가 오늘로 주입.
  if (min) birthInput.min = min;
  if (max) birthInput.max = max;
  birthField.append(birthCaption, birthInput);
  group.appendChild(birthField);

  // 닉네임(선택).
  let nickInput = null;
  if (showNickname) {
    const nickField = document.createElement('label');
    nickField.className = 'field';
    const nickCaption = document.createElement('span');
    nickCaption.className = 'field__label';
    nickCaption.textContent = nicknameLabel;
    nickInput = document.createElement('input');
    nickInput.type = 'text';
    nickInput.className = 'input';
    nickInput.autocomplete = 'off';
    nickInput.setAttribute('aria-label', nicknameLabel);
    if (nicknameHint) nickInput.setAttribute('placeholder', nicknameHint);
    nickField.append(nickCaption, nickInput);
    group.appendChild(nickField);
  }

  return {
    el: group,
    /** @returns {{birth:string, nickname:string}} 엔진 personFromRaw 입력 shape. */
    read() {
      return {
        birth: birthInput.value.trim(),
        nickname: nickInput ? nickInput.value.trim() : '',
      };
    },
    /**
     * 생일이 비어있지 않고 유효한 날짜이며 min~max 범위 안인지(미래·비정상 연도 차단).
     * checkValidity 가 min/max(rangeUnderflow/Overflow)·형식을 반영한다.
     * @returns {boolean}
     */
    isValid() {
      const v = birthInput.value.trim();
      if (!v) return false;
      return typeof birthInput.checkValidity === 'function' ? birthInput.checkValidity() : true;
    },
    focus() {
      birthInput.focus();
    },
  };
}
