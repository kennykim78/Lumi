// 11-3f 나머지(0469 — 리포트 팩 content/ko/report.json 의 화면에 쓰이는 121칸) 층.
// 구성: summary 9 · strengths 10 · frictions 11 · advice 11 · hero 49 · breakdown 30(lead 15 · synth 15, lead[0] 은 점수 설명 사실관계 교정) + reasons.zodiac.samhap[0](삼합은 점수에 쓰이지 않는다는 사실관계 교정) = 121행.
// 회차 하나 = fixture 하나(0469-copy113f2.json) + 이 모듈. 앞 회차의 장부(0468 의 38칸 포함)는 한 바이트도 고치지 않는다.
// 되돌리기 사슬: 11-3f 나머지(이 층 · 팩 버전 1칸 report 11→10) → 11-3f 첫 조각(0468 · report 10→9) → 11-3d/e(0467) → 11-3c(0466) → 11-3b(0464) → 11-2(0463) → 11-1(0462) → 21번 → RC41 → W14.
// beforeCopy21 첫 줄이 이 층을 가장 먼저 부른다(W14 → W8 까지 한 줄로 닿는다).
// 제외(판정서 11-3f 나머지): lens.work 전부 · reasons.element.neutral · dialogWhen[].when 과 판정서에 없는 칸은 건드리지 않았다.
// 엄격: 등록된 칸의 값은 before 아니면 after 여야 한다. 그 밖이면 터진다. 등록 밖은 그대로 통과한다.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const fx=JSON.parse(readFileSync(new URL('./fixtures/0469-copy113f2.json',import.meta.url),'utf8'));
export const copy113f2Rows=fx.rows;
export const copy113f2Versions=fx.versions;
export const copy113f2Preserve=fx.preserve;
export const copy113f2Overlaps=fx.overlaps;

export const parts113f2=key=>key.replace(/\[(\d+)\]/g,'.$1').split('.').filter(Boolean);
export function getAt113f2(obj,key){return parts113f2(key).reduce((a,x)=>a?.[x],obj);}

// 대상 밖 값의 보존 지문: 잎(경로,값)을 문서 차례대로 모은 뒤 대상 경로만 빼고 JSON 으로 직렬화해 SHA-256.
export function leaves113f2(x,p='',out=[]){
 if(x&&typeof x==='object')for(const [k,v] of Object.entries(x))leaves113f2(v,p+'/'+k,out);
 else out.push([p,x]);
 return out;
}
export function preservedLeaves113f2(file,value){
 const mine=new Set(copy113f2Rows.filter(r=>r.file===file).map(r=>'/'+parts113f2(r.key).join('/')));
 return leaves113f2(value).filter(([p])=>!mine.has(p));
}

export function afterCopy113f2(file,key,text){
 const r=copy113f2Rows.find(r=>r.file===file&&r.key===key);
 if(!r)return text;
 assert.ok(text===r.before||text===r.after,'11-3f 앞으로 가기 — 등록된 칸의 값이 before 도 after 도 아니다: '+key);
 return r.after;
}

export function beforeCopy113f2(file,value){
 const copy=structuredClone(value);
 for(const r of copy113f2Rows.filter(r=>r.file===file)){
  const p=parts113f2(r.key),k=p.pop(),parent=p.reduce((a,x)=>a?.[x],copy);
  const cur=parent?.[k];
  assert.ok(cur===r.after||cur===r.before,'11-3f 현재 문구: '+r.key);
  parent[k]=r.before;
 }
 for(const v of copy113f2Versions.filter(v=>v.file===file)){
  const cur=copy[v.key];
  assert.ok(cur===v.after||cur===v.before,'11-3f 현재 버전: '+v.key+' '+cur);
  copy[v.key]=v.before;
 }
 return copy;
}
