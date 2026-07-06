/**
 * PersonCard — 저장된 사람 1명(홈 seam·사람 화면 목록).
 *
 * 불변 #5: 저장은 결과의 부산물 — 이 카드는 "쌓인 결과"의 표시일 뿐 입력 폼이 아니다.
 * 제3자 데이터 최소·비공개: 표시는 닉네임 + relation 라벨뿐(내부 id·원시 생년 미노출).
 * 결과 비공개 원칙 — 당사자에게 노출되는 경로 없음(로컬 소유자만 봄).
 *
 * 불변 #2: 노출 문자열 전부 t() 값 주입(자체 리터럴 0). relation 라벨은 호출부가 리졸버로 넘긴다.
 * 삭제는 선택적(onDelete 있을 때만) — 사람 화면에서만 노출, 홈 seam 에선 생략 가능.
 *
 * @param {object} opts
 * @param {{id:string, nickname?:string, relation?:string}} opts.person 저장된 사람
 * @param {string} opts.anonymousLabel 닉네임 없을 때 대체 표기(t() 값)
 * @param {(relation?:string) => string} [opts.relationLabel] relation → 라벨(호출부 t() 주입)
 * @param {string} [opts.deleteLabel] 삭제 버튼 라벨(t('people.delete')) — onDelete 와 함께
 * @param {(id:string) => void} [opts.onDelete] 삭제 실행(호출부가 deletePerson+재렌더)
 * @param {string} [opts.actionLabel] 부가 액션 라벨(t() 값) — onAction 과 함께(예 P7 "오늘의 흐름")
 * @param {(id:string) => void} [opts.onAction] 부가 액션 실행(호출부가 라우팅 등). 내부 id 는 호출부만 소비(미표시)
 * @param {(id:string) => void} [opts.onOpen] 카드 열기(W4-1 사람 상세 대시보드 진입). 있으면 표시명이
 *   버튼이 되어 상세로 라우팅. 내부 id 는 콜백 인자로만 전달(카드에 미표시).
 * @param {string} [opts.openAriaLabel] onOpen 시 이름 버튼 aria-label(t() 값)
 * @returns {HTMLElement}
 */
export function PersonCard({ person, anonymousLabel = '', relationLabel, deleteLabel = '', onDelete, actionLabel = '', onAction, onOpen, openAriaLabel = '' }) {
  const el = document.createElement('article');
  el.className = 'card person-card';

  const body = document.createElement('div');
  body.className = 'person-card__body';

  const displayName = (person && person.nickname) ? person.nickname : anonymousLabel;
  // onOpen 있으면 표시명 = 상세 진입 버튼(접근성: aria-label 별도 · 색 단독 아님 → 밑줄/링크 스타일).
  let name;
  if (typeof onOpen === 'function') {
    name = document.createElement('button');
    name.type = 'button';
    name.className = 'person-card__name person-card__open t-label tap';
    if (openAriaLabel) name.setAttribute('aria-label', `${openAriaLabel}: ${displayName}`);
    name.addEventListener('click', () => onOpen(person.id));
  } else {
    name = document.createElement('span');
    name.className = 'person-card__name t-label';
  }
  name.textContent = displayName;
  body.appendChild(name);

  // relation 라벨(있을 때만). 색만 의미전달 금지 → 텍스트로.
  if (person && person.relation && typeof relationLabel === 'function') {
    const rel = document.createElement('span');
    rel.className = 'person-card__relation t-caption t-muted';
    rel.textContent = relationLabel(person.relation);
    body.appendChild(rel);
  }

  el.appendChild(body);

  // 부가 액션(선택적 — 예 P7 "오늘의 흐름"). 내부 id 는 콜백 인자로만 전달(카드에 미표시).
  if (typeof onAction === 'function' && actionLabel) {
    const act = document.createElement('button');
    act.type = 'button';
    act.className = 'btn btn--ghost person-card__action tap';
    act.textContent = actionLabel;
    act.addEventListener('click', () => onAction(person.id));
    el.appendChild(act);
  }

  // 삭제(선택적 — 사람 화면 전용). ghost 버튼, 접근성 aria-label.
  if (typeof onDelete === 'function') {
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'btn btn--ghost person-card__delete tap';
    del.textContent = deleteLabel;
    del.setAttribute('aria-label', deleteLabel);
    del.addEventListener('click', () => onDelete(person.id));
    el.appendChild(del);
  }

  return el;
}
