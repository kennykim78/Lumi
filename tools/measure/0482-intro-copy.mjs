// 0482 — 첫 소개 3장(시안 design_1213b (a))이 더한 i18n 묶음 `intro` 13칸(ko · vi)의 층.
// 새 묶음이라 되돌리기 = 묶음을 지운다. 되돌리기 사슬: 0482(이 층) → 0481 → 11-3o(0480) → …
// 엄격: 묶음이 있으면 등록한 글자와 똑같아야 한다. 아니면 터진다. 없으면 그대로 통과한다.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
export const introRows=JSON.parse(readFileSync(new URL('./fixtures/0482-intro.json',import.meta.url),'utf8')).rows;

export function beforeIntroCards(file,value){
 if(!introRows[file]||value?.intro===undefined)return value;
 assert.deepEqual(value.intro,introRows[file],'0482 현재 문구: '+file);
 const copy=structuredClone(value);
 delete copy.intro;
 return copy;
}
