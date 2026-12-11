// 11-3c(0466 — 화면에 쓰이는 비운세 문구 7칸 · timeline 3 + tarot 2 + ritual 2) 층.
// 회차 하나 = fixture 하나(0466-copy113c.json) + 이 모듈. 앞 회차의 장부는 한 바이트도 고치지 않는다.
// 되돌리기 사슬: 11-3c(이 층 · 팩 버전 3칸 timeline 4→3 · tarot 6→5 · ritual 2→1) → 11-3b(0464) → 11-2(0463) → 11-1(0462) → 21번 → RC41 → W14.
// beforeCopy21 첫 줄이 이 층을 가장 먼저 부른다(W14 → W8 까지 한 줄로 닿는다).
// 제외(총괄 PM 결정): fortune.json 50칸·zodiac 2칸은 화면에 안 쓰이는 죽은 문구라 건드리지 않았다(fortune 팩 버전도 그대로).
// 엄격: 등록된 칸의 값은 before 아니면 after 여야 한다. 그 밖이면 터진다. 등록 밖은 그대로 통과한다.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const fx=JSON.parse(readFileSync(new URL('./fixtures/0466-copy113c.json',import.meta.url),'utf8'));
export const copy113cRows=fx.rows;
export const copy113cVersions=fx.versions;
export const copy113cPreserve=fx.preserve;
export const copy113cOverlaps=fx.overlaps;

const parts=key=>key.replace(/\[(\d+)\]/g,'.$1').split('.');
export function getAt113c(obj,key){return parts(key).reduce((a,x)=>a?.[x],obj);}

// 대상 밖 값의 보존 지문: 잎(경로,값)을 문서 차례대로 모은 뒤 대상 경로만 빼고 JSON 으로 직렬화해 SHA-256.
export function leaves113c(x,p='',out=[]){
 if(x&&typeof x==='object')for(const [k,v] of Object.entries(x))leaves113c(v,p+'/'+k,out);
 else out.push([p,x]);
 return out;
}
export function preservedLeaves113c(file,value){
 const mine=new Set(copy113cRows.filter(r=>r.file===file).map(r=>'/'+parts(r.key).join('/')));
 return leaves113c(value).filter(([p])=>!mine.has(p));
}

export function afterCopy113c(file,key,text){
 const r=copy113cRows.find(r=>r.file===file&&r.key===key);
 if(!r)return text;
 assert.ok(text===r.before||text===r.after,'11-3c 앞으로 가기 — 등록된 칸의 값이 before 도 after 도 아니다: '+key);
 return r.after;
}

export function beforeCopy113c(file,value){
 const copy=structuredClone(value);
 for(const r of copy113cRows.filter(r=>r.file===file)){
  const p=parts(r.key),k=p.pop(),parent=p.reduce((a,x)=>a?.[x],copy);
  const cur=parent?.[k];
  assert.ok(cur===r.after||cur===r.before,'11-3c 현재 문구: '+r.key);
  parent[k]=r.before;
 }
 for(const v of copy113cVersions.filter(v=>v.file===file)){
  const cur=copy[v.key];
  assert.ok(cur===v.after||cur===v.before,'11-3c 현재 버전: '+v.key+' '+cur);
  copy[v.key]=v.before;
 }
 return copy;
}
