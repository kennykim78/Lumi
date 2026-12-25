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
 * ⛔**폐기된 키**(지시 `0164` §3) — 예전에 "나"의 성별을 담던 자리다.
 * 이제 **묻지도 저장하지도 읽지도 않는다.** 아래 `purgeSelfGender()` 가 **지우기 위해서만** 쓴다.
 * (원래도 서버 전송 0 이었다 — 지울 것은 이 기기의 값 하나뿐이다.)
 */
const SELF_GENDER_KEY = 'lumi:selfGender';

/** localStorage 차단 시 프로세스 수명 폴백(리로드 전까지만 안정). */
let _memoryId = null;
/** 새 id 를 저장하지 못했다(차단·가득 참). 그동안은 같은 id 를 계속 쓴다. */
let _anonUnsaved = false;

/**
 * localStorage 객체. 쓰기 탐침을 하지 않는다 — 저장 공간이 가득 차면 쓰기만 실패하고
 * 이미 저장한 값은 읽혀야 한다. 읽기·쓰기 예외는 호출부가 잡는다.
 * @returns {Storage|null}
 */
function safeStorage() {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/**
 * True when the browser refuses storage altogether, so nothing typed will be kept.
 * A full storage is not blocked: what is already saved still reads.
 * @returns {boolean}
 */
export function isStorageBlocked() {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.getItem('lumi:anonId'); // read only: a screen that shows this must write nothing
    return false;
  } catch {
    return true;
  }
}

/** 저장 못 한 키 →실패 때 저장소에 있던 값(undefined = 못 읽음). */
const _unsaved = new Map();

/** `write` 로 저장한다. 성공하면 true. 실패하면 그 키는 메모리 값이 우선한다. */
function writeSelf(key, write) {
  try {
    const store = safeStorage();
    if (!store) throw new Error('nostore');
    write(store);
    _unsaved.delete(key);
    return true;
  } catch {
    _unsaved.set(key, peekStored(key));
    return false;
  }
}

/** 저장값 읽기. 저장 못 한 최신 값이 옛 저장값보다 우선한다(다른 탭이 바꾸면 그 값). */
function readSelf(key, memory) {
  const stored = peekStored(key);
  if (_unsaved.has(key)) {
    if (stored === undefined) return memory;
    if (_unsaved.get(key) === undefined) _unsaved.set(key, stored);
    if (stored === _unsaved.get(key)) return memory;
    _unsaved.delete(key);
    return stored; // 다른 탭의 저장·삭제가 저장 못 한 옛 입력보다 새것이다.
  }
  return stored == null ? memory : stored;
}

/** 쓰기 없는 저장값 읽기. 없으면 null · 접근/읽기 실패면 undefined. */
function peekStored(key) {
  try {
    const store = safeStorage();
    if (store) return store.getItem(key);
  } catch {
    /* 읽기 차단 */
  }
  return undefined;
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
  const stored = peekStored(ANON_ID_KEY);
  if (stored) return stored;
  if (_anonUnsaved && _memoryId) return _memoryId;
  // 저장소가 아예 없거나 못 읽으면 프로세스 수명 폴백(리로드 전까지 동일).
  if (stored === undefined && _memoryId) return _memoryId;
  const id = makeAnonId();
  _memoryId = id;
  try {
    safeStorage().setItem(ANON_ID_KEY, id);
    _anonUnsaved = false;
  } catch {
    _anonUnsaved = true;
  }
  return id;
}

/**
 * anon id 재설정(테스트/로그아웃 유사 동작). 다음 getAnonId 는 새 id 를 만든다.
 */
export function resetAnonId() {
  _memoryId = null;
  _anonUnsaved = false;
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

/** 마지막 「나」 생일 저장이 저장소에 남지 않았다(화면은 「저장했다」고 말하지 않는다). */
export function isSelfBirthUnsaved() {
  return _unsaved.has(SELF_BIRTH_KEY);
}

/** "나"의 생일 로컬 저장(throw 0, 실패 시 메모리 폴백 · false). @param {string} birth 'YYYY-MM-DD' */
function setSelfBirth(birth) {
  if (!birth) return false;
  _memorySelfBirth = birth;
  return writeSelf(SELF_BIRTH_KEY, (store) => store.setItem(SELF_BIRTH_KEY, birth));
}

/** localStorage 차단 시 프로세스 수명 self-birth 폴백. */
let _memorySelfBirth = null;
/** localStorage 차단 시 프로세스 수명 self-hour 폴백('0'..'23'|'unknown'|null). */
let _memorySelfHour = null;
/** localStorage 차단 시 프로세스 수명 self-name 폴백(문자열|'skip'|null). */
let _memorySelfName = null;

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
  return writeSelf(SELF_NAME_KEY, (store) => {
    if (toStore == null) store.removeItem(SELF_NAME_KEY);
    else store.setItem(SELF_NAME_KEY, toStore);
  });
}

