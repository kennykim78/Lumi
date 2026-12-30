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

/** The one list of locales the code knows. Pack loaders use it too. */
export const LOCALES = Object.freeze(['ko', 'vi', 'en', 'ja', 'ru', 'zh-Hans']);
/** Without a release list only these open; the others must be named in LUMI_CONFIG.languages. */
const OPEN_WITHOUT_LIST = ['ko', 'vi'];
const FALLBACK_LOCALE = 'ko';

/** locale → country 기본 매핑(분석/규제 레이어). 추후 명시 선택으로 덮어쓴다. */
const LOCALE_COUNTRY = { ko: 'KR', vi: 'VN' };

/**
 * 언어(콘텐츠 로케일) → BCP47 태그 — Intl 날짜 글자용(하드코딩 0 · 불변 #2).
 * 국가(country)는 달력/규제 축이라 여기선 언어만(분리 원칙). 앞 판은 web/app.js 안 상수였다 —
 * v2 공유 카드 날짜(0352 §10-3 ②)가 같은 표를 써야 해서 이 모듈로 옮겼다(값 무변경).
 */
export const LOCALE_TAG = Object.freeze({ ko: 'ko-KR', vi: 'vi-VN', en: 'en-US', ja: 'ja-JP', ru: 'ru-RU', 'zh-Hans': 'zh-CN' });

/**
 * 저장된 언어 선호의 localStorage 키. 설정의 언어 줄이 여기에 저장한다.
 */
const LANG_KEY = 'lumi:lang';

/**
 * 이 배포가 내보내는 언어 = window.LUMI_CONFIG.languages(vercel.json buildCommand 가 config.js 에 쓴다).
 * 없으면 ko·vi(로컬·시험). 베트남어를 다시 열 때는 그 목록에 'vi' 를 더한다.
 * 같은 규칙의 짝 = web/bootGuard.js.
 */
function releaseLocales() {
  const list = typeof window === 'undefined' ? undefined : window.LUMI_CONFIG?.languages;
  return Array.isArray(list) ? LOCALES.filter((l) => list.includes(l)) : OPEN_WITHOUT_LIST;
}

/** localStorage 안전 접근(사생활 모드/차단 시 null · throw 0). */
function safeStorage() {
  try {
    // 쓰기 탐침 없음 — 가득 차도 고른 언어는 읽혀야 한다. 예외는 호출부가 잡는다.
    return typeof localStorage === 'undefined' ? null : localStorage;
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
    return releaseLocales().includes(v) ? v : null;
  } catch {
    return null;
  }
}

let _language = FALLBACK_LOCALE;
let _country = LOCALE_COUNTRY[FALLBACK_LOCALE];
let _dict = {};
let _fallbackDict = {};

/* Default language when more than one is released (plan 12/30 step 6). Same rule: web/bootGuard.js. */
const REGION_LOCALE = { kr: 'ko', vn: 'vi', jp: 'ja', ru: 'ru', cn: 'zh-Hans' };

function multiLanguage() {
  return typeof window !== 'undefined' && Array.isArray(window.LUMI_CONFIG?.languages) && releaseLocales().length > 1;
}

/* Settings language picker (plan 12/30 step 7): each language in its own script, in the order of the approved mock. */
export const LOCALE_NAME = Object.freeze({ ko: '한국어', en: 'English', vi: 'Tiếng Việt', ja: '日本語', ru: 'Русский', 'zh-Hans': '简体中文' });

/** Languages the picker offers. Empty unless the release list has two or more. */
export function pickableLanguages() {
  return multiLanguage() ? Object.keys(LOCALE_NAME).filter((l) => releaseLocales().includes(l)) : [];
}

/** Lower-cased subtags of one device tag → locale code, 'traditional' (Chinese) or ''. */
function tagLanguage([base, ...rest]) {
  if (base !== 'zh') return ['ko', 'vi', 'ja', 'ru'].includes(base) ? base : '';
  if (rest.includes('hans')) return 'zh-Hans';
  if (rest.some((p) => p === 'hant' || p === 'tw' || p === 'hk')) return 'traditional';
  return !rest.length || rest[0] === 'cn' || rest[0] === 'sg' ? 'zh-Hans' : '';
}

