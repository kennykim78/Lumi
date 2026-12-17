// RC41 continuation: DOM/state/timing only. Browser layout, touch and speech remain unverified.
import test from 'node:test';
import assert from 'node:assert/strict';
import { installEnv, SAMPLES } from '../tools/measure/0278-walk.mjs';
import { initI18n, t } from './i18nClient.js';
import { _resetV2Cache } from './v2Pack.js';
import * as actions from './actionStore.js';
import { stampOf } from './selfStamp.js';
import { selectionView, readingView } from './rc41Cards.js';
import { renderV2TodaySteps } from './screens/v2-today-steps.js';
import { judgeToday } from '../engine/judge.js';
import { readFileSync } from 'node:fs';

const has = (n, cls) => n.className?.split(' ').includes(cls);
const one = (root, cls) => root.find(n => has(n, cls));
const all = (root, cls) => root.all(n => has(n, cls));
const flush = () => new Promise(resolve => setTimeout(resolve, 0));
async function env(reduced = false) {
  installEnv(); actions._resetMemory(); _resetV2Cache();
  globalThis.matchMedia = () => ({matches: reduced});
  await initI18n('ko');
}
async function mount(sample = SAMPLES[0]) {
  const root = renderV2TodaySteps({birth:sample.birth,hour:sample.hour},sample.when);
  await flush(); return root;
}

test('A: seven physical seats stay fixed after each pick and restoration', async () => {
  await env();
  let state = {selection:{slots:[],cards:[]}};
  const root = selectionView(null, slot => {
    state.selection.slots.push(slot); state.selection.cards.push(`card-${slot}`); return state;
  });
  assert.equal(root.getAttribute('data-selected'),'0','only the untouched deck gets the opening spread');
  all(root,'rc41-pick')[1].click();
  assert.equal(root.getAttribute('data-selected'),'1','choosing must not replay the opening spread');
  const grid = one(root,'rc41-seven');
  assert.equal(grid.children.length,7,'selected cells must retain their grid space');
  assert.equal(grid.children[1].getAttribute('aria-hidden'),'true');
  assert.equal(document.activeElement.getAttribute('data-slot'),'2');
  const restored = selectionView(state.selection,()=>assert.fail('restoration cannot choose'));
  assert.equal(one(restored,'rc41-seven').children.length,7);
  assert.deepEqual(all(restored,'rc41-pick').map(n=>n.getAttribute('data-slot')),['0','2','3','4','5','6']);
});

test('A: selected-card geometry is measured only after insertion, with finite transforms', async () => {
  await env();
  const create = document.createElement;
  const animations=[];
  document.createElement = tag => {
    const node = create(tag);
    node.getBoundingClientRect = () => {
      if(has(node,'rc41-chosen-back')) assert.ok(node.parentNode?.parentNode?.parentNode,'destination must be in its mounted slot');
      return {x:10,y:20,width:90,height:151};
    };
    node.animate = (frames,options) => { animations.push({frames,options}); };
    return node;
  };
  const root=selectionView(null,slot=>({selection:{slots:[slot],cards:['star']}}));
  one(root,'rc41-pick').click();
  assert.equal(animations.length,1);
  assert.equal(animations[0].options.duration,400);
  assert.ok(!JSON.stringify(animations).includes('Infinity'));
});

test('A: third pick clears remaining backs before reading, locks input, then focuses first title', async ctx => {
  await env(); const root=await mount();
  ctx.mock.timers.enable({apis:['setTimeout']});
  one(root,'v2-step__next').click(); one(root,'v2-step__act').click();
  ctx.mock.timers.tick(1000); ctx.mock.timers.tick(900); one(root,'v2-step__to3').click();
  for(const slot of ['4','1','6']) all(root,'rc41-pick').find(n=>n.getAttribute('data-slot')===slot).click();
  assert.equal(all(root,'rc41-chosen-back').length,3);
  assert.equal(all(root,'rc41-reader').length,0);
  assert.ok(all(root,'rc41-pick').every(n=>n.disabled));
  ctx.mock.timers.tick(499); assert.equal(all(root,'rc41-reader').length,0);
  ctx.mock.timers.tick(1); assert.equal(all(root,'rc41-reader').length,1);
  assert.equal(document.activeElement,one(root,'rc41-read-title'));
  assert.equal(document.activeElement.getAttribute('tabindex'),'-1');
  ctx.mock.timers.tick(2900);
});

