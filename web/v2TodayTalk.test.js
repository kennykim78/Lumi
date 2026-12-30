// Real handlers and storage with a mini DOM. Layout is tested separately in Chromium when available.
import { CARD_TODO_TAGS, talkRules } from './todayTalk.js';
import { dayWording } from './friendTalk.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv, SAMPLES } from '../tools/measure/0278-walk.mjs';
import { initI18n, t } from './i18nClient.js';
import { _resetV2Cache } from './v2Pack.js';
import { _resetFlags, _setFlagsForTest, flag } from './flags.js';
import { renderV2TodaySteps, stepTwoReaction } from './screens/v2-today-steps.js';
import { buildTodayTool, todayToolSignal } from './todayTool.js';
import { mountTodayTalk } from './screens/v2-today-talk.js';
import { strictKeys } from '../tools/_strict-keys.mjs';
import { settingsHtml } from './screens/settings.js';
import { readBirthEntry, lunarTableFor, v2PersonOf } from './lunarCalendar.js';
import { appendTodayPick, readAction, setScene, clearActions, _resetMemory } from './actionStore.js';
import { stampOf } from './selfStamp.js';
import { readTalkTodo, readTalkTone, saveTalkTone, clearSettings } from './settingsStore.js';
import { deckOrder } from '../engine/tarot2/spread.js';
import { judgeToday } from '../engine/judge.js';
import { generateDaily } from '../engine/fortune.js';
import { loadFortunePack } from './contentClient.js';
import { WORDING_GROUPS, rowsOf, withDayWordings } from './dayWordings.js';

const person = {birth:'1990-05-17',hour:10}, when = '2026-01-02', self = stampOf(person,person.cal);
// The day's wording of a sentence is picked from the wordings file (Kenny 12/25 item 3).
const dayWords = (words,date=when) => withDayWordings(words,date,rowsOf(JSON.parse(readFileSync(new URL('../content/ko/_talk/wordings.json',import.meta.url),'utf8')),WORDING_GROUPS.today));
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
  if(enabled) _setFlagsForTest({v2Yut:false,v2TodayTalk:true});
  await initI18n(locale);
}
async function mount(date=when, who=person) {
  const root=renderV2TodaySteps(who,date); await flush(); await flush(); return root;
}
function shuffle(root) { one(talk(root),'v2-talk__pile').click(); one(talk(root),'v2-talk__shuffled').click(); }
function questions(root,{size=false}={}) {
  attr(talk(root),'data-topic','work').click();
  attr(one(talk(root),'v2-talk__strip'),'data-slot','evening').click();
  if(size) one(talk(root),'btn--primary').click(); else one(talk(root),'v2-talk__skip-size').click();
  one(talk(root),'v2-talk__skip-tool').click();
  shuffle(root);
}
const flip = root => one(one(talk(root),'v2-talk__active'),'rc41-flip').click();
function pickThree(root) {
  for(const slot of ['0','1','2']) attr(talk(root),'data-slot',slot).click();
  one(talk(root),'v2-talk__picked').click();
}
function finish(root,ctx,onRead=()=>{}) {
  pickThree(root);
  for(let i=0;i<2;i++){ flip(root); ctx.mock.timers.tick(3000); onRead(); one(talk(root),'rc41-next-card').click(); }
  flip(root); ctx.mock.timers.tick(3000); onRead(); one(talk(root),'v2-talk__done').click();
}

test('all four tools open by button or gesture, restore without replay and use current-language reactions', async ctx => {
  for (const locale of ['ko','vi']) for (const sample of SAMPLES) {
    await env({locale});
    const who={birth:sample.birth,hour:sample.hour}, stamp=stampOf(who,who.cal);
    const read=()=>readAction('today',sample.when,null,stamp);
    setScene('today',sample.when,{talk:{step:'size',tone:'gentle',topic:'work'}},null,stamp);
    let root=await mount(sample.when,who);
    one(talk(root),'v2-talk__skip-size').click(); assert.equal(step(root),'tool');
    assert.equal(read().tool,null);
    ctx.mock.timers.enable({apis:['setTimeout']});
    const target=one(talk(root),locale==='ko'?'v2-step__act':'rc41-tool-surface');
    if(locale==='ko') target.click();
    else { target._listeners.pointerdown[0]({button:0,pointerId:1}); target._listeners.pointerup[0]({pointerId:1}); }
    assert.deepEqual(read().tool,{id:sample.instrument,opened:true});
    if(sample.instrument==='dice'){
      ctx.mock.timers.tick(1000);
      assert.ok(attr(talk(root),'data-tool-reaction','dice'));
      assert.equal(one(talk(root),'v2-talk__tool-next').hidden,false,'the button comes with the reply, as in the mock');
    }
    ctx.mock.timers.tick(3000);
    const reaction=attr(talk(root),'data-tool-reaction',sample.instrument).textContent;
    const pack=JSON.parse(readFileSync(new URL(`../content/${locale}/_v2/step.json`,import.meta.url),'utf8'));
    const ganji=JSON.parse(readFileSync(new URL(`../content/${locale}/_v2/ganji.json`,import.meta.url),'utf8'));
    const expected=stepTwoReaction(pack,judgeToday({...who,when:sample.when},{}),sample.instrument,ganji);
    assert.ok(reaction.includes(expected.interp)); assert.ok(reaction.includes(todayToolSignal(expected)));
    assert.equal(one(talk(root),'v2-talk__skip-tool').hidden,true);
    if(locale==='vi') assert.doesNotMatch(reaction,/[가-힣]/);
    ctx.mock.timers.reset(); root=await mount(sample.when,who);
    assert.equal(step(root),'tool');
    assert.equal(attr(talk(root),'data-tool-reaction',sample.instrument).textContent,reaction);
    assert.equal(one(talk(root),'rc41-tool-surface')?.getAttribute('data-rolling')??'false','false');
    assert.equal(one(talk(root),'v2-talk__tool-next').hidden,false);
    one(talk(root),'v2-talk__tool-next').click(); assert.equal(step(root),'shuffle');
  }
});

