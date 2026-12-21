// Real handlers and storage with a mini DOM. Layout is tested separately in Chromium when available.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { initI18n, t } from './i18nClient.js';
import { _resetV2Cache } from './v2Pack.js';
import { _resetFlags, _setFlagsForTest, flag } from './flags.js';
import { renderV2TodaySteps } from './screens/v2-today-steps.js';
import { appendTodayPick, readAction, setScene, clearActions, _resetMemory } from './actionStore.js';
import { stampOf } from './selfStamp.js';
import { readTalkTodo, readTalkTone, saveTalkTone, clearSettings } from './settingsStore.js';
import { deckOrder } from '../engine/tarot2/spread.js';
import { judgeToday } from '../engine/judge.js';
import { generateDaily } from '../engine/fortune.js';
import { loadFortunePack } from './contentClient.js';

const person = {birth:'1990-05-17',hour:10}, when = '2026-01-02', self = stampOf(person,person.cal);
const has = (node,cls) => node.className?.split(' ').includes(cls);
const one = (root,cls) => root.find(node=>has(node,cls));
const attr = (root,key,value) => root.find(node=>node.getAttribute(key)===value);
const flush = () => new Promise(resolve=>setTimeout(resolve,0));
const scene = () => readAction('today',when,null,self);
const talk = root => one(root,'v2-talk');
const step = root => talk(root).getAttribute('data-talk-step');
function storage() {
  const map = new Map();
  return {get length(){return map.size;}, key:i=>[...map.keys()][i]??null,getItem:key=>map.get(key)??null,setItem:(key,v)=>map.set(key,String(v)),removeItem:key=>map.delete(key)};
}
async function env({enabled=true,blocked=false,locale='ko'}={}) {
  installEnv(); globalThis.localStorage=blocked ? {setItem(){throw Error('blocked');},getItem(){throw Error('blocked');}} : storage();
  _resetMemory(); _resetV2Cache(); _resetFlags();
  if(enabled) _setFlagsForTest({v2TodayTalk:true});
  await initI18n(locale);
}
async function mount(date=when) {
  const root=renderV2TodaySteps(person,date); await flush(); await flush(); return root;
}
function questions(root,{size=false}={}) {
  attr(talk(root),'data-tone','gentle').click();
  attr(talk(root),'data-topic','work').click();
  attr(one(talk(root),'v2-talk__strip'),'data-slot','evening').click();
  if(size) one(talk(root),'btn--primary').click(); else one(talk(root),'v2-talk__skip-size').click();
  one(talk(root),'v2-talk__shuffle').click();
}
function finish(root,ctx,onRead=()=>{}) {
  one(talk(root),'v2-talk__auto').click();
  for(let i=0;i<2;i++){ ctx.mock.timers.tick(3000); onRead(); one(talk(root),'rc41-next-card').click(); }
  ctx.mock.timers.tick(3000); onRead(); one(talk(root),'v2-talk__done').click();
}

test('flag defaults off: no talk DOM, talk fetch or talk storage; original entry still mounts', async()=>{
  await env({enabled:false}); assert.equal(flag('v2TodayTalk'),false);
  const original=fetch, urls=[]; globalThis.fetch=async(...args)=>{urls.push(String(args[0]));return original(...args);};
  const root=await mount(); assert.equal(talk(root),null); assert.equal(scene().talk,undefined);
  assert.equal(urls.some(url=>url.includes('/talk.json')),false);
  _setFlagsForTest({v2Category4:true,v2EntryScreens:true});
  assert.ok(one(await mount(),'entry-today'));
});