test('A: reduced motion crossfades front and back at settling, not mid-turn', async ctx => {
  await env(true); ctx.mock.timers.enable({apis:['setTimeout']});
  const cards=[{cardId:'star',reversed:false,meaning:'meaning'}];
  const root=readingView(cards,0,{onNext(){},onReady(){}});
  ctx.mock.timers.tick(800);
  assert.equal(one(root,'rc41-card-image').hidden,true);
  assert.equal(one(root,'rc41-large-back').hidden,false);
  ctx.mock.timers.tick(200);
  assert.equal(one(root,'rc41-card-image').hidden,false);
  assert.equal(one(root,'rc41-large-back').hidden,false,'both faces participate in the 180ms crossfade');
  ctx.mock.timers.tick(180);
  assert.equal(one(root,'rc41-large-back').hidden,true);
  ctx.mock.timers.tick(1720);
});

test('B/D: all four tool surfaces execute long release once and preserve native button path', async ctx => {
  for(const sample of SAMPLES){
    await env(); const root=await mount(sample);
    ctx.mock.timers.enable({apis:['setTimeout']});
    one(root,'v2-step__next').click();
    assert.equal(document.activeElement,one(one(root,'v2-step--2'),'v2-step__q'));
    const surface=one(root,'rc41-tool-surface');
    const fire=(type,patch={})=>{for(const fn of surface._listeners[type]||[])fn({pointerId:1,isPrimary:true,button:0,clientX:0,clientY:0,timeStamp:0,...patch});};
    fire('pointerdown'); fire('pointerup',{timeStamp:600}); fire('click',{detail:1});
    if(sample.instrument==='dice'){
      ctx.mock.timers.tick(1000); ctx.mock.timers.tick(900);
      const branch=judgeToday({birth:sample.birth,hour:sample.hour,when:sample.when}).flow.day.pillar.branch;
      const copy=JSON.parse(readFileSync(new URL('../tests/fixtures/design/rc41-copy.json',import.meta.url),'utf8'));
      assert.equal(one(root,'rc41-die-face').textContent,copy.ko.animal[branch]);
    }
    assert.equal(one(root,'v2-step__to3').hidden,false);
    assert.equal(one(root,'v2-step__act').hidden,true);
    const before=one(root,'v2-step__reaction').textContent;
    one(root,'v2-step__act').click();
    assert.equal(one(root,'v2-step__reaction').textContent,before);
    ctx.mock.timers.reset();
  }
});

test('C: final content follows design_1215 and restored third-card progress is retained', async () => {
  await env();
  const sample=SAMPLES[0],person={birth:sample.birth,hour:sample.hour},self=stampOf(person);
  actions.setPicksOnce('today',sample.when,{spread:'today-3',cards:['star','strength','world']},null,self);
  actions.setScene('today',sample.when,{progress:{step:3,card:2}},null,self);
  let root=await mount();
  assert.equal(one(root,'rc41-reader').getAttribute('data-index'),'2');
  assert.equal(document.activeElement,undefined,'restoration never steals focus');
  one(root,'v2-step__to4').click();
  const final=one(root,'v2-step--4');
  for(const mini of all(final,'v2-step__mini')){
    assert.equal(mini.children[0].tag,'img','pictures precede captions without the legacy 72px text box');
    assert.equal(all(mini,'rc41-orientation').length,1);
  }
  const index=cls=>final.children.findIndex(n=>has(n,cls));
  assert.deepEqual(all(one(final,'v2-step__mini-deck'),'v2-step__position').map(n=>n.textContent),
    [t('v2steps.rc41.position.now'),t('v2steps.rc41.position.move'),t('v2steps.rc41.position.next'),
      t('v2steps.rc41.position.now'),t('v2steps.rc41.position.move'),t('v2steps.rc41.position.next')]);
  const order = ['v2-step__final-card', 'v2-today-result__domains', 'v2-today-result__cards-heading',
    'v2-step__mini-deck', 'v2-today-result__timeline', 'v2-today-result__lucky',
    'v2-today-result__do', 'rc41-why', 'rc41-together'];
  assert.ok(order.every(cls => index(cls) >= 0));
  assert.ok(order.every((cls, i) => !i || index(order[i - 1]) < index(cls)));
  assert.equal(one(final,'v2-today-result__do').children[1],one(final,'rc41-do-today'));
  assert.equal(one(final,'rc41-why').getAttribute('open'),null);
  root=await mount();
  const restored = one(root,'v2-step--4');
  assert.equal(restored.children[1],one(restored,'v2-step__final-card'));
  assert.ok(restored.children.indexOf(one(restored,'rc41-revisit')) > restored.children.indexOf(one(restored,'rc41-together')));
});
