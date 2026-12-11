// 11-3d/e(0467 — 사주·숫자·궁합 축·케미 문구 35칸 + 공유 직접 진입 안내 1칸) 층.
// 구성: saju 13 + numerology 2 + relation-axes 8 + chemistry 12(궁합 3 + 보드 전용 9) + i18n share.placeholder 1 = 36행.
// 회차 하나 = fixture 하나(0467-copy113de.json) + 이 모듈. 앞 회차의 장부는 한 바이트도 고치지 않는다.
// 되돌리기 사슬: 11-3d/e(이 층 · 팩 버전 4칸 saju 5→4 · numerology 7→6 · relation-axes 6→5 · chemistry 6→5) → 11-3c(0466) → 11-3b(0464) → 11-2(0463) → 11-1(0462) → 21번 → RC41 → W14.
// beforeCopy21 첫 줄이 이 층을 가장 먼저 부른다(W14 → W8 까지 한 줄로 닿는다).
// 제외(판정서 C·D): fortune 47칸·numerology.suri 5칸·relation-axes 죽은 문구 52칸·폴백 11칸은 건드리지 않았다(fortune 팩 버전도 그대로).
// 엄격: 등록된 칸의 값은 before 아니면 after 여야 한다. 그 밖이면 터진다. 등록 밖은 그대로 통과한다.
// 키 표기: 루트가 배열인 chemistry.json 은 「[4].template」꼴이라 빈 조각을 버린다.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const fx=JSON.parse(readFileSync(new URL('./fixtures/0467-copy113de.json',import.meta.url),'utf8'));
export const copy113deRows=fx.rows;
export const copy113deVersions=fx.versions;
export const copy113dePreserve=fx.preserve;
export const copy113deOverlaps=fx.overlaps;

export const parts113de=key=>key.replace(/\[(\d+)\]/g,'.$1').split('.').filter(Boolean);
export function getAt113de(obj,key){return parts113de(key).reduce((a,x)=>a?.[x],obj);}

// 대상 밖 값의 보존 지문: 잎(경로,값)을 문서 차례대로 모은 뒤 대상 경로만 빼고 JSON 으로 직렬화해 SHA-256.
export function leaves113de(x,p='',out=[]){
 if(x&&typeof x==='object')for(const [k,v] of Object.entries(x))leaves113de(v,p+'/'+k,out);
 else out.push([p,x]);
 return out;
}
export function preservedLeaves113de(file,value){
 const mine=new Set(copy113deRows.filter(r=>r.file===file).map(r=>'/'+parts113de(r.key).join('/')));
 return leaves113de(value).filter(([p])=>!mine.has(p));
}

export function afterCopy113de(file,key,text){
 const r=copy113deRows.find(r=>r.file===file&&r.key===key);
 if(!r)return text;
 assert.ok(text===r.before||text===r.after,'11-3d/e 앞으로 가기 — 등록된 칸의 값이 before 도 after 도 아니다: '+key);
 return r.after;
}

export function beforeCopy113de(file,value){
 const copy=structuredClone(value);
 for(const r of copy113deRows.filter(r=>r.file===file)){
  const p=parts113de(r.key),k=p.pop(),parent=p.reduce((a,x)=>a?.[x],copy);
  const cur=parent?.[k];
  assert.ok(cur===r.after||cur===r.before,'11-3d/e 현재 문구: '+r.key);
  parent[k]=r.before;
 }
 for(const v of copy113deVersions.filter(v=>v.file===file)){
  const cur=copy[v.key];
  assert.ok(cur===v.after||cur===v.before,'11-3d/e 현재 버전: '+v.key+' '+cur);
  copy[v.key]=v.before;
 }
 return copy;
}
