// 11-3k(0474 — 리포트 팩 content/ko/report.json 의 numPair.resonance.intro[0] 한 칸) 층.
// 구성: 생명수가 같은 두 사람 소개 문장이 「태어날 때부터 잘 맞는다」「설명 없이 이해한다」로 단정하던 것을, 점수 산식이 생명수를 쓰지 않는다는 사실과 확인 제안으로 교정. 합 1행.
// 이 칸은 0468(11-3f)이 한 번 고친 칸이라 0468 장부와 키가 겹친다(overlaps 에 적는다). 0468 의 after 가 이 층의 before 이다.
// 회차 하나 = fixture 하나(0474-copy113k.json) + 이 모듈. 앞 회차의 장부(0468 의 38칸·0469 의 121칸·0470 의 136칸·0471 의 218칸·0472 의 148칸·0473 의 111칸 포함)는 한 바이트도 고치지 않는다.
// 되돌리기 사슬: 11-3k(이 층 · 팩 버전 1칸 report 16→15) → 11-3j(0473 · report 15→14) → 11-3i(0472 · report 14→13) → 11-3h(0471 · report 13→12) → 11-3g(0470 · report 12→11) → 11-3f 나머지(0469 · report 11→10) → 11-3f 첫 조각(0468 · report 10→9) → 11-3d/e(0467) → 11-3c(0466) → 11-3b(0464) → 11-2(0463) → 11-1(0462) → 21번 → RC41 → W14.
// beforeCopy21 첫 줄이 이 층을 가장 먼저 부른다(W14 → W8 까지 한 줄로 닿는다).
// 엄격: 등록된 칸의 값은 before 아니면 after 여야 한다. 그 밖이면 터진다. 등록 밖은 그대로 통과한다.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const fx=JSON.parse(readFileSync(new URL('./fixtures/0474-copy113k.json',import.meta.url),'utf8'));
export const copy113kRows=fx.rows;
export const copy113kVersions=fx.versions;
export const copy113kPreserve=fx.preserve;
export const copy113kOverlaps=fx.overlaps;

export const parts113k=key=>key.replace(/\[(\d+)\]/g,'.$1').split('.').filter(Boolean);
export function getAt113k(obj,key){return parts113k(key).reduce((a,x)=>a?.[x],obj);}

// 대상 밖 값의 보존 지문: 잎(경로,값)을 문서 차례대로 모은 뒤 대상 경로만 빼고 JSON 으로 직렬화해 SHA-256.
export function leaves113k(x,p='',out=[]){
 if(x&&typeof x==='object')for(const [k,v] of Object.entries(x))leaves113k(v,p+'/'+k,out);
 else out.push([p,x]);
 return out;
}
export function preservedLeaves113k(file,value){
 const mine=new Set(copy113kRows.filter(r=>r.file===file).map(r=>'/'+parts113k(r.key).join('/')));
 return leaves113k(value).filter(([p])=>!mine.has(p));
}

export function afterCopy113k(file,key,text){
 const r=copy113kRows.find(r=>r.file===file&&r.key===key);
 if(!r)return text;
 assert.ok(text===r.before||text===r.after,'11-3k 앞으로 가기 — 등록된 칸의 값이 before 도 after 도 아니다: '+key);
 return r.after;
}

export function beforeCopy113k(file,value){
 const copy=structuredClone(value);
 for(const r of copy113kRows.filter(r=>r.file===file)){
  const p=parts113k(r.key),k=p.pop(),parent=p.reduce((a,x)=>a?.[x],copy);
  const cur=parent?.[k];
  assert.ok(cur===r.after||cur===r.before,'11-3k 현재 문구: '+r.key);
  parent[k]=r.before;
 }
 for(const v of copy113kVersions.filter(v=>v.file===file)){
  const cur=copy[v.key];
  assert.ok(cur===v.after||cur===v.before,'11-3k 현재 버전: '+v.key+' '+cur);
  copy[v.key]=v.before;
 }
 return copy;
}
