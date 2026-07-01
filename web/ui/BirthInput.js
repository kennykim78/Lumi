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
 * @returns {{ el: HTMLElement, read: () => {birth:string, nickname:string},
 *            focus: () => void }}
 */
export function BirthInput({
  groupLabel,
  birthLabel,
  birthHint = '',
  nicknameLabel = '',
  nicknameHint = '',
  showNickname = true,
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
    focus() {
      birthInput.focus();
    },
  };
}
