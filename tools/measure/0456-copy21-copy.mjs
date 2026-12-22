import { beforePlainUiCopy } from './0537-plain-ui-copy.mjs';
// 21번(안내 글 줄이기) 뒤의 현재 문구를 검증하고 RC41 완료 상태로 돌리는 시험 전용 사슬.
// 등록한 13키의 현재 값이 fixture 의 after 와 정확히 같을 때만 before 로 되돌린다.
// 다르면(부분 누락·다른 문구) 거부한다. 제품 파일에는 쓰지 않는다. vi 는 바꾸지 않았으므로 ko 만 본다.
import assert from 'node:assert/strict';
import {beforeViContentIfCurrent} from './0489-vi-content-copy.mjs';
import {readFileSync} from 'node:fs';
import {beforeCopy11} from './0462-copy11-copy.mjs';
import {beforeCopy112} from './0463-copy112-copy.mjs';
import {beforeCopy113b} from './0464-copy113b-copy.mjs';
import {beforeCopy113c} from './0466-copy113c-copy.mjs';
import {beforeCopy113de} from './0467-copy113de-copy.mjs';
import {beforeCopy113f} from './0468-copy113f-copy.mjs';
import {beforeCopy113f2} from './0469-copy113f2-copy.mjs';
import {beforeCopy113g} from './0470-copy113g-copy.mjs';
import {beforeCopy113h} from './0471-copy113h-copy.mjs';
import {beforeCopy113i} from './0472-copy113i-copy.mjs';
import {beforeCopy113j} from './0473-copy113j-copy.mjs';
import {beforeCopy113k} from './0474-copy113k-copy.mjs';
import {beforeCopy113l} from './0477-copy113l-copy.mjs';
import {beforeCopy113m} from './0478-copy113m-copy.mjs';
import {beforeCopy113n} from './0479-copy113n-copy.mjs';
import {beforeCopy113o} from './0480-copy113o-copy.mjs';
import {beforeMeetupName,afterMeetupName} from './0481-meetupname-copy.mjs';
import {beforeIntroCards} from './0482-intro-copy.mjs';
import {beforeCalendar} from './0483-calendar-copy.mjs';
import {beforeCalendarSaved} from './0485-calendar-saved-copy.mjs';
import {beforeDesign1213} from './0486-design1213-copy.mjs';
import {beforeCategory4} from './0484-category4-copy.mjs';
import {beforePairGroupChain} from './0493-pair-group-copy.mjs';
import {beforeDayRotation} from './0543-day-rotation.mjs';
export const copy21Rows=JSON.parse(readFileSync(new URL('./fixtures/0456-copy21.json',import.meta.url),'utf8'));

// 앞으로 가는 사슬의 끝: 앞 회차가 만든 글자가 21번 이전 값과 같으면 21번 이후 값으로 옮긴다(다르면 그대로).
export function afterCopy21(key,text){
 const r=copy21Rows.find(r=>r.key===key);
 if(!r)return afterMeetupName(key,text);
 const now=afterMeetupName(key,r.after); // 0481 이름 바꾸기가 21번 뒤의 글자를 다시 바꾼 키가 있다.
 // 등록된 키는 before(앞 회차가 만든 글자) 아니면 after(이미 21번 뒤)여야 한다. 다르면 조용히 통과시키지 않고 터진다.
 assert.ok(text===r.before||text===r.after||text===now,'21번 앞으로 가기 — 등록된 키의 값이 before 도 after 도 아니다: '+key);
 return now;
}

export function beforeCopy21(file,value){
 value=beforeDayRotation(file,value); // 0543 work/school day-rotation lines.
 value=beforePlainUiCopy(file,value,{ifCurrent:true}); // 0537 plain Korean UI copy.
 value=beforeViContentIfCurrent(file,value); // 0489 content 번역 및 캐시 버전을 먼저 되돌린다.
 value=beforePairGroupChain(file,value); // 0491(오늘 결과 화면 새 시안 1칸) — 사슬의 새 머리.
 value=beforeDesign1213(file,value); // 0486(design_1213 시안 4건) — 사슬의 새 머리.
 value=beforeCalendarSaved(file,value); // 0485(달력 알림 1칸).
 value=beforeCategory4(file,value); // 0484(네 분류·서랍)가 사슬의 새 머리 — 가장 먼저 되돌린다.
 value=beforeCalendar(file,value); // 0483(달력 버튼 2칸).
 value=beforeIntroCards(file,value); // 0482(첫 소개 3장).
 value=beforeMeetupName(file,value); // 0481(화면 이름 「모임 궁합」).
 value=beforeCopy11(file,beforeCopy112(file,beforeCopy113b(file,beforeCopy113c(file,beforeCopy113de(file,beforeCopy113f(file,beforeCopy113f2(file,beforeCopy113g(file,beforeCopy113h(file,beforeCopy113i(file,beforeCopy113j(file,beforeCopy113k(file,beforeCopy113l(file,beforeCopy113m(file,beforeCopy113n(file,beforeCopy113o(file,value)))))))))))))))); // 11-3o(0480 · _v2 report.r_input.1 1칸 · i18n v2steps.reportReceived)를 맨 먼저, 11-3n(0479 · chemistry 8→7 · chemistry.json 23칸)를 맨 먼저, 11-3m(0478 · daily-people 6→5 · scenario 20→19 · delta 3→2 · 98칸)를 맨 먼저, 11-3l(0477 · chemistry 7→6 · chemistry.json 144칸)를 맨 먼저, 11-3k(0474 · report 16→15 · report.json 1칸)를 맨 먼저, 11-3j(0473 · report 15→14 · report.json 111칸)를 맨 먼저, 11-3i(0472 · report 14→13 · report.json 148칸)를 맨 먼저, 11-3h(0471 · report 13→12 · report.json 218칸)를 맨 먼저, 11-3g(0470 · report 12→11 · report.json 136칸)를 맨 먼저, 11-3f 나머지(0469 · report 11→10 · report.json 121칸)를 맨 먼저, 11-3f(0468 · report 10→9 · report.json 38칸)를 맨 먼저, 11-3d/e(0467 · saju 5→4 · numerology 7→6 · relation-axes 6→5 · chemistry 6→5 · i18n share.placeholder)를 맨 먼저, 11-3c(0466 · timeline 4→3 · tarot 6→5 · ritual 2→1), 11-3b(0464 · 19→18), 그다음 11-2(0463 · 18→17), 11번(0462) — 되돌리기 사슬의 머리. content 파일은 여기서 before 로, i18n 은 그대로 지나간다.
 const copy=structuredClone(value);
 if(file!=='i18n/ko.json')return copy;
 for(const r of copy21Rows){
  const p=r.key.split('.'),k=p.pop(),parent=p.reduce((o,x)=>o?.[x],copy);
  // 앞 회차 시험이 이미 역변환한 값(= before)도 받는다. 현재 값은 after 이거나 before 여야 한다.
  assert.ok(parent&&(parent[k]===r.after||parent[k]===r.before),'21번 현재 문구: '+r.key);
  parent[k]=r.before;
 }
 return copy;
}
