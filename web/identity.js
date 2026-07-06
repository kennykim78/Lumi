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
/**
 * localStorage 내 "나"의 생일 키(T5 "오늘의 사람").
 * ★ 불변 #5: 홈에 입력 폼을 추가하지 않는다. 이 값은 오늘의 운세(getSoloUser) 등
 *   기존 플로우에서 사용자가 이미 입력한 생일을 부산물로 로컬 저장할 뿐이다.
 *   본인 생일(로컬 전용)이므로 제3자 최소화 원칙과 무관. 서버 전송 없음.
 */
const SELF_BIRTH_KEY = 'lumi:selfBirth';
/**
 * localStorage 내 "나"의 생시(時) 키(P5 L1 · 4주 사주 심화).
 * ★ 불변 #3: 생시는 데일리/궁합/보드 시드에 절대 흐르지 않는다(별도 필드·birth 문자열 병합 금지).
 *   오직 (a)솔로 사주 카드 4주, (b)유료 리포트 사주 축 정밀화에만 쓰인다. 서버 전송 없음(로컬 전용).
 * ★ 불변 #5(확장): 생시는 "4주 완성"의 대가로 자발 제공 — 값 3종:
 *   없음(미질문) · 'unknown'(질문했으나 모름 → 재프롬프트 억제·1급 시민) · '0'..'23'(대표시각).
 */
const SELF_HOUR_KEY = 'lumi:selfBirthHour';
/**
 * localStorage 내 "나"의 이름 키(P6 L2 · 수비학 영혼수·사명수 심화).
 * ★ 불변 #3(PII): 이름은 PII → **로컬 전용·서버 미전송**(어떤 API 페이로드에도 유입 금지).
 *   selfBirth/selfBirthHour 와 동일 계승. 오직 (a)솔로 수비학 카드 이름수 산출에만 쓰인다.
 * ★ 불변 #1: 이름 문자열은 engine 에 절대 안 간다 — locale/{lang}/nameMap 이 digit 배열로만 변환.
 * ★ 불변 #5(확장): 이름은 "이름수 완성"의 대가로 자발 제공 — 값 3종:
 *   없음(미질문·null) · 'skip'(모름/건너뜀 → 재프롬프트 억제·1급 시민) · 문자열(이름).
 */
const SELF_NAME_KEY = 'lumi:selfName';
/**
 * localStorage 내 "나"의 성별 키(P11 W4 · 친목 동성/이성 · 소개팅 이성 프레이밍).
 * ★ PII(민감속성): 성별은 **로컬 전용·서버 미전송**(어떤 fetch/track/api 페이로드에도 유입 금지).
 *   selfName/selfBirthHour 3상태 패턴 계승. VN PDPL: 민감속성 강제 수집 아님·익명 유지·옵트아웃 가능.
 * ★ 불변 #1(엔진 미진입): 성별은 engine(generatePairwise/relationAxes/generateDaily) 인자에 절대 안 간다.
 *   오직 **프레이밍 텍스트 선택**(친목 동성/이성 친구 톤·소개팅 이성 톤)에만 쓰인다.
 *   getSoloUser/getSelfPerson 등 엔진 페이로드 조립에 성별을 부착하지 않는다(시드/결정론 무접촉).
 * ★ 불변 #5(강요 0): 값 4종 —
 *   없음(미질문·null) · 'skip'(건너뜀 → 재프롬프트 억제·1급 시민) · 'male'|'female'|'other'(제공).
 *   제3자(상대) 성별은 저장하지 않는다(진입 세션 임시 선택만).
 */
const SELF_GENDER_KEY = 'lumi:selfGender';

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
    // 부산물 저장(불변 #5): 이미 입력한 본인 생일을 로컬에 남겨 "오늘의 사람"(T5)에 재사용.
    setSelfBirth(birth);
    const person = personFromRaw({ id, nickname: opts.nickname, birth });
    // 생시가 숫자로 저장돼 있으면 User 에도 통과(사주 4주·리포트 축 전용 · 데일리 시드 미참조).
    const hour = getSelfBirthHour();
    const hourPart = typeof hour === 'number' ? { birthHour: hour } : {};
    return { ...user, nickname: opts.nickname, zodiac: person.zodiac, element: person.element, ...hourPart };
  }
  return user;
}

