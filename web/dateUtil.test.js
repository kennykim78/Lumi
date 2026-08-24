/**
 * CW-C W0-4 · 날짜 산술 유닛(계획 §6). C-6 "내일 예고"가 경계에서 하루 밀리면 조용히 틀린
 * 결과가 나가므로(에러 없음) 경계 케이스를 명시적으로 잠근다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shiftDate, tomorrowOf, approxMeetTime } from './dateUtil.js';

test('shiftDate — 평범한 하루 이동', () => {
  assert.equal(shiftDate('2026-07-20', 1), '2026-07-21');
  assert.equal(shiftDate('2026-07-20', -1), '2026-07-19');
  assert.equal(shiftDate('2026-07-20', 0), '2026-07-20');
  assert.equal(shiftDate('2026-07-20', 7), '2026-07-27');
  assert.equal(shiftDate('2026-07-20', -7), '2026-07-13');
});

test('shiftDate — 월 경계', () => {
  assert.equal(shiftDate('2026-07-31', 1), '2026-08-01');
  assert.equal(shiftDate('2026-08-01', -1), '2026-07-31');
  assert.equal(shiftDate('2026-04-30', 1), '2026-05-01');
});

test('shiftDate — 연 경계', () => {
  assert.equal(shiftDate('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftDate('2027-01-01', -1), '2026-12-31');
});

test('shiftDate — 윤년(2028-02-29 존재) / 평년(2026-02-28 → 03-01)', () => {
  assert.equal(shiftDate('2028-02-28', 1), '2028-02-29');
  assert.equal(shiftDate('2028-02-29', 1), '2028-03-01');
  assert.equal(shiftDate('2026-02-28', 1), '2026-03-01');
  // 100/400 규칙: 2100 은 윤년이 아니다.
  assert.equal(shiftDate('2100-02-28', 1), '2100-03-01');
  assert.equal(shiftDate('2000-02-28', 1), '2000-02-29');
});

test('shiftDate — 형식 위반·비수치는 입력 그대로(graceful · throw 0)', () => {
  assert.equal(shiftDate('', 1), '');
  assert.equal(shiftDate('2026-7-20', 1), '2026-7-20');
  assert.equal(shiftDate(null, 1), '');
  assert.equal(shiftDate('2026-07-20', NaN), '2026-07-20');
  assert.equal(shiftDate('2026-07-20', undefined), '2026-07-20');
});

test('shiftDate — 결정론(같은 입력 반복 = 같은 출력) · 타임존 비의존', () => {
  for (let i = 0; i < 5; i += 1) assert.equal(shiftDate('2026-03-01', -1), '2026-02-28');
});

test('tomorrowOf = shiftDate(+1)', () => {
  assert.equal(tomorrowOf('2026-12-31'), '2027-01-01');
  assert.equal(tomorrowOf('2028-02-28'), '2028-02-29');
});

/* ══ 모임 시각 어림 표현 (2026-08-24 · 지시 `0086` 조건 1ⓒ · 정본 `14e`) ══════════════
 *
 * ★**「받는데 안 쓴다」였던 값**(`createdAt`)을 쓸 수 있게 만든 것이다.
 * ⚠️ **소비 화면은 아직 없다** — `14e` 는 **R6** 이고 `0086 §5` 가 R6 착수를 금한다(보고 §1 참조).
 *   ⇒ 여기서 잠그는 것은 **값 → 구조** 규칙이고, 문장은 소비 회차가 `t()` 로 만든다.
 */
const at = (y, mo, d, h, mi) => new Date(y, mo - 1, d, h, mi).getTime();
const NOW = at(2026, 8, 25, 9, 0);

test('approx — 발주가 지목한 자리: 22:10 → 밤 10시쯤', () => {
  const r = approxMeetTime(at(2026, 8, 24, 22, 10), NOW);
  assert.equal(r.hour12, 10, '10시로 어림해야 한다(분은 버린다)');
  assert.equal(r.hour24, 22);
  assert.equal(r.period, 'evening', '정본이 「어젯밤」이라 부르는 구간');
  assert.equal(r.dayKey, 'lastNight');
  assert.equal(r.days, 1);
});

test('approx — 반올림: 22:50 은 11시쯤이다(분을 버리되 가까운 쪽으로)', () => {
  assert.equal(approxMeetTime(at(2026, 8, 24, 22, 50), NOW).hour12, 11);
  // 경계 — 30분은 올린다(규칙이 한쪽으로 정해져 있어야 한다).
  assert.equal(approxMeetTime(at(2026, 8, 24, 22, 30), NOW).hour24, 23);
  assert.equal(approxMeetTime(at(2026, 8, 24, 22, 29), NOW).hour24, 22);
});

test('approx — ★자정 넘김: 23:40 은 다음 날 0시가 된다', () => {
  /* ★**반올림을 날짜보다 먼저** 한다. 날짜를 먼저 세면 「어제 24시쯤」 같은 없는 표현이 나온다. */
  const r = approxMeetTime(at(2026, 8, 24, 23, 40), NOW);
  assert.equal(r.hour24, 0);
  assert.equal(r.days, 0, '반올림이 날짜를 넘겼으므로 오늘이다');
  assert.equal(r.dayKey, 'today');
  assert.equal(r.period, 'night');
});

test('approx — 어제라도 아침이면 「어젯밤」이 아니다', () => {
  const r = approxMeetTime(at(2026, 8, 24, 9, 0), NOW);
  assert.equal(r.dayKey, 'yesterday', '「어젯밤」은 어제 + 저녁/새벽일 때만이다');
  assert.equal(r.period, 'morning');
});

test('approx — ★없으면 지어내지 않는다(폴백 문장 없음)', () => {
  for (const bad of [undefined, null, NaN, 0, -1, 'x', {}]) {
    assert.equal(approxMeetTime(bad, NOW), null, `${String(bad)}: 값이 이상하면 null 이어야 한다`);
  }
  assert.equal(approxMeetTime(at(2026, 8, 24, 22, 0), undefined), null, '기준 시각이 없어도 null');
  // ★미래도 null — 「앞으로 만날 모임」을 회상 문구로 쓰면 조용히 틀린다.
  assert.equal(approxMeetTime(at(2026, 8, 26, 10, 0), NOW), null);
});

test('approx — ★시계를 안 읽는다(주입받는다)', () => {
  /* 같은 입력에 **다른 기준 시각**을 주면 다른 답이 나와야 한다 —
   *   내부에서 `Date.now()` 를 읽으면 이 단언이 성립하지 않는다. */
  const ts = at(2026, 8, 24, 22, 10);
  assert.equal(approxMeetTime(ts, at(2026, 8, 24, 23, 0)).dayKey, 'today');
  assert.equal(approxMeetTime(ts, at(2026, 8, 25, 9, 0)).dayKey, 'lastNight');
  assert.equal(approxMeetTime(ts, at(2026, 8, 28, 9, 0)).dayKey, 'earlier');
});

test('approx — 사흘 이상은 `earlier` 로 넘긴다(어림이 흐려지면 날짜로 적는다)', () => {
  const r = approxMeetTime(at(2026, 8, 22, 20, 0), NOW);
  assert.equal(r.dayKey, 'earlier');
  assert.equal(r.days, 3, '부르는 쪽이 `days` 로 날짜 표기를 고른다');
});
