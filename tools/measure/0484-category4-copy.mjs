// 0484 — 네 분류 홈과 서랍(12/15 design_1215 · 플래그 v2Category4)이 더한 i18n 10칸(ko · vi)의 층.
// 새 키라 되돌리기 = 키를 지운다. 되돌리기 사슬: 0484(이 층) → 0483 → 0482 → …
// 엄격: 키가 있으면 등록한 글자와 똑같아야 한다. 아니면 터진다. 하나도 없으면 그대로 통과한다.
import assert from 'node:assert/strict';

export const category4Rows={
 'i18n/ko.json':{
  four:{bored:'오늘의 운',work:'회사와 학교',date:'한 사람 궁합',party:'모임 궁합'},
  fourHelp:'내 오늘이 궁금하면 운을 보고, 다른 사람과 잘 맞는지 궁금하면 궁합을 골라요.',
  drawer:{title:'오늘의 서랍 열기',help:'오늘 필요한 서랍을 하나 열면 할 일과 조심할 점이 나와요.',doLabel:'할 일',avoidLabel:'조심할 점',more:'자세히 보기'},
 },
 'i18n/vi.json':{
  four:{bored:'[VI-TODO] Vận hôm nay',work:'[VI-TODO] Công việc và học tập',date:'[VI-TODO] Hợp với một người',party:'[VI-TODO] Hợp cả nhóm'},
  fourHelp:'[VI-TODO] Muốn biết hôm nay của mình thì xem vận, muốn biết mối quan hệ thì chọn xem độ hợp.',
  drawer:{title:'[VI-TODO] Mở ngăn kéo hôm nay',help:'[VI-TODO] Mở một ngăn kéo để xem việc nên làm và điều cần cẩn thận.',doLabel:'[VI-TODO] Việc nên làm',avoidLabel:'[VI-TODO] Điều cần cẩn thận',more:'[VI-TODO] Xem kết quả chi tiết'},
 },
};
const SPOTS=[['home','four'],['home','fourHelp'],['scenario','drawer']];

export function beforeCategory4(file,value){
 const rows=category4Rows[file];
 if(!rows||!SPOTS.some(([head,key])=>value?.[head]?.[key]!==undefined))return value;
 const copy=structuredClone(value);
 for(const [head,key] of SPOTS){
  assert.deepEqual(copy[head][key],rows[key],'0484 현재 문구: '+file+' '+head+'.'+key);
  delete copy[head][key];
 }
 return copy;
}
