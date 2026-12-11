// 11-3g(0470 — 리포트 팩 content/ko/report.json 의 reasons 62칸 + hourHabit 74칸 = 136칸) 층.
// 구성: reasons.zodiac 17 · reasons.element 15 · reasons.saju 12 · reasons.star 12 · reasons.tarot 6(= reasons 62) + hourHabit 74(wood 14 · fire 15 · earth 15 · metal 15 · water 15) = 136행. 삼합·육합·충·형·해·오행 상생상극·사주 보완·별자리 원소·타로 방향 문구 34칸은 점수·등급 계산에 쓰이지 않는다는 사실대로 교정.
// 회차 하나 = fixture 하나(0470-copy113g.json) + 이 모듈. 앞 회차의 장부(0468 의 38칸·0469 의 121칸 포함)는 한 바이트도 고치지 않는다.
// 되돌리기 사슬: 11-3g(이 층 · 팩 버전 1칸 report 12→11) → 11-3f 나머지(0469 · report 11→10) → 11-3f 첫 조각(0468 · report 10→9) → 11-3d/e(0467) → 11-3c(0466) → 11-3b(0464) → 11-2(0463) → 11-1(0462) → 21번 → RC41 → W14.
// beforeCopy21 첫 줄이 이 층을 가장 먼저 부른다(W14 → W8 까지 한 줄로 닿는다).
// 제외(판정서 11-3g): lens.work 전부 · reasons.element.neutral[0..2](폴백) · dialogWhen[].when 과 판정서에 없는 칸은 건드리지 않았다.
// 엄격: 등록된 칸의 값은 before 아니면 after 여야 한다. 그 밖이면 터진다. 등록 밖은 그대로 통과한다.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const fx=JSON.parse(readFileSync(new URL('./fixtures/0470-copy113g.json',import.meta.url),'utf8'));
export const copy113gRows=fx.rows;
export const copy113gVersions=fx.versions;
export const copy113gPreserve=fx.preserve;
export const copy113gOverlaps=fx.overlaps;

export const parts113g=key=>key.replace(/\[(\d+)\]/g,'.$1').split('.').filter(Boolean);
export function getAt113g(obj,key){return parts113g(key).reduce((a,x)=>a?.[x],obj);}

// 대상 밖 값의 보존 지문: 잎(경로,값)을 문서 차례대로 모은 뒤 대상 경로만 빼고 JSON 으로 직렬화해 SHA-256.
export function leaves113g(x,p='',out=[]){
 if(x&&typeof x==='object')for(const [k,v] of Object.entries(x))leaves113g(v,p+'/'+k,out);
 else out.push([p,x]);
 return out;
}
export function preservedLeaves113g(file,value){
 const mine=new Set(copy113gRows.filter(r=>r.file===file).map(r=>'/'+parts113g(r.key).join('/')));
 return leaves113g(value).filter(([p])=>!mine.has(p));
}

export function afterCopy113g(file,key,text){
 const r=copy113gRows.find(r=>r.file===file&&r.key===key);
 if(!r)return text;
 assert.ok(text===r.before||text===r.after,'11-3g 앞으로 가기 — 등록된 칸의 값이 before 도 after 도 아니다: '+key);
 return r.after;
}

export function beforeCopy113g(file,value){
 const copy=structuredClone(value);
 for(const r of copy113gRows.filter(r=>r.file===file)){
  const p=parts113g(r.key),k=p.pop(),parent=p.reduce((a,x)=>a?.[x],copy);
  const cur=parent?.[k];
  assert.ok(cur===r.after||cur===r.before,'11-3g 현재 문구: '+r.key);
  parent[k]=r.before;
 }
 for(const v of copy113gVersions.filter(v=>v.file===file)){
  const cur=copy[v.key];
  assert.ok(cur===v.after||cur===v.before,'11-3g 현재 버전: '+v.key+' '+cur);
  copy[v.key]=v.before;
 }
 return copy;
}
