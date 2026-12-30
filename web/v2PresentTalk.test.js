// Real event handlers on a small DOM stand-in. Layout, gestures and animation are not checked here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { FakeNode, walk, byClass } from './boardQueueHarness.js';
import { initI18n, t } from './i18nClient.js';
import { generateDaily } from '../engine/fortune.js';
import { _resetMemory, readAction, setScene } from './actionStore.js';
import { stampOf } from './selfStamp.js';
import { mountPresentTalk } from './screens/v2-present-talk.js';
import { daySticks, presentKey } from './presentTalk.js';
import { strictKeys } from '../tools/_strict-keys.mjs';
import { workDay } from './ui/workResultBlocks.js';

class Node extends FakeNode {
  constructor(tag) { super(tag); this.value = ''; }
  remove() {
    if (this.parentNode) this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1);
    this.parentNode = null;
  }
  appendChild(child) { child.remove?.(); return super.appendChild(child); }
  append(...children) { for (const child of children) this.appendChild(child); }
  matches(selector) { return selector.startsWith('.') ? this.className.split(' ').includes(selector.slice(1)) : this.tag === selector; }
  querySelector(selector) { return walk(this).slice(1).find(node => node.matches?.(selector)) || null; }
}

const disk = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const rawPack = disk('content/ko/_talk/present-talk.json'), frame = disk('content/ko/_talk/frame-talk.json');
const pack = strictKeys(rawPack, Object.keys(rawPack), 'v2PresentTalk.pack');
const person = { birth: '1990-05-17', hour: 10 }, when = '2026-12-22';
const fortune = Object.fromEntries([['fragments', 'fortune'], ['actions', 'actions'], ['lucky', 'lucky'], ['chemistry', 'chemistry'], ['timeline', 'timeline']]
  .map(([key, name]) => [key, disk(`content/ko/${name}.json`)]));
const daily = generateDaily({ ...person, mode: 'general' }, when, fortune);
const self = stampOf(person, person.cal);
const [first, second] = daySticks(person.birth, when);
const saved = () => readAction('work', when, null, self).progress?.talk?.present;
const act = (root, id) => walk(root).find(node => node.getAttribute('data-talk-action') === id);
const words = root => walk(root).filter(node => node.tag !== 'style').map(node => node._text).join('\n');
const blocks = root => walk(root).map(node => node.getAttribute('data-talk-block')).filter(Boolean);

// The company card: the preparation steps are drawn for slip 2 only.
const cardBlocks = slip => ['answer', ...(slip === 2 ? ['prep'] : []), 'why', 'todo', 'fold'];
const slip2Day = () => Array.from({ length: 30 }, (_, i) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10))
  .find(day => daySticks(person.birth, day).includes(2));

async function env(locale = 'ko') {
  installEnv();
  document.createElement = tag => new Node(tag);
  document.createElementNS = (_, tag) => new Node(tag);
  _resetMemory();
  await initI18n(locale);
}
const mount = () => mountPresentTalk({ body: new Node('div'), person, when, daily, pack, frame });
const press = (root, ...ids) => { for (const id of ids) { const node = act(root, id); assert.ok(node, id); node.click(); } };

test('every screen language gets the play, incomplete packs get none and save nothing', async () => {
  for (const lang of ['en', 'ja', 'ru', 'zh-Hans', 'vi']) {
    await env(lang);
    assert.notEqual(mountPresentTalk({ body: new Node('div'), person, when, daily, pack, frame }), null, lang);
  }
  await env(); const body = new Node('div'); assert.equal(mountPresentTalk({ body, person, when, daily, pack: {}, frame }), null);
  assert.equal(mountPresentTalk({ body, person, when, daily, pack, frame: null }), null);
});

test('four questions, three shakes, a stick, then the result', async () => {
  await env(); const root = mount();
  assert.equal(root.getAttribute('data-talk-view'), 'chat');
  assert.equal(act(root, 'skip'), undefined);
  press(root, 'boss', 'ask', 'am');
  press(root, 'skip');
  assert.ok(words(root).includes(pack.skipReply));
  press(root, 'jar', 'jar');
  assert.equal(act(root, `slip-${first}`), undefined);
  press(root, 'jar');
  assert.equal(walk(root).filter(node => node.getAttribute('data-talk-action')?.startsWith('slip-')).length, 3);
  press(root, `slip-${first}`);
  assert.equal(saved().pick, first);
  press(root, 'meaning');
  assert.equal(root.getAttribute('data-talk-view'), 'result');
  assert.deepEqual(blocks(root), cardBlocks(first));
  for (const key of ['word.ask.boss', `slip.${first}.use`, 'todo.later', 'fixed']) assert.ok(words(root).includes(pack[presentKey(key, when)]), key);
  assert.doesNotMatch(words(root), /\{\w+\}|v2\w+\./);
});

