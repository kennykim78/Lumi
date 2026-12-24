/**
 * SavePersonRow — 결과(궁합·보드) 하단의 "사람 저장" 액션(부산물 저장).
 *
 * 불변 #5(사람 저장은 결과지 시작이 아니다): 선입력 폼이 아니다 — 이미 결과에 쓰인
 * birth·nickname 을 그대로 재사용해 한 번의 탭으로 저장한다(강요 UI 아님·선택적).
 * relation 은 friend 기본, 셀렉트로 조정만(옵션). 저장 후 버튼은 "저장됨"으로 잠긴다.
 *
 * 불변 #2: 노출 문자열 전부 t() 값 주입(자체 리터럴 0). 저장 로직/스토리지는 호출부(savePerson)가
 * 소유 — 이 컴포넌트는 입력(person)과 라벨만 받아 onSave(relation) 을 부른다.
 *
 * 제3자 데이터 최소·비공개: 여기 표시는 이미 결과 화면에 노출된 닉네임뿐(내부 id·생년 미노출).
 *
 * @param {object} opts
 * @param {{nickname?:string, birth:string}} opts.person  저장 대상(결과가 이미 쓴 값 재사용)
 * @param {string} opts.saveLabel     저장 버튼(t('save.person'))
 * @param {string} opts.savedLabel    저장 완료 상태(t('save.saved'))
 * @param {string} opts.relationLabel relation 셀렉트 라벨(t('save.relationLabel'))
 * @param {Array<{value:string, label:string}>} opts.relationOptions relation 선택지(value=enum, label=t())
 * @param {string} [opts.defaultRelation='friend'] 기본 relation
 * @param {(relation:string) => (boolean|void)} opts.onSave 저장 실행(호출부가 savePerson+trackPersonSave)
 * @returns {HTMLElement}
 */
export function SavePersonRow({
  person,
  saveLabel,
  savedLabel,
  relationLabel,
  relationOptions = [],
  defaultRelation = 'friend',
  onSave,
}) {
  const row = document.createElement('div');
  row.className = 'save-person-row';

  // 대상 표시명(동명이인 번호 붙은 이름이면 그것 · 저장은 nickname · 내부 id·생년 미노출).
  const name = document.createElement('span');
  name.className = 'save-person-row__name t-label';
  const { nickname, displayName } = person || {};
  const numbered = !!nickname && !!displayName && displayName.includes(nickname);
  name.textContent = (numbered ? displayName : nickname || displayName) || '';
  row.appendChild(name);

  const controls = document.createElement('div');
  controls.className = 'save-person-row__controls';

  // relation 셀렉트(접근성: label + select). 색만 의미전달 아님(텍스트 옵션).
  const relField = document.createElement('label');
  relField.className = 'save-person-row__rel';
  const relText = document.createElement('span');
  relText.className = 'sr-only';
  relText.textContent = relationLabel;
  const select = document.createElement('select');
  select.className = 'input save-person-row__select';
  for (const opt of relationOptions) {
    const o = document.createElement('option');
    o.value = opt.value;
    o.textContent = opt.label;
    if (opt.value === defaultRelation) o.selected = true;
    select.appendChild(o);
  }
  relField.append(relText, select);
  controls.appendChild(relField);

  // 저장 버튼(ghost — primary 는 화면당 핵심 CTA 전용). 탭 1회 → 저장됨 잠금.
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn btn--ghost save-person-row__btn tap';
  btn.textContent = saveLabel;
  controls.appendChild(btn);

  row.appendChild(controls);

  let saved = false;
  btn.addEventListener('click', () => {
    if (saved) return;
    // false = 저장되지 않았다 → 버튼을 그대로 두어 다시 누를 수 있게 한다.
    if (typeof onSave === 'function' && onSave(select.value) === false) return;
    saved = true;
    btn.disabled = true;
    select.disabled = true;
    btn.textContent = savedLabel;
  });

  return row;
}
