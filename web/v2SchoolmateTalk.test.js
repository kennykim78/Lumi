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
import { mountSchoolmateTalk } from './screens/v2-schoolmate-talk.js';
import { noteKey, schoolmatePackReady } from './schoolmateTalk.js';
import { dayIndex } from '../engine/element.js';

class Node extends FakeNode {
  constructor(tag) { super(tag); this.value = ''; }
  remove() {
    if (this.parentNode) this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1);
    this.parentNode = null;
  }
  appendChild(child) { child.remove?.(); return super.appendChild(child); }
  append(...children) { for (const child of children) this.appendChild(child); }
  matches(selector) { return selector.startsWith('.') ? this.className.split(' ').includes(selector.slice(1)) : this.tag === selector; }
  querySelector(selector) {
    if (selector === '[data-talk-block="answer"] h3') {
      const block = walk(this).find(node => node.getAttribute('data-talk-block') === 'answer');
      return block?.querySelector('h3') || null;
    }
    return walk(this).slice(1).find(node => node.matches?.(selector)) || null;
  }
}

const disk = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const raw = disk('content/ko/_talk/schoolmate-talk.json');
// A renamed key has to throw here instead of reading as undefined (silent-read S6).
const pack = strictKeys(raw, Object.keys(raw), 'v2SchoolmateTalk: schoolmate-talk.ko'), frame = disk('content/ko/_talk/frame-talk.json');
const person = { birth: '1990-05-17', hour: 10 }, when = '2026-12-23';
const saved = () => readAction('work', when, null, stampOf(person, person.cal)).progress?.talk?.schoolmate;
const act = (root, id) => walk(root).find(node => node.getAttribute('data-talk-action') === id);
const words = root => walk(root).filter(node => node.tag !== 'style').map(node => node._text).join('\n');
const press = (root, ...ids) => { for (const id of ids) { const node = act(root, id); assert.ok(node, id); node.click(); } };
const settle = async (ms, t) => { for (let done = 0; done < ms; done += 20) { t.mock.timers.tick(20); await Promise.resolve(); await Promise.resolve(); } };
const slide = (root, value) => { const input = walk(root).find(node => node.tag === 'input'); input.value = String(value); press(root, 'ok'); };

async function env(locale = 'ko') {
  installEnv();
  document.createElement = tag => new Node(tag);
  document.createElementNS = (_, tag) => new Node(tag);
  _resetMemory();
  await initI18n(locale);
}
const mount = () => mountSchoolmateTalk({ body: new Node('div'), person, when, pack, frame });

test('the pack is complete and a missing note is noticed', () => {
  assert.equal(schoolmatePackReady(pack), true);
  assert.equal(schoolmatePackReady({ ...pack, [noteKey(5, 'wait', 2)]: '' }), false);
});

test('far distance picks the far notes; near and middle share the near notes', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(value => noteKey(value, 'wait', 1).split('.')[1]), ['near', 'near', 'near', 'far', 'far']);
});

test('the approved answers have seven good and seven low sentences, none twice', () => {
  for (const [source, key] of [[pack, 'wait'], [disk('content/ko/_talk/project-talk.json'), 'speak'], [disk('content/ko/_talk/project-talk.json'), 'time']]) {
    const lines = ['good', 'low'].flatMap(kind => [0, 1, 2, 3, 4, 5, 6].map(turn => source[`result.answer.${key}.${kind}.${turn}`]));
    assert.equal(new Set(lines.filter(Boolean)).size, 14, key);
  }
});

test('every screen language gets the play', async () => {
  for (const lang of ['en', 'ja', 'ru', 'zh-Hans', 'vi']) {
    await env(lang);
    assert.notEqual(mount(), null, lang);
  }
});

test('with the school words and the chart pack the cracked cookie leads to the result', async t => {
  await env();
  const shared = disk('content/ko/_talk/school-result.json'), chartPack = disk('content/ko/_talk/today-talk.json');
  const root = mountSchoolmateTalk({ body: new Node('div'), person, when, pack, frame, shared, chartPack });
  slide(root, 4); press(root, 'wait');
  t.mock.timers.enable({ apis: ['setTimeout'] });
  press(root, 'toolSkip');
  await settle(1400, t);
  press(root, 'meaning');
  const answer = walk(root).find(node => node.getAttribute('data-talk-block') === 'answer');
  assert.equal(answer.querySelector('h3').getAttribute('tabindex'), '-1', 'the answer heading takes the focus');
  // One of the two approved sentences of this date (approved page 2026-12-24 school-other-picks).
  const turn = dayIndex(when) % 7;
  assert.ok([pack[`result.answer.wait.good.${turn}`], pack[`result.answer.wait.low.${turn}`]].some(line => words(root).includes(line)));
  assert.ok(walk(root).some(node => node.getAttribute('aria-label') === pack['result.art']));
  // The approved result page rocks its own cookie (.rockish); the cracked cookie in the talk stands still.
  for (const node of [root, mountSchoolmateTalk({ body: new Node('div'), person, when, pack, frame, shared, chartPack })]) {
    assert.equal(walk(node).filter(n => n.className?.split(' ').includes('art-rock')).length, 1);
  }
  assert.ok(walk(root).some(node => node.getAttribute('data-talk-block') === 'page'));
  assert.ok(words(root).includes(pack['note.far.wait.0']));
  const copied = [], before = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { clipboard: { writeText: async line => copied.push(line) } } });
  press(root, 'copyNote');
  if (before) Object.defineProperty(globalThis, 'navigator', before); else delete globalThis.navigator;
  assert.deepEqual(copied, [pack['note.far.wait.0']]);
});

test('seeing the result before any answer reads the drawn default: go first', async () => {
  await env();
  const shared = disk('content/ko/_talk/school-result.json'), chartPack = disk('content/ko/_talk/today-talk.json');
  const root = mountSchoolmateTalk({ body: new Node('div'), person, when, pack, frame, shared, chartPack });
  press(root, 'seeNow');
  const seen = words(root), turn = dayIndex(when) % 7;
  assert.ok([raw['result.answer.go'], raw[`result.answer.go.low.${turn}`]].some(line => seen.includes(line)), 'answer');
  for (const key of ['result.todo.go', 'result.method.go']) assert.ok(seen.includes(raw[key]), key);
});

test('two questions, a cookie, the crack, then the note stays; without the result words it ends there', async t => {
  await env(); const root = mount();
  slide(root, 4);
  assert.ok(words(root).includes(pack['dist.reply.far']));
  press(root, 'wait');
  assert.ok(words(root).includes(pack['tool.question']));
  t.mock.timers.enable({ apis: ['setTimeout'] });
  press(root, 'cookie-1');
  await settle(260, t);
  assert.equal(act(root, 'toolSkip'), undefined);
  assert.equal(saved().pick, null);
  press(root, 'cookieCrack');
  await settle(1100, t);
  assert.equal(saved().pick, 1);
  for (const node of [root, mount()]) {
    assert.ok(words(node).includes(pack['note.far.wait.1']));
    assert.ok(words(node).includes(pack['tool.out']));
    assert.equal(act(node, 'meaning'), undefined);
  }
});

test('"choose for me" cracks the first cookie with no more presses', async t => {
  await env(); const root = mount();
  slide(root, 2); press(root, 'go');
  t.mock.timers.enable({ apis: ['setTimeout'] });
  press(root, 'toolSkip');
  await settle(1400, t);
  assert.equal(saved().pick, 0);
  assert.ok(words(root).includes(pack['note.near.go.0']));
});
