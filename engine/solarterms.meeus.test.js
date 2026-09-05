/**
 * **절기식의 두 번째 다리 — 대조표 창(2000~2028) 밖의 출판 검산값**(지시 `0184` 조건 1).
 *
 * ★왜 필요한가: S1 은 1차 대조표로 식을 검증하지만 그 표는 **2000~2028 뿐**이다.
 *   우리가 쓰려는 구간은 **1940~2030** 이다. 「매끄러우니까 밖에서도 맞겠지」는 **주장이지 관측이 아니다.**
 *   ⇒ 창 밖에 **출판된 값**으로 못을 두 개 박는다. 둘 다 이 식의 출처(Meeus) 자신의 예제다.
 *
 *   · 27장 예제 — 1962년 하지 = **1962-06-21 21:24:42 TD** (창 밖 · 38년 앞)
 *   · 25.b 예제 — 1992-10-13.0 TD 의 겉보기 황경 = **199°54'21.6"** · R = **0.99760775 AU** (창 밖)
 *
 * ⚠️ **이 두 점이 못 보는 것**: 두 점은 두 점이다. 1940~1999 **전수**를 본 것이 아니다.
 *   (전수를 보려면 그 구간의 1차 출처가 있어야 하고, 그것이 없다는 것이 이 회차의 출발점이었다.)
 *
 * ⚠️엔진 파일이라 코드에 한글을 안 쓴다(불변 #1).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  termInstantTT, apparentSolarLongitude, jdFromGregorian, gregorianFromJD,
  solarTermInstant, solarMonthAt, deltaTSeconds, COMPUTABLE_YEARS,
} from './solarterms.js';

test('M1 ★1962 June solstice matches the published worked example within 2 seconds', () => {
  // Meeus ch.27: 1962 June 21 at 21h24m42s TD.
  const published = jdFromGregorian(1962, 6, 21 + (21 + 24 / 60 + 42 / 3600) / 24);
  const ours = termInstantTT(1962, 90);
  const seconds = Math.abs(ours - published) * 86400;
  assert.ok(seconds < 2, `1962 solstice differs by ${seconds.toFixed(2)}s from the published value`);
});

test('M2 ★1992-10-13.0 TD apparent longitude matches the published example within 1 arcsecond', () => {
  // Meeus ex.25.b: apparent lambda = 199deg 54' 21.6" (approx), R = 0.99760775 AU.
  const { lambda, R } = apparentSolarLongitude(jdFromGregorian(1992, 10, 13));
  const publishedDeg = 199 + 54 / 60 + 21.6 / 3600;
  assert.ok(Math.abs(lambda - publishedDeg) * 3600 < 1,
    `lambda ${lambda.toFixed(6)} differs by ${((lambda - publishedDeg) * 3600).toFixed(2)}" from the published value`);
  assert.ok(Math.abs(R - 0.99760775) < 1e-7, `R ${R.toFixed(8)} differs from the published 0.99760775`);
});

test('M3 Julian-day conversion round-trips at the range edges', () => {
  for (const [y, m, d] of [[1900, 1, 1], [1940, 1, 1], [2000, 3, 1], [2030, 12, 31], [2050, 12, 31]]) {
    const g = gregorianFromJD(jdFromGregorian(y, m, d));
    assert.deepEqual([g.year, g.month, g.day], [y, m, d]);
  }
  // Meeus 7장의 검산값 하나 — 2000-01-01.5 = JD 2451545.0.
  assert.equal(jdFromGregorian(2000, 1, 1.5), 2451545.0);
});

test('M4 ★outside the deltaT domain it throws — it does not guess', () => {
  assert.throws(() => deltaTSeconds(1899), RangeError);
  assert.throws(() => termInstantTT(1899, 315), RangeError);
  assert.throws(() => termInstantTT(2051, 315), RangeError);
  assert.equal(COMPUTABLE_YEARS.min, 1900);
  assert.equal(COMPUTABLE_YEARS.max, 2050);
  // 경계 안쪽은 돈다.
  assert.equal(solarTermInstant(1900, 315).year, 1900);
  assert.equal(solarTermInstant(2050, 315).year, 2050);
});

test('M5 ★the month boundary uses the instant when the hour is known', () => {
  /* 2000-02-04 입춘 = 21:40 KST(1차 표 · S1 에서 분까지 일치).
   * 같은 날이라도 21시 출생은 아직 축월(1), 22시 출생은 인월(2)이다. */
  assert.equal(solarMonthAt(2000, 2, 4, 21).branch, 1);
  assert.equal(solarMonthAt(2000, 2, 4, 22).branch, 2);
  // 생시를 모르면 날짜 규칙 — 절입일은 새 달에 넣는다(그래서 이날은 인월).
  assert.equal(solarMonthAt(2000, 2, 4).branch, 2);
  assert.equal(solarMonthAt(2000, 2, 3).branch, 1);
});

test('M6 ★the term year rolls at the start-of-spring term (315deg), not at January 1', () => {
  // 2000-02-04 21:40 이 경계다. 그 전은 1999 년의 간지, 그 후는 2000 년의 간지를 쓴다.
  assert.equal(solarMonthAt(2000, 1, 15).termYear, 1999);
  assert.equal(solarMonthAt(2000, 2, 3).termYear, 1999);
  assert.equal(solarMonthAt(2000, 2, 4, 21).termYear, 1999);
  assert.equal(solarMonthAt(2000, 2, 4, 22).termYear, 2000);
  assert.equal(solarMonthAt(2000, 12, 31).termYear, 2000);
  // 1월 1일은 늘 앞 해의 절기년이다 — 12 월 대설(자월)이 아직 이어진다.
  assert.equal(solarMonthAt(2000, 1, 1).termYear, 1999);
  assert.equal(solarMonthAt(2000, 1, 1).branch, 0);
});
