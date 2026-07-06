/**
 * LUMI — 기능 플래그 seam (web glue · 빌드리스 ESM) ★ O1
 *
 * country-scoped 런타임 기능 스위치의 단일 진입점. 화면 코드는 `country==='VN'`
 * 같은 직접 분기 대신 **전부 flag() 경유**한다(오케스트레이터 O1 원칙).
 *
 * 진실원 = locale/{country}/config.json 의 `features` 블록. boot 시 loadFlags(country)
 * 로 1회 로드·캐시. 네트워크/파싱 실패 시 **하드코딩 기본값(안전측)** 으로 폴백 →
 * 회귀 0(예: premiumEnabled 기본 true = 결제 퍼널을 절대 숨기지 않는 방향).
 *
 * 로드 규약은 settingsStore.getMinAge 와 동일: import.meta.url 기준 정적 fetch,
 * country('KR'/'VN') → kr/vn 폴더. (api/config.php 신설 금지 — 정적 config.json 재사용.)
 *
 * ── 클라이언트 상수 금지 목록(여기로 오면 안 되는 값 = 각자 SSOT 보유) ──────────
 *  · 리포트 가격(REPORT_PRICE_KRW/currency) → **api/report.php** 서버 authoritative.
 *  · 폴링 주기(nextPollMs/POLL_INTERVAL_MS)   → **poller**(room 폴러) 담당.
 *  · country별 기능 on/off(features)          → **locale/{country}/config.json → 이 모듈**.
 * 위 3종은 서로 중복 정의하지 않는다(SSOT 1개씩).
 *
 * 순수 web 모듈: fetch 사용은 web/ 레이어라 허용(엔진 아님). DOM·localStorage 없음.
 * @module web/flags
 */

/** country(ISO-2) → locale config 폴더(소문자). getCountry() 는 'KR'/'VN' 반환. */
const COUNTRY_DIR = { KR: 'kr', VN: 'vn' };

/**
 * 하드코딩 안전 기본값(폴백). config 로드 전·실패 시 이 값이 쓰인다.
 * ⚠️ 이건 UI 카피가 아니라 설정값이므로 하드코딩 0 원칙(불변 #2) 위반이 아니다.
 *  - premiumEnabled: 결제/리포트 퍼널 노출. **안전측 기본 true**(실패해도 KR 회귀 0).
 *  - spicyDefault  : 매운맛 기본 노출 여부(기본 off = 안전).
 *  - lunarCalendar : 음력 기본(소비처 배선 전 seam · 기본 off = solar).
 *  - installPrompt : PWA 설치 유도 허용(기본 허용).
 */
const DEFAULT_FLAGS = Object.freeze({
  premiumEnabled: true,
  spicyDefault: false,
  lunarCalendar: false,
  installPrompt: true,
});

/** 현재 유효 플래그(로드 전엔 기본값 사본). */
let _flags = { ...DEFAULT_FLAGS };
/** loadFlags 완료 여부(테스트·디버그용). */
let _loaded = false;

/**
 * config.features 를 안전 기본값 위에 병합(boolean 필드만 · 알 수 없는 키 무시).
 * config 미제공/형식 오류 시 순수 기본값. 순수 함수(fetch 없음) — 테스트 재사용.
 * @param {object|null} cfg locale config.json 파싱 결과
 * @returns {{premiumEnabled:boolean, spicyDefault:boolean, lunarCalendar:boolean, installPrompt:boolean}}
 */
export function parseFeatures(cfg) {
  const out = { ...DEFAULT_FLAGS };
  const f = cfg && cfg.features;
  if (f && typeof f === 'object') {
    for (const k of Object.keys(DEFAULT_FLAGS)) {
      if (typeof f[k] === 'boolean') out[k] = f[k];
    }
  }
  return out;
}

/**
 * boot 시 1회 호출 — locale/{country}/config.json 의 features 로드·캐시.
 * 실패(폴더 미매핑·fetch 없음·!ok·파싱 오류)는 전부 안전 기본값 폴백(throw 0).
 * @param {string} country ISO-2('KR' | 'VN')
 * @returns {Promise<object>} 유효 플래그(캐시된 값)
 */
export async function loadFlags(country) {
  const dir = COUNTRY_DIR[country];
  if (!dir || typeof fetch !== 'function') {
    _flags = { ...DEFAULT_FLAGS };
    _loaded = true;
    return _flags;
  }
  try {
    const url = new URL(`../locale/${dir}/config.json`, import.meta.url);
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) {
      _flags = { ...DEFAULT_FLAGS };
      _loaded = true;
      return _flags;
    }
    const cfg = await res.json();
    _flags = parseFeatures(cfg);
    _loaded = true;
    return _flags;
  } catch {
    _flags = { ...DEFAULT_FLAGS };
    _loaded = true;
    return _flags;
  }
}

/**
 * 기능 플래그 동기 조회(loadFlags 이후). 로드 전이면 안전 기본값을 반환하므로
 * 어떤 시점에 불려도 회귀 없이 안전측으로 동작한다.
 * @param {string} name 'premiumEnabled' | 'spicyDefault' | 'lunarCalendar' | 'installPrompt'
 * @returns {boolean}
 */
export function flag(name) {
  if (Object.prototype.hasOwnProperty.call(_flags, name)) return _flags[name];
  if (Object.prototype.hasOwnProperty.call(DEFAULT_FLAGS, name)) return DEFAULT_FLAGS[name];
  return false;
}

/** 테스트 전용 — 캐시를 기본값으로 되돌린다(로드 상태 초기화). */
export function _resetFlags() {
  _flags = { ...DEFAULT_FLAGS };
  _loaded = false;
}

/** 테스트/디버그 — loadFlags 완료 여부. @returns {boolean} */
export function isFlagsLoaded() {
  return _loaded;
}
