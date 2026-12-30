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
import { dayIndex } from '../engine/element.js';
import { mountClassTalk } from './screens/v2-class-talk.js';
import { AUTO_PART, classPackReady } from './classTalk.js';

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
const raw = disk('content/ko/_talk/class-talk.json');
// A renamed key has to throw here instead of reading as undefined (silent-read S6).
const pack = strictKeys(raw, Object.keys(raw), 'v2ClassTalk: class-talk.ko'), frame = disk('content/ko/_talk/frame-talk.json');
const person = { birth: '1990-05-17', hour: 10 }, when = '2026-12-23';
const saved = () => readAction('work', when, null, stampOf(person, person.cal)).progress?.talk?.class;
const act = (root, id) => walk(root).find(node => node.getAttribute('data-talk-action') === id);
const words = root => walk(root).filter(node => node.tag !== 'style').map(node => node._text).join('\n');
const press = (root, ...ids) => { for (const id of ids) { const node = act(root, id); assert.ok(node, id); node.click(); } };
const settle = async (ms, t) => { for (let done = 0; done < ms; done += 20) { t.mock.timers.tick(20); await Promise.resolve(); await Promise.resolve(); } };

async function env(locale = 'ko') {
  installEnv();
  document.createElement = tag => new Node(tag);
  document.createElementNS = (_, tag) => new Node(tag);
  _resetMemory();
  await initI18n(locale);
}
const mount = () => mountClassTalk({ body: new Node('div'), person, when, pack, frame });

test('the pack is complete and a missing line is noticed', () => {
  assert.equal(classPackReady(pack), true);
  assert.equal(classPackReady({ ...pack, 'line.2': '' }), false);
});

test('every screen language gets the play', async () => {
  for (const lang of ['en', 'ja', 'ru', 'zh-Hans', 'vi']) {
    await env(lang);
    assert.notEqual(mount(), null, lang);
  }
});

test('with the school words and the chart pack the page leads to the result', async t => {
  await env();
  const shared = disk('content/ko/_talk/school-result.json'), chartPack = disk('content/ko/_talk/today-talk.json');
  const root = mountClassTalk({ body: new Node('div'), person, when, pack, frame, shared, chartPack });
  press(root, 'sleepy', 'write');
  t.mock.timers.enable({ apis: ['setTimeout'] });
  press(root, 'toolSkip');
  await settle(40, t);
  press(root, 'meaning');
  assert.ok(walk(root).some(node => node.getAttribute('aria-label') === '책 가운데 표시를 골랐어요.'));
  assert.ok(walk(root).some(node => node.getAttribute('data-talk-block') === 'page'));
  assert.ok(words(root).includes(pack['line.1']));
});

test('the result follows the worry, the listen or write answer and the page; a skipped answer means listening', async t => {
  await env();
  const shared = disk('content/ko/_talk/school-result.json'), chartPack = disk('content/ko/_talk/today-talk.json');
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const care of ['turn', 'sleepy', 'hard']) {
    for (const way of ['listen', 'write', 'skip']) {
      for (const part of [0, 1, 2]) {
        installEnv(); document.createElement = tag => new Node(tag); document.createElementNS = (_, tag) => new Node(tag);
        _resetMemory();
        const root = mountClassTalk({ body: new Node('div'), person, when, pack, frame, shared, chartPack });
        press(root, care, way, `part-${part}`);
        await settle(2300, t);
        press(root, 'meaning');
        const seen = words(root), name = `${care} ${way} ${part}`;
        const turn = dayIndex(when) % 7;
        assert.ok(['good', 'low'].some(kind => seen.includes(raw[`result.answer.${care}.${kind}.${turn}`])), `${name} answer`);
        for (const key of [`result.page.${part}`,`result.todo.${care}`, 'result.todoTag',
          `result.method.${care}.${way === 'write' ? 'write' : 'listen'}`]) assert.ok(seen.includes(raw[key]), `${name} ${key}`);
        assert.ok(!seen.includes(raw[`result.method.${care}.${way === 'write' ? 'listen' : 'write'}`]), name);
        assert.equal(seen.includes(raw['result.methodMore.sleepy']), care === 'sleepy', name);
      }
    }
  }
});

