/**
 * LUMI — 설정/동의 로컬 스토어 (web glue · 빌드리스 ESM) ★ T3
 *
 * 이 모듈이 다루는 로컬 플래그(진실원 = localStorage, throw 0):
 *  - lumi:ageConfirmed  — 최초 진입 연령 동의(15+ / VN 16+). 1회 확인 후 재노출 안 함.
 *  - lumi:spicyOptOut   — 매운맛(closeFriends/villain) 전역 옵트아웃(기본 false=허용).
 *
 * 최소연령은 하드코딩하지 않는다(불변 #2 정신 · 국가 레이어): locale/{country}/config.json
 * 의 minAge 를 우선, 없으면 country 폴백(VN 16 · 기본 13). ★ 불변 #5: 연령 게이트는
 * "만 N세 이상입니까?" 동의일 뿐 생년월일 수집 폼이 아니다(날짜 입력 금지).
 *
 * localStorage 차단(사생활 모드) 시 in-memory 폴백(identity/savedPeople 규약 재사용, throw 0).
 * 순수 web 모듈: localStorage·fetch 사용은 web/ 레이어라 허용(엔진 아님). DOM 없음.
 *
 * @module web/settingsStore
 */

import { readCountryConfig } from './flags.js'; // (205b) config 한 약속(flags.js 는 import 0 → 순환 0)

/** 연령 동의 완료 플래그 키. */
const AGE_KEY = 'lumi:ageConfirmed';
/** 매운맛 전역 옵트아웃 플래그 키(true=매운맛 숨김). */
const SPICY_OPT_OUT_KEY = 'lumi:spicyOptOut';
const TALK_TONE_KEY = 'lumi:talk:tone';
const SOUND_OFF_KEY = 'lumi:soundOff';
const MUSIC_OFF_KEY = 'lumi:musicOff';

export function readTalkTone() {
  try {
    const tone = localStorage.getItem(TALK_TONE_KEY);
    return ['gentle', 'honest', 'short'].includes(tone) ? tone : null;
  } catch { return null; }
}

export function saveTalkTone(tone) {
  if (!['gentle', 'honest', 'short'].includes(tone)) throw new TypeError('settings: invalid talk tone');
  try { localStorage.setItem(TALK_TONE_KEY, tone); } catch { /* Current scene retains the choice. */ }
}

const TALK_TODO_KEY = 'lumi:talk:todo';

/** The one thing picked in the today chat, kept so a later day can ask about it once. */
export function readTalkTodo() {
  try {
    const todo = JSON.parse(localStorage.getItem(TALK_TODO_KEY));
    const valid = todo && /^\d{4}-\d{2}-\d{2}$/.test(todo.date) && ['people', 'work', 'money', 'body', 'rest', 'none'].includes(todo.topic) && [0, 1, 2].includes(todo.index)
      && (todo.card === undefined || typeof todo.card === 'string');
    return valid ? todo : null;
  } catch { return null; }
}

export function saveTalkTodo({ date, topic, index, self, card }) {
  try { localStorage.setItem(TALK_TODO_KEY, JSON.stringify({ date, topic, index, self, card })); } catch { /* No question later. */ }
}

export function clearTalkTodo() {
  try { localStorage.removeItem(TALK_TODO_KEY); } catch { /* Nothing was stored. */ }
}

/** config.minAge 부재 시 country 폴백. VN 16 · 그 외 기본 15(Kenny 12/22·12/23). */
const FALLBACK_MIN_AGE = { VN: 16 };
const DEFAULT_MIN_AGE = 15;

/** localStorage 차단 시 프로세스 수명 폴백(리로드 전까지만 안정). */
let _memoryAge = null;
let _memorySpicy = null;
let _memorySoundOff = null;
let _memoryMusicOff = null;
/** 매운맛 선택을 저장하지 못했다(그동안은 메모리 값이 옛 저장값보다 우선). */
let _spicyUnsaved = false;

/**
 * localStorage 객체. 쓰기 탐침을 하지 않는다(가득 차도 저장한 값은 읽힌다). 예외는 호출부가 잡는다.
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
 * ★「내 데이터 삭제」(`clearAllLocal`)에서 부른다 — **인메모리 폴백까지** 지운다(0334 mem-clear).
 *   저장소가 열린 환경에선 `lumi:*` 일괄 삭제가 연령 확인·매운맛 옵트아웃을 지운다 — 막힌 환경에서도
 *   **같은 결과**가 되게 폴백을 비운다(안 비우면 삭제 뒤에도 그 세션은 「확인했다」로 남는다).
 *   잠금: `web/deleteData.test.js` DD3.
 */
