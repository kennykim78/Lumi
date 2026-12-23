// Real event handlers on a small DOM stand-in. Layout and animation are not checked here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { FakeNode, walk } from './boardQueueHarness.js';
import { initI18n } from './i18nClient.js';
import { _resetMemory, readAction } from './actionStore.js';
import { stampOf } from './selfStamp.js';
import { mountCollabTalk } from './screens/v2-collab-talk.js';
import { FACES, dayDice, faceKey, collabPackReady } from './collabTalk.js';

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
const pack = disk('content/ko/_talk/collab-talk.json'), frame = disk('content/ko/_talk/frame-talk.json');
const person = { birth: '1990-05-17', hour: 10 }, when = '2026-12-23';
const dice = dayDice(stampOf(person, person.cal), when);
const saved = () => readAction('work', when, null, stampOf(person, person.cal)).progress?.talk?.collab;
const act = (root, id) => walk(root).find(node => node.getAttribute('data-talk-action') === id);
const words = root => walk(root).filter(node => node.tag !== 'style').map(node => node._text).join('\n');
const press = (root, ...ids) => { for (const id of ids) { const node = act(root, id); assert.ok(node, id); node.click(); } };
const slide = (root, value) => { walk(root).find(node => node.tag === 'input').value = String(value); press(root, 'ok'); };
const settle = async (ms, t) => { for (let done = 0; done < ms; done += 20) { t.mock.timers.tick(20); await Promise.resolve(); await Promise.resolve(); } };

async function env(locale = 'ko') {
  installEnv();
  document.createElement = tag => new Node(tag);
  document.createElementNS = (_, tag) => new Node(tag);
  _resetMemory();
  await initI18n(locale);
}
const mount = () => mountCollabTalk({ body: new Node('div'), person, when, pack, frame });

test('the pack is complete and a missing method is noticed', () => {
  assert.equal(collabPackReady(pack), true);
  assert.equal(collabPackReady({ ...pack, [faceKey('speed', 3)]: '' }), false);
});

test('the two dice are different and stay the same all day', () => {
  for (let day = 1; day <= 28; day++) {
    const date = `2027-01-${String(day).padStart(2, '0')}`, [a, b] = dayDice('someone', date);
    assert.ok(a < b && FACES.includes(a) && FACES.includes(b));
    assert.deepEqual(dayDice('someone', date), [a, b]);
  }
});

test('Vietnamese screens get no play', async () => {
  await env('vi');
  assert.equal(mount(), null);
});

test('two questions, a roll, one die kept, then it stays and the result can be opened', async t => {
  await env(); const root = mount();
  slide(root, 4);
  assert.ok(words(root).includes(pack['dist.reply.far']));
  press(root, 'speed');
  assert.ok(words(root).includes('주사위 두 개를 굴려서 오늘 함께 일하는 방법을 골라 봐요.'));
  t.mock.timers.enable({ apis: ['setTimeout'] });
  press(root, 'roll');
  await settle(1700, t);
  assert.equal(act(root, 'keep'), undefined, 'no die is kept before one is tapped');
  press(root, `die-${dice[0]}`, `die-${dice[1]}`);
  assert.equal(saved().pick, null, 'the choice can still change');
  press(root, 'keep');
  assert.equal(saved().pick, dice[1]);
  for (const node of [root, mount()]) {
    assert.ok(words(node).includes(pack[faceKey('speed', dice[1])]));
    assert.ok(act(node, 'meaning'));
    assert.equal(act(node, 'roll'), undefined);
  }
});

const open = (distance, worry) => {
  const root = mount(); slide(root, distance); press(root, worry, 'toolSkip', `die-${dice[0]}`, 'keep', 'meaning');
  return walk(root).find(node => node.getAttribute('data-talk-result') === 'work');
};

test('the sharing worry gives the drawn boxes, the thing to say and its copy button', async () => {
  await env(); const said = words(open(4, 'share'));
  for (const key of ['result.duo.title', 'result.duo.mine', 'result.duo.ask', 'result.todo.job', 'result.todo.button',
    'result.fold.far', 'result.unchanged']) assert.ok(said.includes(pack[key]), key);
  assert.equal(said.includes(pack['result.fold.card']), dice[0] === 1);
});

test('another worry has none of the sentences written for sharing', async () => {
  await env(); const said = words(open(2, 'talk'));
  for (const key of ['result.answer.caution', 'result.duo.title', 'result.todo.job', 'result.fold.title']) {
    assert.ok(!said.includes(pack[key]), key);
  }
  assert.ok(said.includes(pack['result.unchanged']));
});

test('"choose without rolling" shows the two dice of the day at once', async () => {
  await env(); const root = mount();
  slide(root, 2);
  press(root, 'talk', 'toolSkip');
  for (const n of dice) assert.ok(words(root).includes(pack[faceKey('talk', n)]));
});