test('opened tool has its own result line, survives another worry and crosses both legacy paths', async ctx => {
  await env(); setScene('today',when,{talk:{step:'tool',topic:'work'},tool:{id:'dice',opened:true}},null,self);
  let root=await mount(); assert.equal(one(talk(root),'v2-talk__tool-next').hidden,false);
  one(talk(root),'v2-talk__tool-next').click(); shuffle(root);
  ctx.mock.timers.enable({apis:['setTimeout']}); finish(root,ctx); ctx.mock.timers.reset();
  const result=attr(talk(root),'data-block','tool').textContent, answer=attr(talk(root),'data-block','answer').textContent;
  assert.equal(one(talk(root),'v2-talk__result').children.length,12,'cards, tone, answer, tool line, day basis, week, hours, obstacle, unchanged, to-do, fold and last');
  one(talk(root),'v2-talk__again').click(); attr(talk(root),'data-topic','money').click();
  attr(one(talk(root),'v2-talk__strip'),'data-slot','night').click(); one(talk(root),'v2-talk__skip-size').click();
  assert.equal(step(root),'result'); assert.equal(attr(talk(root),'data-block','tool').textContent,result);
  root=await mount(); assert.equal(attr(talk(root),'data-block','tool').textContent,result);
  _setFlagsForTest({v2Yut:false,v2TodayTalk:false}); root=await mount();
  assert.equal(one(root,'v2-step__act').hidden,true); assert.equal(one(root,'v2-step__to3').hidden,false);
  // A skipped tool contributes no line and cannot change the reading direction.
  await env(); setScene('today',when,{talk:{step:'tool',topic:'work'}},null,self);
  root=await mount(); one(talk(root),'v2-talk__skip-tool').click(); shuffle(root);
  ctx.mock.timers.enable({apis:['setTimeout']}); finish(root,ctx); ctx.mock.timers.reset();
  assert.equal(attr(talk(root),'data-block','tool'),null); assert.equal(scene().tool,null);
  assert.equal(attr(talk(root),'data-block','answer').textContent,answer);
});

test('mismatched stored tool is ignored; a reload during rolling restores the fixed face immediately', async ctx => {
  await env(); setScene('today',when,{talk:{step:'tool'},tool:{id:'pendulum',opened:true}},null,self);
  let root=await mount(); assert.equal(one(talk(root),'v2-talk__tool-next').hidden,true);
  assert.equal(attr(talk(root),'data-tool-reaction','dice'),null);
  ctx.mock.timers.enable({apis:['setTimeout']}); one(talk(root),'v2-step__act').click();
  assert.deepEqual(scene().tool,{id:'dice',opened:true}); ctx.mock.timers.reset();
  root=await mount(); assert.equal(one(talk(root),'v2-talk__tool-next').hidden,false);
  assert.ok(attr(talk(root),'data-tool-reaction','dice'));
});

test('opening on the earlier screen is restored in talk; stale animation cannot reopen a skipped step', async ctx => {
  await env({enabled:false}); let root=await mount();
  ctx.mock.timers.enable({apis:['setTimeout']}); one(root,'v2-step__act').click(); ctx.mock.timers.tick(3000); ctx.mock.timers.reset();
  assert.deepEqual(scene().tool,{id:'dice',opened:true});
  _setFlagsForTest({v2Yut:false,v2TodayTalk:true}); setScene('today',when,{talk:{step:'tool'}},null,self);
  root=await mount(); assert.equal(one(talk(root),'v2-talk__tool-next').hidden,false);
  assert.ok(attr(talk(root),'data-tool-reaction','dice'));
  await env(); setScene('today',when,{talk:{step:'tool'}},null,self); root=await mount();
  ctx.mock.timers.enable({apis:['setTimeout']}); one(talk(root),'v2-step__act').click();
  one(talk(root),'v2-talk__skip').click(); ctx.mock.timers.tick(3000);
  assert.equal(step(root),'result'); assert.equal(attr(talk(root),'data-tool-reaction','dice'),null);
});