/** "나"의 생일 로컬 저장(throw 0, 차단 시 메모리 폴백). @param {string} birth 'YYYY-MM-DD' */
function setSelfBirth(birth) {
  if (!birth) return;
  _memorySelfBirth = birth;
  const store = safeStorage();
  if (!store) return;
  try {
    store.setItem(SELF_BIRTH_KEY, birth);
  } catch {
    /* 메모리 폴백 유지 */
  }
}

/** localStorage 차단 시 프로세스 수명 self-birth 폴백. */
let _memorySelfBirth = null;
/** localStorage 차단 시 프로세스 수명 self-hour 폴백('0'..'23'|'unknown'|null). */
let _memorySelfHour = null;
/** localStorage 차단 시 프로세스 수명 self-name 폴백(문자열|'skip'|null). */
let _memorySelfName = null;
/** localStorage 차단 시 프로세스 수명 self-gender 폴백('male'|'female'|'other'|'skip'|null). */
let _memorySelfGender = null;

/**
 * "나"의 이름 로컬 저장(throw 0, 차단 시 메모리 폴백). 서버 전송 없음(불변 #3 PII).
 * selfBirthHour 3상태 패턴 계승: 'skip'(모름/건너뜀 → 재프롬프트 억제) · 문자열(이름) · null(초기화).
 * @param {string|'skip'|null} v 이름 문자열 · 'skip'(건너뜀) · null(제거)
 */
export function setSelfName(v) {
  let toStore;
  if (v === 'skip') toStore = 'skip';
  else if (typeof v === 'string' && v.trim()) toStore = v.trim();
  else toStore = null; // 빈 문자열/그 외 → 저장값 제거(미질문 상태로 복귀)
  _memorySelfName = toStore;
  const store = safeStorage();
  if (!store) return;
  try {
    if (toStore == null) store.removeItem(SELF_NAME_KEY);
    else store.setItem(SELF_NAME_KEY, toStore);
  } catch {
    /* 메모리 폴백 유지 */
  }
}

/**
 * 저장된 "나"의 이름 조회. 문자열(이름) · 'skip'(건너뜀) · null(미질문).
 * 오직 솔로 수비학 이름수 산출에만 쓰이며 서버로 나가지 않는다(불변 #3 PII).
 * @returns {string|'skip'|null}
 */
export function getSelfName() {
  const store = safeStorage();
  let raw = null;
  if (store) {
    try {
      raw = store.getItem(SELF_NAME_KEY);
    } catch {
      raw = null;
    }
  }
  if (raw == null) raw = _memorySelfName;
  if (raw == null) return null;
  return raw === 'skip' ? 'skip' : raw;
}

/** 유효 성별 값 집합(방어). 'other' 는 프레이밍상 중립(동성/이성 구분 불가)으로 취급된다. */
const GENDER_VALUES = ['male', 'female', 'other'];

/**
 * "나"의 성별 로컬 저장(throw 0, 차단 시 메모리 폴백). 서버 전송 없음(PII·민감속성).
 * setSelfName 3상태 패턴 계승: 'skip'(건너뜀 → 재프롬프트 억제) · 'male'|'female'|'other' · null(제거).
 * ★ 이 값은 어떤 API/엔진 인자로도 나가지 않는다 — 오직 프레이밍 문구 선택 전용(불변 #1).
 * @param {'male'|'female'|'other'|'skip'|null} v 성별 · 'skip'(건너뜀) · null(제거)
 */
export function setSelfGender(v) {
  let toStore;
  if (v === 'skip') toStore = 'skip';
  else if (GENDER_VALUES.includes(v)) toStore = v;
  else toStore = null; // 그 외(빈/미선택) → 저장값 제거(미질문 상태로 복귀)
  _memorySelfGender = toStore;
  const store = safeStorage();
  if (!store) return;
  try {
    if (toStore == null) store.removeItem(SELF_GENDER_KEY);
    else store.setItem(SELF_GENDER_KEY, toStore);
  } catch {
    /* 메모리 폴백 유지 */
  }
}

