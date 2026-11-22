/**
 * 0443 UX #15 — 없는 날(월은 맞는데 일이 그 달 일수를 넘음)은 틀린 곳을 말한다.
 * 월별 일수·윤년은 기존 daysInMonth 재사용(새 계산 0). 월 13 · 연도 하한 · 형식 오류는 null → 옛 한 문장(birth.invalid).
 * 관측 범위: 순수 함수와 라벨 선택만 본다 — 실렌더(인라인 줄)는 birthPickerFix0360 D5 가 본다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { birthInvalidDayInfo, birthErrorLabel } from './ui/birthField.js';

test('I1 없는 날 — 평년 2월 30일 · 윤년 2월 30일 · 4월 31일은 그 달 일수를 준다', () => {
  assert.deepEqual(birthInvalidDayInfo('1995-02-30'), { year: 1995, month: 2, days: 28 });
  assert.deepEqual(birthInvalidDayInfo('2000-02-30'), { year: 2000, month: 2, days: 29 });
  assert.deepEqual(birthInvalidDayInfo('1900-02-29'), { year: 1900, month: 2, days: 28 }); // 100년 단위 평년
  assert.deepEqual(birthInvalidDayInfo('1995-04-31'), { year: 1995, month: 4, days: 30 });
});

test('I2 대조군 — 실재하는 날 · 월 13 · 연도 하한 · 형식 오류는 null', () => {
  for (const s of ['1995-02-28', '2000-02-29', '1995-13-01', '1995-00-10', '1800-02-30', '1995.02.30', '', null]) {
    assert.equal(birthInvalidDayInfo(s), null, String(s));
  }
});

test('I3 라벨 선택 — invalidDay 가 있고 없는 날이면 그 문장 · 없으면 옛 invalid', () => {
  const labels = { invalid: 'A', future: 'F', underMin: 'U', invalidDay: ({ month, days }) => `B${month}/${days}` };
  assert.equal(birthErrorLabel(labels, 'invalid', '1995-02-30'), 'B2/28');
  assert.equal(birthErrorLabel(labels, 'invalid', '1995-13-01'), 'A');
  assert.equal(birthErrorLabel(labels, 'invalid'), 'A', 'iso 를 안 주면 옛 동작');
  assert.equal(birthErrorLabel({ invalid: 'A', future: 'F', underMin: 'U' }, 'invalid', '1995-02-30'), 'A', 'invalidDay 라벨이 없으면 옛 동작');
  assert.equal(birthErrorLabel(labels, 'future', '1995-02-30'), 'F');
});