test('favor-null reaction is almanac only, including when supplied to the talk hook', async () => {
  await env();
  const entry=readBirthEntry({text:'1995.08.15',cal:'lunar',leap:null},lunarTableFor('KR'));
  const who=v2PersonOf({birth:entry.birth,hour:undefined,cal:entry.meta});
  const trace=judgeToday({...who,when:'2026-09-21'},{});
  assert.equal(trace.today.favor,null);
  const pack=JSON.parse(readFileSync(new URL('../content/ko/_v2/step.json',import.meta.url),'utf8'));
  const ganji=JSON.parse(readFileSync(new URL('../content/ko/_v2/ganji.json',import.meta.url),'utf8'));
  for(const id of ['dice','pendulum','crystal']) assert.throws(()=>stepTwoReaction(pack,trace,id,ganji),/favor is null/);
  const reaction=stepTwoReaction(pack,trace,'almanac',ganji);
  const daily={...generateDaily({...person,mode:'general'},when,await loadFortunePack('ko')),favor:null};
  setScene('today',when,{talk:{step:'tool'}},null,self);
  const root=mountTodayTalk({body:document.createElement('div'),steps:[],person,when,saved:scene(),daily,getReading:()=>{},
    tool:{id:'almanac',reaction,mount:(host,onOpened)=>buildTodayTool({host,instrument:'almanac',reaction,onOpened})}});
  await flush(); one(root,'v2-step__act').click();
  assert.ok(attr(root,'data-tool-reaction','almanac').textContent.includes(reaction.interp));
  assert.equal(one(root,'v2-step__reaction').getAttribute('data-band'),null);
});

test('a birth date without a saju verdict says so beside the answer; a normal verdict does not', async () => {
  const raw = JSON.parse(readFileSync(new URL('../content/ko/_talk/today-talk.json', import.meta.url), 'utf8'));
  // A birth date whose saju gives no verdict on the test day, and one that does.
  for (const [who, none] of [[{ birth: '1970-02-04' }, true], [person, false]]) {
    await env();
    assert.equal(judgeToday({ ...who, when }, {}).today.favor === null, none);
    const root = await mount(when, who); one(talk(root), 'v2-talk__skip').click();
    assert.equal(step(root), 'result');
    assert.equal(attr(talk(root), 'data-block', 'answer').textContent.includes(raw.noVerdict), none);
  }
});

test('flag defaults off: no talk DOM, talk fetch or talk storage; original entry still mounts', async()=>{
  await env({enabled:false}); assert.equal(flag('v2TodayTalk'),false);
  const original=fetch, urls=[]; globalThis.fetch=async(...args)=>{urls.push(String(args[0]));return original(...args);};
  const root=await mount(); assert.equal(talk(root),null); assert.equal(scene().talk,undefined);
  assert.equal(urls.some(url=>url.includes('/talk.json')),false);
  _setFlagsForTest({v2Yut:false,v2Category4:true,v2EntryScreens:true});
  assert.ok(one(await mount(),'entry-today'));
});

