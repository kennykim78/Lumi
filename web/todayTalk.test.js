import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { talkRules, sizeLevel, restoreTalk, todayToolOpened, todayTodo, todoSide, CARD_TODO_TAGS, TOPIC_TODO_TAGS, TALK_STEPS, TALK_TOPICS, TALK_TONES } from './todayTalk.js';
import { dayWording, withWordings } from './friendTalk.js';
import { generateDaily } from '../engine/fortune.js';
import { judgeToday } from '../engine/judge.js';
import { deckOrder } from '../engine/tarot2/spread.js';

const pack = JSON.parse(readFileSync(new URL('../content/ko/_talk/today-talk.json', import.meta.url), 'utf8'));

test('tool follows size, precedes shuffle, restores only the matching record and is skipped on again', () => {
  assert.deepEqual(TALK_STEPS.slice(2,5), ['size','tool','shuffle']);
  for (const id of ['dice','pendulum','crystal','almanac']) {
    const record = {tool:{id,opened:true}};
    const state = restoreTalk({step:'tool'},record,null,[]);
    assert.equal(state.step,'tool'); assert.equal(todayToolOpened(record,id),true);
    assert.equal(todayToolOpened(record,'different'),false);
    assert.equal(todayToolOpened({tool:{id,opened:false}},id),false);
    assert.equal('tool' in state,false);
  }
  assert.equal(restoreTalk({step:'tool',again:true},{picks:{},progress:{step:4}},null,[]).step,'result');
  assert.equal(restoreTalk({step:'tool'},{picks:{}},null,[]).step,'read');
});

test('talk content keys and placeholders match in Korean and Vietnamese', () => {
  const vi = JSON.parse(readFileSync(new URL('../content/vi/_talk/today-talk.json',import.meta.url),'utf8'));
  // Day wordings are Korean only for now; Vietnamese shows the base sentence.
  // So are the approved-mock lines below; the screen skips them when the pack has none.
  // Known gap, as in tools/vi-content-parity.test.mjs: result chart lines added in ko only
  // (Vietnam paused by Kenny 12/22). Exact keys; remove them on resume.
  const KO_ONLY = ['chart.end.caution', 'chart.end.good', 'chart.numbers.mark', 'chart.numbers.title',
    'chart.saju.branch', 'chart.saju.say', 'chart.saju.stem', 'chart.saju.title',
    'chart.span.day', 'chart.span.month', 'chart.span.say', 'chart.span.title', 'chart.span.year',
    'chart.star.air', 'chart.star.earth', 'chart.star.fire', 'chart.star.title', 'chart.star.water',
    'chart.week.say', 'chart.week.title', 'noVerdict', 'why.saju',
    'chart.saju.say.care', 'chart.span.say.care', 'chart.week.say.care',
    'todo.tag.check', 'todo.tag.keep', 'todo.tag.less', 'todo.tag.start',
    // Yut days are Korea only.
    'yut.filled.hello', 'yut.nobirth.fine', 'yut.nobirth.opening'];
  for (const key of KO_ONLY) assert.ok(key in pack && !(key in vi), `${key}: listed as ko only`);
  const bases = Object.keys(pack).filter(key => !KO_ONLY.includes(key) && !/\.w[23]$|^(sizeSay|sizeEcho|sizeDay|auto|fold)\./.test(key));
  assert.deepEqual(bases.sort(),Object.keys(vi).filter(key => !/\.w[23]$/.test(key)).sort());
  for (const key of bases) {
    assert.deepEqual([...pack[key].matchAll(/\{\w+\}/g)].map(m=>m[0]).sort(), [...vi[key].matchAll(/\{\w+\}/g)].map(m=>m[0]).sort(),key);
    if (key.startsWith('tool.')) { assert.match(pack[key],/[요까][.!?]$/); assert.match(vi[key],/[.!?]$/); }
  }
});

test('every varied Korean sentence differs on three days in a row and keeps its placeholders', () => {
  // day.* is not varied: Kenny approved one exact verdict line per value (order 12/24 09:56, item 2).
  const varied = /^(opening|echo|slot|answer|size|join|last|ask)\.|^(why|why\.none|unchanged|todo\.kept|again\.intro|tool\.(handover|echo|echoDay|signal|result|diceFixed)|shuffle\.(think|enough))$/;
  const holders = text => [...text.matchAll(/\{\w+\}/g)].map(m => m[0]).sort();
  const bases = Object.keys(pack).filter(key => !/\.w[23]$/.test(key) && varied.test(key));
  assert.equal(bases.length, 58);
  assert.deepEqual(['good', 'mid', 'caution'].map(band => pack[`day.${band}`]),
    ['오늘은 좋은 편이에요.', '오늘은 보통이에요.', '오늘은 주의가 필요해요.']);
  assert.deepEqual(Object.keys(pack).filter(key => /\.w[23]$/.test(key)).sort(), withWordings(bases).filter(key => !bases.includes(key)).sort());
  for (const key of bases) {
    // The run crosses a month end and a year end.
    const days = ['2025-12-30', '2025-12-31', '2026-01-01', '2026-01-02'].map(when => pack[dayWording(key, when)]);
    assert.equal(new Set(days.slice(0, 3)).size, 3, key);
    assert.equal(new Set(days.slice(1)).size, 3, key);
    for (const text of days) assert.deepEqual(holders(text), holders(pack[key]), key);
  }
});