test('the result has no time chart and keeps the worry in the fold', async () => {
  await env(); const root = mount();
  press(root, 'boss', 'stuck', 'pm', 'yes', 'toolSkip', `slip-${first}`, 'meaning');
  for (const row of daily.timeline) assert.ok(!words(root).includes(pack['slot.score'].replace('{score}', row.score)));
  for (const key of ['head.why', 'scoreSeed']) assert.ok(!words(root).includes(pack[key]), key);
  const [fold] = walk(root).filter(node => node.getAttribute('data-talk-block') === 'fold');
  for (const key of ['head.use', `slip.${first}.use`, 'head.word', 'word.stuck.boss']) assert.ok(words(fold).includes(pack[presentKey(key, when)]), key);
  assert.deepEqual(walk(root).map(node => node.getAttribute('data-chart')).filter(Boolean).slice(-1), ['week']);
});

test('slip 2 has the three drawn steps, one step when the talk is in ten minutes', async () => {
  const day = slip2Day(), today = generateDaily({ ...person, mode: 'general' }, day, fortune);
  for (const [time, steps] of [['pm', 3], ['soon', 1]]) {
    await env();
    const root = mountPresentTalk({ body: new Node('div'), person, when: day, daily: today, pack, frame });
    press(root, 'boss', 'stuck', time, 'yes', 'toolSkip', 'slip-2', 'meaning');
    const [prep] = walk(root).filter(node => node.getAttribute('data-talk-block') === 'prep');
    const [list] = walk(prep).filter(node => node.innerHTML);
    assert.equal(list.innerHTML.match(/<li /g).length, steps, time);
    assert.ok(words(prep).includes(pack['prep.2.note']));
    if (time === 'soon') assert.ok(words(root).includes(pack['slip.2.quick']));
  }
});

test('without a birth date the answer and the to-do still show', async () => {
  await env();
  const day = slip2Day();
  const root = mountPresentTalk({ body: new Node('div'), person: {}, when: day, daily, pack, frame });
  press(root, 'boss', 'stuck', 'pm', 'yes', 'toolSkip');
  const stick = walk(root).find(node => node.getAttribute('data-talk-action')?.startsWith('slip-'));
  stick.click(); press(root, 'meaning');
  assert.ok(words(root).includes(pack[presentKey('answer.pm', day)]));
  assert.ok(blocks(root).includes('todo'));
});

test('the fourth question is the only one that can be skipped, and resume keeps the place', async () => {
  await env(); const first = mount();
  press(first, 'team', 'clock');
  const again = mount();
  assert.equal(saved().at, 2);
  assert.ok(act(again, 'soon')); assert.equal(act(again, 'boss'), undefined);
  press(again, 'soon'); assert.ok(act(again, 'skip'));
});

test('tone sits above the text it changes and changes the last line only', async () => {
  await env(); const root = mount();
  press(root, 'seeNow');
  const ids = walk(root).map(node => node.getAttribute('data-talk-action') || node.getAttribute('data-talk-block')).filter(Boolean);
  assert.ok(ids.indexOf('tone-short') < ids.indexOf('answer'));
  const before = blocks(root);
  press(root, 'tone-short');
  assert.equal(act(root, 'tone-short').getAttribute('aria-pressed'), 'true');
  assert.deepEqual(blocks(root), before); assert.ok(words(root).includes(frame['tone.short.last']));
});

test('reading again changes only the worry, never the slip', async () => {
  await env(); const root = mount();
  press(root, 'guest', 'stuck', 'pm', 'yes', 'toolSkip', `slip-${second}`, 'meaning', 'again');
  assert.equal(root.getAttribute('data-talk-view'), 'again');
  assert.equal(act(root, `slip-${second}`), undefined);
  press(root, 'clock');
  assert.deepEqual([saved().pick, saved().answers.worry, saved().answers.who], [second, 'clock', 'guest']);
  assert.ok(words(root).includes(pack[presentKey('word.clock.guest', when)]));assert.ok(words(root).includes(pack[`slip.${second}.use`]));
  assert.equal(mount().getAttribute('data-talk-view'), 'result');
});