test('real talk completes, retains reversed meanings and exposes all result blocks',async ctx=>{
  await env(); const root=await mount(); assert.equal(step(root),'topic');
  assert.equal(attr(talk(root),'data-tone','gentle'),null,'no tone question before the result');
  const meanings=[];
  ctx.mock.timers.enable({apis:['setTimeout']}); questions(root,{size:true});
  finish(root,ctx,()=>meanings.push(one(one(talk(root),'v2-talk__active'),'rc41-said').textContent));
  assert.equal(step(root),'result'); assert.equal(scene().talk.step,'result');
  assert.deepEqual(scene().picks.cards,deckOrder('p:1990-05-17',when).slice(0,3));
  const trace=judgeToday({...person,when},{tarot:{spread:'today-3',picks:scene().picks.cards}});
  const tarot=JSON.parse(readFileSync(new URL('../content/ko/_v2/tarot.json',import.meta.url),'utf8'));
  trace.tarot.positions.forEach((card,i)=>assert.ok(meanings[i].includes(tarot[card.meaningKey]),'the card sentence carries its meaning'));
  assert.equal(meanings.length,3);
  assert.ok(trace.tarot.positions.some(card=>card.reversed),'fixture must exercise a reversed card');
  assert.notEqual(attr(talk(root),'data-block','obstacle').children[1].textContent,tarot[trace.tarot.positions[1].meaningKey],'motion advice must not be relabeled as an obstacle');
  assert.deepEqual(one(talk(root),'v2-talk__cards').all(n=>has(n,'rc41-card-image')).map(n=>n.getAttribute('data-reversed')),trace.tarot.positions.map(c=>String(c.reversed)));
  assert.equal(attr(talk(root),'data-chosen','true').getAttribute('data-slot'),'evening');
  assert.deepEqual(one(talk(root),'v2-talk__result').children.map(n=>n.getAttribute('data-block')),
    // This day's basis is numbers: its chart takes the first place, titled as on the approved chart page.
    ['cards','switch','answer','basis','week','timeline','obstacle','why','todo','fold','last'],'order of the approved mock');
  assert.deepEqual(one(talk(root),'v2-talk__fold').children[1].children.map(n=>n.getAttribute('data-block')),['reason','span','size']);
  const why=attr(talk(root),'data-block','why');
  assert.deepEqual(why.children.map(row=>row.children[0].textContent),[`${t('v2talk.unchanged')}: `],'the basis line waits for approved words');
  // The answer and the moon follow today.favor, not the score, and the score sentence is gone.
  const favor=trace.today.favor.band, mood={good:'good',smooth:'good',neutral:'mid',caution:'caution',hard:'caution'}[favor];
  const answer=attr(talk(root),'data-block','answer');
  const words=dayWords(JSON.parse(readFileSync(new URL('../content/ko/_talk/today-talk.json',import.meta.url),'utf8')));
  assert.ok(['','.w2','.w3'].some(w=>answer.textContent.includes(words[`answer.work.${mood}${w}`])),'answer by saju verdict');
  assert.ok(answer.children[0].innerHTML.includes('--mascot-moon-body'),'moon beside the answer');
  assert.doesNotMatch(one(talk(root),'v2-talk__result').textContent,/전체 점수/);
  assert.equal(one(talk(root),'v2-talk__todo').all(n=>has(n,'v2-talk__todo-item')).length,1,'one thing to try');
  const job=one(talk(root),'v2-talk__todo-item').textContent;
  const cards=JSON.parse(readFileSync(new URL('../content/ko/_talk/today-cards.json',import.meta.url),'utf8')).cards;
  const card=Object.keys(cards).find(id=>cards[id].todo[0]===job);
  assert.equal(one(talk(root),'v2-talk__tag').textContent,words[`todo.tag.${CARD_TODO_TAGS[card]}`],'the tag of the shown to-do');
  assert.deepEqual(attr(talk(root),'data-block','switch').children[1].children.map(n=>n.textContent),['gentle','honest','short'].map(tone=>t(`v2talk.tone.${tone}`)));
  const pack=JSON.parse(readFileSync(new URL('../content/ko/_talk/today-talk.json',import.meta.url),'utf8'));
  const said=one(talk(root),'v2-talk__history').textContent;
  assert.ok(said.includes(pack['sizeSay.3'])); assert.ok(said.includes(pack['sizeEcho.medium']),'Yeona answers the size');
  assert.equal(one(talk(root),'v2-talk__result').children[1].getAttribute('data-block'),'switch','tone switch sits above the text it changes');
  assert.equal(attr(talk(root),'data-tone','gentle').getAttribute('aria-pressed'),'true');
  assert.equal(readTalkTone(),null);
});

for (const lang of ['en','ja','ru','zh-Hans','vi']) test(`${lang} talk runs to the result with no Korean sentence left`,async ctx=>{
  await env({locale:lang});
  const root=await mount(); assert.equal(step(root),'topic');
  ctx.mock.timers.enable({apis:['setTimeout']}); questions(root,{size:true}); finish(root,ctx);
  assert.equal(step(root),'result');
  const text=talk(root).all(n=>!n.children.length).map(n=>n.textContent).join(' ');
  assert.doesNotMatch(text,/[가-힣]|\{[a-zA-Z]+\}/);
  const pack=JSON.parse(readFileSync(new URL(`../content/${lang}/_talk/today-talk.json`,import.meta.url),'utf8'));
  // The day may show another wording of the answer, so only the vi pack (unrotated here) is matched word for word.
  if(lang==='vi') assert.ok(text.includes(pack['answer.work.good'])||text.includes(pack['answer.work.mid'])||text.includes(pack['answer.work.caution']));
});

test('every question, slider value and read index resumes; complete revisit shows result first',async ctx=>{
  await env(); setScene('today',when,{talk:{step:'tone'}},null,self);
  let root=await mount(); assert.equal(step(root),'topic','a saved opening tone step lands on the topic');
  attr(talk(root),'data-topic','people').click(); root=await mount(); assert.equal(step(root),'when');
  attr(one(talk(root),'v2-talk__strip'),'data-slot','morning').click();
  const input=one(talk(root),'v2-talk__size'); input.value='5'; input._listeners.input[0]();
  root=await mount(); assert.equal(step(root),'size'); assert.equal(one(talk(root),'v2-talk__size').value,'5');
  one(talk(root),'btn--primary').click(); root=await mount(); assert.equal(step(root),'tool');
  one(talk(root),'v2-talk__skip-tool').click(); root=await mount(); assert.equal(step(root),'shuffle');
  shuffle(root); root=await mount(); assert.equal(step(root),'pick');
  ctx.mock.timers.enable({apis:['setTimeout']});
  pickThree(root); flip(root); ctx.mock.timers.tick(3000); one(talk(root),'rc41-next-card').click();
  ctx.mock.timers.reset(); root=await mount(); assert.equal(step(root),'read'); assert.equal(scene().talk.card,1);
  ctx.mock.timers.enable({apis:['setTimeout']}); flip(root); ctx.mock.timers.tick(3000); one(talk(root),'rc41-next-card').click(); flip(root); ctx.mock.timers.tick(3000); one(talk(root),'v2-talk__done').click();
  ctx.mock.timers.reset(); root=await mount(); assert.equal(step(root),'result'); assert.ok(one(talk(root),'v2-talk__history').children.length>0);
  assert.equal(step(await mount('2026-01-03')),'topic');
});

