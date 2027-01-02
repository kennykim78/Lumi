// Today talk additions (v2TodayExtras): real handlers and storage with a mini DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { initI18n, t } from './i18nClient.js';
import { _resetV2Cache } from './v2Pack.js';
import { _resetFlags, _setFlagsForTest, flag } from './flags.js';
import { renderV2TodaySteps } from './screens/v2-today-steps.js';
import { readAction, setScene, _resetMemory } from './actionStore.js';
import { stampOf } from './selfStamp.js';
import { readTalkTodo, saveTalkTodo } from './settingsStore.js';
import { dayWording } from './friendTalk.js';
import { EXTRAS_KEY, drawerThing, isBirthday, localDate, noteVisit, readExtras, specialDay, takeEveningAsk, termOn } from './todayExtras.js';

const words = JSON.parse(readFileSync(new URL('../content/ko/_talk/today-extras.json', import.meta.url), 'utf8'));
const person = { birth: '1990-05-17', hour: 10 }, when = '2026-01-02', self = stampOf(person, person.cal);
const has = (node, cls) => node.className?.split(' ').includes(cls);
const one = (root, cls) => root.find(node => has(node, cls));
const attr = (root, key, value) => root.find(node => node.getAttribute(key) === value);
const flush = () => new Promise(resolve => setTimeout(resolve, 0));
const talk = root => one(root, 'v2-talk');
const said = root => talk(root).textContent;
function storage() {
  const map = new Map();
  return { get length() { return map.size; }, key: i => [...map.keys()][i] ?? null, getItem: key => map.get(key) ?? null,
    setItem: (key, v) => map.set(key, String(v)), removeItem: key => map.delete(key) };
}
async function env({ extras = true } = {}) {
  installEnv(); globalThis.localStorage = storage();
  _resetMemory(); _resetV2Cache(); _resetFlags();
  _setFlagsForTest({ v2TodayTalk: true, v2TodayExtras: extras });
  await initI18n('ko');
}
async function mount(date = when, who = person) {
  const root = renderV2TodaySteps(who, date);
  for (let i = 0; i < 4; i += 1) await flush();
  return root;
}
function toPick(root) {
  attr(talk(root), 'data-topic', 'work').click();
  attr(one(talk(root), 'v2-talk__strip'), 'data-slot', 'evening').click();
  one(talk(root), 'v2-talk__skip-size').click(); one(talk(root), 'v2-talk__skip-tool').click();
  one(talk(root), 'v2-talk__pile').click(); one(talk(root), 'v2-talk__shuffled').click();
  for (const slot of ['0', '1', '2']) attr(talk(root), 'data-slot', slot).click();
  one(talk(root), 'v2-talk__picked').click();
}
const flip = root => one(one(talk(root), 'v2-talk__active'), 'rc41-flip').click();
function finish(root, ctx) {
  for (let i = 0; i < 2; i += 1) { flip(root); ctx.mock.timers.tick(3000); one(talk(root), 'rc41-next-card').click(); }
  flip(root); ctx.mock.timers.tick(3000); one(talk(root), 'v2-talk__done').click();
}
const talkWords = JSON.parse(readFileSync(new URL('../content/ko/_talk/today-talk.json', import.meta.url), 'utf8'));
// The first date of 2026 whose wording of "why" is not the base sentence.
function rewordedDay() {
  for (let d = Date.UTC(2026, 0, 1); d < Date.UTC(2026, 11, 31); d += 86400000) {
    const date = new Date(d).toISOString().slice(0, 10);
    if (dayWording('why', date) === 'why.w3') return date;
  }
  return null;
}

test('money as the topic: the shuffle line uses the short name', async () => {
  await env();
  const root = await mount(when, {});
  attr(talk(root), 'data-topic', 'money').click();
  attr(one(talk(root), 'v2-talk__strip'), 'data-slot', 'evening').click();
  one(talk(root), 'v2-talk__skip-size').click(); one(talk(root), 'v2-talk__skip-tool').click();
  one(talk(root), 'v2-talk__pile').click();
  const hint = one(talk(root), 'v2-talk__hint').textContent;
  assert.match(hint, /돈에 관/);
  assert.equal(hint.includes(t('v2talk.topic.money')), false, hint);
});

test('without a birth date the reason never names a score, whatever the day', async ctx => {
  await env();
  const date = rewordedDay(), root = await mount(date, {}); addClassList(); toPick(root);
  ctx.mock.timers.enable({ apis: ['setTimeout'] }); finish(root, ctx); ctx.mock.timers.reset();
  const base = talkWords.why.replace('{topic}', t('v2talk.topic.work')).replace('{slot}', t('today.slot.evening'));
  const why = attr(talk(root), 'data-block', 'why').textContent;
  assert.ok(why.includes(base), why);
});

