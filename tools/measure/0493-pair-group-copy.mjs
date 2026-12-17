// 0493 — 1:1·모임 결과 화면 새 시안(12/17)이 더한 i18n 16칸(ko · vi `result.pair.*` 6 + `result.group.*` 10)의 층.
// 새 키라 되돌리기 = 키를 지운다. 되돌리기 사슬: 0493(이 층) → 0492 → 0491 → …
// 엄격: 키가 있으면 등록한 글자와 똑같아야 한다. 아니면 터진다. 없으면 그대로 통과한다.
import assert from 'node:assert/strict';
import {beforeMeetCalendar} from './0494-meet-calendar-copy.mjs';
import { beforeEntryScreens } from './0495-entry-screens-copy.mjs';
import {beforeWorkSchoolAndGoodTime} from './0492-work-school-copy.mjs';

export const pairGroupRows={
 "i18n/ko.json": {
  "pair": {
   "title": "한 사람과의 궁합",
   "score": "두 사람의 궁합",
   "elements": "오행 균형",
   "zodiac": "두 사람의 띠",
   "support": "서로 도울 수 있는 점",
   "why": "근거 보기"
  },
  "group": {
   "best": "가장 잘 맞는 두 사람의 궁합",
   "scoreContext": "이 점수는 모임 안에서 두 사람씩 비교한 궁합 점수예요.",
   "ranking": "두 사람씩 본 궁합",
   "seating": "추천 자리",
   "together": "함께 할 일",
   "leader": "모임 진행",
   "mood": "분위기 열기",
   "game": "첫 게임",
   "break": "쉬는 시간",
   "pay": "계산 담당"
  }
 },
 "i18n/vi.json": {
  "pair": {
   "title": "Mức độ hòa hợp với một người",
   "score": "Mức độ hòa hợp của hai người",
   "elements": "Cân bằng ngũ hành",
   "zodiac": "Con giáp của hai người",
   "support": "Những điểm có thể giúp đỡ nhau",
   "why": "Xem cơ sở"
  },
  "group": {
   "best": "Mức độ hòa hợp của cặp phù hợp nhất",
   "scoreContext": "Điểm này thể hiện mức độ hòa hợp khi so sánh từng cặp trong nhóm.",
   "ranking": "Mức độ hòa hợp của từng cặp",
   "seating": "Chỗ ngồi gợi ý",
   "together": "Việc cùng làm",
   "leader": "Điều phối buổi gặp",
   "mood": "Tạo không khí",
   "game": "Trò chơi đầu tiên",
   "break": "Giờ nghỉ",
   "pay": "Người phụ trách thanh toán"
  }
 }
};

// 같은 가지에 뒤에 붙은 서랍 탭 2칸(design_1215 04) — 있으면 등록한 글자와 같아야 하고 지운다.
export const drawerTabRows={'i18n/ko.json':{tabWork:'회사나 직장',tabSchool:'학교'},'i18n/vi.json':{tabWork:'Công ty, chỗ làm',tabSchool:'Trường học'}};
function beforeDrawerTabs(file,value){
 const tabs=drawerTabRows[file];
 if(!tabs||value?.scenario?.drawer?.tabWork===undefined)return value;
 const copy=structuredClone(value);
 for(const [k,v] of Object.entries(tabs)){
  assert.equal(copy.scenario.drawer[k],v,'0493 현재 문구(drawer.'+k+'): '+file);
  delete copy.scenario.drawer[k];
 }
 return copy;
}

export function beforePairGroup(file,value){
 value=beforeEntryScreens(file,value);
 value=beforeDrawerTabs(file,beforeMeetCalendar(file,value));
 const rows=pairGroupRows[file];
 if(!rows||value?.result?.pair===undefined&&value?.result?.group===undefined)return value;
 const copy=structuredClone(value);
 assert.deepEqual(copy.result.pair,rows.pair,'0493 현재 문구(pair): '+file);
 assert.deepEqual(copy.result.group,rows.group,'0493 현재 문구(group): '+file);
 delete copy.result.pair;
 delete copy.result.group;
 return copy;
}

// 0493 → 0492 → 0491 한 걸음으로 걷는 사슬 머리(여러 시험이 이 한 이름을 부른다).
export function beforePairGroupChain(file,value){
 return beforeWorkSchoolAndGoodTime(file,beforePairGroup(file,value));
}