const daily = (score, band = 'neutral') => ({ favor: band && { band }, scores: { overall: score }, timeline: [
  { slot: 'morning', score: 33 }, { slot: 'afternoon', score: 66 },
  { slot: 'evening', score: 67 }, { slot: 'night', score: 67 },
] });

test('all 15 topic/band answers and 9 size/level sentences exist; boundary scores use toBand', () => {
  const answers = new Set(), sizes = new Set();
  for (const topic of TALK_TOPICS) for (const score of [1,33,34,66,67,100]) {
    const model = talkRules({topic},daily(score)); answers.add(model.answer);
    assert.equal(model.band, score < 34 ? 'caution' : score < 67 ? 'mid' : 'good');
    // why.saju is not in the pack yet: its words are not approved, so the line is not drawn.
    for (const key of [model.opening,model.obstacle,model.join,model.size,model.unchanged,model.last]) assert.equal(typeof pack[key], 'string', key);
  }
  for (const topic of TALK_TOPICS) for (const band of ['good','neutral','caution']) answers.add(talkRules({topic},daily(50,band)).answer);
  for (const size of [1,2,3,4,5]) for (const slot of ['morning','afternoon','evening']) {
    const model = talkRules({size,slot},daily(70)); sizes.add(model.size); assert.ok(pack[model.size]);
  }
  assert.equal(answers.size,15); assert.equal(sizes.size,9);
  assert.equal(sizeLevel(2),'small'); assert.equal(sizeLevel(3),'medium'); assert.equal(sizeLevel(4),'large');
  assert.equal(talkRules({size:null},daily(1)).size,'size.none');
  assert.throws(()=>sizeLevel(6)); assert.throws(()=>sizeLevel(NaN));
});

test('best slot ties keep timeline order; chosen time changes only the size level and mark', () => {
  const a = talkRules({topic:'people',slot:'morning',size:4},daily(70),'align');
  const b = talkRules({topic:'people',slot:'evening',size:4},daily(70),'align');
  assert.equal(a.best,'evening'); assert.equal(a.answer,b.answer);
  assert.equal(a.size,'size.large.caution'); assert.equal(b.size,'size.large.good');
  assert.equal(a.chosen,'morning'); assert.equal(b.chosen,'evening');
  assert.equal(talkRules({slot:'invalid'},daily(70)).chosen,null);
});

test('answer and face follow the saju verdict, not the score; no verdict never reads as a normal day', () => {
  for (const [band, mood, face] of [['good','good','good'],['smooth','good','good'],['neutral','mid','normal'],['caution','caution','caution'],['hard','caution','caution']]) {
    for (const score of [10, 90]) {
      const model = talkRules({topic:'people'},daily(score,band));
      assert.equal(model.answer,`answer.people.${mood}`); assert.equal(model.face,face);
      assert.equal(talkRules({},daily(score,band)).answer,`day.${mood}`);
    }
  }
  const none = talkRules({},daily(50,null));
  assert.equal(none.answer,'nobirth.day'); assert.equal(none.face,null);
  assert.throws(()=>talkRules({},daily(50,'odd')),/unknown favor band/);
  assert.throws(()=>talkRules({},{...daily(50),favor:undefined}),/favor required/);
  assert.equal(todayTodo(['a','b','c']),'a');
});

test('with a birth date the tone changes only the last sentence; order and fold are fixed', () => {
  const models = TALK_TONES.map(tone=>talkRules({tone,topic:'work',size:3},daily(50),'cross'));
  for (const model of models) {
    const {tone,last,...content} = model;
    const {tone:t0,last:l0,...expected} = models[0];
    assert.deepEqual(content,expected);
  }
  assert.deepEqual(models[0].order,['cards','answer','basis','week','timeline','obstacle','why','unchanged','todo','reason','span','size','last']);
  assert.deepEqual([...models[0].folded],['reason','span','size']);
  assert.equal(new Set(models.map(m=>m.last)).size,3);
  assert.match(pack[talkRules({},daily(70),'align').join],/^카드의 조언도 점수와 비슷해요\.$/);
  assert.match(pack[talkRules({},daily(70),'cross').join],/^다만/);
  assert.throws(()=>talkRules({},daily(70),'other'));
  assert.throws(()=>talkRules({},null));
});

