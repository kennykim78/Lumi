// RC41 contracts. Mini DOM observes handlers/state/text; no layout, browser, or screen reader.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as actions from './actionStore.js';
import { stampOf } from './selfStamp.js';
import { deckOrder, isReversed } from '../engine/tarot2/spread.js';
import { MAJOR_IDS } from '../engine/tarot2/ontology.js';
import { installEnv, SAMPLES } from '../tools/measure/0278-walk.mjs';
import { initI18n } from './i18nClient.js';
import { _resetV2Cache } from './v2Pack.js';
import { renderV2TodaySteps } from './screens/v2-today-steps.js';

const person = { birth: '1990-05-17', hour: 10 };
const when = '2026-01-02';
const self = stampOf(person, person.cal);
const has = (n, cls) => n.className?.split(' ').includes(cls);
const one = (root, cls) => root.find(n => has(n, cls));
const all = (root, cls) => root.all(n => has(n, cls));
const disk = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const flush = () => new Promise(resolve => setTimeout(resolve, 0));

function storage() {
  const map = new Map();
  return { get length() { return map.size; }, key: i => [...map.keys()][i] ?? null,
    getItem: k => map.get(k) ?? null, setItem: (k,v) => map.set(k,String(v)), removeItem: k => map.delete(k) };
}
async function env(locale = 'ko', blocked = false) {
  installEnv();
  globalThis.localStorage = blocked ? { setItem() { throw Error('blocked'); } } : storage();
  // These contracts use the die of the sample day; the P1 day tools would bring the coins on that date.
  if (!blocked) localStorage.setItem('lumi:flagOverrides', JSON.stringify({ v2P1Tools: false }));
  actions._resetMemory(); _resetV2Cache();
  await initI18n(locale);
}
async function mount(sample = SAMPLES[0]) {
  const root = renderV2TodaySteps({ birth:sample.birth, hour:sample.hour }, sample.when);
  await flush(); return root;
}
async function toolAndCards(root, sample = SAMPLES[0]) {
  one(root, 'v2-step__next').click();
  one(root, 'v2-step__act').click();
  if (sample.instrument === 'dice') await new Promise(r => setTimeout(r, 1950));
  assert.equal(one(root, 'v2-step__to3').hidden, false);
  one(root, 'v2-step__to3').click();
}

test('A: partial selection only grows; stale/replaced/duplicate slots rejected; third pick uses existing final contract', async () => {
  await env();
  assert.equal(typeof actions.appendTodayPick, 'function');
  const choose = i => actions.appendTodayPick(person, when, i);
  const order = deckOrder('p:1990-05-17', when);
  choose(4);
  assert.deepEqual(actions.readAction('today',when,null,self).selection, { slots:[4], cards:[order[4]] });
  actions.setScene('today',when,{ progress:{step:3} },null,self);
  choose(1); choose(4);
  assert.deepEqual(actions.readAction('today',when,null,self).selection.cards,[order[4],order[1]]);
  assert.equal(actions.readAction('today',when,null,self).picks,null);
  assert.throws(() => actions.setScene('today',when,{selection:{slots:[],cards:[]}},null,self), /selection/);
  choose(6); choose(0);
  assert.deepEqual(actions.readAction('today',when,null,self).picks, {spread:'today-3',cards:[order[4],order[1],order[6]]});
  assert.throws(() => choose(7), /slot/);
  assert.equal(actions.readAction('today','2026-01-03',null,self).selection,null);
  assert.equal(actions.readAction('today',when,null,stampOf({...person,hour:12})).selection,null);
});

test('A: blocked storage and legacy three-card records remain usable', async () => {
  await env('ko',true);
  assert.equal(typeof actions.appendTodayPick,'function');
  actions.appendTodayPick(person,when,2);
  actions.appendTodayPick(person,when,5);
  assert.deepEqual(actions.readAction('today',when,null,self).selection.slots,[2,5]);
  actions._resetMemory();
  const legacy={spread:'today-3',cards:['star','strength','world']};
  actions.setPicksOnce('today',when,legacy,null,self);
  actions.appendTodayPick(person,when,0);
  assert.deepEqual(actions.readAction('today',when,null,self).picks,legacy);
  const root=await mount();
  assert.ok(one(root,'rc41-reader'));
  assert.equal(all(root,'rc41-pick').length,0);
});