// A date in 2026 on which the drawer gives this thing.
function dayWith(thing) {
  for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2026, 11, 31); t += 86400000) {
    const date = new Date(t).toISOString().slice(0, 10);
    if (drawerThing(date) === thing) return date;
  }
  return null;
}

test('flag defaults off: the talk keeps its own first question, has no additions and stores nothing new', async ctx => {
  await env({ extras: false });
  _resetFlags(); assert.equal(flag('v2TodayExtras'), false); _setFlagsForTest({ v2TodayTalk: true });
  const original = fetch, urls = [];
  globalThis.fetch = async (...args) => { urls.push(String(args[0])); return original(...args); };
  const root = await mount();
  assert.equal(said(root).includes(words['week.5']), false);
  toPick(root);
  assert.equal(one(talk(root), 'v2-talk__guess'), null);
  ctx.mock.timers.enable({ apis: ['setTimeout'] }); finish(root, ctx); ctx.mock.timers.reset();
  assert.equal(one(talk(root), 'v2-talk__asks'), null);
  assert.equal(attr(talk(root), 'data-block', 'drawer'), null);
  assert.equal(urls.some(url => url.includes('today-extras')), false);
  assert.equal(localStorage.getItem(EXTRAS_KEY), null);
  const saved = readAction('today', when, null, self).talk;
  for (const key of ['guess', 'back', 'eve', 'drawer']) assert.equal(key in saved, false, key);
});

test('the first question follows the weekday and reading again keeps the original one', async ctx => {
  await env(); let root = await mount();
  assert.ok(said(root).includes(words['week.5']), '2026-01-02 is a Friday');
  toPick(root);
  ctx.mock.timers.enable({ apis: ['setTimeout'] }); finish(root, ctx); ctx.mock.timers.reset();
  assert.ok(said(root).includes(words['week.5']), 'kept in the conversation above the result');
  one(talk(root), 'v2-talk__again').click();
  const bubbles = said(root).split(words['week.5']).length - 1;
  assert.equal(bubbles, 1);
});

test('a first question that already says what to tap is not followed by the tap line', async () => {
  await env();
  const text = said(await mount('2027-01-19'));
  assert.ok(text.includes(words['week2.2']), 'a second-set Tuesday');
  assert.equal(text.includes(t('v2talk.topicTap')), false);
});

test('the approved first questions alternate week by week, Monday to Sunday', async () => {
  await env();
  const asked = async date => said(await mount(date));
  // Solar-term days ask their own question, so several weeks are read.
  for (const [monday, set, other] of [['2026-02-09', 'week', 'week2'], ['2026-02-23', 'week', 'week2'], ['2026-12-28', 'week', 'week2'],
    ['2026-02-16', 'week2', 'week'], ['2026-03-02', 'week2', 'week'], ['2027-01-04', 'week2', 'week']]) {
    for (let i = 0; i < 7; i += 1) {
      const date = new Date(Date.parse(`${monday}T00:00:00Z`) + i * 86400000).toISOString().slice(0, 10);
      if (specialDay(person, date, { seventh: null })) continue;
      localStorage.removeItem(EXTRAS_KEY);
      const text = await asked(date), day = (i + 1) % 7;
      assert.ok(text.includes(words[`${set}.${day}`]), `${date} asks ${set}.${day}`);
      assert.equal(text.includes(words[`${other}.${day}`]), false, `${date} does not ask ${other}.${day}`);
    }
  }
});

test('a guess before the first card is answered after it, replays after a reload and is optional', async ctx => {
  await env(); let root = await mount(); toPick(root);
  assert.ok(said(root).includes(words['guess.ask']));
  attr(talk(root), 'data-guess-choice', 'bad').click();
  assert.equal(attr(talk(root), 'data-guess-choice', 'good'), null);
  assert.ok(said(root).includes(words['guess.turn']));
  ctx.mock.timers.enable({ apis: ['setTimeout'] }); flip(root); ctx.mock.timers.tick(3000);
  assert.ok(said(root).includes(words['guess.badSay']));
  one(talk(root), 'rc41-next-card').click();
  assert.equal(said(root).split(words['guess.ask']).length - 1, 1, 'only the first card asks');
  assert.equal(said(root).split(words['guess.badSay']).length - 1, 1);
  ctx.mock.timers.reset();
  root = await mount();
  assert.ok(said(root).includes(words['guess.badSay']));

  await env(); root = await mount(); toPick(root);
  ctx.mock.timers.enable({ apis: ['setTimeout'] }); flip(root); ctx.mock.timers.tick(3000); ctx.mock.timers.reset();
  assert.equal(attr(talk(root), 'data-guess-choice', 'good'), null);
  assert.equal(said(root).includes(words['guess.goodSay']) || said(root).includes(words['guess.badSay']), false);
});

