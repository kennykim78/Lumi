// Job 6: Korean copy and Vietnamese draft. Revert additions before older locks.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEntryScreensSource } from './0495-entry-screens-copy.mjs';

export const meetCalendarRows = {
  'i18n/ko.json': {
    entry: '이번 달 두 사람이 만나기 좋은 날',
    title: '만나기 좋은 날',
    help: '날짜를 누르면 두 사람이 만날 때 참고할 문장을 볼 수 있어요.',
    month: '{year}년 {month}월', date: '{year}년 {month}월 {day}일',
    previous: '이전 달', next: '다음 달', previousSymbol: '‹', nextSymbol: '›',
    top: '이달의 추천 날짜', dayLabel: '{date}, 만남 궁합: {band}',
    legend: '날짜마다 두 사람이 만날 때의 궁합을 표시했어요.',
    noTop: '이번 달에는 특별히 추천할 날이 없어요.',
    band: { good: '만나기 좋은 날', mid: '보통인 날', caution: '조심해서 만나면 좋은 날' },
    weekday: { 0: '일요일', 1: '월요일', 2: '화요일', 3: '수요일', 4: '목요일', 5: '금요일', 6: '토요일' },
    weekdayShort: { 0: '일', 1: '월', 2: '화', 3: '수', 4: '목', 5: '금', 6: '토' },
  },
  'i18n/vi.json': {
    entry: 'Những ngày phù hợp để hai người gặp nhau trong tháng này',
    title: 'Ngày phù hợp để gặp nhau',
    help: 'Chọn một ngày để xem gợi ý khi hai người gặp nhau.',
    month: 'Tháng {month} năm {year}', date: 'Ngày {day} tháng {month} năm {year}',
    previous: 'Tháng trước', next: 'Tháng sau', previousSymbol: '‹', nextSymbol: '›',
    top: 'Ngày gợi ý trong tháng', dayLabel: '{date}, độ hòa hợp khi gặp nhau: {band}',
    legend: 'Các ký hiệu thể hiện mức độ hòa hợp khi hai người gặp nhau vào từng ngày.',
    noTop: 'Tháng này không có ngày nào nổi bật để gợi ý.',
    band: { good: 'Ngày phù hợp để gặp nhau', mid: 'Ngày bình thường', caution: 'Ngày phù hợp nếu gặp nhau thận trọng' },
    weekday: { 0: 'Chủ nhật', 1: 'Thứ hai', 2: 'Thứ ba', 3: 'Thứ tư', 4: 'Thứ năm', 5: 'Thứ sáu', 6: 'Thứ bảy' },
    weekdayShort: { 0: 'CN', 1: 'T2', 2: 'T3', 3: 'T4', 4: 'T5', 5: 'T6', 6: 'T7' },
  },
};

export function beforeMeetCalendar(file, value) {
  if (!meetCalendarRows[file] || value.meetCalendar === undefined) return value;
  assert.deepEqual(value.meetCalendar, meetCalendarRows[file], '0494 registered copy: ' + file);
  const copy = structuredClone(value);
  delete copy.meetCalendar;
  return copy;
}

// Exact additions only. Every prior source digest remains in its original fixture.
export const meetCalendarSourceAdditions = {
  'web/flags.js': '  v2MeetCalendar: false,\n',
  'locale/kr/config.json': '    "v2MeetCalendar": false,\n',
  'locale/vn/config.json': '    "v2MeetCalendar": false,\n',
};

const wiring = JSON.parse(readFileSync(new URL('./fixtures/0494-meet-calendar-wiring.json', import.meta.url), 'utf8'));

export function beforeMeetCalendarSource(file, source) {
  source = beforeEntryScreensSource(file, source);
  source = source.replaceAll('\r\n', '\n');
  const pairs = wiring[file];
  if (pairs && source.includes(pairs[0][0])) {
    for (const [next, before] of pairs) {
      assert.equal(source.split(next).length, 2, '0494 registered wiring: ' + file);
      source = source.replace(next, () => before);
    }
  }
  const addition = meetCalendarSourceAdditions[file];
  if (!addition) return source;
  source = source.replaceAll('\r\n', '\n');
  if (!source.includes('v2MeetCalendar')) return source;
  assert.equal(source.split(addition).length, 2, '0494 registered source: ' + file);
  return source.replace(addition, '');
}
