// 0486 — design_1213 시안 4건(저장 줄 안내 · 소개팅 제목 · 홈 「오늘 내 운」 · 케미 보드 머리 글자)이 바꾼 i18n 의 층.
// 되돌리기 사슬: 0486(이 층) → 0485 → 0484 → … 바꾼 칸은 옛 값으로, 새로 더한 칸(home.todayLine)은 지운다.
// 엄격: 새 칸이 있으면 등록한 새 글자와 똑같아야 한다. 아니면 터진다. 새 칸이 아직 없으면(옛 상태) 그대로 통과한다.
import assert from 'node:assert/strict';
import {beforeViFillIfCurrent} from './0488-vi-fill-copy.mjs';

const VI='[VI-TODO] ';
const T={
 eyebrow:['다같이 · 지금 인기','여럿이 함께 봐요'],
 dateTemp:['오늘의 온도','두 사람의 분위기'],
 rowHint:['저장해두면 매일 흐름을 볼 수 있어요','저장하면 이 사람과의 오늘 궁합을 날마다 볼 수 있어요.'],
};
const TODAY={
 good:'오늘 운은 새로운 일을 시작하기 좋은 편이에요.',
 smooth:'오늘 운은 하던 일을 이어 가기 좋은 편이에요.',
 neutral:'오늘 운은 평소와 크게 다르지 않은 편이에요.',
 caution:'오늘 운은 서두르지 않고 한 번 더 확인하면 좋은 편이에요.',
 hard:'오늘 운은 무리하지 않고 꼭 필요한 일부터 하면 좋은 편이에요.',
};
const pre=file=>file==='i18n/vi.json'?VI:'';
export const design1213Files=['i18n/ko.json','i18n/vi.json'];

export function beforeDesign1213(file,value){
 value=beforeViFillIfCurrent(file,value); // 0488 번역을 먼저 되돌리고 기존 잠금은 유지한다.
 if(!design1213Files.includes(file)||value?.home?.todayLine===undefined)return value;
 const p=pre(file),copy=structuredClone(value);
 assert.equal(copy.home.board.eyebrow,p+T.eyebrow[1],'0486 현재 문구 eyebrow: '+file);
 assert.equal(copy.signal.dateTemp.title,p+T.dateTemp[1],'0486 현재 문구 dateTemp: '+file);
 assert.equal(copy.save.rowHint,p+T.rowHint[1],'0486 현재 문구 rowHint: '+file);
 assert.deepEqual(copy.home.todayLine,Object.fromEntries(Object.entries(TODAY).map(([k,v])=>[k,p+v])),'0486 현재 문구 todayLine: '+file);
 copy.home.board.eyebrow=p+T.eyebrow[0];
 copy.signal.dateTemp.title=p+T.dateTemp[0];
 copy.save.rowHint=p+T.rowHint[0];
 delete copy.home.todayLine;
 return copy;
}
