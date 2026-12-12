// 11-3l(0477 — 케미 팩 content/ko/chemistry.json 의 template 144칸: 일반 130 + spicy 14) 층.
// 구성: bestMatch 11 · seating 11 · whoPays 12 · mvp 14 · game 12 · leader 14 · moodMaker 10 · breaker 14 · missionPair 19(spicy 3) · missionRole 19(spicy 3) · villain 8(spicy). 합 144행.
// 회차 하나 = fixture 하나(0477-copy113l.json) + 이 모듈. 앞 회차의 장부(0467 의 chemistry 12칸 포함 — 겹침 0)는 한 바이트도 고치지 않는다.
// 되돌리기 사슬: 11-3l(이 층 · 팩 버전 1칸 chemistry 7→6) → 11-3k(0474) → … → 11-3d/e(0467 · chemistry 6→5) → 11-3c → 11-3b → 11-2 → 11-1 → 21번 → RC41 → W14.
// beforeCopy21 첫 줄이 이 층을 가장 먼저 부른다(W14 → W8 까지 한 줄로 닿는다).
// 엄격: 등록된 칸의 값은 before 아니면 after 여야 한다. 그 밖이면 터진다. 등록 밖은 그대로 통과한다.
// 키 표기: 루트가 배열인 chemistry.json 은 「[4].template」꼴이라 빈 조각을 버린다.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const fx=JSON.parse(readFileSync(new URL('./fixtures/0477-copy113l.json',import.meta.url),'utf8'));
export const copy113lRows=fx.rows;
export const copy113lVersions=fx.versions;
export const copy113lPreserve=fx.preserve;
export const copy113lOverlaps=fx.overlaps;

export const parts113l=key=>key.replace(/\[(\d+)\]/g,'.$1').split('.').filter(Boolean);
export function getAt113l(obj,key){return parts113l(key).reduce((a,x)=>a?.[x],obj);}

// 대상 밖 값의 보존 지문: 잎(경로,값)을 문서 차례대로 모은 뒤 대상 경로만 빼고 JSON 으로 직렬화해 SHA-256.
export function leaves113l(x,p='',out=[]){
 if(x&&typeof x==='object')for(const [k,v] of Object.entries(x))leaves113l(v,p+'/'+k,out);
 else out.push([p,x]);
 return out;
}
export function preservedLeaves113l(file,value){
 const mine=new Set(copy113lRows.filter(r=>r.file===file).map(r=>'/'+parts113l(r.key).join('/')));
 return leaves113l(value).filter(([p])=>!mine.has(p));
}

export function afterCopy113l(file,key,text){
 const r=copy113lRows.find(r=>r.file===file&&r.key===key);
 if(!r)return text;
 assert.ok(text===r.before||text===r.after,'11-3l 앞으로 가기 — 등록된 칸의 값이 before 도 after 도 아니다: '+key);
 return r.after;
}

export function beforeCopy113l(file,value){
 const copy=structuredClone(value);
 for(const r of copy113lRows.filter(r=>r.file===file)){
  const p=parts113l(r.key),k=p.pop(),parent=p.reduce((a,x)=>a?.[x],copy);
  const cur=parent?.[k];
  assert.ok(cur===r.after||cur===r.before,'11-3l 현재 문구: '+r.key);
  parent[k]=r.before;
 }
 for(const v of copy113lVersions.filter(v=>v.file===file)){
  const cur=copy[v.key];
  assert.ok(cur===v.after||cur===v.before,'11-3l 현재 버전: '+v.key+' '+cur);
  copy[v.key]=v.before;
 }
 return copy;
}
