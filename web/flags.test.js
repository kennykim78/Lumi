/**
 * O1 기능 플래그 seam 회귀 가드 — parseFeatures 파싱 + flag() 안전 기본값 폴백.
 * 순수 로직(fetch·DOM·엔진 미접촉). loadFlags 는 file:// fetch 실패 → 기본값 폴백 경로 확인.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { parseFeatures, flag, loadFlags, _resetFlags, isFlagsLoaded, applyFlagOverrides, _setFlagsForTest, FLAGS_FETCH_TIMEOUT_MS } from './flags.js';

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

/* ── (205) 설정 fetch 시간 제한(판정 `0401 §5` Q1-205 · OPEN-1 §109) ─────────────────────────
 * 규칙: 응답이 FLAGS_FETCH_TIMEOUT_MS(감독 판정 3000) 안에 안 오면 fetch 를 끊고 **지금 실패 폴백과 같은 길**(DEFAULT_FLAGS).
 * 가짜 fetch = 실제 fetch 처럼 signal 이 끊기면 AbortError 로 거부한다(signal 을 안 주면 영영 보류).
 * 시간 = node:test mock.timers(실제 3 초를 기다리지 않는다).
 * 못 보는 것: 실브라우저 빈 본문 시간 · 착지 화면(PNG) — 브라우저 층.
 */
const hangingFetch = (seen) => (url, opts = {}) => {
  seen.push(opts);
  return new Promise((_, reject) => {
    const s = opts.signal;
    if (s) s.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
  });
};
const flush = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };

test('FT1 ★시간 제한 상수 = 3000 ms(감독 판정 값 · 바꾸면 이 이름으로 빨강)', () => {
  assert.equal(FLAGS_FETCH_TIMEOUT_MS, 3000);
});

test('FT2 ★config 가 영영 보류여도 제한 시각에 끝나고 값은 실패 폴백과 같다(기본값)', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const realFetch = globalThis.fetch;
  const seen = [];
  globalThis.fetch = hangingFetch(seen);
  try {
    _resetFlags();
    let settled = null;
    loadFlags('KR').then((v) => { settled = { v }; }, (e) => { settled = { e }; });
    await flush();
    assert.equal(seen.length, 1, 'fetch 1회');
    assert.equal(seen[0].cache, 'no-cache', '기존 cache 옵션 유지');
    t.mock.timers.tick(FLAGS_FETCH_TIMEOUT_MS - 1);
    await flush();
    assert.equal(settled, null, '제한 전엔 아직 기다린다');
    t.mock.timers.tick(1);
    await flush();
    assert.ok(settled, '★제한 시각에 loadFlags 가 끝나야 한다(보류 = 빈 화면)');
    assert.ok(seen[0].signal && seen[0].signal.aborted, '끊는 손 = fetch 에 넘긴 signal(AbortController)');
    assert.equal(settled.e, undefined, '시간 초과는 던지지 않는다(실패 폴백과 같은 길)');
    // 실패 폴백 기준값 = 폴더 미매핑 폴백(같은 길) — 구현 상수를 베끼지 않고 기존 폴백 경로로 다시 계산.
    _resetFlags();
    const fallback = await loadFlags('ZZ');
    assert.deepEqual(settled.v, fallback, '★시간 초과 값 == 실패 폴백 값');
    assert.equal(settled.v.v2CoupleDoor, false, '시간 초과 판 = 문 꺼짐(v1) — 판정서가 받은 부작용');
  } finally {
    globalThis.fetch = realFetch;
    _resetFlags();
  }
});