for (const lang of ['en', 'ja', 'ru', 'zh-Hans', 'vi']) test(`${lang}: the additions show with no Korean text`, async ctx => {
  await env(); await initI18n(lang); _resetV2Cache();
  const root = await mount(); toPick(root);
  ctx.mock.timers.enable({ apis: ['setTimeout'] }); finish(root, ctx); ctx.mock.timers.reset();
  assert.ok(attr(talk(root), 'data-ask', 'why'), 'the questions under the result stand');
  for (const k of ['why', 'how', 'must']) attr(talk(root), 'data-ask', k).click();
  assert.doesNotMatch(said(root), /[가-힣]|\{[a-zA-Z]+\}/);
});

test('three questions under the result answer once each and stay after a reload and another reading', async ctx => {
  await env(); let root = await mount(); toPick(root);
  ctx.mock.timers.enable({ apis: ['setTimeout'] }); finish(root, ctx); ctx.mock.timers.reset();
  for (const k of ['why', 'how', 'must']) attr(talk(root), 'data-ask', k).click();
  assert.equal(attr(talk(root), 'data-ask', 'why'), null);
  assert.ok(said(root).includes(words['back.whySaju']) || said(root).includes(words['back.whyOpen']));
  assert.ok(said(root).includes('부터 해 보세요.'));
  assert.ok(said(root).includes(words['back.mustSay']));
  root = await mount();
  assert.ok(said(root).includes(words['back.mustSay']));
  assert.equal(attr(talk(root), 'data-ask', 'must'), null);
  one(talk(root), 'v2-talk__again').click(); attr(talk(root), 'data-topic', 'money').click();
  attr(one(talk(root), 'v2-talk__strip'), 'data-slot', 'night').click(); one(talk(root), 'v2-talk__skip-size').click();
  assert.equal(said(root).split(words['back.mustSay']).length - 1, 1, 'the first round keeps its answer');
  assert.ok(attr(talk(root), 'data-ask', 'must'), 'the new reading can be asked again');
});

test('without a birth date the answers claim no score', async ctx => {
  await env(); const who = {}; const root = await mount(when, who);
  // The no-birth result marks its invite box with classList, which the mini DOM does not have.
  Object.defineProperty(Object.getPrototypeOf(document.createElement('div')), 'classList',
    { configurable: true, get() { return { add: name => { this.className = `${this.className} ${name}`; } }; } });
  toPick(root);
  ctx.mock.timers.enable({ apis: ['setTimeout'] }); finish(root, ctx); ctx.mock.timers.reset();
  attr(talk(root), 'data-ask', 'why').click(); attr(talk(root), 'data-ask', 'how').click();
  assert.ok(said(root).includes(words['back.whyNo']));
  assert.ok(said(root).includes(words['back.howThree']));
});

test('evening: asked once, the same day, only about a to-do picked before six; an answer clears the later question', async () => {
  await env();
  const day = '2026-03-10', at = hour => new Date(2026, 2, 10, hour);
  const todo = { date: day, topic: 'work', index: 0, self };
  const pick = hour => localStorage.setItem(EXTRAS_KEY, JSON.stringify({ pick: { date: day, hour, self } }));
  assert.equal(localDate(at(20)), day);
  pick(12); assert.equal(takeEveningAsk(day, self, todo, at(17)), false);
  assert.equal(takeEveningAsk(day, self, todo, at(18)), true);
  assert.equal(takeEveningAsk(day, self, todo, at(19)), false, 'once');
  pick(18); assert.equal(takeEveningAsk(day, self, todo, at(20)), false, 'picked after six');
  pick(12); assert.equal(takeEveningAsk(day, self, todo, new Date(2026, 2, 11, 20)), false, 'next day');
  assert.equal(takeEveningAsk(day, self, null, at(20)), false);
});