test('the talk record keeps the other work-day records', async () => {
  await env();
  setScene('work', when, { progress: { step: 2, talk: { exam: { at: 1 } } } }, null, self);
  const root = mount(); press(root, 'boss');
  const { progress } = readAction('work', when, null, self);
  assert.equal(progress.step, 2); assert.deepEqual(progress.talk.exam, { at: 1 });
  assert.equal(progress.talk.present.answers.who, 'boss');
});

const byClass_ = (root, cls) => walk(root).filter(node => String(node.className).split(' ').includes(cls));
const said = root => byClass_(root, 'talk__me').map(node => node._text);
const logText = root => words(byClass_(root, 'talk__log')[0]);

test('the whole conversation stays above the result, also after a reload and a second worry', async () => {
  await env(); const root = mount();
  press(root, 'boss', 'ask', 'am', 'yes', 'toolSkip', `slip-${first}`, 'meaning');
  const mineSaid = said(root);
  assert.equal(mineSaid.length, 6);
  assert.equal(mineSaid[0], pack.asked); assert.equal(mineSaid.at(-1), frame.meaning);
  const set = Object.keys(rawPack).find(key => key.endsWith('.question.who') && logText(root).includes(rawPack[key])).split('.question.')[0];
  for (const key of [`${set}.question.who`, `${set}.question.worry`, `${set}.who.boss.reply`, 'tool.question']) assert.ok(logText(root).includes(pack[presentKey(key, when)]), key);
  assert.ok(logText(root).includes(pack[`slip.${first}.text`]), 'the drawn slip stays');
  const later = mount();
  assert.deepEqual(said(later), mineSaid); assert.equal(logText(later), logText(root));
  press(later, 'again');
  assert.equal(byClass_(later, 'talk__past').length, 1, 'the result stays while the new worry is asked');
  press(later, 'clock');
  const again = mount();
  assert.deepEqual(said(again).slice(0, mineSaid.length), mineSaid);
  assert.equal(said(again)[mineSaid.length], frame.again);
  const [past] = byClass_(again, 'talk__past');
  assert.equal(past.getAttribute('inert') ?? null, null, 'screen readers can read an earlier result');
  assert.equal(past.getAttribute('aria-hidden') ?? null, null);
  assert.equal(walk(past).filter(node => ['input', 'select', 'textarea', 'a'].includes(node.tag)).length, 0);
  assert.ok(words(past).includes(pack[presentKey('word.ask.boss', when)]), 'the first result keeps its own worry');
  assert.equal(walk(past).filter(node => node.tag === 'button').length, 0);
  const current = again.children.find(node => node.className === 'talk__act');
  assert.ok(words(current).includes(pack[presentKey('word.clock.boss', when)]));
});

test('see now keeps what was already said', async () => {
  await env(); const root = mount(); press(root, 'team', 'seeNow');
  const now = said(root);
  assert.equal(now.length, 3);
  assert.equal(now.at(-1), t('v2friendtalk.seeNow'));
  assert.deepEqual(said(mount()), now);
});

test('the result is brought into view and the conversation is above it', async () => {
  await env(); const scrolled = [];
  Node.prototype.scrollIntoView = function (options) { scrolled.push([this.className, options.block]); };
  try {
    const root = mount(); press(root, 'seeNow');
    assert.deepEqual(scrolled.at(-1), ['talk__act', 'start']);
    const kids = root.children.map(node => node.className);
    assert.ok(kids.indexOf('talk__log') < kids.indexOf('talk__act'));
  } finally { delete Node.prototype.scrollIntoView; }
});

test('continue after an early see-now returns to the first unasked question', async () => {
  await env(); const root = mount(); press(root, 'team', 'seeNow');
  const { pick } = saved();
  press(root, 'talkNow');
  assert.equal(root.getAttribute('data-talk-view'), 'chat');
  assert.equal(saved().answers.who, 'team'); assert.equal(saved().pick, pick);
  assert.equal(saved().at, 1); assert.equal(saved().cut, undefined);
});