test('scene restoration handles completion, partial picks, legacy results and invalid phone data', () => {
  assert.equal(restoreTalk(null,{},null,daily(50).timeline).step,'topic');
  assert.equal(restoreTalk(null,{},'honest',daily(50).timeline).step,'topic');
  assert.equal(restoreTalk({step:'result',topic:'work'},{picks:{}},'short',daily(50).timeline).step,'result');
  assert.equal(restoreTalk({step:'pick'},{picks:{}},null,[]).step,'read');
  assert.equal(restoreTalk(null,{selection:{slots:[4]}},null,[]).step,'pick');
  assert.equal(restoreTalk(null,{picks:{},progress:{step:4}},null,[]).step,'legacy');
  const restored = restoreTalk({step:'nonsense',tone:'bad',size:8,topic:'bad',card:99,slot:'bad'},{},null,[]);
  assert.equal(restored.step,'topic'); assert.equal(restored.size,null); assert.equal(restored.card,2);
  assert.equal(restored.topic,null); assert.equal(restored.slot,null);
});

test('450 answer combinations preserve actual daily values, deck order and card judgment', () => {
  const disk = name => JSON.parse(readFileSync(new URL(`../content/ko/${name}.json`,import.meta.url),'utf8'));
  const fortune = { fragments:disk('fortune'), actions:disk('actions'), lucky:disk('lucky'), timeline:disk('timeline') };
  const person = {birth:'1990-05-17',hour:10}; const when = '2026-01-02';
  const computed = { ...generateDaily(person,when,fortune), favor: judgeToday({...person,when},{}).today.favor };
  const order = deckOrder('p:1990-05-17',when);
  const trace = judgeToday({...person,when},{tarot:{spread:'today-3',picks:order.slice(0,3)}});
  const before = JSON.stringify({computed,order,trace});
  let count = 0;
  for (const topic of TALK_TOPICS) for (const tone of TALK_TONES) for (const size of [null,1,2,3,4,5]) for (const slot of [null,...computed.timeline.map(t=>t.slot)]) {
    talkRules({topic,tone,size,slot},computed,trace.final.agree); count += 1;
    assert.equal(JSON.stringify({computed,order,trace}),before);
  }
  assert.equal(count,450);
});

test('presentation sources add no clock/random/analytics and copy keys have Korean/Vietnamese parity', () => {
  for (const path of ['./todayTalk.js','./screens/v2-today-talk.js']) {
    const source = readFileSync(new URL(path,import.meta.url),'utf8');
    assert.doesNotMatch(source,/Date\s*\(|Date\.now|performance\.now|Math\.random|sendBeacon|\bgtag\s*\(/);
    // The screen may only count events: every call names an event and passes nothing else.
    for (const call of source.match(/\btrack\w*\([^)]*\)/g) || []) assert.match(call,/^track\(EVENTS\.TODAY_TALK_[A-Z_]+\)$/);
    if (path === './todayTalk.js') assert.doesNotMatch(source,/from\s+['"][^'"]*analytics/);
    assert.doesNotMatch(source,/#[0-9a-f]{3,8}\b|rgba?\s*\(/i);
  }
  const keys = value => Object.entries(value).flatMap(([key,val])=>typeof val==='object' ? keys(val).map(k=>`${key}.${k}`) : [key]).sort();
  const ko = JSON.parse(readFileSync(new URL('../i18n/ko.json',import.meta.url),'utf8')).v2talk;
  const vi = JSON.parse(readFileSync(new URL('../i18n/vi.json',import.meta.url),'utf8')).v2talk;
  assert.deepEqual(keys(ko),keys(vi));
  assert.ok(Object.values(pack).every(text=>typeof text==='string' && !text.includes('·')));
});

test('every to-do carries the tag of approved tables 1 and 2, and the tag picks the side read first', () => {
  const cards = JSON.parse(readFileSync(new URL('../content/ko/_talk/today-cards.json', import.meta.url), 'utf8')).cards;
  assert.deepEqual(Object.keys(CARD_TODO_TAGS), Object.keys(cards));
  assert.deepEqual(Object.keys(TOPIC_TODO_TAGS), Object.keys(pack).filter(key => /^todo\.[a-z]+\.\d$/.test(key)).map(key => key.slice(5)));
  // Lines read off the approved table, one of each tag.
  assert.deepEqual(['fool', 'high_priestess', 'strength', 'hanged_man', 'chariot', 'world'].map(id => CARD_TODO_TAGS[id]),
    ['start', 'check', 'less', 'keep', 'start', 'keep']);
  const count = map => ['start', 'keep', 'less', 'check'].map(tag => Object.values(map).filter(value => value === tag).length);
  assert.deepEqual(count(CARD_TODO_TAGS), [6, 4, 3, 9]);
  assert.deepEqual(count(TOPIC_TODO_TAGS), [6, 5, 4, 3]);
  assert.deepEqual(['start', 'keep', 'less', 'check'].map(todoSide), ['help', 'help', 'care', 'care']);
  assert.deepEqual(['start', 'keep', 'less', 'check'].map(tag => pack[`todo.tag.${tag}`]), ['시작하기', '이어 가기', '줄이기', '확인하기']);
});