test('partial manual picks survive reload; auto fills remaining seats in fan order',async ctx=>{
  await env(); let root=await mount(); questions(root);
  attr(talk(root),'data-slot','4').click(); root=await mount();
  assert.equal(step(root),'pick'); assert.deepEqual(scene().talk.staged,[4]);
  assert.equal(attr(talk(root),'data-slot','4').getAttribute('aria-pressed'),'true');
  attr(talk(root),'data-slot','1').click(); root=await mount();
  ctx.mock.timers.enable({apis:['setTimeout']}); one(talk(root),'v2-talk__auto').click();
  assert.deepEqual(scene().selection.slots,[4,1,0]); assert.equal(scene().talk.topic,'work');
  assert.equal(scene().talk.size,null); assert.equal(step(root),'result');
});

test('fan cards can be taken back; only the confirm button stores the three, and stale completion cannot reopen skipped talk',async ctx=>{
  await env(); const root=await mount(); questions(root);
  ctx.mock.timers.enable({apis:['setTimeout']});
  const confirm=one(talk(root),'v2-talk__picked'), card=slot=>attr(talk(root),'data-slot',slot);
  assert.equal(confirm.disabled,true);
  for(const slot of ['4','2','4','1','6','0']) card(slot).click();
  assert.deepEqual(scene().talk.staged,[2,1,6]); assert.equal(scene().selection ?? null,null);
  assert.deepEqual(['2','1','6','4','0'].map(slot=>one(card(slot),'rc41-back-number').textContent),['1','2','3','','']);
  assert.equal(confirm.disabled,false); confirm.click();
  assert.equal(scene().talk.step,'read'); assert.equal(scene().talk.staged ?? null,null);
  assert.equal(one(talk(root),'rc41-read-title').textContent,'지금');
  assert.ok(one(one(talk(root),'rc41-flip'),'rc41-name'),'card name sits on the card frame');
  one(talk(root),'v2-talk__skip').click(); ctx.mock.timers.tick(5000);
  assert.equal(talk(root).hidden,false); assert.equal(step(root),'result');
  assert.equal(scene().talk.step,'result'); assert.deepEqual(scene().selection.slots,[2,1,6]);
  assert.deepEqual(one(talk(root),'v2-talk__cards').children.map(item=>item.children[0].textContent),['지금','어려운 점','해 볼 일']);
});

test('the shuffle can be skipped with open now, and the conversation says so',async()=>{
  await env(); setScene('today',when,{talk:{step:'shuffle',topic:'work'}},null,self);
  let root=await mount(); one(talk(root),'v2-talk__auto').click();
  assert.equal(step(root),'result'); assert.deepEqual(scene().selection.slots,[0,1,2]);
  root=await mount(); assert.equal(step(root),'result'); const text=one(talk(root),'v2-talk__history').textContent;
  const raw=JSON.parse(readFileSync(new URL('../content/ko/_talk/today-talk.json',import.meta.url),'utf8'));
  const pack=strictKeys(raw,Object.keys(raw),'v2TodayTalk: see-now pack');
  for(const said of [t('v2talk.shuffleQuestion'),pack['auto.say'],pack['auto.done'],pack['sizeEcho.none']]) assert.ok(text.includes(said),said);
  assert.ok(!text.includes(t('v2talk.pickQuestion')),'the fan was never shown');
});

test('see now goes straight to the result and survives a reload; start over keeps the cards',async()=>{
  await env(); let root=await mount(); one(talk(root),'v2-talk__skip').click();
  assert.equal(talk(root).hidden,false); assert.equal(step(root),'result'); assert.equal(one(talk(root),'v2-talk__skip').hidden,true);
  assert.deepEqual(scene().selection.slots,[0,1,2]);
  root=await mount(); assert.equal(step(root),'result');
  const picks=scene().picks; one(talk(root),'v2-talk__restart').click();
  assert.equal(step(root),'topic'); assert.deepEqual(scene().picks,picks); assert.equal(scene().talk.past?.length ?? 0,0);
  assert.ok(!one(talk(root),'v2-talk__history').textContent.includes(t('v2talk.seeNow')));
  root=await mount(); assert.equal(step(root),'topic');
});

