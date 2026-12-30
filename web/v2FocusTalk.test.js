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
const pack = { ...disk('content/ko/_talk/work-days.json'), ...disk('content/ko/_talk/focus-talk.json') };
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

test('every screen language gets the play', async () => {
  for (const lang of ['en', 'ja', 'ru', 'zh-Hans', 'vi']) {
    await env(lang);
    assert.notEqual(mount(), null, lang);
  }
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
    // Every desk thing rocks, whatever the reduce-motion setting says.
    const css = walk(node).filter(n => n.tag === 'style').map(n => n.textContent).join('\n');
    assert.match(css, /\.talk__obj > svg \{[^}]*animation:art-rock/);
    assert.doesNotMatch(css, /prefers-reduced-motion/);
    assert.equal(act(node, 'glass'), undefined);
    assert.equal(walk(node).filter(n => n.className?.split(' ').includes('art-rock')).length, 0, 'a finished hourglass stands still');
  }
  press(root, 'meaning');
  // The approved result page rocks its own glass (.glassbox svg); the talk above it stays still.
  for (const node of [root, mount()]) assert.equal(walk(node).filter(n => n.className?.split(' ').includes('art-rock')).length, 1);
});

test('skipping the turn takes the middle size of the time there is', async () => {
  await env(); const root = mount();
  press(root, '60', 'paper', 'toolSkip');
  assert.equal(saved().pick, 30);
  assert.ok(words(root).includes('30분 동안 할 일을 골라 두었어요.'));
});

test('see now before any answer draws the result without the cells', async () => {
  await env(); const root = mount();
  press(root, 'seeNow');
  assert.ok(act(root, 'talkNow'));
  assert.equal(walk(root).filter(node => node.className === 'talk-mins').length, 0);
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

const cellsOf = root => walk(root).filter(node => node.getAttribute('data-full') != null).map(node => node.getAttribute('data-full'));
const full = (on, count) => Array.from({ length: count }, (_, i) => String(i < on));

test('25 minutes, the middle glass and the phone give the result of the mock', async t => {
  const root = await result(t, '25', 'phone', 1);
  for (const key of ['result.answer.caution', 'result.plan.25.15.note', 'result.daily.0',
    'result.todo.phone.job', 'result.fold.time.25', 'result.fold.thing.phone']) assert.ok(words(root).includes(pack[key]), key);
  assert.ok(words(root).includes('25분을 이렇게 써 보세요'));
  assert.deepEqual(cellsOf(root), full(3, 5));
  assert.equal(act(root, 'planStart').textContent, '15분을 재면서 할게요.');
});

test('the timer counts down, stops, goes on and ends with the drawn sentences', async t => {
  const root = await result(t, '25', 'phone', 1);
  t.mock.timers.reset(); t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const start = act(root, 'planStart'), clock = () => walk(root).find(node => node.getAttribute('role') === 'timer');
  assert.equal(clock().hidden, true);
  start.click();
  assert.equal(start.textContent, written['result.plan.stop']);
  assert.equal(clock().textContent, '15분 00초 남았어요.');
  await settle(61000, t);
  assert.equal(clock().textContent, '13분 59초 남았어요.');
  start.click();
  assert.equal(start.textContent, written['result.plan.resume']);
  await settle(5000, t);
  assert.equal(clock().textContent, '13분 59초 남았어요.');
  start.click();
  await settle(840000, t);
  assert.equal(clock().textContent, written['result.plan.done']);
  assert.equal(start.hidden, true);
});

for (const [name, time, size, on, count, min] of [['ten minutes are ten cells of one', '10', 0, 3, 10, 3],
  ['one hour is twelve cells of five', '60', 2, 10, 12, 50]]) {
  test(name, async t => {
    const root = await result(t, time, 'paper', size);
    assert.deepEqual(cellsOf(root), full(on, count));
    for (const key of [`result.plan.${time}.${min}.note`, 'result.todo.paper.job', `result.fold.time.${time}`]) {
      assert.ok(words(root).includes(pack[key]), key);
    }
    assert.ok(!words(root).includes(pack['result.todo.phone.job']));
  });
}
