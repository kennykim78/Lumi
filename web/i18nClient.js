/**
 * LUMI — i18n client (빌드리스 ESM)
 *
 * i18n/{locale}.json 을 fetch → t(key) 점표기 조회 + 폴백(vi 누락 → ko).
 * language 는 navigator.language 로 감지(UI 문자열·콘텐츠 팩 선택).
 * country 는 분석/규제용으로 분리(띠 라벨·달력·PDPL/Decree). lumi-plan-v2 §7.
 *
 * 불변 #2: 모든 노출 문자열은 t() 경유. 화면 코드에 리터럴 금지.
 */

const SUPPORTED_LOCALES = ['ko', 'vi'];
const FALLBACK_LOCALE = 'ko';

/** locale → country 기본 매핑(분석/규제 레이어). 추후 명시 선택으로 덮어쓴다. */
const LOCALE_COUNTRY = { ko: 'KR', vi: 'VN' };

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
 * 사전 적재. language 미지정 시 navigator 감지.
 * 폴백 사전(ko)은 항상 적재 → vi 키 누락 시 ko 로 메움.
 */
export async function initI18n(language) {
  _language = SUPPORTED_LOCALES.includes(language) ? language : detectLanguage();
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

/**
 * t('home.question') → 문자열. 누락 시 폴백 사전(ko) → 그래도 없으면 key 자체.
 * 두 번째 인자로 {A:'민수'} 치환(콘텐츠 템플릿 seam, // B3).
 */
export function t(key, vars) {
  let val = lookup(_dict, key);
  if (val === undefined) val = lookup(_fallbackDict, key); // vi 누락 → ko
  if (val === undefined) return key; // 최후 폴백: 키 노출(누락 가시화)
  if (vars && typeof val === 'string') {
    val = val.replace(/\{(\w+)\}/g, (m, name) => (name in vars ? String(vars[name]) : m));
  }
  return val;
}
