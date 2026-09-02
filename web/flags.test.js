/**
 * O1 기능 플래그 seam 회귀 가드 — parseFeatures 파싱 + flag() 안전 기본값 폴백.
 * 순수 로직(fetch·DOM·엔진 미접촉). loadFlags 는 file:// fetch 실패 → 기본값 폴백 경로 확인.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parseFeatures, flag, loadFlags, _resetFlags, isFlagsLoaded, applyFlagOverrides, _setFlagsForTest } from './flags.js';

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

/* ── 0148 조건 2: 테스트 전용 스위치(브라우저 1대) ─────────────────────────────
 * ★**켜는 자리와 나가는 자리를 갈랐다.** 켜는 것은 `?test=premium`(그 브라우저에만 남는다) ·
 *   나가는 것은 국가 설정 파일이고 그건 게이트(`qa-gate` → `open1 flags`)가 문다.
 *   ⚠️테스트 환경엔 localStorage 가 없다 → 저장은 무음 실패하고 **메모리 캐시 경로**를 잰다.
 */
test('FO1 ★설정이 false 여도 `?test=premium` 이면 이 브라우저에서는 켜진다', () => {
  _resetFlags();
  _setFlagsForTest({ premiumEnabled: false });
  assert.equal(flag('premiumEnabled'), false, '오버라이드 전에는 설정값 그대로');
  applyFlagOverrides('?test=premium');
  assert.equal(flag('premiumEnabled'), true, '★Kenny 브라우저에서만 켜진다(설정 파일 무접촉)');
  _resetFlags();
});

test('FO2 `?test=off` 면 오버라이드가 사라지고 설정값이 다시 이긴다(되돌리는 법)', () => {
  _resetFlags();
  _setFlagsForTest({ premiumEnabled: false });
  applyFlagOverrides('?test=premium');
  assert.equal(flag('premiumEnabled'), true);
  applyFlagOverrides('?test=off');
  assert.equal(flag('premiumEnabled'), false, '★한 번 켜면 못 끄는 스위치를 만들지 않았다');
  _resetFlags();
});

test('FO3 ★별칭 밖 이름은 URL 로 못 켠다(임의 플래그 개방 금지)', () => {
  _resetFlags();
  _setFlagsForTest({ premiumEnabled: false, discoveryWhyEnabled: false });
  applyFlagOverrides('?test=discoveryWhyEnabled');
  assert.equal(flag('discoveryWhyEnabled'), false, '별칭에 없는 이름은 무시');
  applyFlagOverrides('?test=spicy,lunar');
  assert.equal(flag('spicyDefault'), false);
  assert.equal(flag('lunarCalendar'), false);
  assert.equal(flag('premiumEnabled'), false, '엉뚱한 값이 다른 플래그를 켜지 않는다');
  _resetFlags();
});

test('FO4 쿼리가 없으면 아무것도 안 바뀐다(회귀 0)', () => {
  _resetFlags();
  _setFlagsForTest({ premiumEnabled: false });
  assert.deepEqual(applyFlagOverrides(''), {});
  assert.deepEqual(applyFlagOverrides('?p=1&x=2'), {});
  assert.equal(flag('premiumEnabled'), false);
  _resetFlags();
});

/* ── 0148 조건 4: 「왜 이렇게 나왔나요」 노출 스위치 ─────────────────────────── */
test('FO5 discoveryWhyEnabled — 코드 기본은 true, 국가 설정이 끈다(premiumEnabled 와 같은 형태)', () => {
  _resetFlags();
  assert.equal(flag('discoveryWhyEnabled'), true, '기본값 true — 유닛 경로는 그대로 돈다');
  _setFlagsForTest({ discoveryWhyEnabled: false });
  assert.equal(flag('discoveryWhyEnabled'), false, '★끄는 자리는 국가 설정 한 곳');
  _resetFlags();
});