/**
 * 저장된 "나"의 성별 조회. 'male'|'female'|'other'(제공) · 'skip'(건너뜀) · null(미질문).
 * 오직 친목/소개팅 프레이밍 문구 선택에만 쓰이며 서버/엔진으로 절대 나가지 않는다(PII·불변 #1).
 * @returns {'male'|'female'|'other'|'skip'|null}
 */
export function getSelfGender() {
  const store = safeStorage();
  let raw = null;
  if (store) {
    try {
      raw = store.getItem(SELF_GENDER_KEY);
    } catch {
      raw = null;
    }
  }
  if (raw == null) raw = _memorySelfGender;
  if (raw == null) return null;
  if (raw === 'skip') return 'skip';
  return GENDER_VALUES.includes(raw) ? raw : null;
}

/**
 * "나"의 생시 로컬 저장(throw 0, 차단 시 메모리 폴백). 서버 전송 없음(불변 #3).
 * @param {number|'unknown'|null} v 대표시각 0..23 · 'unknown'(모름·재프롬프트 억제) · null(초기화)
 */
export function setSelfBirthHour(v) {
  let toStore;
  if (v === 'unknown') toStore = 'unknown';
  else if (Number.isInteger(v) && v >= 0 && v <= 23) toStore = String(v);
  else toStore = null; // 그 외(미선택 등) → 저장값 제거
  _memorySelfHour = toStore;
  const store = safeStorage();
  if (!store) return;
  try {
    if (toStore == null) store.removeItem(SELF_HOUR_KEY);
    else store.setItem(SELF_HOUR_KEY, toStore);
  } catch {
    /* 메모리 폴백 유지 */
  }
}

/**
 * 저장된 "나"의 생시 조회. 숫자(0..23) · 'unknown'(모름) · null(미질문).
 * 사주 4주·리포트 정밀화에서 **숫자일 때만** Person/User 에 부착된다.
 * @returns {number|'unknown'|null}
 */
export function getSelfBirthHour() {
  const store = safeStorage();
  let raw = null;
  if (store) {
    try {
      raw = store.getItem(SELF_HOUR_KEY);
    } catch {
      raw = null;
    }
  }
  if (raw == null) raw = _memorySelfHour;
  if (raw == null) return null;
  if (raw === 'unknown') return 'unknown';
  const n = parseInt(raw, 10);
  return Number.isInteger(n) && n >= 0 && n <= 23 ? n : null;
}

/**
 * 저장된 "나"의 생일 조회(없으면 null). 오늘의 운세 등에서 입력된 값의 부산물.
 * @returns {string|null} 'YYYY-MM-DD' 또는 null
 */
export function getSelfBirth() {
  const store = safeStorage();
  if (store) {
    try {
      const b = store.getItem(SELF_BIRTH_KEY);
      if (b) return b;
    } catch {
      /* fallthrough */
    }
  }
  return _memorySelfBirth;
}

/**
 * "나"의 로컬 PII 메모리 폴백(생일·생시·이름·성별)을 전부 초기화한다.
 * ★ localStorage 차단 환경에서 "데이터 삭제"가 세션 메모리까지 확실히 지우도록
 *   clearAllLocal 이 이 함수를 함께 호출한다(민감속성 성별 포함 잔존 0). 서버 무관·순수 로컬.
 */
export function clearSelfMemory() {
  _memorySelfBirth = null;
  _memorySelfHour = null;
  _memorySelfName = null;
  _memorySelfGender = null;
}

/**
 * "나"를 엔진 Person 으로 조립(생일 저장돼 있을 때만). id 는 anon(안정) → 결정론 페어링.
 * "오늘의 사람"(T5)이 generatePairwise(self, 저장된 사람) 을 계산하는 데 쓴다.
 * @returns {(import('../engine/types').Person)|null} self Person 또는 null(생일 없음)
 */
export function getSelfPerson() {
  const birth = getSelfBirth();
  if (!birth) return null;
  // 생시가 숫자면 birthHour 부착(리포트 사주 축 4주 정밀화 · A4 소비). 'unknown'/null → 미부착(3주 freeze).
  const hour = getSelfBirthHour();
  const raw = { id: getAnonId(), birth };
  if (typeof hour === 'number') raw.birthHour = hour;
  return personFromRaw(raw);
}
