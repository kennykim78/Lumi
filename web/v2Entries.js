/**
 * LUMI — v2 면 입구 셋 + 「나」 성별 칸의 순수 갈래(판정 0394 §2-4 · §2-5 · §3-3 EN · 판 RC30-T 21a~21d).
 *
 * ★입구 셋: 설정 「내 리포트 ›」 → 리포트 면 · 사람 탭 「오늘의 관계 ›」 → 보드 면 ·
 *   사람 상세 「{name}의 오늘 보기 ›」 → 상대 보기(그 사람을 넘겨 입력 폼 0).
 * ⛔주소 글자를 여기 안 적는다 — 문의 표(DOORS)가 든다(v2Door V2 · 「주소 글자는 문만 든다」). 없으면 터진다.
 * ⛔DOM 0 · 저장소 0 · 네트워크 0 · 글자 0(키만 든다) — 시험이 바로 잰다(web/v2Entries.test.js).
 * @module web/v2Entries
 */
import { DOORS } from './screens/v2-door.js';

/** 문의 표에서 주소를 집는다 — 없으면 터진다(조용히 다른 곳으로 안 보낸다). */
function doorHash(id) {
  const d = DOORS.find((x) => x.id === id);
  if (!d) throw new Error(`v2Entries: no door '${id}'`);
  return d.hash;
}

/** 21a 설정 「내 리포트 ›」 가 가는 곳. */
export const REPORT_ENTRY_HASH = doorHash('report');
/** 21b 사람 탭 「오늘의 관계 ›」 가 가는 곳(보드 면 ① 구성원 입력). */
export const BOARD_ENTRY_HASH = doorHash('board');
/** 21c 사람 상세 「{name}의 오늘 보기 ›」 가 가는 곳(궁합 면의 경로 · 상대 보기). */
export const CURIOUS_ENTRY_HASH = doorHash('couple/curious');

/**
 * ★21a 갈래(0394 §2-4) — 생일이 있으면 리포트 면 · 없으면 바로 위 「생일」 행 슬롯(18b)을 연다.
 *   ⛔「홈으로」 판으로 보내지 않는다(그 판은 리포트 라우트의 생일 없음 판 · 딥링크용으로만 남는다).
 * @param {string|null} birth 저장된 「나」 생일
 * @returns {{go:string}|{openRow:'birth'}}
 */
export function reportEntryAction(birth) {
  return birth ? { go: REPORT_ENTRY_HASH } : { openRow: 'birth' };
}

/** 사람 상세 주소 — 사람 목록 행(people-list.js personRow)과 같은 꼴. */
export function personHash(id) {
  return `#/people/${encodeURIComponent(String(id))}`;
}

/** ★상대 보기를 4d 에서 열었다는 표지 — 아래 버튼(「궁합 걸음으로」)이 안 선다(0394 §2-5 ⓐ). */
export const FROM_PERSON = 'person';

/**
 * ★21c — 4d 에서 상대 보기로 넘길 상대(메모리 손 v2CoupleHold 가 든다 · 주소에 생일 0 · 저장 0 · 네트워크 0).
 *   생일이 판단에 쓸 꼴이 아니면 null — 그러면 입구가 안 선다(⛔폼을 세우지 않는다 · 0394 §3-3 멈춤 칸).
 * @param {{birth:string, hour?:number, name?:string}|null} partner partnerFromSaved 결과
 * @param {string} id 저장된 사람 id
 * @returns {{birth:string, hour?:number, name?:string, back:string, from:string}|null}
 */
export function personCuriousHold(partner, id) {
  if (!partner || typeof partner.birth !== 'string' || !partner.birth) return null;
  return { ...partner, back: personHash(id), from: FROM_PERSON };
}

/**
 * ★21c 이동 줄 글자 키·값 — 부르는 이름이 있으면 「{name}의 오늘 보기 ›」(새 키) · 없으면 기존 「상대의 오늘 보기 ›」.
 * @param {string} name
 * @param {(key:string, vars?:object)=>string} t
 */
export function curiousEntryLabel(name, t) {
  return name ? t('v2steps.curiousEnterName', { name }) : t('v2steps.curiousEnter');
}

/**
 * ★21d 칩 셋(7e 칩 꼴 · 여성 · 남성 · 몰라요). 값 = 엔진 성별('F'|'M') · 몰라요 = null(= 안 넣음 · 같은 값).
 * ⛔글자를 안 든다 — 키만.
 */
export const GENDER_CHIPS = Object.freeze([
  Object.freeze({ value: 'F', key: 'settings.genderFemale' }),
  Object.freeze({ value: 'M', key: 'settings.genderMale' }),
  Object.freeze({ value: null, key: 'onboarding.hourUnknownValue' }),
]);

/**
 * ★엔진에 넘기는 성별 — 'F'|'M' 만 성별이다 · 그 밖(몰라요 · 안 넣음 · 깨진 값) = null(대운 = 성별 없음 판).
 * @param {unknown} v
 * @returns {'F'|'M'|null}
 */
export function genderForJudge(v) {
  return v === 'F' || v === 'M' ? v : null;
}
