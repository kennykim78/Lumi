// 0491 — 오늘 결과 화면 새 시안(12/17 Kenny 10:19)이 더한 i18n 1칸(ko · vi `today.goodTime`)의 층.
// 새 키라 되돌리기 = 키를 지운다. 되돌리기 사슬: 0491(이 층) → 0486 → 0485 → …
// 엄격: 키가 있으면 등록한 글자와 똑같아야 한다. 아니면 터진다. 없으면 그대로 통과한다.
import assert from 'node:assert/strict';

export const todayGoodTimeRows={
 'i18n/ko.json':'좋은 시간',
 'i18n/vi.json':'Thời gian thuận lợi',
};

export function beforeTodayGoodTime(file,value){
 if(!todayGoodTimeRows[file]||value?.today?.goodTime===undefined)return value;
 const copy=structuredClone(value);
 assert.equal(copy.today.goodTime,todayGoodTimeRows[file],'0491 현재 문구: '+file);
 delete copy.today.goodTime;
 return copy;
}
