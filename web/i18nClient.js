/**
 * LUMI — i18n client (빌드리스 ESM)
 *
 * i18n/{locale}.json 을 fetch → t(key) 점표기 조회 + 폴백(vi 누락 → ko).
 * language 는 navigator.language 로 감지(UI 문자열·콘텐츠 팩 선택).
 * country 는 분석/규제용으로 분리(띠 라벨·달력·PDPL/Decree). lumi-plan-v2 §7.
 *
 * 불변 #2: 모든 노출 문자열은 t() 경유. 화면 코드에 리터럴 금지.
 */

import { honorificTail } from '../locale/ko/particles.js';

const SUPPORTED_LOCALES = ['ko', 'vi'];
const FALLBACK_LOCALE = 'ko';

/** locale → country 기본 매핑(분석/규제 레이어). 추후 명시 선택으로 덮어쓴다. */
const LOCALE_COUNTRY = { ko: 'KR', vi: 'VN' };

/**
 * 언어(콘텐츠 로케일) → BCP47 태그 — Intl 날짜 글자용(하드코딩 0 · 불변 #2).
 * 국가(country)는 달력/규제 축이라 여기선 언어만(분리 원칙). 앞 판은 web/app.js 안 상수였다 —
 * v2 공유 카드 날짜(0352 §10-3 ②)가 같은 표를 써야 해서 이 모듈로 옮겼다(값 무변경).
 */
export const LOCALE_TAG = Object.freeze({ ko: 'ko-KR', vi: 'vi-VN' });

/**
 * 사용자가 설정에서 고른 언어를 저장하는 localStorage 키(T3 언어 전환).
 * 저장돼 있으면 navigator.language 자동감지보다 우선(사용자 명시 선택 존중).
 */
const LANG_KEY = 'lumi:lang';

/** localStorage 안전 접근(사생활 모드/차단 시 null · throw 0). */
function safeStorage() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const probe = '__lumi_i18n_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return null;
  }
}

/** 저장된 언어 선호(없거나 미지원이면 null). @returns {string|null} */
function readSavedLanguage() {
  const store = safeStorage();
  if (!store) return null;
  try {
    const v = store.getItem(LANG_KEY);
    return SUPPORTED_LOCALES.includes(v) ? v : null;
  } catch {
    return null;
  }
}

let _language = FALLBACK_LOCALE;
let _country = LOCALE_COUNTRY[FALLBACK_LOCALE];
let _dict = {};
let _fallbackDict = {};

/** navigator.language(예: "vi-VN") → 지원 locale 또는 폴백. */
export function detectLanguage() {
  const raw =
    (typeof navigator !== 'undefined' &&
      (navigator.language || (navigator.languages && navigator.languages[0]))) ||
    FALLBACK_LOCALE;
  const base = String(raw).toLowerCase().split('-')[0];
  return SUPPORTED_LOCALES.includes(base) ? base : FALLBACK_LOCALE;
}

/** language 와 별개로 추적되는 분석/규제용 country(ISO-2). */
export function getCountry() {
  return _country;
}

export function getLanguage() {
  return _language;
}

/**
 * 설정 언어 전환(T3). 지원 로케일이면 localStorage(lumi:lang)에 저장한다.
 * 실제 사전 재적재는 호출부가 화면을 재부팅(location.reload)해 initI18n 이
 * 저장된 선호를 다시 읽도록 한다 — 여기서는 선호 저장만(throw 0).
 * @param {string} lang 'ko' | 'vi'
 * @returns {boolean} 저장(전환 대상)됐으면 true
 */
export function setLanguage(lang) {
  if (!SUPPORTED_LOCALES.includes(lang)) return false;
  const store = safeStorage();
  if (store) {
    try {
      store.setItem(LANG_KEY, lang);
    } catch {
      /* 저장 실패(사생활 모드) → 이번 세션에선 전환 반영 못 함(무음) */
    }
  }
  return true;
}

async function loadDict(locale) {
  // 이 모듈(/web/i18nClient.js) 기준으로 해석 → index.html·join.html 의
  // 문서 위치/깊이와 무관하게 항상 /i18n/ 로 귀결(견고).
  // 배포 제약: document root = repo 루트(i18n/·web/·engine/·content/ 가 정적 서빙되어야 함).
  const url = new URL(`../i18n/${locale}.json`, import.meta.url);
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`i18n load failed: ${locale} (${res.status})`);
  return res.json();
}

/**
 * 사전 적재. language 미지정 시: 저장된 선호(lumi:lang) → navigator 감지 순.
 * 저장된 선호가 navigator.language 보다 우선(사용자 명시 선택 존중 · T3).
 * 폴백 사전(ko)은 항상 적재 → vi 키 누락 시 ko 로 메움.
 */
export async function initI18n(language) {
  _language = SUPPORTED_LOCALES.includes(language)
    ? language
    : readSavedLanguage() || detectLanguage();
  _country = LOCALE_COUNTRY[_language] || LOCALE_COUNTRY[FALLBACK_LOCALE];

  _fallbackDict =
    _language === FALLBACK_LOCALE ? null : await loadDict(FALLBACK_LOCALE).catch(() => ({}));
  _dict = await loadDict(_language).catch(() => _fallbackDict || {});
  return _language;
}

function lookup(dict, key) {
  if (!dict) return undefined;
  return key.split('.').reduce((node, part) => (node == null ? undefined : node[part]), dict);
}

/** RC39: 빈 사전을 성공으로 삼키지 않는다. 선택 사전 또는 KO 폴백의 실제 문자열을 확인한다. */
export function isI18nReady() {
  return [_dict, _fallbackDict].some(dict => typeof lookup(dict, 'common.retry') === 'string' && lookup(dict, 'common.retry').length > 0);
}

/**
 * t('home.question') → 문자열. 누락 시 폴백 사전(ko) → 그래도 없으면 key 자체.
 * 두 번째 인자로 {A:'민수'} 치환(콘텐츠 템플릿 seam, // B3).
 */
export function t(key, vars) {
  let val = lookup(_dict, key);
  if (val === undefined) val = lookup(_fallbackDict, key); // vi 누락 → ko
  if (val === undefined) return key; // 최후 폴백: 키 노출(누락 가시화)
  if (vars && typeof val === 'string') {
    // 자리표시 뒤의 「님」까지 함께 집는다 — 값이 「님」으로 끝나면 문장 쪽 「님」을 뗀다(vi 의 [VI-TODO] 문장도 같은 꼴).
    val = val.replace(/\{(\w+)\}(님?)/g, (m, name, nim) =>
      name in vars ? String(vars[name]) + honorificTail(vars[name], nim) : m,
    );
  }
  return val;
}
