// Pointer state machine only; physical touch, CSS and pointer capture in a browser remain unobserved.
import test from 'node:test';
import assert from 'node:assert/strict';
import { installEnv } from '../tools/measure/0278-walk.mjs';

test('B/D: tap, long release, drag and keyboard each activate once; cancel/Escape never activate', async () => {
  const { bindToolGesture } = await import('./rc41Tool.js');
  for(const allowDrag of [true,false]){
    installEnv();
    const surface=document.createElement('button'); let actions=0;
    bindToolGesture(surface,{allowDrag,onAction:()=>actions++,onState:()=>{}});
    const fire=(type,patch={})=>{for(const fn of surface._listeners[type] || [])fn({pointerId:1,button:0,isPrimary:true,timeStamp:0,clientX:0,clientY:0,preventDefault(){},...patch});};
    fire('pointerdown');fire('pointerup',{timeStamp:50});assert.equal(actions,1,'a short tap activates (Kenny 12/13)');
    fire('click',{detail:1});assert.equal(actions,1,'synthetic click must not double-activate');
    fire('pointerdown');fire('pointerup',{timeStamp:600});assert.equal(actions,2);
    fire('pointerdown');fire('pointermove',{clientX:40});fire('pointerup',{timeStamp:50,clientX:40});assert.equal(actions,3);
    const previous=actions;
    fire('pointerdown');fire('pointercancel',{timeStamp:900});fire('pointerup',{timeStamp:950});assert.equal(actions,previous);
    fire('pointerdown');fire('keydown',{key:'Escape'});fire('pointerup',{timeStamp:950});assert.equal(actions,previous);
    fire('click',{detail:0});assert.equal(actions,previous+1,'native keyboard click is immediate');
    fire('pointerdown',{isPrimary:false});fire('pointerup',{timeStamp:950});assert.equal(actions,previous+1);
  }
});

test('B: the twelve displayed faces end on exactly branch 0..11; no random source', async () => {
  const { diceFaceSequence }=await import('./rc41Tool.js');
  const previous=Math.random; Math.random=()=>{throw Error('random forbidden');};
  try{for(let branch=0;branch<12;branch++){
    const first=diceFaceSequence(branch);assert.deepEqual(first,diceFaceSequence(branch));
    assert.equal(first.at(-1),branch);assert.ok(first.every(n=>Number.isInteger(n)&&n>=0&&n<12));
  }}finally{Math.random=previous;}
});

// 소스 모양만 본다. 화면의 색·낭독 동작은 캡처(_workspace/0485)가 본 것이다.
test('주사위 결과 문장은 카드에만 보이고, 「다음 카드」는 v2 주 버튼 색을 쓴다', async () => {
  const { readFileSync } = await import('node:fs');
  const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
  assert.match(read('./screens/v2-today-steps.js'), /toolLive\.className \+= ' sr-only';\s*toolLive\.textContent = restoring/);
  const rule = read('../public/assets/v2-today.css').match(/\.v2-steps--today \.rc41-next-card \{[^}]*\}/)[0];
  assert.ok(rule.includes('background: var(--v2-cta-bg);'));
});