test('FT3 정상 판(지연 0)은 제한과 무관하게 config 값 · 끝난 뒤 시간이 흘러도 끊지 않는다', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const realFetch = globalThis.fetch;
  const seen = [];
  globalThis.fetch = async (url, opts = {}) => {
    seen.push(opts);
    return { ok: true, json: async () => ({ features: { v2CoupleDoor: true, premiumEnabled: false } }) };
  };
  try {
    _resetFlags();
    const f = await loadFlags('KR');
    assert.equal(f.v2CoupleDoor, true, '★정상 판은 v1 로 가지 않는다(멈춤 칸)');
    assert.equal(f.premiumEnabled, false);
    t.mock.timers.tick(FLAGS_FETCH_TIMEOUT_MS * 2);
    await flush();
    assert.equal(seen[0].signal.aborted, false, '끝난 요청의 타이머는 치워졌다(뒤늦은 abort 0)');
    assert.equal(flag('v2CoupleDoor'), true, '캐시 그대로');
  } finally {
    globalThis.fetch = realFetch;
    _resetFlags();
  }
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

/* ── Q2-QA3 (208): 뮤턴트 QA3(`_resetFlags` 의 `_flags` 초기화 줄 삭제) 생존을 잠근다.
 *   HEAD 에서 초록으로 들어가는 것이 맞고, 울림은 뮤턴트로 증명한다(기대값은 구현을 베끼지 않고 따로 적은 기본값 표). */
test('_resetFlags 가 캐시 플래그를 기본값으로 되돌린다', () => {
  _setFlagsForTest({ premiumEnabled: false, spicyDefault: true, lunarCalendar: true, installPrompt: false, v2Share: true });
  assert.equal(isFlagsLoaded(), true);
  _resetFlags();
  assert.equal(isFlagsLoaded(), false);
  assert.equal(flag('premiumEnabled'), true);
  assert.equal(flag('spicyDefault'), false);
  assert.equal(flag('lunarCalendar'), false);
  assert.equal(flag('installPrompt'), true);
  assert.equal(flag('v2Share'), false);
});

/* ── Q2-LK (QA3-O): 뮤턴트 QA3-O(`_resetFlags` 의 `_overrides = null` 줄 삭제) 생존을 잠근다.
 *   오버라이드 = 브라우저 저장소 키 `lumi:flagOverrides` + 메모리 캐시. 리셋 뒤엔 둘 다 비어 기본값(debugVersionStamp=false)으로 읽혀야 한다.
 *   (a) 메모리 캐시만 ( node 에 localStorage 없음 ) (b) 저장소 스텁에 키를 써 둔 판 — 스텁은 끝나면 복원.
 *   못 보는 것: 실브라우저 localStorage 의 비공개 모드 예외 경로. */
test('_resetFlags 가 저장소 오버라이드(lumi:flagOverrides)를 비워 기본값으로 되돌린다', () => {
  const had = Object.prototype.hasOwnProperty.call(globalThis, 'localStorage');
  const prev = globalThis.localStorage;
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
  };
  try {
    _resetFlags();
    assert.equal(flag('debugVersionStamp'), false, '장치: 기본값 false');
    store.set('lumi:flagOverrides', JSON.stringify({ debugVersionStamp: true }));
    _resetFlags(); // 캐시를 비우고 저장소도 비운다
    store.set('lumi:flagOverrides', JSON.stringify({ debugVersionStamp: true }));
    assert.equal(flag('debugVersionStamp'), true, '장치: 저장소 오버라이드가 이긴다(읽힘)');
    _resetFlags();
    assert.equal(store.has('lumi:flagOverrides'), false, '리셋이 저장소 키를 지운다');
    assert.equal(flag('debugVersionStamp'), false, '★리셋 뒤 오버라이드 캐시가 비어 기본값으로 읽힌다');
    // (a) 메모리 캐시 경로 — 저장소가 없어도(설정 불가) 캐시는 비워져야 한다
    applyFlagOverrides('?test=stamp');
    assert.equal(flag('debugVersionStamp'), true, '장치: ?test=stamp 적용');
    delete globalThis.localStorage;
    _resetFlags();
    assert.equal(flag('debugVersionStamp'), false, '★저장소 없이도 리셋이 메모리 오버라이드를 비운다');
  } finally {
    if (had) globalThis.localStorage = prev; else delete globalThis.localStorage;
    _resetFlags();
  }
});


test('entry screens: safe default, KR/VN config and independent override', () => {
  _resetFlags();
  assert.equal(parseFeatures(null).v2EntryScreens, false);
  for (const [country, enabled] of [['kr', true], ['vn', false]]) {
    const config = JSON.parse(readFileSync(new URL(`../locale/${country}/config.json`, import.meta.url), 'utf8'));
    assert.equal(config.features.v2EntryScreens, enabled);
    assert.equal(parseFeatures(config).v2EntryScreens, enabled);
  }
  assert.equal(parseFeatures({ features: { v2EntryScreens: 'true' } }).v2EntryScreens, false);
  _setFlagsForTest({ v2Category4: true, v2EntryScreens: false });
  assert.equal(flag('v2Category4'), true);
  assert.equal(flag('v2EntryScreens'), false);
  _setFlagsForTest({ v2Category4: true, v2EntryScreens: true });
  assert.equal(flag('v2Category4'), true);
  assert.equal(flag('v2EntryScreens'), true);
  _resetFlags();
});
