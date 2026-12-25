// RC41 뒤의 현재 문구를 검증하고 W14 완료 상태로 돌리는 시험 전용 사슬.
// 새 묶음 전체가 독립 시안 fixture와 정확히 같을 때만 등록된 키를 걷어낸다.
// 부분 누락·추가 키·값/타입/차례 변경은 거부한다. 제품 파일에는 쓰지 않는다.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
export const rc41Copy=JSON.parse(readFileSync(new URL('../../tests/fixtures/design/rc41-copy.json',import.meta.url),'utf8'));

// 12/25 조사 두 곳 정정(「흰 개이」→「흰 개가」, 「가재이」→「가재가」). 0569 층이 ko.json 을 정정 전으로 되돌린 값도
// 이 사슬에 들어온다. 두 곳이 함께 정정 전일 때만 지금 문구로 올린다. 한쪽만이면 아래 대조가 거부한다.
const PARTICLES=[['fool','흰 개이 ','흰 개가 '],['moon','가재이 ','가재가 ']];
function correctParticles(current){
 const rows=PARTICLES.map(([card,old,fixed])=>{
  const now=rc41Copy.ko.cards[card].picture;
  assert.equal(now.split(fixed).length,2,'RC41 조사 정정 등록: '+card);
  return {card,now,before:now.replace(fixed,old)};
 });
 if(rows.every(({card,before})=>current.cards?.[card]?.picture===before))
  for(const {card,now}of rows)current.cards[card].picture=now;
}

function removeRegistered(actual,expected,path){
 assert.deepEqual(Object.keys(actual),Object.keys(expected),'RC41 현재 키/차례: '+path);
 for(const [key,value]of Object.entries(expected)){
  const address=path+'.'+key;
  if(typeof value==='string')assert.equal(actual[key],value,'RC41 현재 문구: '+address);
  else {
   assert.ok(actual[key]&&typeof actual[key]==='object'&&!Array.isArray(actual[key]),'RC41 현재 구조: '+address);
   removeRegistered(actual[key],value,address);
  }
  delete actual[key];
 }
}

export function beforeRC41Copy(file,value){
 const copy=structuredClone(value),locale=({'i18n/ko.json':'ko','i18n/vi.json':'vi'})[file];
 // 앞 회차 시험이 이미 역변환한 값도 넘긴다. 실물의 필수 존재는 RC41 시험에서 잠근다.
 if(!locale||!Object.hasOwn(copy.v2steps??{},'rc41'))return copy;
 const current=copy.v2steps.rc41;
 assert.ok(current&&typeof current==='object'&&!Array.isArray(current),'RC41 현재 구조: '+file);
 if(locale==='ko')correctParticles(current);
 removeRegistered(current,rc41Copy[locale],file+':v2steps.rc41');
 assert.deepEqual(Object.keys(current),[],'RC41 미등록 키를 지우지 않는다');
 delete copy.v2steps.rc41;
 return copy;
}
