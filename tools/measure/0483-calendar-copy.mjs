// 0483 — 「내일 다시 보기」 달력 버튼(12/15 ㊽ 2번)이 더한 i18n 2칸(ko · vi)의 층.
// 새 키라 되돌리기 = 키를 지운다. 되돌리기 사슬: 0483(이 층) → 0482 → 0481 → …
// 엄격: 키가 있으면 등록한 글자와 똑같아야 한다. 아니면 터진다. 둘 다 없으면 그대로 통과한다.
import assert from 'node:assert/strict';

export const calendarRows={
 'i18n/ko.json':{calendarAdd:'내일 다시 보도록 달력에 넣기',calendarTitle:'연아에서 오늘 풀이 다시 보기'},
 'i18n/vi.json':{calendarAdd:'[VI-TODO] Thêm vào lịch để xem lại ngày mai',calendarTitle:'[VI-TODO] Xem lại lời đọc trên Yeona'},
};

export function beforeCalendar(file,value){
 const rows=calendarRows[file];
 if(!rows||!Object.keys(rows).some(k=>value?.v2steps?.[k]!==undefined))return value;
 const copy=structuredClone(value);
 for(const [k,text] of Object.entries(rows)){
  assert.equal(copy.v2steps[k],text,'0483 현재 문구: '+file+' v2steps.'+k);
  delete copy.v2steps[k];
 }
 return copy;
}
