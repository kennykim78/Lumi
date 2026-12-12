/**
 * LUMI — 로케일 표시 텍스트 어댑터 (web glue · 빌드리스 ESM) ★ B6 표시 훅
 *
 * 엔진/콘텐츠는 로케일 무관 구조를 유지한다(불변 #1·#2). 조사쌍 해소처럼
 * 언어(ko) 종속인 표시 처리는 엔진 밖 — line 을 화면에 넣기 직전 이 얇은 어댑터를 통과시킨다.
 *
 * 경계: engine 이 fillTemplate 으로 {A}{B}→이름을 치환해 남긴 조사쌍 마커
 *   (은/는·이/가·을/를·와/과·(이)랑·(으)로)를, locale 이 ko 일 때만
 *   locale/ko/particles.resolveParticles 로 직전 글자 받침에 맞게 해소한다.
 *   ko 가 아닌 로케일(예: vi)은 마커가 없으므로 원문을 그대로 통과시킨다.
 *
 * 순수 어댑터: DOM/네트워크/스토리지 없음. 엔진·콘텐츠 불변(표시 직전 훅일 뿐).
 *
 * particles.js 는 locale/ko/ 에 상주(다른 트랙 산출) — 정적 import 로 참조한다.
 *
 * @module web/localeText
 */

import { resolveParticles, dropDoubleHonorific } from '../locale/ko/particles.js';

/**
 * 로케일에 맞춰 표시 텍스트를 후처리한다.
 *   locale === 'ko' → resolveParticles(조사쌍 해소) + 겹친 「님」 제거, 그 외 → 원문 그대로.
 * 빈/널 입력은 안전 통과(호출부 방어 불필요).
 * @param {string} text 엔진/콘텐츠가 만든 표시 문자열(조사쌍 마커 포함 가능)
 * @param {string} locale 콘텐츠 로케일(i18nClient.getLanguage())
 * @returns {string} 로케일 처리된 문자열
 */
export function applyLocaleText(text, locale) {
  if (text == null) return text;
  if (locale === 'ko') return dropDoubleHonorific(resolveParticles(text));
  return text;
}

/* ── F1 개인화 슬롯 리졸버(레버 7 · 불변 #1 핵심) ────────────────────────
 * 엔진은 report.facts(인덱스/키·한글 0)만 낸다. {ZODIAC_A} 같은 슬롯을
 * web 에서 로케일 라벨로 해소한다 → KR토끼/VN고양이 는 zodiac 라벨 조회가 자동 분기.
 * 조사(applyLocaleText)보다 먼저 호출: 슬롯→라벨(받침 확정) → 조사 해소 순.
 * 미정의 슬롯·값 부재는 마커를 그대로 남긴다(빈으로 지우지 않음 — graceful).
 * ELEMENT_DIR 만 신규 네임스페이스라 정적 전체키 맵으로 참조(계약 검증기 접두 아티팩트 0). */

/** 슬롯명 → facts 필드명. */
const SLOT_FACT = {
  ZODIAC_A: 'zodiacA',
  ZODIAC_B: 'zodiacB',
  ELEMENT_A: 'elementA',
  ELEMENT_B: 'elementB',
  ELEMENT_DIR: 'elementDir',
  STAR_A: 'starA',
  STAR_B: 'starB',
  LIFEPATH_A: 'lifePathA',
  LIFEPATH_B: 'lifePathB',
};

/** elementDir 키 → i18n 전체 키(정적 매핑 — 동적 접두 아티팩트 회피). */
const ELEMENT_DIR_KEY = {
  aFeedsB: 'report.elementDir.aFeedsB',
  bFeedsA: 'report.elementDir.bFeedsA',
  aControlsB: 'report.elementDir.aControlsB',
  bControlsA: 'report.elementDir.bControlsA',
  same: 'report.elementDir.same',
  neutral: 'report.elementDir.neutral',
};

/** 슬롯명 → (값, t) → 표시 라벨. LIFEPATH_* 는 숫자 그대로. */
const SLOT_LABEL = {
  ZODIAC_A: (v, t) => t('zodiac.' + v),
  ZODIAC_B: (v, t) => t('zodiac.' + v),
  ELEMENT_A: (v, t) => t('element.' + v),
  ELEMENT_B: (v, t) => t('element.' + v),
  ELEMENT_DIR: (v, t) => (ELEMENT_DIR_KEY[v] ? t(ELEMENT_DIR_KEY[v]) : null),
  STAR_A: (v, t) => t('sign.' + v),
  STAR_B: (v, t) => t('sign.' + v),
  LIFEPATH_A: (v) => String(v),
  LIFEPATH_B: (v) => String(v),
};

/**
 * 리포트 신규 섹션 텍스트의 개인화 슬롯({ZODIAC_A} 등)을 로케일 라벨로 해소한다.
 * facts 부재/값 부재/미정의 슬롯은 원 마커 유지(잔존 방지 — 실제 삽입된 슬롯만 해소됨).
 * @param {string} text 엔진 신규 섹션 텍스트(슬롯 마커 + 조사쌍 마커 포함 가능)
 * @param {import('../engine/types.d.ts').ReportFacts|undefined} facts 엔진 report.facts
 * @param {(key:string)=>string} t i18nClient.t (지연 주입 — localeText 순수 유지)
 * @returns {string} 슬롯 해소된 문자열(조사 해소는 호출부가 applyLocaleText 로 이어서)
 */
export function resolveSlots(text, facts, t) {
  if (text == null) return text;
  if (!facts || typeof t !== 'function') return text;
  return String(text).replace(/\{([A-Z_]+)\}/g, (marker, name) => {
    const factKey = SLOT_FACT[name];
    if (!factKey) return marker; // 미정의 슬롯 → graceful
    const v = facts[factKey];
    if (v == null) return marker; // 값 부재 → graceful
    const label = SLOT_LABEL[name](v, t);
    return label == null || label === '' ? marker : label;
  });
}

/**
 * 신규 섹션 표시 편의: 슬롯 해소 → 조사 해소(순서 고정).
 * @param {string} text
 * @param {object|undefined} facts
 * @param {string} locale
 * @param {(key:string)=>string} t
 * @returns {string}
 */
export function applyReportText(text, facts, locale, t) {
  return applyLocaleText(resolveSlots(text, facts, t), locale);
}

export default applyLocaleText;
