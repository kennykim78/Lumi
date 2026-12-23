/**
 * W6-1 연령 게이트 경계 회귀 가드 — ageFromBirth 만 나이 산술(최소 연령 차단의 근거 · KR 15).
 * asOf 주입으로 오늘에 무관한 결정론 경계 검증(qa-verifier 지적: in-repo 경계 미검증 해소).
 * 순수 산술 — engine/·DOM·저장 미접촉.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join as pjoin } from 'node:path';

import { ageFromBirth } from './app.js';
import { getMinAge } from './settingsStore.js';

const ROOT = pjoin(dirname(fileURLToPath(import.meta.url)), '..');

const ASOF = '2026-07-06'; // 고정 기준일

test('ageFromBirth — 생일 경계(만 13세 정확=13, 하루 전=12)', () => {
  // 2013-07-06 출생 → 2026-07-06 에 정확히 만 13세.
  assert.equal(ageFromBirth('2013-07-06', ASOF), 13, '생일 당일 = 만 13');
  // 2013-07-07 출생 → 아직 생일 전 → 만 12.
  assert.equal(ageFromBirth('2013-07-07', ASOF), 12, '생일 하루 전 = 만 12(차단 대상)');
  // 2013-08-06(12년 11개월) → 만 12.
  assert.equal(ageFromBirth('2013-08-06', ASOF), 12, '12년 11개월 = 만 12(차단)');
});

test('ageFromBirth — 월/일 미도래 시 -1 보정', () => {
  assert.equal(ageFromBirth('2000-12-31', ASOF), 25, '연말 출생·기준 7월 → 미도래 -1');
  assert.equal(ageFromBirth('2000-01-01', ASOF), 26, '연초 출생·기준 7월 → 도래');
  assert.equal(ageFromBirth('2000-07-06', ASOF), 26, '기준일 == 생일 → 도래(만 26)');
});

test('ageFromBirth — asOf 미지정 시 오늘 기준(호출부 계약 유지)', () => {
  // 결정론 불가(오늘 의존)라 값은 단정하지 않되, 숫자 반환·크래시 0 만 확인.
  const a = ageFromBirth('2000-01-01');
  assert.equal(typeof a, 'number');
  assert.ok(a >= 20 && a <= 60, '합리적 범위');
});

/* ═══════════════════════════════════════════════════════════════════════
 * ★★**베트남 만 16세** — 잣대가 **이름만 붙어 있었다**(2026-08-31 · 지시 `0130` 조건 1ⓔ).
 *
 * `0129` 의 약속↔잣대 표가 이 줄의 잣대를 `web/ageGate.test.js` 로 적었는데,
 * **이 파일이 16 을 한 번도 안 봤다**(grep 0). 규칙은 `web/settingsStore.js` 에 **있었고**
 * (`FALLBACK_MIN_AGE = { VN: 16 }` · `locale/vn/config.json minAge: 16`) 아무도 안 잠갔다.
 * > ★★★**「자가 있다」는 「그 약속을 재고 있다」가 아니다.**
 *
 * ⚠️★**이 잠금이 보는 것 / 안 보는 것**:
 *   · **본다** — ① 나라별 최소연령 **값**(config 우선 · 폴백) ② 그 값이 **경계에서 갈리나**
 *     (VN 15세는 막히고 16세는 통과 · KR 15세는 통과) ③ **두 나라가 서로 다른가**(대조군).
 *   · ⛔**안 본다** — **화면**이다. 온보딩이 그 값을 실제로 게이트에 쓰는지는
 *     `web/app.js renderOnboardingProfile` 이고 이 파일은 브라우저를 안 띄운다.
 *   · ⛔**안 본다** — `vi` 로케일 **문구**(1차 오픈 범위 밖).
 * ═══════════════════════════════════════════════════════════════════════ */

