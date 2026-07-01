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

import { resolveParticles } from '../locale/ko/particles.js';

/**
 * 로케일에 맞춰 표시 텍스트를 후처리한다.
 *   locale === 'ko' → resolveParticles(조사쌍 해소), 그 외 → 원문 그대로.
 * 빈/널 입력은 안전 통과(호출부 방어 불필요).
 * @param {string} text 엔진/콘텐츠가 만든 표시 문자열(조사쌍 마커 포함 가능)
 * @param {string} locale 콘텐츠 로케일(i18nClient.getLanguage())
 * @returns {string} 로케일 처리된 문자열
 */
export function applyLocaleText(text, locale) {
  if (text == null) return text;
  if (locale === 'ko') return resolveParticles(text);
  return text;
}

export default applyLocaleText;
