/**
 * LUMI — 익명 아이덴티티 (web glue · 빌드리스 ESM) ★ B4 솔로 레이어
 *
 * 불변 #3(결정론 시드): 데일리 = dailySeed(user.id, date). user.id 는 "생일"이 아니라
 * localStorage 에 고정 저장되는 anon id → 리로드/재방문 후에도 동일해야 오늘의 운세가
 * 안정적으로 재현된다. localStorage 차단(사생활 모드) 시 in-memory 폴백(throw 0).
 *
 * 불변 #5(선입력 강요 금지): 아이덴티티는 birth 없이도 존재. birth 는 오늘의 운세를
 * 계산하려는 순간 getSoloUser 로 조립될 때만 필요.
 *
 * 순수 web 모듈: localStorage 사용은 web/ 레이어라 허용(엔진 아님). DOM 없음.
 *
 * @module web/identity
 * @typedef {import('../engine/types').User} User
 * @typedef {import('../engine/types').Person} Person
 */

import { personFromRaw } from '../engine/person.js';

/** localStorage anon id 키. */
const ANON_ID_KEY = 'lumi:anonId';

/** localStorage 차단 시 프로세스 수명 폴백(리로드 전까지만 안정). */
let _memoryId = null;

/**
 * localStorage 안전 접근. 사생활 모드/차단 환경에서 getItem/setItem 이 throw 할 수 있어
 * try/catch 로 감싼다. 실패 시 null 반환(호출부가 in-memory 폴백).
 * @returns {Storage|null} 사용 가능한 localStorage 또는 null
 */
function safeStorage() {
  try {
    if (typeof localStorage === 'undefined') return null;
    // 접근 자체가 throw 하는 브라우저 방어(권한 차단 시 getItem 호출에서 예외).
    const probe = '__lumi_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return null;
  }
}

/**
 * anon id 생성. crypto.randomUUID 우선, 없으면 시각+난수 조합(충돌 무시할 수준).
 * 이 값은 "무작위 식별자"일 뿐 시드 자체가 아니므로 결정론 규약과 무관하다
 * (한 번 만들어 localStorage 에 고정 → 이후 dailySeed 입력으로 안정).
 * @returns {string} 새 anon id
 */
function makeAnonId() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `anon_${crypto.randomUUID()}`;
    }
  } catch {
    /* fallthrough */
  }
  const rnd = Math.random().toString(36).slice(2, 10);
  return `anon_${Date.now().toString(36)}${rnd}`;
}

/**
 * 고정된 익명 id 조회. 없으면 생성·저장 후 반환.
 * 리로드/재방문 후 동일 값(불변 #3 안정). localStorage 차단 시 in-memory 폴백(throw 0).
 * @returns {string} 안정적인 anon id
 */
export function getAnonId() {
  const store = safeStorage();
  if (store) {
    let id = null;
    try {
      id = store.getItem(ANON_ID_KEY);
    } catch {
      id = null;
    }
    if (id) return id;
    id = makeAnonId();
    try {
      store.setItem(ANON_ID_KEY, id);
    } catch {
      /* 저장 실패 → 메모리 폴백으로 전환 */
    }
    // 저장 성공 여부와 무관하게 이번 세션 동안은 안정적으로 동일 값 사용.
    _memoryId = id;
    return id;
  }
  // localStorage 불가: 프로세스 수명 폴백(리로드 전까지 동일).
  if (!_memoryId) _memoryId = makeAnonId();
  return _memoryId;
}

/**
 * anon id 재설정(테스트/로그아웃 유사 동작). 다음 getAnonId 는 새 id 를 만든다.
 */
export function resetAnonId() {
  _memoryId = null;
  const store = safeStorage();
  if (!store) return;
  try {
    store.removeItem(ANON_ID_KEY);
  } catch {
    /* noop */
  }
}

/**
 * 엔진(generateDaily)이 먹는 User 를 조립. id 는 anon(생일 아님) → dailySeed 안정.
 * birth 로부터 zodiac/element 를 파생해 두면(personFromRaw) todayChemistry 산출도 가능.
 *
 * @param {string} birth 'YYYY-MM-DD' 생년월일
 * @param {object} [opts] 옵션
 * @param {string} [opts.nickname] 부를 이름(선택 · 불변 #5)
 * @param {import('../engine/types').Persona} [opts.mode] 페르소나(기본 'general')
 * @param {import('../engine/types').Country} [opts.country] 국가(분석/규제 · 기본 'KR')
 * @param {import('../engine/types').Locale} [opts.language] 콘텐츠 로케일(기본 'ko')
 * @param {string} [opts.today] createdAt 용 'YYYY-MM-DD'(호출자 주입 · 엔진 결정론과 별개)
 * @returns {User & Partial<Person>} 엔진 소비 User(+파생 zodiac/element)
 */
export function getSoloUser(birth, opts = {}) {
  const id = getAnonId();
  const mode = opts.mode || 'general';
  const country = opts.country || 'KR';
  const language = opts.language || 'ko';

  /** @type {User} */
  const user = {
    id,
    country,
    language,
    mode,
    birth,
    ageVerified13plus: true,
    createdAt: opts.today || '',
  };

  // birth 가 있으면 zodiac/element 파생(todayChemistry seam). 없으면 파생 스킵.
  if (birth) {
    const person = personFromRaw({ id, nickname: opts.nickname, birth });
    return { ...user, nickname: opts.nickname, zodiac: person.zodiac, element: person.element };
  }
  return user;
}
