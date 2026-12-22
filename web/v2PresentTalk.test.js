// Real event handlers on a small DOM stand-in. Layout, gestures and animation are not checked here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { FakeNode, walk, byClass } from './boardQueueHarness.js';
import { initI18n } from './i18nClient.js';
import { generateDaily } from '../engine/fortune.js';
import { _resetMemory, readAction, setScene } from './actionStore.js';
import { stampOf } from './selfStamp.js';
import { mountPresentTalk } from './screens/v2-present-talk.js';
import { daySticks } from './presentTalk.js';
import { strictKeys } from '../tools/_strict-keys.mjs';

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

async function env(locale = 'ko') {
  installEnv();
  document.createElement = tag => new Node(tag);
  document.createElementNS = (_, tag) => new Node(tag);
  _resetMemory();
  await initI18n(locale);
}
const mount = () => mountPresentTalk({ body: new Node('div'), person, when, daily, pack, frame });
const press = (root, ...ids) => { for (const id of ids) { const node = act(root, id); assert.ok(node, id); node.click(); } };

test('Vietnamese screens and incomplete packs get no play and save nothing', async () => {
  await env('vi'); const body = new Node('div');
  assert.equal(mountPresentTalk({ body, person, when, daily, pack, frame }), null);
  assert.equal(body.children.length, 0); assert.equal(saved(), undefined);
  await env(); assert.equal(mountPresentTalk({ body, person, when, daily, pack: {}, frame }), null);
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
  assert.deepEqual(blocks(root), ['answer', 'why', 'word', 'use', 'todo']);
  for (const key of ['word.ask.boss', `slip.${first}.use`,'todo.later', 'why.am', 'fixed']) assert.ok(words(root).includes(pack[key]), key);
  for (const row of daily.timeline) assert.ok(words(root).includes(pack['slot.score'].replace('{score}', row.score)));
  assert.doesNotMatch(words(root), /\{\w+\}|v2\w+\./);
});

test('the fourth question is the only one that can be skipped, and resume keeps the place', async () => {
  await env(); const first = mount();
  press(first, 'team', 'clock');
  const again = mount();
  assert.equal(saved().at, 2);
  assert.ok(act(again, 'soon')); assert.equal(act(again, 'boss'), undefined);
  press(again, 'soon'); assert.ok(act(again, 'skip'));
});

test('tone sits above the text it changes and reorders it; will is kept', async () => {
  await env(); const root = mount();
  press(root, 'seeNow');
  const ids = walk(root).map(node => node.getAttribute('data-talk-action') || node.getAttribute('data-talk-block')).filter(Boolean);
  assert.ok(ids.indexOf('tone-short') < ids.indexOf('answer'));
  press(root, 'tone-short');
  assert.equal(act(root, 'tone-short').getAttribute('aria-pressed'), 'true');
  assert.equal(blocks(root)[1], 'todo'); assert.ok(words(root).includes(frame['tone.short.last']));
  press(root, 'will');
  assert.equal(act(root, 'will').textContent, frame.willDone); assert.equal(saved().will, true);
});

test('reading again changes only the worry, never the slip', async () => {
  await env(); const root = mount();
  press(root, 'guest', 'stuck', 'pm', 'yes', 'toolSkip', `slip-${second}`, 'meaning', 'again');
  assert.equal(root.getAttribute('data-talk-view'), 'again');
  assert.equal(act(root, `slip-${second}`), undefined);
  press(root, 'clock');
  assert.deepEqual([saved().pick, saved().answers.worry, saved().answers.who], [second, 'clock', 'guest']);
  assert.ok(words(root).includes(pack['word.clock.guest'])); assert.ok(words(root).includes(pack[`slip.${second}.use`]));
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
