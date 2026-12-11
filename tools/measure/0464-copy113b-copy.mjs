// 11-3b(0464 — 흐름·온도 비유 문구 51칸 · i18n 9 + daily-people 21 + delta 6 + discovery 2 + scenario 13) 층.
// 회차 하나 = fixture 하나(0464-copy113b.json) + 이 모듈. 앞 회차의 장부는 한 바이트도 고치지 않는다.
// 되돌리기 사슬: 11-3b(이 층 · 팩 버전 4칸 daily-people 5→4 · delta 2→1 · discovery 8→7 · scenario 19→18) → 11-2(0463) → 11-1(0462) → 21번 → RC41 → W14.
// beforeCopy21 첫 줄이 이 층을 먼저 부른다(W14 → W8 까지 한 줄로 닿는다).
// 엄격: 등록된 칸의 값은 before 아니면 after 여야 한다. 그 밖이면 터진다. 등록 밖은 그대로 통과한다.
// relationship.json 3칸은 미사용이라 이 층에 없다(로더가 배열만 받아 빈 배열로 전달된다).
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const fx=JSON.parse(readFileSync(new URL('./fixtures/0464-copy113b.json',import.meta.url),'utf8'));
export const copy113bRows=fx.rows;
export const copy113bVersions=fx.versions;
export const copy113bOverlaps=fx.overlaps;

const parts=key=>key.replace(/\[(\d+)\]/g,'.$1').split('.');
export function getAt113b(obj,key){return parts(key).reduce((a,x)=>a?.[x],obj);}

export function afterCopy113b(file,key,text){
 const r=copy113bRows.find(r=>r.file===file&&r.key===key);
 if(!r)return text;
 assert.ok(text===r.before||text===r.after,'11-3b 앞으로 가기 — 등록된 칸의 값이 before 도 after 도 아니다: '+key);
 return r.after;
}

export function beforeCopy113b(file,value){
 const copy=structuredClone(value);
 for(const r of copy113bRows.filter(r=>r.file===file)){
  const p=parts(r.key),k=p.pop(),parent=p.reduce((a,x)=>a?.[x],copy);
  const cur=parent?.[k];
  assert.ok(cur===r.after||cur===r.before,'11-3b 현재 문구: '+r.key);
  parent[k]=r.before;
 }
 for(const v of copy113bVersions.filter(v=>v.file===file)){
  const cur=copy[v.key];
  assert.ok(cur===v.after||cur===v.before,'11-3b 현재 버전: '+v.key+' '+cur);
  copy[v.key]=v.before;
 }
 return copy;
}
