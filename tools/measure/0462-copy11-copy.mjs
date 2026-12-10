// 11번 첫 조각(0453 — 상대 운세·사람 상세 문구 65칸 · content/ko/scenario.json) 층.
// 회차 하나 = fixture 하나(0462-copy11.json) + 이 모듈. 앞 회차의 장부는 한 바이트도 고치지 않는다.
// 되돌리기 사슬의 머리: beforeCopy21 첫 줄이 beforeCopy11 을 먼저 부른다(W14 → W8 까지 한 줄로 닿는다).
// 앞으로 가기는 i18n 사슬이 아니라 content 라서 이음이 없다(afterCopy11 은 시험이 직접 쓴다).
// 엄격: 등록된 칸의 값은 before 아니면 after 여야 한다. 그 밖이면 터진다. 등록 밖은 그대로 통과한다.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const fx=JSON.parse(readFileSync(new URL('./fixtures/0462-copy11.json',import.meta.url),'utf8'));
export const copy11Rows=fx.rows;
export const copy11Version=fx.versions;
export const copy11Overlaps=fx.overlaps;
const SCENARIO=copy11Rows[0].file;

const parts=key=>key.replace(/\[(\d+)\]/g,'.$1').split('.');
export function getAt(obj,key){return parts(key).reduce((a,x)=>a?.[x],obj);}
function setAt(obj,key,v){const p=parts(key),k=p.pop();p.reduce((a,x)=>a[x],obj)[k]=v;}

export function afterCopy11(file,key,text){
 const r=copy11Rows.find(r=>r.file===file&&r.key===key);
 if(!r)return text;
 assert.ok(text===r.before||text===r.after,'11번 앞으로 가기 — 등록된 칸의 값이 before 도 after 도 아니다: '+key);
 return r.after;
}

export function beforeCopy11(file,value){
 const copy=structuredClone(value);
 if(file===SCENARIO){
  for(const r of copy11Rows){
   const cur=getAt(copy,r.key);
   assert.ok(cur===r.after||cur===r.before,'11번 현재 문구: '+r.key);
   setAt(copy,r.key,r.before);
  }
  return copy;
 }
 if(file===copy11Version.file){
  const cur=copy[copy11Version.key];
  assert.ok(cur===copy11Version.after||cur===copy11Version.before,'11번 현재 버전: '+cur);
  copy[copy11Version.key]=copy11Version.before;
  return copy;
 }
 return copy;
}
