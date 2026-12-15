// 0485 — 달력 버튼을 누른 뒤 알림 문구(12/15 14:4x 총괄)가 더한 i18n 1칸(ko · vi)의 층.
// 새 키라 되돌리기 = 키를 지운다. 되돌리기 사슬: 0485(이 층) → 0484 → 0483 → …
// 엄격: 키가 있으면 등록한 글자와 똑같아야 한다. 아니면 터진다. 없으면 그대로 통과한다.
import assert from 'node:assert/strict';

export const calendarSavedRows={
 'i18n/ko.json':'달력 파일을 받았어요. 열면 달력에 들어가요.',
 'i18n/vi.json':'[VI-TODO] Đã tải tệp lịch. Mở tệp để thêm vào lịch.',
};

export function beforeCalendarSaved(file,value){
 if(!calendarSavedRows[file]||value?.v2steps?.calendarSaved===undefined)return value;
 const copy=structuredClone(value);
 assert.equal(copy.v2steps.calendarSaved,calendarSavedRows[file],'0485 현재 문구: '+file);
 delete copy.v2steps.calendarSaved;
 return copy;
}
