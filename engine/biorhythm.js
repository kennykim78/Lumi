/**
 * Yeona — 바이오리듬 (포터블 JS · 국가·로케일 무관) ★ M5
 *
 * 출생일로부터 경과일을 신체(23)·감정(28)·지성(33) 주기의 sine 파로 환산 → -100..100.
 * 순수 수학·완전 결정론(Math.sin/PI 만; Math.random·Date 금지 — 날짜는 문자열 인자).
 * 점술 피로층에도 통하는 "데이터형" 축. 텍스트 0 — 라벨/상태어는 i18n 이 소유.
 *
 * @module engine/biorhythm
 */
import { dayNumber } from './element.js';

/** 3대 리듬 주기(일). 고전 바이오리듬 정의. */
const PERIODS = { physical: 23, emotional: 28, intellectual: 33 };

/**
 * 바이오리듬 값(신체·감정·지성) 계산. 각 -100..100 정수.
 * @param {string} birth 'YYYY-MM-DD'
 * @param {string} date  'YYYY-MM-DD' (오늘)
 * @returns {{days:number, physical:number, emotional:number, intellectual:number}}
 */
export function biorhythm(birth, date) {
  const days = dayNumber(date) - dayNumber(birth);
  const wave = (period) => Math.round(Math.sin((2 * Math.PI * days) / period) * 100);
  return {
    days,
    physical: wave(PERIODS.physical),
    emotional: wave(PERIODS.emotional),
    intellectual: wave(PERIODS.intellectual),
  };
}

/**
 * 바이오리듬 값 → 상태 밴드('good' 고조 / 'mid' 평이 / 'caution' 저조).
 * band 라벨은 호출부가 t('band.*')로 해소(엔진은 구조 토큰만).
 * @param {number} value -100..100
 * @returns {'good'|'mid'|'caution'}
 */
export function biorhythmBand(value) {
  if (value >= 34) return 'good';
  if (value <= -34) return 'caution';
  return 'mid';
}