test('AG-VN1 ★나라마다 최소연령이 다르다 — VN 16 · KR 15(대조군)', async () => {
  /* `getMinAge` 는 config 를 fetch 한다. fetch 가 없는 환경에서는 **폴백**으로 답한다 —
     그 폴백 값 자체가 계약이므로 먼저 그것을 든다. */
  const noFetch = globalThis.fetch;
  delete globalThis.fetch;
  try {
    assert.equal(await getMinAge('VN'), 16, '베트남 폴백이 16 이 아니다 — 방침 문장이 거짓이 된다');
    assert.equal(await getMinAge('KR'), 15, '한국 폴백이 15 가 아니다');
    assert.equal(await getMinAge('XX'), 15, '모르는 나라는 기본 15');
  } finally { if (noFetch) globalThis.fetch = noFetch; }
});

test('AG-VN2 ★로케일 config 가 폴백과 **같은 말을 한다**(둘이 갈리면 어느 쪽이 참인지 모른다)', () => {
  const kr = JSON.parse(readFileSync(pjoin(ROOT, 'locale/kr/config.json'), 'utf8'));
  const vn = JSON.parse(readFileSync(pjoin(ROOT, 'locale/vn/config.json'), 'utf8'));
  assert.equal(Number(kr.minAge), 15, 'locale/kr/config.json 의 minAge 가 15 가 아니다');
  assert.equal(Number(vn.minAge), 16, 'locale/vn/config.json 의 minAge 가 16 이 아니다');
  assert.notEqual(Number(kr.minAge), Number(vn.minAge),
    '두 나라가 같아졌다 — 그러면 「베트남은 16세」가 문안에만 남는다');
});

test('AG-VN3 ★★경계에서 갈린다 — 베트남 15세는 막히고 16세는 통과', () => {
  /* 게이트 판정은 `ageFromBirth(birth) < minAge` 다(`web/app.js`). 그 산식을 **정의대로 다시 계산**해
     경계를 든다 — 구현을 베끼지 않는다. */
  const blocked = (birth, minAge) => ageFromBirth(birth, ASOF) < minAge;
  // 기준일 2026-07-06 — 2010-07-07 생은 생일 미도래라 **만 15**, 2010-07-06 생은 **만 16 당일**.
  assert.equal(ageFromBirth('2010-07-07', ASOF), 15, '이 잠금의 전제(만 15)가 깨졌다');
  assert.equal(ageFromBirth('2010-07-06', ASOF), 16, '이 잠금의 전제(만 16 당일)가 깨졌다');
  assert.equal(blocked('2010-07-07', 16), true, 'VN 만 16 미만(15세)이 안 막힌다');
  assert.equal(blocked('2010-07-07', 15), false, '같은 사람이 KR 에서는 통과해야 한다(대조군)');
  assert.equal(blocked('2010-07-06', 16), false, 'VN 만 16 당일이 막힌다');
  assert.equal(blocked('2011-07-06', 15), false, 'KR 만 15 당일이 막힌다');
  assert.equal(blocked('2011-07-07', 15), true, 'KR 만 15 하루 전이 안 막힌다');
  assert.equal(blocked('2013-07-06', 15), true, 'KR 만 13 은 막혀야 한다');
});

test('AG-VN4 ★게이트가 그 값을 **실제로 쓴다**(소스 모양 · 배선이 끊기면 운다)', () => {
  const app = readFileSync(pjoin(ROOT, 'web/app.js'), 'utf8');
  // 0336 A5: 비교가 app.js 에서 공용 판정(birthField.selfBirthVerdict)으로 옮겨 갔다 — 온보딩·설정이 같은 함수를 쓴다.
  assert.match(app, /selfBirthVerdict\(birth, minAge\)[\s\S]{0,400}verdict === 'tooYoung'/,
    '온보딩이 공용 연령 판정을 안 쓴다 — 최소연령을 계산만 하고 안 쓰면 게이트가 없는 것이다');
  const bf = readFileSync(pjoin(ROOT, 'web/ui/birthField.js'), 'utf8');
  assert.match(bf, /ageOf\(iso, asOf\) < minAge/, '공용 판정의 연령 비교가 사라졌다');
  assert.match(app, /getMinAge\(getCountry\(\)\)/,
    '나라별 최소연령을 안 읽는다 — 그러면 베트남에서도 15 로 연다');
});