// Mock plan example 2: boss, questions, afternoon, half ready, slip 4, middle day with the best afternoon.
// Only the slip number, the flow and the line choice are pinned: most plan sentences are longer than the copy limits.
test('plan example 2 reaches slip 4 and the afternoon result', async () => {
  await env();
  const day = '2027-01-06', today = generateDaily({ ...person, mode: 'general' }, day, fortune);
  const root = mountPresentTalk({ body: new Node('div'), person, when: day, daily: today, pack, frame });
  press(root, 'boss', 'ask', 'pm', 'yes', 'jar', 'jar', 'jar', 'slip-4', 'meaning');
  assert.equal(root.getAttribute('data-talk-view'), 'result');
  assert.deepEqual(blocks(root), cardBlocks(4));
  const keys = ['opening.mid', 'word.ask.lead', 'word.ask.boss', 'word.ask.close', 'slip.4.text', 'slip.4.use', 'todo.later'];
  for (const key of keys) assert.ok(words(root).includes(pack[presentKey(key, day)]), key);
});

// The card asks for 'result.answer.caution.<turn>': the care sentence has to answer that too.
test('a caution day takes the care answer', async () => {
  const day = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10))
    .find(date => ['caution', 'hard'].includes(workDay(person, date).day.band));
  assert.ok(day);
  await env();
  const today = generateDaily({ ...person, mode: 'general' }, day, fortune);
  const root = mountPresentTalk({ body: new Node('div'), person, when: day, daily: today, pack, frame });
  press(root, 'boss', 'ask', 'pm', 'yes', 'jar', 'jar', 'jar', `slip-${daySticks(person.birth, day)[0]}`, 'meaning');
  const [answer] = walk(root).filter(node => node.getAttribute('data-talk-block') === 'answer');
  assert.ok(words(answer).includes(pack[presentKey('answer.care', day)]));
});

// The mock draws the reason line on every card; the other company chats have a sentence for each basis.
test('the reason line is there on every basis, and only that is added to the pack', async () => {
  const { loadPresentTalkPack } = await import('./v2Pack.js');
  const before = globalThis.fetch;
  globalThis.fetch = async url => ({ ok: true, json: async () => JSON.parse(readFileSync(new URL(url), 'utf8')) });
  let loaded;
  try { loaded = await loadPresentTalkPack(); } finally { globalThis.fetch = before; }
  const shared = disk('content/ko/_talk/work-days.json');
  assert.deepEqual(Object.keys(loaded).filter(key => !(key in rawPack)), Object.keys(shared).filter(key => key.startsWith('day.why.')));
  await env();
  const seen = new Set();
  for (let i = 0; i < 10; i++) {
    const day = new Date(Date.UTC(2026, 11, 20 + i)).toISOString().slice(0, 10), { basis } = workDay(person, day);
    const root = mountPresentTalk({ body: new Node('div'), person, when: day, pack: loaded, frame,
      daily: generateDaily({ ...person, mode: 'general' }, day, fortune) });
    press(root, 'boss', 'ask', 'pm', 'yes', 'jar', 'jar', 'jar', `slip-${daySticks(person.birth, day)[0]}`, 'meaning');
    const [why] = walk(root).filter(node => node.getAttribute('data-talk-block') === 'why');
    assert.ok([0, 1].some(turn => words(why).includes(shared[`day.why.${basis}.${turn}`])), `${day} ${basis}`);
    seen.add(basis);
  }
  assert.equal(seen.size, 5);
});

// No mock draws a ring on the answer: only someone who used the keyboard may see one.
test('a result opened on a fresh page draws no ring on the heading it focuses', async () => {
  await env(); press(mount(), 'team', 'seeNow');
  const before = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const open = hasBeenActive => {
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userActivation: { hasBeenActive } } });
    document.activeElement = document.body;
    const root = mount(), focused = document.activeElement;
    assert.ok(walk(root).includes(focused), 'the heading still takes focus');
    return { root, quiet: focused.getAttribute('data-quiet-focus') != null };
  };
  try {
    const fresh = open(false);
    assert.equal(fresh.quiet, true);
    assert.ok(walk(fresh.root).some(node => node.tag === 'style' && /\[data-quiet-focus\]:focus-visible\s*\{\s*outline:\s*none/.test(node._text)));
    assert.equal(open(true).quiet, false);
  } finally {
    if (before) Object.defineProperty(globalThis, 'navigator', before); else delete globalThis.navigator;
  }
});
