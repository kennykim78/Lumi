/**
 * 8e work focus — 진입 focus 칩(발표/협업/결정/집중)을 실제 소비하는 순수 웹 레이어 픽.
 *
 * ★ 엔진 0수정: engine/scenario.js(workTasks·bossForecast)·engine/seed.js 는 읽기만 한다.
 *   focus 선택은 웹 레이어에서 격리 salt(`work:focus:<focusKey>:<slot>:<birth>:<date>`)로
 *   콘텐츠 셀을 고르는 것뿐 — 데일리/궁합/보드/scenario 엔진 시드는 전혀 건드리지 않는다(불변 #3).
 *
 * freeze: focusKey === '' (미선택) 이면 기존 경로(workTasks + pickActionMentCell base seed)와
 *   바이트 동일한 결과를 낸다. focus 가 있으면 focus 전용 풀(workDoFocus/workAvoidFocus/mentFocus)
 *   이 있을 때 그 풀에서, 없으면 base 풀에서 focus salt 로 픽(vi 스텁·구버전 팩 graceful).
 *
 * boss 는 focus 픽 대상이 아니다(엔진 bossForecast 그대로).
 *
 * 불변 #1(엔진 미변경) · #2(텍스트는 콘텐츠 팩) · #3(격리 salt 결정론).
 *
 * @module web/workFocus
 */
import { hashSeed } from '../engine/seed.js';
import { workTasks } from '../engine/scenario.js';
import { pickActionMentCell } from './actionMent.js';

/** focus 칩 정규 순서(work-entry.js FOCUS_CHIPS 선언 순과 동일 · 다중선택 정렬 기준). */
export const WORK_FOCUS_ORDER = ['present', 'collab', 'decide', 'focus'];

/** work.js 섹션 기본 순서(sectionOrder 미지정 시 = 현행 마크업). */
export const WORK_SECTION_ORDER = ['rank', 'tasks', 'boss', 'action'];

/** focus → 상단으로 끌어올릴 섹션(1:1). */
const FOCUS_SECTION = {
  collab: 'rank', // 협업 → 동료 케미 랭킹
  decide: 'tasks', // 결정 → 할 일 / 아껴둘 것
  present: 'boss', // 발표 → 상사 시그널
  focus: 'action', // 집중 → 행동 카드
};

/**
 * 선택된 focus 태그 배열 → 정규 focusKey('present+decide' 형태 · 미선택은 '').
 * @param {string[]} tags mountWorkEntry getFocusTags() 결과
 * @returns {string} 정규 순서로 정렬·중복제거된 '+' 조인 키
 */
export function workFocusKey(tags) {
  if (!Array.isArray(tags)) return '';
  const set = new Set(tags.filter((x) => typeof x === 'string'));
  return WORK_FOCUS_ORDER.filter((k) => set.has(k)).join('+');
}

/**
 * primary focus = 정규 순서상 첫 선택(없으면 null).
 * @param {string} focusKey workFocusKey 결과
 * @returns {string|null}
 */
export function workPrimaryFocus(focusKey) {
  const first = String(focusKey || '').split('+').filter(Boolean)[0];
  return first || null;
}

/**
 * focusKey → 섹션 순서(선택 섹션 hoist · 나머지는 기본 순서 유지).
 * 미선택 → 기본 순서(현행 바이트 동일).
 * @param {string} focusKey
 * @returns {string[]} ['rank','tasks','boss','action'] 의 순열
 */
export function workSectionOrder(focusKey) {
  const hoisted = [];
  for (const k of String(focusKey || '').split('+').filter(Boolean)) {
    const sec = FOCUS_SECTION[k];
    if (sec && !hoisted.includes(sec)) hoisted.push(sec);
  }
  return [...hoisted, ...WORK_SECTION_ORDER.filter((s) => !hoisted.includes(s))];
}

/* 음수 가드 인덱스(기존 관례). */
function idxOf(seed, len) {
  return len > 0 ? ((seed % len) + len) % len : 0;
}

/**
 * One step through the pool per day, so the same line never shows two days running
 * (a pool of two or more distinct lines). The key keeps people and streams apart.
 */
export function dailyTurn(date, key, len) {
  const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / 864e5);
  return idxOf((Number.isFinite(day) ? day : 0) + hashSeed(key), len);
}

/* focus 전용 풀(비어있지 않은 배열)만 반환 — 없으면 null → base 폴백. */
function focusPool(block, primary) {
  if (!block || !primary) return null;
  const pool = block[primary];
  return Array.isArray(pool) && pool.length > 0 ? pool : null;
}

/**
 * 회사 결과의 focus 의존 픽(할 일 · 아껴둘 것 · 행동 멘트 셀).
 *
 * focusKey === '' → 레거시 경로(workTasks + base ment seed) 바이트 동일(★freeze).
 * focusKey 있음 → focus 전용 풀 우선(없으면 base 풀) + 격리 salt.
 *
 * @param {{id?:string,birth?:string}} person self Person(엔진 person-like)
 * @param {string} date 'YYYY-MM-DD'
 * @param {object} scenarioPack loadScenarioPack 결과
 * @param {string} [focusKey] workFocusKey 결과('' = 미선택)
 * @returns {{workDo:string, workAvoid:string, mentCell:{line?:string,copy?:string}|null}}
 */
export function pickWorkFocusContent(person, date, scenarioPack, focusKey = '') {
  const work = scenarioPack && scenarioPack.work ? scenarioPack.work : null;
  const doBase = work && Array.isArray(work.workDo) ? work.workDo : [];
  const avoidBase = work && Array.isArray(work.workAvoid) ? work.workAvoid : [];
  const birth = person && person.birth ? person.birth : '';

  // ★ freeze: 미선택 = 기존 경로 그대로.
  if (!focusKey) {
    const tasks = workTasks(person, date, doBase.length, avoidBase.length);
    return {
      workDo: doBase.length ? doBase[tasks.doIndex] : '',
      workAvoid: avoidBase.length ? avoidBase[tasks.avoidIndex] : '',
      mentCell: pickActionMentCell('work', scenarioPack, hashSeed(`ment:work:${birth}:${date}`)),
    };
  }

  const primary = workPrimaryFocus(focusKey);
  const doPool = focusPool(work && work.workDoFocus, primary) || doBase;
  const avoidPool = focusPool(work && work.workAvoidFocus, primary) || avoidBase;
  const mentPool = focusPool(work && work.mentFocus, primary);

  const turn = (part, len) => dailyTurn(date, `work:focus:${focusKey}:${part}:${birth}`, len);
  const mentSeed = hashSeed(`work:focus:${focusKey}:ment:${birth}:${date}`);

  return {
    workDo: doPool.length ? doPool[turn('do', doPool.length)] : '',
    workAvoid: avoidPool.length ? avoidPool[turn('avoid', avoidPool.length)] : '',
    // focus 전용 ment 풀은 base ment 와 동일 shape({line,copy}) → resolveMentText 경로 불변.
    // 풀 부재(vi 스텁·구팩)면 pickActionMentCell 로 base 풀에서 focus salt 픽(폴백·회귀 0).
    mentCell: mentPool
      ? mentPool[idxOf(mentSeed, mentPool.length)] || {}
      : pickActionMentCell('work', scenarioPack, mentSeed),
  };
}