test('the top see-now button is hidden only while picking cards; the lower button stays', async () => {
  for (const at of ['topic', 'when', 'size', 'tool', 'shuffle', 'pick']) {
    await env(); setScene('today', when, { talk: { step: at, topic: 'work' } }, null, self);
    const root = await mount();
    assert.equal(step(root), at);
    assert.equal(one(talk(root), 'v2-talk__skip').hidden, at === 'pick', at);
    if (at === 'pick') assert.ok(one(talk(root), 'v2-talk__auto'));
  }
});

test('result tone controls change only the last line, never order, fold, cards or answer content',async ctx=>{
  await env(); const root=await mount(); ctx.mock.timers.enable({apis:['setTimeout']}); questions(root); finish(root,ctx);
  const fold=()=>one(talk(root),'v2-talk__fold');
  const blocks=()=>one(talk(root),'v2-talk__result').children.flatMap(n=>has(n,'v2-talk__fold')?n.children[1].children:[n]);
  const values=()=>Object.fromEntries(blocks().map(n=>[n.getAttribute('data-block'),n.textContent]));
  const before=values(), picks=scene().picks;
  for(const tone of ['honest','short','gentle']) {
    attr(talk(root),'data-tone',tone).click();
    const after=values(); delete after.last; const expected={...before}; delete expected.last;
    assert.deepEqual(after,expected); assert.deepEqual(scene().picks,picks); assert.equal(readTalkTone(),tone);
    assert.deepEqual(fold().children[1].children.map(n=>n.getAttribute('data-block')),['reason','span','size'],tone);
    assert.deepEqual(Object.keys(values()),Object.keys(before),tone);
    assert.equal(attr(talk(root),'data-tone',tone).getAttribute('aria-pressed'),'true');
  }
});

test('a fold opened on the result stays open through a tone tap',async ctx=>{
  await env(); const root=await mount(); ctx.mock.timers.enable({apis:['setTimeout']}); questions(root); finish(root,ctx);
  const fold=()=>one(talk(root),'v2-talk__fold');
  fold().open=true;
  attr(talk(root),'data-tone','short').click();
  assert.equal(fold().open,true);
});

test('without a birth date the tones keep one order and fold nothing',()=>{
  const daily={noScore:true,timeline:[]}, models=['gentle','honest','short'].map(tone=>talkRules({tone},daily));
  for(const model of models) { assert.equal(model.noScore,true); assert.deepEqual(model.order,models[0].order); assert.deepEqual([...model.folded],[]); }
});