test('evening question stands above the result and its answer is not asked again', async ctx => {
  const today = '2026-03-10';
  ctx.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 2, 10, 12).getTime() });
  await env(); let root = await mount(today); toPick(root);
  ctx.mock.timers.reset();
  ctx.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: new Date(2026, 2, 10, 12).getTime() });
  finish(root, ctx);
  attr(talk(root), 'data-todo', '0').click();
  assert.equal(readExtras().pick.hour, 12);
  ctx.mock.timers.reset();
  ctx.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 2, 10, 20).getTime() });
  root = await mount(today);
  const active = one(talk(root), 'v2-talk__active');
  const names = Array.from(active.children, node => node.className);
  assert.ok(names.indexOf('v2-talk__reply') < names.indexOf('v2-talk__result'));
  assert.ok(said(root).includes('오늘 고르신 일은'));
  attr(talk(root), 'data-reply', 'done').click();
  assert.equal(readTalkTodo(), null);
  attr(talk(root), 'data-todo', '0').click();
  assert.equal(readTalkTodo(), null, 'tapping the same to-do again does not queue a later question');
  one(talk(root), 'v2-talk__restart').click();
  assert.equal(readAction('today', today, null, self).talk.eve.answer, 'done', 'starting over keeps the answer');
});

test('reading again after the evening answer: the question stays once, above the first result', async ctx => {
  const today = '2026-03-10';
  ctx.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 2, 10, 12).getTime() });
  await env(); let root = await mount(today); toPick(root);
  ctx.mock.timers.reset();
  ctx.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: new Date(2026, 2, 10, 12).getTime() });
  finish(root, ctx);
  attr(talk(root), 'data-todo', '0').click();
  ctx.mock.timers.reset();
  ctx.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 2, 10, 20).getTime() });
  root = await mount(today);
  attr(talk(root), 'data-reply', 'done').click();
  one(talk(root), 'v2-talk__again').click();
  const asked = () => said(root).split('오늘 고르신 일은').length - 1;
  assert.equal(asked(), 1, 'while the second reading is asked');
  one(talk(root), 'v2-talk__skip').click();
  assert.equal(asked(), 1, 'with the second result');
  const active = one(talk(root), 'v2-talk__active');
  assert.equal(Array.from(active.children, node => node.className).includes('v2-talk__reply'), false);
  assert.ok(one(talk(root), 'v2-talk__history').textContent.includes('오늘 고르신 일은'));
});

const addClassList = () =>Object.defineProperty(Object.getPrototypeOf(document.createElement('div')), 'classList',
  { configurable: true, get() { return { add: name => { this.className = `${this.className} ${name}`; } }; } });

test('the candy and the key rock with the same motion as the letter', async () => {
  const { STYLES } = await import('./screens/v2-today-extras.js');
  const rule = start => STYLES.split('\n').find(row => row.startsWith(`${start} {`));
  const motion = 'animation:art-rock 4s ease-in-out infinite';
  assert.ok(rule('.v2-talk__thing .talk-env').includes(motion));
  assert.ok(rule('.v2-talk__thing img').includes(motion));
});

test('after the evening answer the kept note and the saved to-do agree', async ctx => {
  const today = '2026-03-10', at = hour => new Date(2026, 2, 10, hour).getTime();
  // Without a birth date three to-dos are offered. "early" picks the second one before answering.
  for (const early of [false, true]) {
    ctx.mock.timers.enable({ apis: ['Date'], now: at(12) });
    await env(); addClassList(); let root = await mount(today, {}); toPick(root);
    ctx.mock.timers.reset();
    ctx.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: at(12) });
    finish(root, ctx);
    attr(talk(root), 'data-todo', '0').click();
    ctx.mock.timers.reset();
    ctx.mock.timers.enable({ apis: ['Date'], now: at(20) });
    root = await mount(today, {});
    const note = () => attr(one(talk(root), 'v2-talk__todo'), 'role', 'status').textContent;
    assert.notEqual(note(), '');
    if (early) attr(talk(root), 'data-todo', '1').click();
    attr(talk(root), 'data-reply', 'done').click();
    if (!early) {
      assert.equal(note(), '', 'nothing is promised for the answered to-do');
      assert.equal(readTalkTodo(), null);
      attr(talk(root), 'data-todo', '1').click();
    }
    assert.notEqual(note(), '');
    assert.equal(readTalkTodo().index, 1, 'the other to-do is asked about later');
    attr(talk(root), 'data-todo', '0').click();
    assert.equal(note(), '');
    assert.equal(readTalkTodo(), null);
    root = await mount(today, {});
    assert.equal(note(), '', 'still nothing promised after a reload');
    ctx.mock.timers.reset();
  }
});

test('a birth date added after the result: the reason no longer says there is none', async ctx => {
  await env(); let root = await mount(when, {}); addClassList(); toPick(root);
  ctx.mock.timers.enable({ apis: ['setTimeout'] }); finish(root, ctx); ctx.mock.timers.reset();
  attr(talk(root), 'data-ask', 'why').click();
  assert.ok(said(root).includes(words['back.whyNo']));
  root = await mount(when, person);
  assert.ok(said(root).includes(words['back.whyFilled']));
  assert.equal(said(root).includes('생년월일이 없어서'), false);
  assert.ok(words['back.whyNo'].startsWith(words['back.whyFilled']), 'no new wording');
});

