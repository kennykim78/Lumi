// 0492 — 회사·학교 결과 화면 새 시안(12/17)이 더한 i18n 13칸(ko · vi `result.work.*` 6 + `result.school.*` 7)의 층.
// 새 키라 되돌리기 = 키를 지운다(school 묶음은 통째로). 되돌리기 사슬: 0492(이 층) → 0491 → 0486 → 0485 → …
// 엄격: 키가 있으면 등록한 글자와 똑같아야 한다. 아니면 터진다. 없으면 그대로 통과한다.
import assert from 'node:assert/strict';
import {beforeTodayGoodTime} from './0491-today-goodtime-copy.mjs';

export const workSchoolRows={
 'i18n/ko.json':{
  work:{title:'회사에서의 오늘',score:'오늘의 업무 점수',time:'일하기 좋은 시간',colleague:'동료와 일하기 좋은 정도',why:'이렇게 읽었어요',whyBody:'업무 점수는 오늘 결과의 일 영역 점수예요. 시간대 점수와 행운 항목도 같은 결과에서 가져왔어요. 동료 점수는 내 생일과 오늘 날짜로 계산해요. 다른 사람의 오늘 운세는 보여 주지 않아요. 선택한 서랍에 따라 할 일과 조심할 점이 달라져요.'},
  school:{entry:'학교에서 공부해요',title:'학교에서의 오늘',score:'오늘의 공부 점수',time:'공부하기 좋은 시간',preparation:'집중할 준비',teacher:'선생님께 질문할 때',whyBody:'공부 점수는 회사 화면과 같은 일 영역 점수예요. 학교 전용으로 계산한 점수는 아니에요. 시간대와 행운 항목도 회사 화면과 같은 값을 써요. 준비와 주의 문장은 집중 안내에서, 할 일은 결정 안내에서 가져왔어요.'},
 },
 'i18n/vi.json':{
  work:{title:'Hôm nay ở công ty',score:'Điểm công việc hôm nay',time:'Thời gian phù hợp để làm việc',colleague:'Phối hợp với đồng nghiệp',why:'Cách đọc kết quả này',whyBody:'Điểm công việc lấy từ mục công việc trong kết quả hôm nay. Điểm theo thời gian và các mục may mắn cũng lấy từ cùng kết quả. Điểm phối hợp với đồng nghiệp được tính từ ngày sinh của bạn và ngày hôm nay, không hiển thị vận trình hôm nay của người khác. Việc nên làm và điều cần chú ý thay đổi theo ngăn bạn chọn.'},
  school:{entry:'Học tập ở trường',title:'Hôm nay ở trường',score:'Điểm học tập hôm nay',time:'Thời gian phù hợp để học',preparation:'Chuẩn bị tập trung',teacher:'Khi hỏi giáo viên',whyBody:'Điểm học tập dùng cùng điểm công việc với màn hình công ty, không phải điểm được tính riêng cho trường học. Các mục thời gian và may mắn cũng dùng cùng giá trị. Hướng dẫn chuẩn bị và lưu ý lấy từ nội dung về tập trung; việc nên làm lấy từ nội dung về quyết định.'},
 },
};

export function beforeWorkSchool(file,value){
 const rows=workSchoolRows[file];
 if(!rows||value?.result?.school===undefined&&value?.result?.work?.title===undefined)return value;
 const copy=structuredClone(value);
 assert.deepEqual(copy.result.school,rows.school,'0492 현재 문구(school): '+file);
 delete copy.result.school;
 for(const [k,v] of Object.entries(rows.work)){
  assert.equal(copy.result.work[k],v,'0492 현재 문구(work.'+k+'): '+file);
  delete copy.result.work[k];
 }
 return copy;
}

// 0492 → 0491 한 걸음으로 걷는 사슬 머리(여러 시험이 이 한 이름을 부른다).
export function beforeWorkSchoolAndGoodTime(file,value){
 return beforeTodayGoodTime(file,beforeWorkSchool(file,value));
}