test('real talk completes, retains reversed meanings and exposes all result blocks',async ctx=>{
  await env(); const root=await mount(); assert.equal(step(root),'tone');
  const meanings=[];
  ctx.mock.timers.enable({apis:['setTimeout']}); questions(root,{size:true});
  finish(root,ctx,()=>meanings.push(one(talk(root),'v2-step__mean').textContent));
  assert.equal(step(root),'result'); assert.equal(scene().talk.step,'result');
  assert.deepEqual(scene().picks.cards,deckOrder('p:1990-05-17',when).slice(0,3));
  const trace=judgeToday({...person,when},{tarot:{spread:'today-3',picks:scene().picks.cards}});
  const tarot=JSON.parse(readFileSync(new URL('../content/ko/_v2/tarot.json',import.meta.url),'utf8'));
  assert.deepEqual(meanings,trace.tarot.positions.map(card=>tarot[card.meaningKey]));
  assert.ok(trace.tarot.positions.some(card=>card.reversed),'fixture must exercise a reversed card');
  assert.notEqual(attr(talk(root),'data-block','obstacle').children[1].textContent,tarot[trace.tarot.positions[1].meaningKey],'motion advice must not be relabeled as an obstacle');
  assert.deepEqual(one(talk(root),'v2-talk__cards').all(n=>has(n,'rc41-card-image')).map(n=>n.getAttribute('data-reversed')),trace.tarot.positions.map(c=>String(c.reversed)));
  assert.equal(attr(talk(root),'data-chosen','true').getAttribute('data-slot'),'evening');
  assert.equal(one(talk(root),'v2-talk__result').children.length,10);
  assert.equal(readTalkTone(),'gentle');
});

test('Vietnamese talk runs to the result with no Korean sentence left',async ctx=>{
  await env({locale:'vi'}); const root=await mount(); assert.equal(step(root),'tone');
  ctx.mock.timers.enable({apis:['setTimeout']}); questions(root,{size:true}); finish(root,ctx);
  assert.equal(step(root),'result');
  const text=talk(root).all(n=>!n.children.length).map(n=>n.textContent).join(' ');
  assert.doesNotMatch(text,/[가-힣]|\{[a-zA-Z]+\}/);
  const pack=JSON.parse(readFileSync(new URL('../content/vi/_talk/today-talk.json',import.meta.url),'utf8'));
  assert.ok(text.includes(pack['answer.work.good'])||text.includes(pack['answer.work.mid'])||text.includes(pack['answer.work.caution']));
});

test('every question, slider value and read index resumes; complete revisit shows result first',async ctx=>{
  await env(); let root=await mount(); attr(talk(root),'data-tone','honest').click();
  root=await mount(); assert.equal(step(root),'topic');
  attr(talk(root),'data-topic','people').click(); root=await mount(); assert.equal(step(root),'when');
  attr(one(talk(root),'v2-talk__strip'),'data-slot','morning').click();
  const input=one(talk(root),'v2-talk__size'); input.value='5'; input._listeners.input[0]();
  root=await mount(); assert.equal(step(root),'size'); assert.equal(one(talk(root),'v2-talk__size').value,'5');
  one(talk(root),'btn--primary').click(); root=await mount(); assert.equal(step(root),'shuffle');
  one(talk(root),'v2-talk__shuffle').click(); root=await mount(); assert.equal(step(root),'pick');
  ctx.mock.timers.enable({apis:['setTimeout']});
  one(talk(root),'v2-talk__auto').click(); ctx.mock.timers.tick(3000); one(talk(root),'rc41-next-card').click();
  ctx.mock.timers.reset(); root=await mount(); assert.equal(step(root),'read'); assert.equal(scene().talk.card,1);
  ctx.mock.timers.enable({apis:['setTimeout']}); one(talk(root),'rc41-next-card').click(); ctx.mock.timers.tick(3000); one(talk(root),'v2-talk__done').click();
  ctx.mock.timers.reset(); root=await mount(); assert.equal(step(root),'result'); assert.equal(one(talk(root),'v2-talk__history').children.length,0);
  assert.equal(step(await mount('2026-01-03')),'topic');
});

test('partial manual picks survive reload; auto fills remaining seats in fan order',async ctx=>{
  await env(); let root=await mount(); questions(root);
  attr(talk(root),'data-slot','4').click(); root=await mount();
  assert.equal(step(root),'pick'); assert.deepEqual(scene().selection.slots,[4]);
  attr(talk(root),'data-slot','1').click(); root=await mount();
  ctx.mock.timers.enable({apis:['setTimeout']}); one(talk(root),'v2-talk__auto').click();
  assert.deepEqual(scene().selection.slots,[4,1,0]); assert.equal(scene().talk.topic,'work');
  assert.equal(scene().talk.size,null); assert.equal(step(root),'read');
});

