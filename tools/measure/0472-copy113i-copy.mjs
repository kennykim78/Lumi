// 11-3i(0472 — 리포트 팩 content/ko/report.json 의 dialog 89칸 + dialogWhen 59칸 = 148칸) 층.
// 구성: dialog.recommend.good 14 · mid 15 · caution 15 · avoid.good 15 · mid 15 · caution 15(= dialog 89) + dialogWhen[0] 11 · [1] 12 · [2] 12 · [3] 12 · [4] 12(= 59) — 합 148행. 삼합·육합·오행 상생 방향·별자리 대립 분류가 실제 대화의 효과·성격·관계 지속을 보장하지 않는다는 사실대로 교정. when 조건 5칸은 건드리지 않았다.
// 회차 하나 = fixture 하나(0472-copy113i.json) + 이 모듈. 앞 회차의 장부(0468 의 38칸·0469 의 121칸·0470 의 136칸·0471 의 218칸 포함)는 한 바이트도 고치지 않는다.
// 되돌리기 사슬: 11-3i(이 층 · 팩 버전 1칸 report 14→13) → 11-3h(0471 · report 13→12) → 11-3g(0470 · report 12→11) → 11-3f 나머지(0469 · report 11→10) → 11-3f 첫 조각(0468 · report 10→9) → 11-3d/e(0467) → 11-3c(0466) → 11-3b(0464) → 11-2(0463) → 11-1(0462) → 21번 → RC41 → W14.
// beforeCopy21 첫 줄이 이 층을 가장 먼저 부른다(W14 → W8 까지 한 줄로 닿는다).
// 제외(판정서 11-3i): dialog.recommend.good.intro[0](0468 소유) · dialogWhen[0].recommend.intro[0](0468 소유) · dialogWhen[].when 5칸 과 판정서에 없는 칸은 건드리지 않았다.
// 엄격: 등록된 칸의 값은 before 아니면 after 여야 한다. 그 밖이면 터진다. 등록 밖은 그대로 통과한다.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const fx=JSON.parse(readFileSync(new URL('./fixtures/0472-copy113i.json',import.meta.url),'utf8'));
export const copy113iRows=fx.rows;
export const copy113iVersions=fx.versions;
export const copy113iPreserve=fx.preserve;
export const copy113iOverlaps=fx.overlaps;

export const parts113i=key=>key.replace(/\[(\d+)\]/g,'.$1').split('.').filter(Boolean);
export function getAt113i(obj,key){return parts113i(key).reduce((a,x)=>a?.[x],obj);}

// 대상 밖 값의 보존 지문: 잎(경로,값)을 문서 차례대로 모은 뒤 대상 경로만 빼고 JSON 으로 직렬화해 SHA-256.
export function leaves113i(x,p='',out=[]){
 if(x&&typeof x==='object')for(const [k,v] of Object.entries(x))leaves113i(v,p+'/'+k,out);
 else out.push([p,x]);
 return out;
}
export function preservedLeaves113i(file,value){
 const mine=new Set(copy113iRows.filter(r=>r.file===file).map(r=>'/'+parts113i(r.key).join('/')));
 return leaves113i(value).filter(([p])=>!mine.has(p));
}

export function afterCopy113i(file,key,text){
 const r=copy113iRows.find(r=>r.file===file&&r.key===key);
 if(!r)return text;
 assert.ok(text===r.before||text===r.after,'11-3i 앞으로 가기 — 등록된 칸의 값이 before 도 after 도 아니다: '+key);
 return r.after;
}

export function beforeCopy113i(file,value){
 const copy=structuredClone(value);
 for(const r of copy113iRows.filter(r=>r.file===file)){
  const p=parts113i(r.key),k=p.pop(),parent=p.reduce((a,x)=>a?.[x],copy);
  const cur=parent?.[k];
  assert.ok(cur===r.after||cur===r.before,'11-3i 현재 문구: '+r.key);
  parent[k]=r.before;
 }
 for(const v of copy113iVersions.filter(v=>v.file===file)){
  const cur=copy[v.key];
  assert.ok(cur===v.after||cur===v.before,'11-3i 현재 버전: '+v.key+' '+cur);
  copy[v.key]=v.before;
 }
 return copy;
}
