/**
 * **`sajuProfile.precision` 잠금**(2026-09-06 · 지시 `0186` 조건 1 · spec-v2 04장 §5).
 *
 * ★무엇을 재나: **입력이 답을 결정하지 못하는 자리**가 결과에 실려 나가는가(헌법 제3조).
 *   `month: partial` = 절(節)이 떨어지는 날 + 생시 모름 · `day: partial` = 절입이 자정 ±1분.
 *
 * ⚠️★**`day` 축의 이름과 뜻이 다르다**(코드 트랙 관찰 · 보고 `0187` §A):
 *   일주(日柱)는 `dayIndex` 로만 나오고 **절기를 안 탄다** ⇒ 자정 절입이 흔들려도 일주 간지는 안 바뀐다.
 *   이 축이 말하는 것은 「이 **날짜**의 절기 소속이 흔들린다」이지 「일주가 틀릴 수 있다」가 아니다.
 *   ★그 사실을 **테스트가 들게** 한다(아래 P6) — 다음 사람이 필드 이름만 보고 오독하지 않도록.
 *
 * ⚠️ **이 잠금이 못 보는 것**: 표현층(문구·배지는 09/B-2 뒤 · `web/` 무접촉) ·
 *   `calendar: unknown`(음력 입력 경로는 아직 코드 0 · 02장 §4-2) · 진태양시.
 *
 * ⚠️엔진 파일이라 코드에 한글을 안 쓴다(불변 #1).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sajuProfile, precisionAt } from './saju.js';
import { dayIndex } from './element.js';

/* ★자정 ±1분 절입 세 날 — `tests/fixtures/derived/solarterms-1940-2030.json` 에서 나온 값이다.
 *   1950-01-20 23:59:45(대한) · 1964-09-07 23:59:27(백로) · 2030-02-18 23:59:41(우수). */
const MIDNIGHT_DAYS = ['1950-01-20', '1964-09-07', '2030-02-18'];
/* 절(節)이 떨어지는 날 셋 — 입춘(2000-02-04 21:40) · 백로(1964-09-07 23:59) · 소한(1953-01-06 00:02). */
const TERM_DAYS = ['2000-02-04', '1964-09-07', '1953-01-06'];

test('P1 ★term day + no hour = month partial; the same day WITH an hour is full', () => {
  for (const d of TERM_DAYS) {
    const no = sajuProfile(d).precision;
    assert.equal(no.month, 'partial', `${d} without hour`);
    assert.match(no.reason, /term-day-no-hour/, `${d} reason`);
    const withHour = sajuProfile(d, 12).precision;
    assert.equal(withHour.month, 'full', `${d} with hour must resolve the month`);
  }
});

test('P2 ★midnight terms make the day axis partial — even when the hour IS known', () => {
  for (const d of MIDNIGHT_DAYS) {
    for (const hour of [undefined, 0, 12, 23]) {
      const p = sajuProfile(d, hour).precision;
      assert.equal(p.day, 'partial', `${d} @${hour}`);
      assert.match(p.reason, /midnight-term/, `${d} @${hour} reason`);
    }
  }
});

test('P3 an ordinary day is full/full with a null reason', () => {
  for (const d of ['1992-12-31', '1993-05-21', '1980-11-20', '2026-08-05']) {
    for (const hour of [undefined, 7]) {
      assert.deepEqual(sajuProfile(d, hour).precision, { month: 'full', day: 'full', reason: null }, `${d} @${hour}`);
    }
  }
});

test('P4 ★both axes can fire on the same day — the joined reason is fixed, not incidental', () => {
  /* 1964-09-07 은 백로(節)이면서 절입이 23:59:27 이다 ⇒ 생시가 없으면 둘 다 걸린다.
   * 순서를 안 고정하면 같은 입력이 두 문자열을 낸다(결정론 위반이 아니라 **계약 부재**다). */
  assert.deepEqual(sajuProfile('1964-09-07').precision, {
    month: 'partial', day: 'partial', reason: 'term-day-no-hour+midnight-term',
  });
  assert.deepEqual(sajuProfile('1964-09-07', 10).precision, {
    month: 'full', day: 'partial', reason: 'midnight-term',
  });
});

test('P5 ★outside the computable range it says so — it does not guess full', () => {
  /* ΔT 정의역(1900~2050) 밖은 절기를 못 센다. 여기서 `full` 을 주면 **모르는 것을 안다고 하는 것**이다. */
  for (const [y, m, d] of [[1899, 6, 1], [2051, 6, 1]]) {
    assert.deepEqual(precisionAt(y, m, d, false), { month: 'partial', day: 'partial', reason: 'out-of-range' });
  }
  assert.equal(precisionAt(1900, 6, 1, false).reason, null);
  assert.equal(precisionAt(2050, 6, 1, false).reason, null);
});

test('P6 ★the day PILLAR does not move on midnight-term days — the axis name is not the claim', () => {
  /* 이 단언이 없으면 다음 사람이 `day: 'partial'` 을 「일주가 틀릴 수 있다」로 읽는다.
   * 일주는 `dayIndex` 하나로 나오므로 절기와 **구조적으로** 무관하다 — 값으로 보인다. */
  for (const d of MIDNIGHT_DAYS) {
    const p = sajuProfile(d).pillars.day;
    const dn = dayIndex(d);
    assert.deepEqual(p, [((dn % 10) + 10) % 10, ((dn % 12) + 12) % 12], `${d} day pillar is pure day count`);
    // 생시를 줘도 일주는 그대로다(시주만 붙는다).
    assert.deepEqual(sajuProfile(d, 3).pillars.day, p);
  }
});

test('P7 precision does not disturb the frozen 3-pillar contract', () => {
  /* 필드를 얹었다고 기존 계약이 흔들리면 안 된다 — 부재 hour 폴백은 그대로다. */
  const base = sajuProfile('1990-03-15');
  assert.deepEqual(sajuProfile('1990-03-15', null), base);
  assert.deepEqual(sajuProfile('1990-03-15', 24.5), base);
  assert.equal(base.pillarCount, 3);
  assert.ok(base.precision && typeof base.precision.reason !== 'undefined');
});
