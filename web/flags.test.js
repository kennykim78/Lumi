/**
 * O1 기능 플래그 seam 회귀 가드 — parseFeatures 파싱 + flag() 안전 기본값 폴백.
 * 순수 로직(fetch·DOM·엔진 미접촉). loadFlags 는 file:// fetch 실패 → 기본값 폴백 경로 확인.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parseFeatures, flag, loadFlags, _resetFlags, isFlagsLoaded } from './flags.js';

test('parseFeatures — VN features 블록 파싱(premium off·lunar on)', () => {
  const cfg = {
    features: { premiumEnabled: false, spicyDefault: false, lunarCalendar: true, installPrompt: true },
  };
  const f = parseFeatures(cfg);
  assert.equal(f.premiumEnabled, false);
  assert.equal(f.lunarCalendar, true);
  assert.equal(f.installPrompt, true);
});

test('parseFeatures — KR features 블록 파싱(premium on·lunar off)', () => {
  const cfg = {
    features: { premiumEnabled: true, spicyDefault: false, lunarCalendar: false, installPrompt: true },
  };
  const f = parseFeatures(cfg);
  assert.equal(f.premiumEnabled, true);
  assert.equal(f.lunarCalendar, false);
});

test('parseFeatures — features 부재/형식오류 시 안전 기본값(premium 기본 true)', () => {
  assert.equal(parseFeatures(null).premiumEnabled, true);
  assert.equal(parseFeatures({}).premiumEnabled, true);
  assert.equal(parseFeatures({ features: 'nope' }).premiumEnabled, true);
  assert.equal(parseFeatures({ features: {} }).installPrompt, true);
});

test('parseFeatures — boolean 아닌 필드는 무시(기본값 유지)', () => {
  const f = parseFeatures({ features: { premiumEnabled: 'false', lunarCalendar: 1 } });
  assert.equal(f.premiumEnabled, true, '문자열 "false" 는 무시 → 기본 true');
  assert.equal(f.lunarCalendar, false, '숫자 1 은 무시 → 기본 false');
});

test('parseFeatures — 알 수 없는 키 무시(화이트리스트 = 기본값 키만)', () => {
  const f = parseFeatures({ features: { bogusFlag: true } });
  assert.equal(Object.prototype.hasOwnProperty.call(f, 'bogusFlag'), false);
});

test('flag — 로드 전(초기) 안전 기본값 반환', () => {
  _resetFlags();
  assert.equal(isFlagsLoaded(), false);
  assert.equal(flag('premiumEnabled'), true);
  assert.equal(flag('spicyDefault'), false);
  assert.equal(flag('lunarCalendar'), false);
  assert.equal(flag('installPrompt'), true);
  assert.equal(flag('unknownFlag'), false, '미정의 flag = false');
});

test('loadFlags — 폴더 미매핑 country 는 안전 기본값 폴백(throw 0)', async () => {
  _resetFlags();
  const f = await loadFlags('ZZ');
  assert.equal(f.premiumEnabled, true);
  assert.equal(isFlagsLoaded(), true);
  assert.equal(flag('premiumEnabled'), true);
});

test('loadFlags — fetch 실패(file://)여도 폴백으로 안전 기본값(회귀 0)', async () => {
  _resetFlags();
  // 테스트 환경 fetch 는 file:// URL 을 거부(throw) → catch → 기본값.
  const f = await loadFlags('KR');
  assert.equal(f.premiumEnabled, true, 'KR 로드 실패해도 결제 퍼널은 숨기지 않는다(안전측)');
});