test('A: actual seven buttons map selected slots 5,2,7 to now/motion/next, reload preserves partial positions', async () => {
  await env();
  let root=await mount(); await toolAndCards(root);
  assert.equal(all(root,'rc41-pick').length,7);
  assert.equal(all(root,'rc41-card-image').length,0,'unopened identities must not leak');
  all(root,'rc41-pick')[4].click();
  actions._resetMemory();
  root=await mount();
  assert.equal(all(root,'rc41-chosen-back').length,1);
  assert.equal(all(root,'rc41-pick').length,6);
  all(root,'rc41-pick').find(n=>n.getAttribute('data-slot')==='1').click();
  actions._resetMemory();
  root=await mount();
  assert.equal(all(root,'rc41-chosen-back').length,2);
  const last=all(root,'rc41-pick').find(n=>n.getAttribute('data-slot')==='6'); last.click();
  await new Promise(r=>setTimeout(r,550));
  const order=deckOrder('p:1990-05-17',when);
  assert.deepEqual(actions.readAction('today',when,null,self).picks.cards,[order[4],order[1],order[6]]);
  assert.equal(all(root,'rc41-pick').length,0);
  assert.equal(all(root,'rc41-reader').length,1);
  assert.equal(one(root,'rc41-reader').getAttribute('data-index'),'0');
});

test('A/C: one card at a time, picture/ordinary meaning/existing today meaning, then final and revisit images', async () => {
  await env();
  actions.setPicksOnce('today',when,{spread:'today-3',cards:['star','strength','world']},null,self);
  let root=await mount();
  for(let i=0;i<3;i++){
    await new Promise(r=>setTimeout(r,2950));
    const reader=one(root,'rc41-reader');
    assert.equal(reader.getAttribute('data-index'),String(i));
    assert.equal(all(reader,'rc41-card-image').length,1);
    assert.ok(one(reader,'rc41-picture').textContent);
    assert.ok(one(reader,'rc41-ordinary').textContent);
    assert.ok(one(reader,'v2-step__mean').textContent);
    if(i<2)one(root,'rc41-next-card').click();
  }
  one(root,'v2-step__to4').click();
  assert.equal(one(root,'v2-step--4').hidden,false);
  assert.equal(all(one(root,'v2-step--4'),'rc41-card-image').length,3);
  assert.equal(one(root,'rc41-why').getAttribute('open'),null);
  root=await mount();
  assert.equal(one(root,'v2-step--4').hidden,false);
  assert.equal(all(one(root,'rc41-revisit'),'rc41-card-image').length,3);
});

test('seed baseline: deck order and all reversals are byte-identical across saved inputs', () => {
  for(const row of disk('tests/fixtures/design/rc41-engine-baseline.json')){
    assert.equal(JSON.stringify(deckOrder(row.id,row.when)),row.deck);
    assert.equal(JSON.stringify(MAJOR_IDS.flatMap(id=>['now','motion','next'].map(pos=>isReversed(id,pos,row.when,row.id)))),row.reversed);
  }
});

test('copy/assets: exact design ko/vi values and all 22 original images', () => {
  const expected=disk('tests/fixtures/design/rc41-copy.json');
  for(const locale of ['ko','vi']){
    const actual=disk(`i18n/${locale}.json`).v2steps.rc41;
    assert.deepEqual(actual,expected[locale]);
    for(const [i,id] of MAJOR_IDS.entries()){
      const bytes=readFileSync(new URL(`../public/assets/cards/major-${String(i).padStart(2,'0')}.jpg`,import.meta.url));
      assert.equal(bytes[0],255); assert.equal(bytes[1],216);
      assert.ok(actual.cards[id].picture && actual.cards[id].upright && actual.cards[id].reversed);
    }
  }
});
