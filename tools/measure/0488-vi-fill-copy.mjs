// 0488: 베트남어 716칸. 등록된 현재 값 전체를 검사한 뒤 0486 이전 사슬에 넘긴다.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
export const viFillRows=JSON.parse(readFileSync(new URL('./fixtures/0488-vi-fill.json',import.meta.url),'utf8'));
const at=(value,key)=>key.split('.').reduce((o,k)=>o?.[k],value);

import {beforeViNight} from './0504-vi-night.mjs';
export function beforeViFill(file,value){
 if(file!=='i18n/vi.json')return value;
 value=beforeViNight(file,value);
 const copy=structuredClone(value);
 for(const r of viFillRows){
  const parts=r.key.split('.'),last=parts.pop(),parent=parts.reduce((o,k)=>o?.[k],copy);
  assert.ok(parent&&(parent[last]===r.after||parent[last]===r.before),'0488 현재 문구: '+r.key);
  parent[last]=r.before;
 }
 return copy;
}

// 과거 회차가 이미 자기 문구를 되돌린 자료는 건드리지 않는다.
// 번역 층의 값이 하나라도 있으면 위의 716칸 전부를 엄격하게 검사한다.
export function beforeViFillIfCurrent(file,value){
 value=beforeViNight(file,value);
 if(file!=='i18n/vi.json'||!viFillRows.some(r=>at(value,r.key)===r.after))return value;
 return beforeViFill(file,value);
}