test('special days: one extra line before the opening, birthday over seventh visit over solar term', async () => {
  assert.equal(termOn('2027-01-05'), 0);
  assert.equal(termOn('2027-01-06'), null);
  assert.equal(isBirthday(person, '2026-05-17'), true);
  assert.equal(isBirthday(person, '2026-05-18'), false);
  assert.equal(isBirthday({ birth: '2000-02-29' }, '2026-02-28'), true);
  assert.equal(isBirthday({ birth: '2000-02-29' }, '2028-02-28'), false);
  assert.equal(isBirthday({}, '2026-05-17'), false);
  // Lunar new year's day 2026 is 17 February.
  const lunar = { birth: '1990-01-27', cal: { cal: 'lunar', lunar: '1990-01-01' } };
  assert.equal(isBirthday(lunar, '2026-02-17'), true);
  assert.equal(isBirthday(lunar, '2026-01-27'), false);
  assert.deepEqual(specialDay(person, '2026-05-17', { seventh: '2026-05-17' }), { kind: 'birth' });
  assert.deepEqual(specialDay(person, '2027-01-05', { seventh: '2027-01-05' }), { kind: 'seven' });
  assert.deepEqual(specialDay(person, '2027-01-05', {}), { kind: 'term', term: 0 });

  await env(); const root = await mount('2027-01-05');
  assert.ok(said(root).includes('「소한」'));
  assert.ok(said(root).includes(words['day.termQ']));
  assert.ok(said(root).indexOf('「소한」') < said(root).indexOf(words['day.termQ']));
  assert.equal(said(root).includes(words['week.2']), false);
});

test('the seventh visited day counts days, not openings', async () => {
  await env();
  for (let d = 1; d <= 6; d += 1) { noteVisit(`2026-04-0${d * 1}`); noteVisit(`2026-04-0${d * 1}`); }
  assert.equal(readExtras().days, 6);
  assert.equal(noteVisit('2026-04-20').seventh, '2026-04-20');
  assert.equal(noteVisit('2026-04-20').days, 7);
  assert.equal(noteVisit('2026-04-21').seventh, '2026-04-20');
});

test('the drawer opens one day a week and gives the thing decided by the date', async ctx => {
  for (let week = 0; week < 52; week += 1) {
    const days = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2025, 11, 29 + week * 7 + i)).toISOString().slice(0, 10));
    assert.equal(days.filter(date => drawerThing(date)).length, 1, days[0]);
  }
  for (const thing of ['candy', 'key', 'letter']) {
    await env(); const date = dayWith(thing); assert.ok(date, thing);
    let root = await mount(date, person);
    one(talk(root), 'v2-talk__skip').click();
    const drawer = one(talk(root), 'v2-talk__drawer');
    assert.equal(drawer.getAttribute('aria-expanded'), 'false');
    assert.equal(said(root).includes(words[`draw.${thing}`]), false);
    drawer.click(); drawer.click();
    assert.equal(said(root).split(words[`draw.${thing}`]).length - 1, 1);
    root = await mount(date, person);
    assert.equal(one(talk(root), 'v2-talk__drawer').getAttribute('aria-expanded'), 'true');
  }
});

test('the to-do kept for later still works when nothing was picked today', () => {
  saveTalkTodo({ date: '2026-01-01', topic: 'work', index: 0, self });
  assert.equal(takeEveningAsk('2026-01-02', self, readTalkTodo(), new Date(2026, 0, 2, 20)), false);
  setScene('today', when, { talk: { step: 'topic' } }, null, self);
});

// P2 page "back": the three questions sit directly under the result card, before share and the rest.
test('the ask-back questions come directly under the result', async ctx => {
  await env(); const root = await mount(); toPick(root);
  ctx.mock.timers.enable({ apis: ['setTimeout'] }); finish(root, ctx); ctx.mock.timers.reset();
  const order = () => Array.from(one(talk(root), 'v2-talk__active').children);
  const at = order().findIndex(node => has(node, 'v2-talk__result'));
  assert.ok(at >= 0);
  assert.ok(has(order()[at + 1], 'v2-talk__said'));
  assert.ok(has(order()[at + 2], 'v2-talk__asks'));
  attr(talk(root), 'data-ask', 'why').click();
  assert.ok(order()[at + 1].textContent.includes(words['back.why']), 'the pressed question stays in place');
});