/**
 * 저장된 "나"의 이름 조회. 문자열(이름) · 'skip'(건너뜀) · null(미질문).
 * 오직 솔로 수비학 이름수 산출에만 쓰이며 서버로 나가지 않는다(불변 #3 PII).
 * @returns {string|'skip'|null}
 */
export function getSelfName() {
  const raw = readSelf(SELF_NAME_KEY, _memorySelfName);
  return raw == null ? null : raw;
}

/**
 * ★★**성별은 이제 묻지 않는다**(지시 `0164` §3 · 처분 집행).
 *
 * 재 보니 이랬다 — `engine/` **0회**(자를 6갈래로 넓혀도 0) · 화면 문자열 변화 **0자** ·
 * 걸린 콘텐츠 98셀 중 40셀은 애초에 안 나왔다. **받아 놓고 안 쓰는 값**이었다.
 * ⇒ 입력·저장·읽기를 전부 없앤다. `getSelfGender`/`setSelfGender` 는 **삭제**했다.
 *
 * 남은 일은 하나 — **기기에 남은 값을 지우는 것**. 서버 전송은 원래 0이라 지울 것이 로컬뿐이다.
 * ⚠️**읽지 않는다**(읽으면 그 값이 다시 어딘가로 흐를 길이 생긴다). 지우기만 한다.
 */
export function purgeSelfGender() {
  const store = safeStorage();
  if (!store) return;
  try { store.removeItem(SELF_GENDER_KEY); } catch { /* 저장소 차단 — 지울 것도 없다 */ }
}
purgeSelfGender();   // 모듈 적재 시 1회 — 다음 저장을 기다리지 않고 바로 사라진다

/**
 * ★★「나」의 성별(선택) — **다시 묻는다, 설정 한 자리에서만**(판정 0394 §2-2 · §3-3 EN ⓓ · 판 RC30-T 21d).
 *   0164 가 지운 이유는 「받아 놓고 안 쓰는 값」이었다 — 이번엔 **쓰는 곳**(리포트 면의 대운 방향)이 생겨서 받는다.
 *   ⛔옛 키(lumi:selfGender)는 **되살리지 않는다** — 그때 지운다고 한 값이라 위 purge 가 계속 지운다. 새 값은 새 키.
 *   ⛔서버 0 · 방 0 · 공유 카드 0 · 온보딩 0 — 이 기기 lumi: 키 하나(「내 데이터 삭제」 접두 규칙이 잡는다).
 *   ⚠️저장소가 막힌 환경엔 메모리 폴백이 **없다**(값이 안 남는다 = 「몰라요」 와 같은 판 · 성별 없는 대운) —
 *     제3자 아닌 자기 값이지만 민감 속성이라 남기는 쪽보다 안 남기는 쪽으로 기울였다.
 */
const SELF_GENDER_V2_KEY = 'lumi:selfGenderV2';

/**
 * 「나」 성별 저장. 'F' | 'M' 만 값이다 · 그 밖(「몰라요」 = null 포함) = 키를 지운다(안 넣음과 같은 값).
 * @param {'F'|'M'|null} v
 */
export function setSelfGender(v) {
  try {
    if (v === 'F' || v === 'M') localStorage.setItem(SELF_GENDER_V2_KEY, v);
    else localStorage.removeItem(SELF_GENDER_V2_KEY);
    return true;
  } catch { return false; /* 저장소 차단·가득 참 — 안 남긴다 */ }
}

/**
 * 「나」 성별 조회 — 'F' | 'M' | null(안 넣음 · 몰라요 · 깨진 값).
 * @returns {'F'|'M'|null}
 */
export function getSelfGender() {
  const store = safeStorage();
  if (!store) return null;
  let raw = null;
  try { raw = store.getItem(SELF_GENDER_V2_KEY); } catch { raw = null; }
  return raw === 'F' || raw === 'M' ? raw : null;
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
  return writeSelf(SELF_HOUR_KEY, (store) => {
    if (toStore == null) store.removeItem(SELF_HOUR_KEY);
    else store.setItem(SELF_HOUR_KEY, toStore);
  });
}

/**
 * 저장된 "나"의 생시 조회. 숫자(0..23) · 'unknown'(모름) · null(미질문).
 * 사주 4주·리포트 정밀화에서 **숫자일 때만** Person/User 에 부착된다.
 * @returns {number|'unknown'|null}
 */
export function getSelfBirthHour() {
  const raw = readSelf(SELF_HOUR_KEY, _memorySelfHour);
  if (raw == null) return null;
  if (raw === 'unknown') return 'unknown';
  const n = parseInt(raw, 10);
  return Number.isInteger(n) && n >= 0 && n <= 23 ? n : null;
}