test('answers never reach analytics or any network payload during full flow and tone changes',async ctx=>{
  await env(); const calls=[], requests=[], original=fetch;
  globalThis.window={gtag:(...args)=>calls.push(args)};
  globalThis.fetch=async(url,options)=>{requests.push({url:String(url),options});return original(url,options);};
  try {
    const root=await mount(); ctx.mock.timers.enable({apis:['setTimeout']}); questions(root); finish(root,ctx);
    for(const tone of ['honest','short']) attr(talk(root),'data-tone',tone).click();
    // Counts only: each call is an event name with an empty payload.
    assert.deepEqual(calls,['start','skip','skip','finish'].map(name=>['event',`today_talk_${name}`,{}]));
    assert.ok(requests.length>0);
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
  attr(talk(root),'data-topic','body').click();
  assert.deepEqual(one(talk(root),'v2-talk__strip').children.map(n=>n.getAttribute('data-slot')),daily.timeline.map(n=>n.slot));
});

test('the same answer reads differently on three days in a row, and the same on one day, in Korean and Vietnamese',async()=>{
  const echo=async date=>{ const root=await mount(date); attr(talk(root),'data-topic','work').click(); return one(talk(root),'v2-talk__history').textContent; };
  const said=async(locale,date)=>{ await env({locale}); return echo(date); };
  const file=locale=>JSON.parse(readFileSync(new URL(`../content/${locale}/_talk/today-talk.json`,import.meta.url),'utf8'));
  const ko=file('ko'), seen=[];
  for(const date of ['2026-01-02','2026-01-03','2026-01-04']){
    const day=dayWords(ko,date), wordings=[...new Set(['echo.work','echo.work.w2','echo.work.w3'].map(key=>day[key]))];
    const text=await said('ko',date), shown=wordings.filter(sentence=>text.includes(sentence));
    assert.equal(shown.length,1,date); seen.push(shown[0]);
    assert.equal(await said('ko',date),text,date);
    // Vietnamese has no wordings list: the screen picks the key, .w2 or .w3 by day.
    assert.ok((await said('vi',date)).includes(file('vi')[dayWording('echo.work',date)]),date);
  }
  assert.equal(new Set(seen).size,3);
});

test('the talk result shows share, tomorrow and calendar parts behind their flags',async ctx=>{
  await env(); let root=await mount(); ctx.mock.timers.enable({apis:['setTimeout']}); questions(root); finish(root,ctx); ctx.mock.timers.reset();
  assert.equal(one(talk(root),'v2-share-btn') ?? null,null); assert.ok(attr(talk(root),'data-role','tomorrow'));
  _setFlagsForTest({v2Yut:false,v2TodayTalk:true,v2Share:true,v2Calendar:true}); root=await mount(); assert.equal(step(root),'result');
  assert.ok(one(talk(root),'v2-share-btn')); assert.ok(one(talk(root),'v2-cal-btn'));
});

test('a reopened talk result asks whether it was right',async ctx=>{
  await env(); _setFlagsForTest({v2Yut:false,v2TodayTalk:true,v2Revisit:true});
  let root=await mount(); ctx.mock.timers.enable({apis:['setTimeout']}); questions(root); finish(root,ctx);
  ctx.mock.timers.reset();
  assert.equal(one(talk(root),'v2-revisit') ?? null,null);
  root=await mount(); assert.equal(step(root),'result'); assert.ok(talk(root).textContent.includes(t('v2revisit.askQuestion')));
});

test('one thing to try is the first of the third card; a kept one is still asked about once and deleted with settings',async ctx=>{
  await env(); let root=await mount(); ctx.mock.timers.enable({apis:['setTimeout']}); questions(root); finish(root,ctx); ctx.mock.timers.reset();
  const cards=JSON.parse(readFileSync(new URL('../content/ko/_talk/today-cards.json',import.meta.url),'utf8')).cards;
  const trace=judgeToday({...person,when},{tarot:{spread:'today-3',picks:scene().picks.cards}});
  const [,second,third]=trace.tarot.positions;
  assert.ok(attr(talk(root),'data-block','obstacle').children[1].textContent.endsWith(cards[second.card.id][second.reversed?'rev':'up']),'second card names the obstacle');
  const button1=attr(talk(root),'data-todo','0');
  assert.equal(button1.textContent,cards[third.card.id].todo[0],'first of the three');
  assert.equal(attr(talk(root),'data-todo','1')??null,null); assert.equal(button1.getAttribute('aria-pressed'),'false');
  const lead=attr(talk(root),'data-block','todo').textContent;
  assert.ok(lead.includes('할 일이에요.') && !lead.includes('셋 가운데'),'no pick-one sentence');
  assert.equal(readTalkTodo(),null,'showing it saves nothing');
  button1.click();
  assert.equal(button1.getAttribute('aria-pressed'),'true'); assert.equal(scene().talk.todo,0);
  assert.deepEqual([readTalkTodo().index,readTalkTodo().card],[0,third.card.id]);
  const kept=dayWords(JSON.parse(readFileSync(new URL('../content/ko/_talk/today-talk.json',import.meta.url),'utf8')));
  assert.ok(['','.w2','.w3'].some(w=>attr(talk(root),'data-block','todo').textContent.includes(kept[`todo.kept${w}`])));
  root=await mount(); assert.equal(attr(talk(root),'data-todo','0').getAttribute('aria-pressed'),'true');
  // A to-do kept before this screen changed is still asked about.
  localStorage.setItem('lumi:talk:todo',JSON.stringify({date:when,topic:'work',index:1,self,card:third.card.id}));
  root=await mount('2026-01-03'); assert.ok(talk(root).textContent.includes(cards[third.card.id].todo[1]),'later day asks about the card to-do');
  attr(talk(root),'data-reply','done').click();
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

test('only the newest answer and its reply pop in',async()=>{
  await env(); const root=await mount();
  const fresh=()=>one(talk(root),'v2-talk__history').children.filter(n=>n.getAttribute('data-new')!=null).map(n=>n.className);
  attr(talk(root),'data-topic','work').click();
  assert.deepEqual(fresh(),['v2-talk__me','v2-talk__bubble']);
  attr(one(talk(root),'v2-talk__strip'),'data-slot','evening').click();
  assert.deepEqual(fresh(),['v2-talk__me','v2-talk__bubble']);
  // Arrival order: my answer, the reply, then the next question with its controls.
  const delay=n=>Number(/--d:(\d+)ms/.exec(n.getAttribute('style'))[1]);
  const [me,reply]=one(talk(root),'v2-talk__history').children.filter(n=>n.getAttribute('data-new')!=null).map(delay);
  const next=one(talk(root),'v2-talk__active').children.map(delay);
  assert.ok(me<reply && reply<next[0],'one after another');
  assert.ok(next.every(d=>d===next[0]) && next.length>1,'the question and its controls share a turn');
});

test('the tool, shuffle, pick and card turns also arrive one after another',async ctx=>{
  await env(); const root=await mount(); ctx.mock.timers.enable({apis:['setTimeout']});
  const delay=n=>Number(/--d:(\d+)ms/.exec(n.getAttribute('style'))[1]);
  const turn=()=>{
    const said=one(talk(root),'v2-talk__history').children.filter(n=>n.getAttribute('data-new')!=null).map(delay);
    const active=one(talk(root),'v2-talk__active').children.flatMap(n=>String(n.className).startsWith('rc41-reader')?[...n.children]:[n]);
    const next=active.filter(n=>n.getAttribute('data-new')!=null).map(delay);
    assert.ok(said.length && next.length>1,`${step(root)}: something arrives`);
    assert.ok(said[0]<Math.min(...next),`${step(root)}: my answer first`);
    assert.ok(active.every(n=>n.hidden||n.getAttribute('data-new')!=null),`${step(root)}: nothing shown stays still`);
  };
  attr(talk(root),'data-topic','work').click();
  attr(one(talk(root),'v2-talk__strip'),'data-slot','evening').click();
  one(talk(root),'btn--primary').click();
  one(talk(root),'v2-talk__skip-tool').click(); turn();
  shuffle(root); turn();
  pickThree(root); turn();
  flip(root); ctx.mock.timers.tick(3000); one(talk(root),'rc41-next-card').click(); turn();
});

test('every earlier turn stays above the result, also after a reload and a second worry',async ctx=>{
  await env(); let root=await mount(); ctx.mock.timers.enable({apis:['setTimeout']});
  const history=()=>one(talk(root),'v2-talk__history');
  const mineSaid=()=>history().all(n=>has(n,'v2-talk__me')).map(n=>n.textContent);
  attr(talk(root),'data-topic','work').click();
  attr(one(talk(root),'v2-talk__strip'),'data-slot','evening').click();
  one(talk(root),'btn--primary').click();
  one(talk(root),'v2-step__act').click(); ctx.mock.timers.tick(3000);
  const reaction=attr(talk(root),'data-tool-reaction','dice').textContent;
  one(talk(root),'v2-talk__tool-next').click(); shuffle(root);
  const before=history().textContent;
  finish(root,ctx);
  const whole=history().textContent, said=mineSaid();
  assert.ok(whole.startsWith(before),'what was on screen before the cards is still there');
  assert.ok(whole.includes(reaction),'tool reply');
  assert.ok(history().all(n=>has(n,'rc41-reader')).length===3,'three card turns');
  assert.equal(history().all(n=>has(n,'rc41-next-card')).length,0);
  assert.ok(said.includes(t('v2talk.showResult')));
  ctx.mock.timers.reset(); root=await mount();
  assert.equal(step(root),'result'); assert.deepEqual(mineSaid(),said); assert.ok(history().textContent.includes(reaction));
  // Another worry: the first conversation and its result stay above the new one.
  one(talk(root),'v2-talk__again').click();
  assert.deepEqual(mineSaid().slice(0,said.length),said); assert.ok(one(history(),'v2-talk__result'));
  attr(talk(root),'data-topic','money').click();
  attr(one(talk(root),'v2-talk__strip'),'data-slot','night').click(); one(talk(root),'v2-talk__skip-size').click();
  root=await mount(); assert.equal(step(root),'result');
  assert.deepEqual(mineSaid().slice(0,said.length),said); assert.ok(mineSaid().includes(t('v2talk.again')));
  assert.equal(history().all(n=>has(n,'v2-talk__result')).length,1);
});

test('see now keeps what was already said',async()=>{
  await env(); let root=await mount();
  attr(talk(root),'data-topic','work').click(); one(talk(root),'v2-talk__skip').click();
  root=await mount(); assert.equal(step(root),'result');
  const text=one(talk(root),'v2-talk__history').textContent;
  for(const key of ['v2talk.topicQuestion','v2talk.whenQuestion','v2talk.seeNow']) assert.ok(text.includes(t(key)),key);
  // Mock: the first topic question also says to tap a picture, in the same bubble.
  assert.ok(text.includes(`${t('v2talk.topicQuestion')} ${t('v2talk.topicTap')}`));
  assert.doesNotMatch(text,new RegExp(t('v2talk.sizeSkipReply')));
});

test('a saved tone is the initial choice in the result',async ctx=>{
  await env(); saveTalkTone('short'); const root=await mount(); ctx.mock.timers.enable({apis:['setTimeout']}); questions(root); finish(root,ctx);
  assert.equal(attr(talk(root),'data-tone','short').getAttribute('aria-pressed'),'true');
});

test('Settings offers the saved talk tone, and no row when the talk is off',()=>{
  const on=settingsHtml({talkTone:'honest'});
  assert.equal(on.match(/data-tone="/g).length,3);
  assert.match(on,/data-tone="honest" aria-pressed="true"/);
  assert.doesNotMatch(settingsHtml({}),/data-tone=/);
});

test('the result headings are not hidden under the sticky talk bar when they are scrolled to',()=>{
  const source=readFileSync(new URL('./screens/v2-today-talk.js',import.meta.url),'utf8');
  assert.match(source,/\.v2-talk__result \.t-h2[^{}]*\{ scroll-margin-top:80px; \}/);
});
