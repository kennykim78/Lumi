// 11-3m(0478 — 홈 사람 한 줄·친구 멘트·점수 변화 문구·_v2 리포트 98칸) 층.
// 구성: daily-people 74 · scenario friend.ment 6(line 2·3·4·6·7 + copy 7) · delta 10 · _v2/report 7 · _v2/step 1.
// 회차 하나 = fixture 하나(0478-copy113m.json) + 이 모듈. 앞 회차의 장부는 한 바이트도 고치지 않는다.
// 0462 가 소유한 friend.ment line 5칸(2·3·4·6·7)과 겹친다(fixture overlaps).
// 되돌리기 사슬: 11-3m(이 층 · 버전 daily-people 6→5 · scenario 20→19 · delta 3→2) → 11-3l(0477) → 11-3k(0474) → … → 11번(0462).
// beforeCopy21 첫 줄이 이 층을 가장 먼저 부른다.
// 엄격: 등록된 칸의 값은 before 아니면 after 여야 한다. 그 밖이면 터진다. 등록 밖은 그대로 통과한다.
// 키 표기: content/ko/_v2 의 키는 점이 든 평평한 키 하나다(분해하지 않는다).
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {beforeDayRotation} from './0543-day-rotation.mjs';
const fx=JSON.parse(readFileSync(new URL('./fixtures/0478-copy113m.json',import.meta.url),'utf8'));
export const copy113mRows=fx.rows;
export const copy113mVersions=fx.versions;
export const copy113mPreserve=fx.preserve;
export const copy113mOverlaps=fx.overlaps;
export const copy113mExcluded=fx.excluded;

export const flat113m=file=>file.startsWith('content/ko/_v2/');
export const parts113m=(file,key)=>flat113m(file)?[key]:key.replace(/\[(\d+)\]/g,'.$1').split('.');
export function getAt113m(obj,file,key){return parts113m(file,key).reduce((a,x)=>a?.[x],obj);}

// 대상 밖 값의 보존 지문: 잎(경로,값)을 문서 차례대로 모은 뒤 대상 경로만 뺀다.
export function leaves113m(x,p='',out=[]){
 if(x&&typeof x==='object')for(const [k,v] of Object.entries(x))leaves113m(v,p+'/'+k,out);
 else out.push([p,x]);
 return out;
}
export function preservedLeaves113m(file,value){
 const mine=new Set(copy113mRows.filter(r=>r.file===file).map(r=>'/'+parts113m(file,r.key).join('/')));
 return leaves113m(value).filter(([p])=>!mine.has(p));
}

export function afterCopy113m(file,key,text){
 const r=copy113mRows.find(r=>r.file===file&&r.key===key);
 if(!r)return text;
 assert.ok(text===r.before||text===r.after,'11-3m 앞으로 가기 — 등록된 칸의 값이 before 도 after 도 아니다: '+key);
 return r.after;
}

export function beforeCopy113m(file,value){
 const copy=structuredClone(beforeDayRotation(file,value)); // 0543(newer layer) is reversed first.
 for(const r of copy113mRows.filter(r=>r.file===file)){
  const p=parts113m(file,r.key),k=p.pop(),parent=p.reduce((a,x)=>a?.[x],copy);
  const cur=parent?.[k];
  assert.ok(cur===r.after||cur===r.before,'11-3m 현재 문구: '+r.key);
  parent[k]=r.before;
 }
 for(const v of copy113mVersions.filter(v=>v.file===file)){
  const cur=copy[v.key];
  assert.ok(cur===v.after||cur===v.before,'11-3m 현재 버전: '+v.key+' '+cur);
  copy[v.key]=v.before;
 }
 return copy;
}