/** Device languages in order, then the region of the first one, then en. */
function deviceDefault() {
  const on = releaseLocales();
  const nav = typeof navigator === 'undefined' ? {} : navigator;
  const tags = (nav.languages?.length ? [...nav.languages] : [nav.language || ''])
    .map((tag) => String(tag).toLowerCase().split('-'));
  const listed = tags.map(tagLanguage).find((l) => on.includes(l));
  if (listed) return listed;
  const region = tagLanguage(tags[0]) === 'traditional' ? '' : tags[0].slice(1).find((p) => p.length === 2);
  if (on.includes(REGION_LOCALE[region])) return REGION_LOCALE[region];
  return on.includes('en') ? 'en' : FALLBACK_LOCALE;
}

/** Any lumi: key besides the language itself = this device used the app before. */
function hasUserData() {
  const store = safeStorage();
  try {
    for (let i = 0; store && i < store.length; i += 1) {
      const key = store.key(i);
      if (key.startsWith('lumi:') && key !== LANG_KEY) return true;
    }
  } catch { /* blocked storage = no data */ }
  return false;
}

/**
 * No saved pick. With more than one language: earlier users keep ko, others get the device default.
 * Both are saved, so a new user is not taken for an earlier one on the next visit.
 */
function firstPick() {
  if (!multiLanguage()) return detectLanguage();
  const lang = hasUserData() && releaseLocales().includes(FALLBACK_LOCALE) ? FALLBACK_LOCALE : detectLanguage();
  setLanguage(lang);
  return lang;
}

/** navigator.language(예: "vi-VN") → 지원 locale 또는 폴백. */
export function detectLanguage() {
  if (multiLanguage()) return deviceDefault();
  const raw =
    (typeof navigator !== 'undefined' &&
      (navigator.language || (navigator.languages && navigator.languages[0]))) ||
    FALLBACK_LOCALE;
  const base = String(raw).toLowerCase().split('-')[0];
  return releaseLocales().includes(base) ? base : FALLBACK_LOCALE;
}

/**
 * Language is not country. With more than one language in the release list, the country is VN only
 * for a VN device region, else KR. With one language or no list it follows the language.
 */
function countryFor(language) {
  const listed = typeof window !== 'undefined' && Array.isArray(window.LUMI_CONFIG?.languages);
  if (!listed || releaseLocales().length < 2) {
    return LOCALE_COUNTRY[language] || LOCALE_COUNTRY[FALLBACK_LOCALE];
  }
  const tag = typeof navigator === 'undefined' ? '' : navigator.language || navigator.languages?.[0] || '';
  return /-VN(?![a-z])/i.test(tag) ? 'VN' : 'KR';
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
 * 부르는 화면 = 설정의 언어 줄(내보내는 언어가 둘 이상일 때만 보인다).
 * 사전 재적재는 호출부가 화면을 재부팅(location.reload)해서 한다(throw 0).
 * @param {string} lang 'ko' | 'vi'
 * @returns {boolean} 저장됐으면 true
 */
export function setLanguage(lang) {
  if (!LOCALES.includes(lang)) return false;
  const store = safeStorage();
  if (!store) return false;
  try {
    store.setItem(LANG_KEY, lang);
  } catch {
    return false; // 저장 실패 → 다시 읽어도 안 바뀐다. 호출부가 알린다.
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
 * 저장된 선호가 navigator.language 보다 우선. 둘 다 releaseLocales() 안의 언어만 받는다.
 * 폴백 사전(ko)은 항상 적재 → vi 키 누락 시 ko 로 메움.
 */
export async function initI18n(language) {
  _language = LOCALES.includes(language)
    ? language
    : readSavedLanguage() || firstPick();
  _country = countryFor(_language);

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
