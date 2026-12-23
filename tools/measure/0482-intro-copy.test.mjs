import {beforeKennyCopy} from './0548-kenny-copy.mjs'; // 0548 is reversed first
import {beforeViFill} from './0488-vi-fill-copy.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {introRows,beforeIntroCards} from './0482-intro-copy.mjs';

const json=p=>beforeViFill(p,beforeKennyCopy(p,JSON.parse(readFileSync(new URL('../../'+p,import.meta.url),'utf8'))));

test('0482 N1: 현재 소개 글자 == 등록한 글자 · 되돌리면 묶음만 사라진다 · 낯선 값은 터진다',()=>{
 for(const file of Object.keys(introRows)){
  const now=json(file);
  assert.deepEqual(now.intro,introRows[file],file);
  const back=beforeIntroCards(file,now);
  assert.equal(back.intro,undefined);
  assert.deepEqual(Object.keys(back),Object.keys(now).filter(k=>k!=='intro'));
  assert.deepEqual(beforeIntroCards(file,back),back);
  const bad=json(file);bad.intro.skip+=' 다름';
  assert.throws(()=>beforeIntroCards(file,bad),/0482 현재 문구/);
 }
});