test('seeing the result before any answer reads the drawn default: hard, listening', async () => {
  await env();
  const shared = disk('content/ko/_talk/school-result.json'), chartPack = disk('content/ko/_talk/today-talk.json');
  const root = mountClassTalk({ body: new Node('div'), person, when, pack, frame, shared, chartPack });
  press(root, 'seeNow');
  const seen = words(root), turn = dayIndex(when) % 7;
  assert.ok(['good', 'low'].some(kind => seen.includes(raw[`result.answer.hard.${kind}.${turn}`])), 'answer');
  for (const key of ['result.todo.hard', 'result.method.hard.listen']) assert.ok(seen.includes(raw[key]), key);
});

test('each worry has seven good and seven low sentences, none twice', () => {
  for (const care of ['turn', 'sleepy', 'hard']) {
    const lines = ['good', 'low'].flatMap(kind => [0, 1, 2, 3, 4, 5, 6].map(turn => raw[`result.answer.${care}.${kind}.${turn}`]));
    assert.equal(new Set(lines).size, 14, care);
  }
});

test('the answer turns with the date and takes the low set when the chat opened low', async t => {
  await env();
  const shared = disk('content/ko/_talk/school-result.json'), chartPack = disk('content/ko/_talk/today-talk.json');
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const answerOn = async (date, options = {}) => {
    installEnv(); document.createElement = tag => new Node(tag); document.createElementNS = (_, tag) => new Node(tag);
    _resetMemory();
    const root = mountClassTalk({ body: new Node('div'), person: {}, when: date, pack, frame, shared, chartPack, ...options });
    press(root, 'hard', 'skip', 'part-1');
    await settle(2300, t);
    press(root, 'meaning');
    return words(root);
  };
  // 2026-12-28 is a Monday: the first sentence. Without a birth date it is always the good set.
  assert.ok((await answerOn('2026-12-28')).includes(raw['result.answer.hard.good.0']));
  assert.ok((await answerOn('2026-12-29')).includes(raw['result.answer.hard.good.1']));
  assert.ok((await answerOn('2026-12-28', { person, daily: { band: 'caution' } })).includes(raw['result.answer.hard.low.0']));
});

test('two questions, the back of the book, then the page stays; without the result words it ends there', async t => {
  await env(); const root = mount();
  press(root, 'sleepy', 'write');
  assert.ok(words(root).includes(pack['care.sleepy.reply']));
  assert.ok(words(root).includes(pack['tool.question']));
  assert.ok(words(root).includes('오늘의 책'));
  t.mock.timers.enable({ apis: ['setTimeout'] });
  press(root, 'part-2');
  assert.equal(act(root, 'toolSkip'), undefined);
  assert.ok(words(root).includes('책장이 넘어가고 있어요.'));
  assert.equal(saved().pick, null);
  await settle(2300, t);
  assert.equal(saved().pick, 2);
  for (const node of [root, mount()]) {
    assert.ok(words(node).includes(pack['line.2']));
    assert.ok(words(node).includes('뒤쪽에서 멈추었어요. 밑줄 친 문장이 보여요.'));
    assert.equal(act(node, 'part-2').getAttribute('aria-pressed'), 'true');
    assert.equal(act(node, 'part-0').disabled, true);
    assert.equal(act(node, 'meaning'), undefined);
  }
});

test('the second question can be skipped and "open it for me" shows the middle page at once', async t => {
  await env(); const root = mount();
  press(root, 'hard', 'skip');
  assert.ok(words(root).includes('괜찮아요. 그럼 책을 같이 펼쳐 봐요.'));
  t.mock.timers.enable({ apis: ['setTimeout'] });
  press(root, 'toolSkip');
  await settle(40, t);
  assert.equal(saved().pick, AUTO_PART);
  assert.ok(words(root).includes(pack['line.1']));
});