/**
 * 저장된 "나"의 생일 조회(없으면 null). 오늘의 운세 등에서 입력된 값의 부산물.
 * @returns {string|null} 'YYYY-MM-DD' 또는 null
 */
/** 읽은 생일이 YYYY-MM-DD 이고 1900~2050 이 아니면 없음(깨진 저장값이 엔진까지 가지 않게). */
function sanePersonBirth(v) {
  if (typeof v !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  return m && +m[1] >= 1900 && +m[1] <= 2050 ? v : null;
}
export function getSelfBirth() {
  return sanePersonBirth(readSelfBirthRaw());
}
function readSelfBirthRaw() {
  const stored = peekStored(SELF_BIRTH_KEY);
  if (_unsaved.has(SELF_BIRTH_KEY)) {
    const value = readSelf(SELF_BIRTH_KEY, _memorySelfBirth);
    if (_unsaved.has(SELF_BIRTH_KEY)) return value;
  }
  // 읽은 값이 정본이다(없음 = 삭제). 못 읽을 때만 마지막으로 안 값.
  if (stored !== undefined) _memorySelfBirth = stored || null;
  return _memorySelfBirth;
}

/**
 * localStorage 내 "나"의 **음력 메타** 키(판정 `0360` §3 O1 · L1 ⓒ · 03장 §1 §2).
 * ★ 불변 #3: 시드 계약은 그대로다 — `lumi:selfBirth` = **양력 하나**(음력 생일이면 그 양력 · 윤달 「몰라요」면 평달 후보).
 *   이 키는 **음력으로 고른 사람에게만** 생긴다(양력 사용자 = 키 0 · 없음 = 양력).
 *   꼴 `{v:1, cal:'lunar', lunar:'YYYY-MM-DD', leap:true|false|null, solar:'YYYY-MM-DD'}`(`web/lunarCalendar.js readBirthEntry`).
 * ★ 로컬 전용 · 서버 0 · GA4 0(selfBirth/selfBirthHour 와 같은 계승) · 삭제는 `lumi:` 접두 + `clearSelfMemory`.
 */
const SELF_CAL_KEY = 'lumi:selfBirthCal';
/** localStorage 차단 시 프로세스 수명 음력 메타 폴백(JSON 문자열|null). */
let _memorySelfCal = null;

/**
 * "나"의 음력 메타 저장. 음력 메타가 아니면(null · 양력) **키를 지운다** — 양력 사용자에게 키를 만들지 않는다.
 * @param {{v:1, cal:'lunar', lunar:string, leap:boolean|null, solar:string}|null} meta
 */
export function setSelfBirthCal(meta) {
  const ok = !!meta && typeof meta === 'object' && meta.cal === 'lunar';
  const toStore = ok ? JSON.stringify({ v: 1, cal: 'lunar', lunar: meta.lunar, leap: meta.leap, solar: meta.solar }) : null;
  _memorySelfCal = toStore;
  return writeSelf(SELF_CAL_KEY, (store) => {
    if (toStore == null) store.removeItem(SELF_CAL_KEY);
    else store.setItem(SELF_CAL_KEY, toStore);
  });
}

/**
 * 저장된 "나"의 음력 메타 — **지금 저장된 양력과 짝일 때만**(다른 길이 생일을 바꿨으면 낡은 메타 = 없음 · 선례 withSelfHour).
 * ⚠️읽기만 한다(지우지 않는다). 깨진 값 · 모르는 꼴 = 없음.
 * @returns {{v:1, cal:'lunar', lunar:string, leap:boolean|null, solar:string}|null}
 */
export function getSelfBirthCal() {
  const raw = readSelf(SELF_CAL_KEY, _memorySelfCal);
  if (raw == null) return null;
  let meta;
  try { meta = JSON.parse(raw); } catch { return null; }
  if (!meta || typeof meta !== 'object' || meta.cal !== 'lunar' || typeof meta.lunar !== 'string'
    || !(meta.leap === true || meta.leap === false || meta.leap === null)) return null;
  const birth = getSelfBirth();
  if (!birth || meta.solar !== birth) return null;
  return { v: 1, cal: 'lunar', lunar: meta.lunar, leap: meta.leap, solar: meta.solar };
}

/**
 * "나"의 로컬 PII 메모리 폴백(생일·생시·이름·성별)을 전부 초기화한다.
 * ★ localStorage 차단 환경에서 "데이터 삭제"가 세션 메모리까지 확실히 지우도록
 *   clearAllLocal 이 이 함수를 함께 호출한다(민감속성 성별 포함 잔존 0). 서버 무관·순수 로컬.
 */
export function clearSelfMemory() {
  _memorySelfBirth = null;
  _unsaved.clear();
  if (_anonUnsaved) { _memoryId = null; _anonUnsaved = false; }
  _memorySelfHour = null;
  _memorySelfName = null;
  _memorySelfCal = null;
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