test('third manual pick persists read before animation; stale completion cannot reopen skipped talk',async ctx=>{
  await env(); const root=await mount(); questions(root);
  ctx.mock.timers.enable({apis:['setTimeout']});
  for(const slot of ['4','1','6']) attr(talk(root),'data-slot',slot).click();
  assert.equal(scene().talk.step,'read');
  one(talk(root),'v2-talk__skip').click(); ctx.mock.timers.tick(5000);
  assert.equal(talk(root).hidden,false); assert.equal(step(root),'result');
  assert.equal(scene().talk.step,'result'); assert.deepEqual(scene().selection.slots,[4,1,6]);
});

test('see now stays in the talk, goes to the card step without picking, and survives a reload',async()=>{
  await env(); let root=await mount(); one(talk(root),'v2-talk__skip').click();
  assert.equal(talk(root).hidden,false); assert.equal(step(root),'pick'); assert.equal(one(talk(root),'v2-talk__skip').hidden,true);
  assert.equal(scene()?.picks ?? null,null); assert.equal(scene()?.selection ?? null,null);
  root=await mount(); assert.equal(step(root),'pick');
});

test('result tone controls change only order and last line, never cards or answer content',async ctx=>{
  await env(); const root=await mount(); ctx.mock.timers.enable({apis:['setTimeout']}); questions(root); finish(root,ctx);
  const values=()=>Object.fromEntries(one(talk(root),'v2-talk__result').children.map(n=>[n.getAttribute('data-block'),n.textContent]));
  const before=values(), picks=scene().picks;
  for(const tone of ['honest','short','gentle']) {
    attr(talk(root),'data-tone',tone).click();
    const after=values(); delete after.last; const expected={...before}; delete expected.last;
    assert.deepEqual(after,expected); assert.deepEqual(scene().picks,picks); assert.equal(readTalkTone(),tone);
  }
});

test('answers never reach analytics or any network payload during full flow and tone changes',async ctx=>{
  await env(); const calls=[], requests=[], original=fetch;
  globalThis.window={gtag:(...args)=>calls.push(args)};
  globalThis.fetch=async(url,options)=>{requests.push({url:String(url),options});return original(url,options);};
  try {
    const root=await mount(); ctx.mock.timers.enable({apis:['setTimeout']}); questions(root); finish(root,ctx);
    for(const tone of ['honest','short']) attr(talk(root),'data-tone',tone).click();
    assert.deepEqual(calls,[]); assert.ok(requests.length>0);
    assert.ok(requests.every(r=>new URL(r.url).protocol==='file:' && !r.options?.body && !new URL(r.url).search));
    assert.ok(requests.every(r=>!r.url.includes('/api/')));
  } finally { delete globalThis.window; }
});

test('settings deletion clears tone; action deletion clears answers including storage fallback',async()=>{
  await env(); saveTalkTone('short'); setScene('today',when,{talk:{step:'when',topic:'rest'}},null,self);
  appendTodayPick(person,when,2); assert.equal(scene().talk.topic,'rest');
  clearSettings(); clearActions(); assert.equal(readTalkTone(),null); assert.equal(scene().talk,undefined);
  assert.equal(localStorage.getItem('lumi:talk:tone'),null);
  await env({blocked:true}); const root=await mount(); questions(root); assert.equal(scene().talk.step,'pick');
  clearSettings(); clearActions(); assert.equal(scene().talk,undefined);
});

test('pack failure has retry and working see-now escape',async()=>{
  await env(); const original=fetch;
  globalThis.fetch=async(url,...args)=>String(url).endsWith('/today-talk.json') ? {ok:false} : original(url,...args);
  const root=await mount(); assert.ok(talk(root).textContent.includes(t('v2talk.unavailable')));
  assert.ok(talk(root).textContent.includes(t('common.retry')));
  one(talk(root),'v2-talk__skip').click(); assert.equal(one(root,'v2-step--1').hidden,false);
  assert.doesNotMatch(talk(root).textContent,/v2talk\./);
});

