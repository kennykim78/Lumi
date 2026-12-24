// DOM substitutes test behavior and byte equality; browser pixels/network/accessibility remain unverified.
import test, {beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {FakeNode,serialize,walk} from './boardQueueHarness.js';
import {v2ArtRows} from '../tools/measure/0487-v2-art.mjs';
import {beforeEntryScreensSource} from '../tools/measure/0495-entry-screens-copy.mjs';
import {graph} from '../tools/preload-gen.mjs';
import {flag,_resetFlags,applyFlagOverrides,v2ArtImage,v2ArtRun,v2ArtFold,V2_ART_ANIMALS,parseFeatures} from './flags.js';
import {moveArt,playArt} from './v2Art.js';
import {initI18n,t} from './i18nClient.js';
import {cardBack} from './rc41Cards.js';
import {coupleDiceShape} from './screens/v2-shapes.js';
import {createSealCard,createReleasedSeal} from './boardSeal.js';
import {playFlip} from './boardFlip.js';
import {workEntryHtml,mountWorkEntry} from './screens/work-entry.js';
import {ritualPickHtml} from './screens/ritual-pick.js';
import {renderV2TodaySteps} from './screens/v2-today-steps.js';
import {SAMPLES} from '../tools/measure/0278-walk.mjs';
import {_resetMemory as resetActions} from './actionStore.js';
import {_resetMemory as resetPlans} from './planStore.js';
import {_resetV2Cache} from './v2Pack.js';

const root=new URL('../',import.meta.url);
const read=path=>readFileSync(new URL(path,root),'utf8');
// CI 는 Node 20 이라 module.registerHooks 가 없다 — 바꿔 넣을 원본은 상대 경로를 절대 URL 로 고쳐 data: URL 로 연다.
const fromSource=(path,source)=>{
  const base=new URL(path,root);
  const code=source
    .replace(/(\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.{1,2}\/[^'"]+)\2/g,(m,head,q,spec)=>head+q+new URL(spec,base).href+q)
    .replaceAll('import.meta.url',JSON.stringify(base.href));
  return import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
};
const before=file=>{const row=v2ArtRows.find(row=>row.file===file);assert.ok(row,file);return fromSource(file,row.before);};
const beforeCards=await before('web/rc41Cards.js');
const beforeShapes=await before('web/screens/v2-shapes.js');
const beforeSeal=await before('web/boardSeal.js');
/* 12/22 accessibility pass (button chips, wrapping drawer face) is not art: apply it to the saved source too. */
const workA11y=[
  ['<span data-focus="${ch.key}" role="button" aria-pressed="false" style="${CHIP_OFF}">${t(ch.labelKey)}</span>','<button type="button" class="act-reset tap-hit" data-focus="${ch.key}" aria-pressed="false" style="${CHIP_OFF}">${t(ch.labelKey)}</button>'],
];
const workRow=v2ArtRows.find(row=>row.file==='web/screens/work-entry.js');
const beforeWork=await fromSource(workRow.file,workA11y.reduce((source,[old,next])=>{assert.equal(source.split(old).length,2,old);return source.replace(old,()=>next);},workRow.before));
const beforeRitual=await before('web/screens/ritual-pick.js');
const beforeToday=await before('web/screens/v2-today-steps.js');
const {renderSteps}=await fromSource('web/screens/v2-couple-steps.js',read('web/screens/v2-couple-steps.js')+'\nexport {renderSteps};');

// Deliberately limited selectors; unexpected syntax fails instead of pretending to parse HTML.
class Node extends FakeNode {
  constructor(tag){super(tag);this.tagName=tag.toUpperCase();this.calls=[];
    this.classList.toggle=(cls,on)=>{const list=this.className.split(' ').filter(Boolean).filter(x=>x!==cls);if(on)list.push(cls);this.className=list.join(' ');};
  }
  hasAttribute(k){return Object.hasOwn(this.attrs,k);}
  getAttribute(k){return this.hasAttribute(k)?this.attrs[k]:null;}
  removeEventListener(ev,fn){this.listeners[ev]=(this.listeners[ev]||[]).filter(x=>x!==fn);}
  click(){if(this.disabled)return;let stopped=false;const event={type:'click',preventDefault(){},stopImmediatePropagation(){stopped=true;}};for(const fn of [...(this.listeners.click||[])]){fn(event);if(stopped)break;}}
  removeChild(child){const at=this.children.indexOf(child);assert.ok(at>=0);this.children.splice(at,1);child.parentNode=null;return child;}
  remove(){this.parentNode?.removeChild(this);}
  replaceChild(next,old){const at=this.children.indexOf(old);assert.ok(at>=0);this.children[at]=next;next.parentNode=this;old.parentNode=null;return old;}
  querySelectorAll(selector){
    const direct=selector.startsWith(':scope > ');if(direct)selector=selector.slice(9);
    const all=direct?this.children:walk(this).slice(1);
    if(selector.startsWith('.'))return all.filter(n=>n.className.split(' ').includes(selector.slice(1)));
    if(selector.startsWith('[')&&selector.endsWith(']')){
      const parts=selector.slice(1,-1).split('=');assert.ok(parts.length<=2,'unsupported selector');
      return all.filter(n=>parts.length===1?n.hasAttribute(parts[0]):n.getAttribute(parts[0])===parts[1].slice(1,-1));
    }
    if(['summary','button','img'].includes(selector))return all.filter(n=>n.tag===selector);
    if(selector==='link[data-v2-art]')return all.filter(n=>n.tag==='link'&&n.hasAttribute('data-v2-art'));
    throw Error('unsupported selector '+selector);
  }
  querySelector(s){return this.querySelectorAll(s)[0]||null;}
  animate(frames,options){this.calls.push({frames,options});return {finished:Promise.resolve(),cancel(){}};}
}
let storage;
function enable(){_resetFlags();storage.set('lumi:flagOverrides',JSON.stringify({v2Art:true}));applyFlagOverrides();}
function setup(){
  storage=new Map();globalThis.localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)};
  const head=new Node('head');globalThis.document={head,createElement:tag=>new Node(tag),querySelector:s=>head.querySelector(s),activeElement:null};
  globalThis.matchMedia=()=>({matches:false});
  _resetFlags();
}
beforeEach(setup);
const flush=async()=>{for(let i=0;i<12;i++)await Promise.resolve();};

test('A1 default/config off, URL cannot enable, local override can',()=>{
  assert.equal(parseFeatures(null).v2Art,false);
  // Kenny 12/16: 한국만 켠다. 베트남은 [VI-TODO] 가 남아 꺼 둔다.
  for(const [country,on] of [['kr',true],['vn',false]])assert.equal(JSON.parse(read('locale/'+country+'/config.json')).features.v2Art,on,country);
  applyFlagOverrides('?test=v2Art');assert.equal(flag('v2Art'),false);
  enable();assert.equal(flag('v2Art'),true);
});
test('A2 off creates no art DOM/CSS, and callback remains synchronous',()=>{
  assert.equal(v2ArtImage('card-b.svg',159),null);assert.equal(document.head.children.length,0);
  let called=false;const el=new Node('button');v2ArtRun(el,el,'dice',()=>{called=true;});
  assert.ok(called);assert.equal(el.calls.length,0);assert.equal(el.disabled,false);assert.deepEqual(el.attrs,{});
});
test('A3 off DOM equals saved pre-change DOM for cards, dice and seal states',()=>{
  assert.deepEqual(serialize(cardBack()),serialize(beforeCards.cardBack()));
  for(const mode of ['idle','acted'])assert.deepEqual(serialize(coupleDiceShape(mode)),serialize(beforeShapes.coupleDiceShape(mode)));
  for(const sealed of [false,true])assert.deepEqual(serialize(createSealCard(t,{sealed}).el),serialize(beforeSeal.createSealCard(t,{sealed}).el));
});
test('A4 off exact HTML equality in both locales for work drawers and ritual',async()=>{
  const original=globalThis.fetch;globalThis.fetch=async url=>({ok:true,json:async()=>JSON.parse(readFileSync(url,'utf8'))});
  try {for(const lang of ['ko','vi']){
    await initI18n(lang);
    for(const ctx of [{},{selfName:'Sample',drawers:[{key:'present',doText:'Do',avoidText:'Avoid'}]}])assert.equal(workEntryHtml(ctx),beforeWork.workEntryHtml(ctx),lang);
    for(const picked of [0,1,2])assert.equal(ritualPickHtml({picked}),beforeRitual.ritualPickHtml({picked}),lang);
  }}finally{globalThis.fetch=original;}
});
test('A5 preload URL graph/order unchanged, motion module excluded',()=>{
  const old=new Map(v2ArtRows.map(row=>[row.file,row.before]));
  /* 1:1·모임 결과(12/17 · pair-group-result-1217): web/pairGroupResult.js 는 새 정적 모듈 하나다 — 옛 판에는 없으니 비교에서만 뺀다(preload 구간엔 들어간다). */
  // beforeEntryScreensSource reverses the 0496 date paging and 0495 entry wiring layers before the older art graph is compared.
  assert.deepEqual(graph('web/app.js',file=>beforeEntryScreensSource(file,read(file))).filter(f=>f!=='web/pairGroupResult.js'),graph('web/app.js',file=>old.get(file)??beforeEntryScreensSource(file,read(file))));
  assert.ok(!graph().includes('web/v2Art.js'));
});
test('A6 all 12 canonical SVGs and card are exact copies; indices and decorative sizes',()=>{
  enable();assert.deepEqual(V2_ART_ANIMALS,['rat','ox','tiger','rabbit','dragon','snake','horse','sheep','monkey','chicken','dog','pig']);
  for(const name of [...V2_ART_ANIMALS.map(n=>'zodiac-'+n+'.svg'),'zodiac-cat.svg','card-b.svg']){
    assert.equal(read('public/assets/v2-art/'+name),read('tests/fixtures/design/v2-art/'+name));
    const img=v2ArtImage(name,32);assert.equal(img.getAttribute('width'),'32');assert.equal(img.getAttribute('alt'),'');assert.equal(img.getAttribute('aria-hidden'),'true');
    assert.ok(img.getAttribute('src').endsWith(name+'?v=20261216a'));
  }
  assert.equal(document.head.children.length,1);
});
test('A7 on card back routes use B, dice contains 9 decorative pips and no score',()=>{
  enable();assert.ok(cardBack().children[0].getAttribute('src').includes('card-b.svg'));
  const html=ritualPickHtml({picked:1});assert.equal(html.split('card-b.svg').length-1,3);
  const dice=coupleDiceShape('acted');assert.equal(dice.children.length,9);assert.equal(dice.textContent,'');assert.equal(dice.getAttribute('aria-hidden'),'true');
  assert.equal(dice.children.filter(n=>n.className.endsWith(' on')).length,5);
  const board=new Node('div'),scheduled=[];const stop=playFlip(board,{schedule:(fn,ms)=>{scheduled.push({fn,ms});return 1;},cancel(){}});
  assert.ok(board.children[0].getAttribute('src').includes('card-b.svg'));assert.equal(scheduled[0].ms,600);scheduled[0].fn();assert.equal(board.children.length,0);stop();
});
test('A8 WAAPI throw, reject, missing, never-finishing all settle at the bounded clock',async ctx=>{
  ctx.mock.timers.enable({apis:['setTimeout']});
  for(const mode of ['throw','reject','missing','never']){
    const el=new Node('span');
    if(mode==='throw')el.animate=()=>{throw Error('visual only');};
    if(mode==='reject')el.animate=()=>({finished:Promise.reject(Error('cancelled')),cancel(){}});
    if(mode==='missing')el.animate=undefined;
    if(mode==='never')el.animate=()=>({finished:new Promise(()=>{}),cancel(){}});
    let done=false;const promise=moveArt(el,[{opacity:0},{opacity:1}],800).then(()=>{done=true;});
    ctx.mock.timers.tick(799);await flush();assert.equal(done,false,mode);
    ctx.mock.timers.tick(1);await promise;assert.equal(done,true,mode);
  }
});
test('A9 shared action locks repeated input and always completes exactly once',async ctx=>{
  enable();ctx.mock.timers.enable({apis:['setTimeout']});
  const button=new Node('button'),die=coupleDiceShape('idle');let count=0;
  const promise=v2ArtRun(button,die,'dice',()=>count++);assert.equal(button.disabled,true);
  v2ArtRun(button,die,'dice',()=>count++);await flush();
  ctx.mock.timers.tick(799);await flush();assert.equal(count,0);
  ctx.mock.timers.tick(1);await promise;assert.equal(count,1);assert.equal(button.disabled,false);assert.equal(button.getAttribute('aria-busy'),null);
});
test('A9b a decorative fade never swallows input while it plays',async ctx=>{
  enable();ctx.mock.timers.enable({apis:['setTimeout']});
  for(const kind of ['fade','fadeOut']){
    const step=new Node('div');let taps=0;step.addEventListener('click',()=>taps++);
    const promise=v2ArtRun(step,step,kind);step.click();
    assert.equal(taps,1,kind);assert.ok(!step.disabled,kind);assert.equal(step.getAttribute('aria-busy'),null,kind);
    await flush();ctx.mock.timers.tick(160);await promise;
  }
});
test('A10 actual couple roll handler delays existing result, saves once, and restored scene never rolls',async ctx=>{
  enable();ctx.mock.timers.enable({apis:['setTimeout']});
  const host=new Node('div');let saves=0;
  const rows=[{n:1,step:'attract',q:'Question',body:'Existing result'}];
  renderSteps(host,rows,{me:'Me',them:'Them'},()=>{},()=>({me:'m',them:'t'}),{rolled:false,save:()=>saves++});
  const roll=host.querySelector('.v2-step__act--dice'),card=host.querySelector('.v2-couple__card');
  roll.click();roll.click();assert.equal(card.hidden,true);assert.equal(saves,1,'저장은 누른 때 — 연출을 기다리지 않는다');await flush();ctx.mock.timers.tick(800);await flush();
  assert.equal(card.hidden,false);assert.equal(card.textContent.includes('Existing result'),true);assert.equal(saves,1);
  const restored=new Node('div');renderSteps(restored,rows,{me:'Me',them:'Them'},()=>{},()=>({me:'m',them:'t'}),{rolled:true,save:()=>saves++});
  assert.equal(restored.querySelector('.v2-couple__card').hidden,false);assert.equal(saves,1);
});
test('A11 12/24 Kenny 결정: every action moves the same with the reduce-motion setting on',async ctx=>{
  enable();ctx.mock.timers.enable({apis:['setTimeout']});
  for(const kind of ['dice','stamp','drawer','pendulum','crystal','almanac','pick','fade']){
    const runs=[];
    for(const setting of [false,true]){
      globalThis.matchMedia=()=>({matches:setting});
      const el=new Node('span');const promise=playArt(el,kind,{open:true,duration:1200});
      ctx.mock.timers.tick(5000);await promise;
      runs.push(el.calls.map(call=>({frames:call.frames,options:call.options})));
    }
    assert.deepEqual(runs[1],runs[0],kind);
  }
});
test('A12 seal remains immediate and one-shot while stamp is purely visual',async ctx=>{
  enable();ctx.mock.timers.enable({apis:['setTimeout']});let sealed=0;
  const seal=createSealCard(t,{onSeal:()=>sealed++});const button=seal.el.querySelector('.board-seal__done');
  const stamp=seal.el.querySelector('.v2-art-stamp');assert.ok(stamp.getAttribute('src').includes('stamp-b.webp'));
  button.click();button.click();assert.equal(sealed,1);assert.equal(seal.isSealed(),true);assert.equal(stamp.hidden,false);await flush();
  ctx.mock.timers.tick(200);await flush();assert.equal(seal.el.querySelector('.board-seal__thumb').hidden,true);
  ctx.mock.timers.tick(500);await flush();assert.equal(button.disabled,true);assert.equal(stamp.hidden,true);
});
test('A13 real work handler keeps one drawer open and rejects repeated clicks',async ctx=>{
  enable();ctx.mock.timers.enable({apis:['setTimeout']});const container=new Node('div');
  for(const key of ['present','collab']){
    const row=new Node('div');row.setAttribute('data-drawer',key);container.appendChild(row);
    const face=new Node('button');face.setAttribute('data-role','face');face.setAttribute('aria-expanded','false');row.appendChild(face);
    const inside=new Node('div');inside.setAttribute('data-role','inside');inside.hidden=true;row.appendChild(inside);
    const more=new Node('button');more.setAttribute('data-more',key);row.appendChild(more);
    const cabinet=new Node('div');cabinet.className='v2-art-cabinet';row.appendChild(cabinet);
    for(const name of ['drawer-front','drawer-note']){const child=new Node('div');child.className='v2-art-'+name;cabinet.appendChild(child);}
  }
  mountWorkEntry(container,{drawers:[{key:'present'},{key:'collab'}]});
  const faces=container.querySelectorAll('[data-role="face"]');faces[0].click();faces[1].click();assert.ok(faces.every(n=>n.disabled));
  await flush();ctx.mock.timers.tick(500);await flush();
  assert.equal(faces[0].getAttribute('aria-expanded'),'true');assert.equal(faces[1].getAttribute('aria-expanded'),'false');
  faces[1].click();await flush();ctx.mock.timers.tick(500);await flush();assert.equal(faces[0].getAttribute('aria-expanded'),'false');assert.equal(faces[1].getAttribute('aria-expanded'),'true');
});
test('A14 details retains native toggle, fades content and locks repeated summary clicks',async ctx=>{
  enable();ctx.mock.timers.enable({apis:['setTimeout']});const d=new Node('details'),summary=new Node('summary'),body=new Node('div');d.append(summary,body);v2ArtFold(d);
  d.open=true;d.listeners.toggle[0]();let blocked=false;summary.listeners.click[0]({preventDefault(){blocked=true;}});assert.ok(blocked);
  await flush();ctx.mock.timers.tick(140);await flush();blocked=false;summary.listeners.click[0]({preventDefault(){blocked=true;}});assert.equal(blocked,false);assert.equal(d.open,true);
});
test('A15 selector harness rejects unsupported syntax instead of silently passing',()=>{
  assert.throws(()=>new Node('div').querySelector('div > span'),/unsupported selector/);
});
test('A16 real today tool handlers: all four results match legacy, lock, and keep dice timing',async ctx=>{
  ctx.mock.timers.enable({apis:['setTimeout']});
  const original=globalThis.fetch;globalThis.fetch=async url=>({ok:true,json:async()=>JSON.parse(readFileSync(url,'utf8'))});
  document.head=null; // This test observes the actual DOM/event path, not CSS or browser layout.
  const mount=async(sample,on,render=renderV2TodaySteps)=>{
    storage.clear();resetActions();resetPlans();_resetFlags();if(on)enable();
    const tree=render({birth:sample.birth,hour:sample.hour},sample.when);
    for(let i=0;i<8;i++)await flush();
    assert.equal(tree.querySelector('[data-instrument]').getAttribute('data-instrument'),sample.instrument);
    return tree;
  };
  try {
    _resetV2Cache();await initI18n('ko');
    for(const sample of SAMPLES){
      const old=await mount(sample,false,beforeToday.renderV2TodaySteps);
      const off=await mount(sample,false);const offDom=serialize(off),headRow=offDom.k[0];
      assert.deepEqual(headRow.k[0].a,{'aria-label':'뒤로','data-act':'back'}); // 12/17 back button; the rest matches legacy
      offDom.k[0]=headRow.k[1];
      assert.deepEqual(offDom,serialize(old),sample.instrument+' off DOM');
      old.querySelector('.v2-step__act').click();ctx.mock.timers.tick(2000);await flush();
      const expected=old.querySelector('.v2-step__reaction').textContent;
      for(const short of [false,true]){
        globalThis.matchMedia=()=>({matches:short});
        const tree=await mount(sample,true),act=tree.querySelector('.v2-step__act'),result=tree.querySelector('.v2-step__reaction');
        act.click();act.click();assert.equal(act.disabled,true);assert.equal(result.hidden,true);
        await flush();
        const duration=sample.instrument==='dice'?1000:sample.instrument==='almanac'?400:600;
        ctx.mock.timers.tick(duration-1);await flush();assert.equal(result.hidden,true);
        ctx.mock.timers.tick(1);await flush();assert.equal(result.hidden,false);assert.equal(result.textContent,expected);
        if(sample.instrument==='dice'){
          const image=result.querySelector('.v2-art-zodiac');assert.ok(image);assert.equal(image.getAttribute('width'),'32');
          assert.equal(tree.querySelector('.v2-step__to3').hidden,true);ctx.mock.timers.tick(900);await flush();assert.equal(tree.querySelector('.v2-step__to3').hidden,false);
        }else{ctx.mock.timers.tick(140);await flush();}
      }
    }
  } finally {globalThis.fetch=original;}
});
test('A17 couple understanding keeps the full 1200ms dwell in both motion settings',async ctx=>{
  enable();ctx.mock.timers.enable({apis:['setTimeout']});
  for(const short of [false,true]){
    globalThis.matchMedia=()=>({matches:short});const host=new Node('div');let saves=0;
    renderSteps(host,[{n:1,step:'understand',q:'Question',body:'Unchanged understanding'}],{me:'Me',them:'Them'},()=>{},()=>({}),{revealed:false,save:()=>saves++});
    const scene=host.children[0],touch=host.querySelector('.v2-step__act');touch.click();touch.click();
    assert.equal(scene.getAttribute('data-reveal'),'busy');assert.equal(saves,1);await flush();
    ctx.mock.timers.tick(1199);await flush();assert.equal(scene.getAttribute('data-reveal'),'busy');
    ctx.mock.timers.tick(1);await flush();assert.equal(scene.getAttribute('data-reveal'),'done');assert.equal(saves,1);
  }
});
test('A18 the drawer keeps the approved open placement and has no still version; actual button is its front',()=>{
  enable();const html=workEntryHtml({drawers:[{key:'present',doText:'Do',avoidText:'Avoid'}]});
  assert.ok(html.includes('class="v2-art-drawer-front" data-role="face"'));
  const css=read('public/assets/v2-art.css');
  assert.ok(css.includes('.v2-art-drawer-open .v2-art-drawer-note{opacity:1;transform:translateY(-35px)}'));
  assert.ok(!css.includes('prefers-reduced-motion'));
});
