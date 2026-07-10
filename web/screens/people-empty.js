// W-E step3 역주입 — PEOPLE EMPTY(컴프 7b 저장 0명) 바인드 모듈. Layer E=상태/시스템.
//
// 접근 = Option B(strangler) + 정본 재사용(DRY). people-empty 는 people-list 의 "저장 0명" 상태다.
// 정본 people-list.js(peopleListHtml/mountPeopleList)가 이미 hasAnyPeople=false 브랜치로 이 상태를
// 픽셀 소유(구름+달 마스코트 삽화·empty 카피·"사람 추가" CTA)한다 → 마크업을 복제하지 않고 위임한다.
//
// 컴프 정적본(people-empty.static.js)과의 의도적 차이(정본 people-list.js 결정 상속·문서화):
//   · 저장 0명일 때 검색/필터 행 숨김(빈 목록 검색은 무의미 → 정본 UX 개선). 컴프 목업은 노출했으나
//     실 라우터(app.js personRelationOptions)는 5필터(동료/모임 포함)이고 컴프는 구식 4필터("회사") 목업.
//   · 하단 3탭 목업 DROP(앱 셸이 렌더 · 전 바인드 모듈 공통 규칙).
// → 정본 위임으로 마크업 단일 진실원 유지(드리프트 0)·실 /people 빈 상태와 바이트 동일.
//
// 엔진 호출 0(Layer E). 유일 핸들러 = onAddPerson(헤더 "+"·CTA 둘 다) → 사람 추가 폼(step4 주입).

import { t } from '../i18nClient.js';
import { peopleListHtml, mountPeopleList } from './people-list.js';

/** 저장 0명 ctx(정본 people-list 빈 상태 계약). */
function emptyCtx() {
  return {
    hasAnyPeople: false,
    filters: [],
    rows: [],
    emptyLabel: t('people.empty'),
    emptyHint: t('people.placeholder'),
  };
}

/**
 * 컴프 7b(저장 0명) 마크업 = 정본 people-list 빈 상태.
 * @returns {string}
 */
export function peopleEmptyHtml() {
  return peopleListHtml(emptyCtx());
}

/**
 * 컨테이너에 렌더 + 핸들러 배선(정본 mountPeopleList 위임).
 * @param {HTMLElement} container
 * @param {object} [_ctx] 미사용(저장 0명 고정)
 * @param {{onAddPerson?:Function}} [handlers]
 */
export function mountPeopleEmpty(container, _ctx, handlers = {}) {
  mountPeopleList(container, emptyCtx(), { onAdd: handlers.onAddPerson });
}