test('opening and day strip use actual daily numbers; no fabricated timeline',async()=>{
  await env(); const root=await mount();
  const fortune=await loadFortunePack('ko');
  const daily=generateDaily({...person,mode:'general'},when,fortune);
  const best=daily.timeline.reduce((a,b)=>b.score>a.score?b:a);
  assert.ok(one(talk(root),'v2-talk__history').textContent.includes(t(`today.slot.${best.slot}`)));
  attr(talk(root),'data-tone','short').click(); attr(talk(root),'data-topic','body').click();
  assert.deepEqual(one(talk(root),'v2-talk__strip').children.map(n=>n.getAttribute('data-slot')),daily.timeline.map(n=>n.slot));
});

test('the talk result shows share, tomorrow and calendar parts behind their flags',async ctx=>{
  await env(); let root=await mount(); ctx.mock.timers.enable({apis:['setTimeout']}); questions(root); finish(root,ctx); ctx.mock.timers.reset();
  assert.equal(one(talk(root),'v2-share-btn') ?? null,null); assert.ok(attr(talk(root),'data-role','tomorrow'));
  _setFlagsForTest({v2TodayTalk:true,v2Share:true,v2Calendar:true}); root=await mount(); assert.equal(step(root),'result');
  assert.ok(one(talk(root),'v2-share-btn')); assert.ok(one(talk(root),'v2-cal-btn'));
});

test('a reopened talk result asks whether it was right',async ctx=>{
  await env(); _setFlagsForTest({v2TodayTalk:true,v2Revisit:true});
  let root=await mount(); ctx.mock.timers.enable({apis:['setTimeout']}); questions(root); finish(root,ctx);
  ctx.mock.timers.reset();
  assert.equal(one(talk(root),'v2-revisit') ?? null,null);
  root=await mount(); assert.equal(step(root),'result'); assert.ok(talk(root).textContent.includes(t('v2revisit.askQuestion')));
});

test('one thing to try is kept, asked about once on a later day, and deleted with settings',async ctx=>{
  await env(); let root=await mount(); ctx.mock.timers.enable({apis:['setTimeout']}); questions(root); finish(root,ctx); ctx.mock.timers.reset();
  attr(talk(root),'data-todo','1').click();
  assert.equal(scene().talk.todo,1); assert.deepEqual(readTalkTodo(),{date:when,topic:'work',index:1,self});
  root=await mount(); assert.equal(attr(talk(root),'data-todo','1').getAttribute('aria-pressed'),'true');
  assert.equal(attr(talk(root),'data-reply','done')??null,null);
  root=await mount('2026-01-03'); attr(talk(root),'data-reply','done').click();
  assert.equal(readTalkTodo(),null); assert.equal(attr(talk(root),'data-reply','notYet')??null,null);
  root=await mount('2026-01-03'); assert.equal(attr(talk(root),'data-reply','done')??null,null);
  localStorage.setItem('lumi:talk:todo',JSON.stringify({date:when,topic:'work',index:0,self}));
  clearSettings(); assert.equal(readTalkTodo(),null);
});

test('reading again for another worry keeps the three cards and survives a reload',async ctx=>{
  await env(); let root=await mount(); ctx.mock.timers.enable({apis:['setTimeout']}); questions(root); finish(root,ctx); ctx.mock.timers.reset();
  const picks=scene().picks;
  one(talk(root),'v2-talk__again').click(); assert.equal(step(root),'topic');
  root=await mount(); assert.equal(step(root),'topic');
  attr(talk(root),'data-topic','money').click(); root=await mount(); assert.equal(step(root),'when');
  attr(one(talk(root),'v2-talk__strip'),'data-slot','night').click(); one(talk(root),'v2-talk__skip-size').click();
  assert.equal(step(root),'result'); assert.deepEqual(scene().picks,picks); assert.equal(scene().talk.topic,'money');
});