export function clearSettings() {
  _memoryAge = null;
  _memorySpicy = null;
  _memorySoundOff = null;
  _memoryMusicOff = null;
  _spicyUnsaved = false;
  const store = safeStorage();
  if (!store) return;
  try {
    store.removeItem(AGE_KEY);
    store.removeItem(SPICY_OPT_OUT_KEY);
    store.removeItem(SOUND_OFF_KEY);
    store.removeItem(MUSIC_OFF_KEY);
    store.removeItem(TALK_TONE_KEY);
    store.removeItem(TALK_TODO_KEY);
  } catch {
    /* 삭제 실패 무음 */
  }
}

/* ── 연령 동의 ─────────────────────────────────────────────────────── */

/** 연령 동의를 이미 마쳤는지(재방문 시 게이트 재노출 방지). @returns {boolean} */
export function isAgeConfirmed() {
  const store = safeStorage();
  if (!store) return _memoryAge === true;
  try {
    return store.getItem(AGE_KEY) === '1' || _memoryAge === true;
  } catch {
    return _memoryAge === true;
  }
}

/** 연령 동의 저장(1회). 이후 isAgeConfirmed() true. throw 0. */
export function confirmAge() {
  _memoryAge = true;
  const store = safeStorage();
  if (!store) return;
  try {
    store.setItem(AGE_KEY, '1');
  } catch {
    /* 메모리 폴백 유지 */
  }
}

/** 동기 폴백 하한(config 응답 전 판정용 · 새 상수 0 = 위 두 상수). */
export function fallbackMinAge(country) {
  return FALLBACK_MIN_AGE[country] || DEFAULT_MIN_AGE;
}

/**
 * 이 country 의 최소연령. locale/{country}/config.json 의 minAge 우선,
 * 없거나 로드 실패 시 country 폴백(VN 16 · 기본 13). fetch 실패는 폴백(throw 0).
 * @param {string} country ISO-2('KR' | 'VN')
 * @returns {Promise<number>}
 */
export async function getMinAge(country) {
  const fallback = fallbackMinAge(country);
  // (205b) 읽기 = flags.readCountryConfig 한 약속(boot 의 loadFlags 와 같은 요청 · 시간 제한 · 실패/시간 초과 = null → 폴백).
  const cfg = await readCountryConfig(country);
  const n = cfg && Number(cfg.minAge);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/* ── 매운맛 전역 옵트아웃 ──────────────────────────────────────────── */

/** 매운맛(closeFriends/villain) 전역 옵트아웃 여부(기본 false=허용). @returns {boolean} */
export function isSpicyOptedOut() {
  if (_spicyUnsaved) return _memorySpicy === true;
  const store = safeStorage();
  if (!store) return _memorySpicy === true;
  try {
    return store.getItem(SPICY_OPT_OUT_KEY) === '1';
  } catch {
    return _memorySpicy === true;
  }
}

/** 매운맛 전역 옵트아웃 설정. @param {boolean} optedOut true=매운맛 숨김. throw 0. 저장되면 true. */
export function setSpicyOptOut(optedOut) {
  _memorySpicy = !!optedOut;
  try {
    const store = safeStorage();
    if (optedOut) store.setItem(SPICY_OPT_OUT_KEY, '1');
    else store.removeItem(SPICY_OPT_OUT_KEY);
    _spicyUnsaved = false;
  } catch {
    _spicyUnsaved = true; /* 메모리 폴백 유지 */
  }
  return !_spicyUnsaved;
}

/** Sound and vibration start on; only an explicit off is stored ('1'). */
export function isSoundOn() {
  if (_memorySoundOff !== null) return !_memorySoundOff;
  try { return safeStorage()?.getItem(SOUND_OFF_KEY) !== '1'; } catch { return true; }
}

export function setSoundOn(on) {
  _memorySoundOff = !on;
  try {
    const store = safeStorage();
    if (!store) return false;
    if (on) store.removeItem(SOUND_OFF_KEY);
    else store.setItem(SOUND_OFF_KEY, '1');
    _memorySoundOff = null;
    return true;
  } catch { return false; /* The choice stays for this page. */ }
}

/** Background music starts on, like sound; only an explicit off is stored ('1'). */
export function isMusicOn() {
  if (_memoryMusicOff !== null) return !_memoryMusicOff;
  try { return safeStorage()?.getItem(MUSIC_OFF_KEY) !== '1'; } catch { return true; }
}

export function setMusicOn(on) {
  _memoryMusicOff = !on;
  try {
    const store = safeStorage();
    if (!store) return false;
    if (on) store.removeItem(MUSIC_OFF_KEY);
    else store.setItem(MUSIC_OFF_KEY, '1');
    _memoryMusicOff = null;
    return true;
  } catch { return false; /* The choice stays for this page. */ }
}
