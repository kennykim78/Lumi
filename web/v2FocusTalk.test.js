// Real event handlers on a small DOM stand-in. Layout and animation are not checked here.
import { strictKeys } from '../tools/_strict-keys.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { FakeNode, walk } from './boardQueueHarness.js';
import { initI18n } from './i18nClient.js';
import { _resetMemory, readAction } from './actionStore.js';
import { stampOf } from './selfStamp.js';
import { mountFocusTalk } from './screens/v2-focus-talk.js';
import { TIMES, sizesFor, focusPackReady } from './focusTalk.js';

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
const pack = disk('content/ko/_talk/focus-talk.json');
// The screen probes optional keys, so only the test's own reads go through this view: a renamed key throws (silent-read S6).
const written = strictKeys(pack, Object.keys(pack), 'v2FocusTalk: focus-talk.ko'), frame = disk('content/ko/_talk/frame-talk.json');
const person = { birth: '1990-05-17', hour: 10 }, when = '2026-12-23';
const saved = () => readAction('work', when, null, stampOf(person, person.cal)).progress?.talk?.focus;
const act = (root, id) => walk(root).find(node => node.getAttribute('data-talk-action') === id);
const words = root => walk(root).filter(node => node.tag !== 'style').map(node => node._text).join('\n');
const press = (root, ...ids) => { for (const id of ids) { const node = act(root, id); assert.ok(node, id); node.click(); } };
const settle = async (ms, t) => { for (let done = 0; done < ms; done += 20) { t.mock.timers.tick(20); await Promise.resolve(); await Promise.resolve(); } };

async function env(locale = 'ko') {
  installEnv();
  document.createElement = tag => new Node(tag);
  document.createElementNS = (_, tag) => new Node(tag);
  globalThis.requestAnimationFrame = undefined;
  _resetMemory();
  await initI18n(locale);
}
const mount = () => mountFocusTalk({ body: new Node('div'), person, when, pack, frame });

test('the pack is complete, and no glass is longer than the time there is', () => {
  assert.equal(focusPackReady(pack), true);
  assert.equal(focusPackReady({ ...pack, 'tool.size.2': ' ' }), false);
  for (const time of TIMES) assert.ok(Math.max(...sizesFor(time)) <= Number(time), time);
});

test('Vietnamese screens get no play', async () => {
  await env('vi');
  assert.equal(mount(), null);
});

test('two questions, a size, the turn, then the glass stays with the meaning button', async t => {
  await env(); const root = mount();
  press(root, '25', 'phone');
  assert.ok(words(root).includes(written['tool.question']));
  assert.equal(act(root, 'glass').disabled, true);
  press(root, 'size-2');
  assert.equal(act(root, 'glass').disabled, false);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  press(root, 'glass');
  assert.equal(act(root, 'toolSkip'), undefined);
  assert.equal(saved().pick, null);
  await settle(4000, t);
  assert.equal(saved().pick, 25);
  for (const node of [root, mount()]) {
    assert.ok(words(node).includes('25분 동안 할 일을 골라 두었어요.'));
    assert.equal(act(node, 'meaning').textContent, written['tool.toResult']);
    // Every desk thing rocks, and only where motion is allowed.
    const css = walk(node).filter(n => n.tag === 'style').map(n => n.textContent).join('\n');
    assert.match(css, /no-preference\) \{[^@]*\.talk__obj > svg \{[^}]*animation:art-rock/);
    assert.equal(act(node, 'glass'), undefined);
  }
});

test('skipping the turn takes the middle size of the time there is', async () => {
  await env(); const root = mount();
  press(root, '60', 'paper', 'toolSkip');
  assert.equal(saved().pick, 30);
  assert.ok(words(root).includes('30분 동안 할 일을 골라 두었어요.'));
});

const result = async (t, time, thing, size) => {
  await env();
  const root = mountFocusTalk({ body: new Node('div'), person: { birth: '1970-02-06', hour: 10 }, when: '2026-12-24', pack, frame });
  press(root, time, thing, `size-${size}`);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  press(root, 'glass');
  await settle(4000, t);
  press(root, 'meaning');
  return root;
};

test('25 minutes, the middle glass and the phone give the result of the mock', async t => {
  const root = await result(t, '25', 'phone', 1);
  for (const key of ['result.answer.caution', 'result.plan.25.15.title', 'result.plan.25.15.note',
    'result.todo.phone.job', 'result.fold.time.25', 'result.fold.thing.phone']) assert.ok(words(root).includes(pack[key]), key);
  const cells = walk(root).filter(node => node.getAttribute('data-full') != null);
  assert.deepEqual(cells.map(node => node.getAttribute('data-full')), ['true', 'true', 'true', 'false', 'false']);
  const start = act(root, 'planStart');
  start.click();
  assert.equal(start.disabled, true);
  assert.equal(start.textContent, pack['result.plan.25.15.button'], 'the press changes no words');
});

test('another time has no five cells and no unwritten sentences', async t => {
  const root = await result(t, '60', 'paper', 0);
  assert.equal(act(root, 'planStart'), undefined);
  assert.ok(!words(root).includes(pack['result.todo.phone.job']));
  assert.ok(!words(root).includes(written['result.fold.title']));
  assert.ok(words(root).includes('15분 모래시계'));
});
