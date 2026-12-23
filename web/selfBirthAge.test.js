/**
 * 0336 §3 A5 — 설정「내 생일」과 온보딩은 같은 연령 상수(KR 15 · VN 16)·같은 판정을 쓴다(결정 12(e)),
 * 연령 미달 거절 문구는 설정도 온보딩과 같은 onboarding.tooYoung({age})(0336 A5 · 새 글자 0).
 * 관측 범위: 순수 판정 함수 경계(asOf 주입) + 두 호출부 소스 구조(같은 판정 함수·상수 정의처 수)
 *   + 상수 두 출처 — locale/{kr,vn}/config.json 의 minAge 와 settingsStore 폴백(fetch 실패 시 값)이 같은 말을 하는지.
 * 못 보는 것: 실제 DOM 클릭 경로(소스 구조 단언으로만 묶었다 — 실렌더 경계는 settingsBirthInput.test.js T6a/T6b).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join as pjoin } from 'node:path';

import * as birthField from './ui/birthField.js';
import { getMinAge } from './settingsStore.js';
import { _resetFlags } from './flags.js';

const WEB = dirname(fileURLToPath(import.meta.url));
const APP = readFileSync(pjoin(WEB, 'app.js'), 'utf8');
const ASOF = '2026-07-06';

const verdict = (...a) => {
  assert.equal(typeof birthField.selfBirthVerdict, 'function', 'selfBirthVerdict 가 없다(공용 판정 부재)');
  return birthField.selfBirthVerdict(...a);
};

// 경계: KR 15 → 2011-07-06 정확 15(ok) · 2011-07-07 14(tooYoung). VN 16 → 2010-07-06 ok · 2010-07-07 tooYoung.
const CASES = [
  ['KR', 15, '2011-07-06', 'ok'],
  ['KR', 15, '2011-07-07', 'tooYoung'],
  ['KR', 15, '2015-01-01', 'tooYoung'],
  ['VN', 16, '2010-07-06', 'ok'],
  ['VN', 16, '2010-07-07', 'tooYoung'],
  ['VN', 16, '2011-07-06', 'tooYoung'], // KR 이면 ok 인 날짜가 VN 에선 거절
  ['KR', 15, '2026-07-07', 'future'], // 미래 — C199(판정 0400 §7-2): selfBirthVerdict 가 미래를 제 갈래로 돌린다(옛 'invalid')
  ['KR', 15, '2013-02-30', 'invalid'], // 없는 날
  ['KR', 15, '', 'invalid'],
];

test('국가별 연령 상수 — getMinAge KR 15 · VN 16', async () => {
  assert.equal(await getMinAge('KR'), 15);
  assert.equal(await getMinAge('VN'), 16);
});

for (const [country, min, birth, want] of CASES) {
  test(`경계 ${country}(${min}) ${birth || '(빈)'} → ${want}`, async () => {
    assert.equal(await getMinAge(country), min);
    assert.equal(verdict(birth, min, ASOF), want);
  });
}

function between(src, startRe, endRe) {
  const s = src.search(startRe);
  assert.ok(s >= 0, `시작 표지 없음 ${startRe}`);
  const rest = src.slice(s);
  const e = rest.slice(1).search(endRe);
  assert.ok(e >= 0, `끝 표지 없음 ${endRe}`);
  return rest.slice(0, e + 1);
}

test('locale config.json minAge == settingsStore 폴백값(fetch 실패 경로)', async () => {
  const real = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('offline'); };
  // (205b) getMinAge 는 나라별 한 약속(flags.readCountryConfig)을 쓴다 — 앞 시험의 약속을 비워야 이 offline 스텁이 실제로 불린다(단언 그대로).
  _resetFlags();
  try {
    for (const [country, dir] of [['KR', 'kr'], ['VN', 'vn']]) {
      const cfg = JSON.parse(readFileSync(pjoin(WEB, '..', 'locale', dir, 'config.json'), 'utf8'));
      assert.equal(await getMinAge(country), cfg.minAge, `${country}: 폴백값 != config.json minAge`);
    }
  } finally { globalThis.fetch = real; }
});

test('설정 내 생일 편집기 — 같은 판정·같은 상수·onboarding.tooYoung · 리터럴 10 없음', () => {
  const editor = between(APP, /function settingsBuildEditor\(/, /\n\}\n/);
  const body = between(editor, /rowKey === 'birth'\) \{/, /rowKey === 'name'\) \{/);
  assert.match(body, /getMinAge\(/, '설정이 getMinAge(국가별 상수)를 쓰지 않는다');
  assert.match(body, /selfBirthVerdict\(/, '설정이 공용 판정을 쓰지 않는다');
  assert.match(body, /onboarding\.tooYoung/, '연령 미달 문구가 온보딩과 같은 onboarding.tooYoung 이 아니다');
  assert.doesNotMatch(body, /feedback\.birthTooYoung/, '고정 만 10세 문구가 남아 있다');
  assert.doesNotMatch(body, /minAge:\s*10|isValid\(\)/, '설정에 만 10세 하한 경로가 남아 있다');
});

test('온보딩 — 같은 공용 판정을 쓴다', () => {
  const body = between(APP, /function onStart\(\) \{/, /getSoloUser\(birth/);
  assert.match(body, /selfBirthVerdict\(/);
  assert.match(body, /onboarding\.tooYoung/);
});

test('연령 상수 정의처 = 1 (web 비-테스트 소스에서 13/16 을 값으로 정의하는 파일 수)', () => {
  const files = [];
  (function walk(d) {
    for (const n of readdirSync(d)) {
      const p = pjoin(d, n);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.js$/.test(n) && !/\.test\.js$/.test(n)) files.push(p);
    }
  })(WEB);
  const defRe = /(?:FALLBACK_MIN_AGE|DEFAULT_MIN_AGE)\s*=\s*(?:\{[^}]*\b(?:15|16)\b[^}]*\}|15|16)\s*;/;
  const hits = files.filter((f) => defRe.test(readFileSync(f, 'utf8')));
  assert.equal(hits.length, 1, `정의처 ${hits.length}곳: ${hits.join(', ')}`);
  assert.match(hits[0], /settingsStore\.js$/);
  // 설정·온보딩 호출부에 15/16 리터럴 minAge 가 없다
  assert.doesNotMatch(APP, /minAge:\s*(?:13|15|16)\b/);
});
