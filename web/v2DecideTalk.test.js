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
import { mountDecideTalk } from './screens/v2-decide-talk.js';
import { cardKey, decidePackReady } from './decideTalk.js';
import { resultBasis } from './resultBasis.js';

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
// As the app loads it: the shared sentences of the other days under the chat's own pack.
const pack = { ...disk('content/ko/_talk/work-days.json'), ...disk('content/ko/_talk/decide-talk.json') };
// The screen probes optional keys, so only the test's own reads go through this view: a renamed key throws (silent-read S6).
const written = strictKeys(pack, Object.keys(pack), 'v2DecideTalk: decide-talk.ko'), frame = disk('content/ko/_talk/frame-talk.json');
const person = { birth: '1990-05-17', hour: 10 }, when = '2026-12-23';
const saved = () => readAction('work', when, null, stampOf(person, person.cal)).progress?.talk?.decide;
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
const mount = () => mountDecideTalk({ body: new Node('div'), person, when, pack, frame });

test('the pack is complete and a missing card is noticed', () => {
  assert.equal(decidePackReady(pack), true);
  assert.equal(decidePackReady({ ...pack, [cardKey('person', 2)]: '' }), false);
});

test('every screen language gets the play', async () => {
  for (const lang of ['en', 'ja', 'ru', 'zh-Hans', 'vi']) {
    await env(lang);
    assert.notEqual(mount(), null, lang);
  }
});

test('two questions, an envelope, the seal, then the card stays and the meaning button opens the result', async t => {
  await env(); const root = mount();
  press(root, 'week', 'money');
  assert.equal(saved().answers.why, undefined, 'a word in the blank is not an answer before OK');
  press(root, 'ok');
  assert.ok(words(root).includes('돈 때문에 정하기 어려워요.'));
  assert.ok(words(root).includes(written['tool.question']));
  t.mock.timers.enable({ apis: ['setTimeout'] });
  press(root, 'env-1');
  await settle(260, t);
  assert.equal(act(root, 'toolSkip'), undefined);
  assert.equal(saved().pick, null);
  press(root, 'envOpen');
  await settle(1200, t);
  assert.equal(saved().pick, 1);
  for (const node of [root, mount()]) {
    assert.ok(words(node).includes(pack['card.money.1']));
    assert.ok(words(node).includes('두 번째 봉투에서 카드가 나왔어요.'));
    assert.ok(act(node, 'meaning'));
    assert.equal(walk(node).filter(n => n.className?.split(' ').includes('art-rock')).length, 0, 'an answered envelope stands still');
  }
  press(root, 'meaning');
  // The approved result page rocks its own picture (.envtop); the talk above it stays still.
  for (const node of [root, mount()]) assert.equal(walk(node).filter(n => n.className?.split(' ').includes('art-rock')).length, 1);
});

test('"choose for me" opens the first envelope with no more presses', async t => {
  await env(); const root = mount();
  press(root, 'today', 'person', 'ok');
  t.mock.timers.enable({ apis: ['setTimeout'] });
  press(root, 'toolSkip');
  await settle(1600, t);
  assert.equal(saved().pick, 0);
  assert.ok(words(root).includes(pack['card.person.0']));
});

// 1970-02-06 has the values drawn in the result mock: -1, -1, 0, -3, 0, +3, 0 from 24 December.
const drawn = { birth: '1970-02-06', hour: 10 }, day = '2026-12-24';
const result = async (t, why, envelope, who = drawn, date = day) => {
  await env();
  const root = mountDecideTalk({ body: new Node('div'), person: who, when: date, pack, frame });
  press(root, 'week', why, 'ok');
  t.mock.timers.enable({ apis: ['setTimeout'] });
  press(root, `env-${envelope}`);
  await settle(260, t);
  press(root, 'envOpen');
  await settle(1200, t);
  press(root, 'meaning');
  return root;
};
const find = (root, name, value) => walk(root).filter(node => node.getAttribute(name) != null &&(value === undefined || node.getAttribute(name) === value));

test('the drawn day shows the whole result of the mock', async t => {
  const root = await result(t, 'money', 1);
  assert.deepEqual(find(root, 'data-chart').map(node => node.getAttribute('data-chart')), ['saju', 'week']);
  assert.equal(find(root, 'data-face', 'caution').length, 1);
  for (const key of ['result.answer.caution', 'chart.saju.say.-1.0', 'result.check.money.1.question',
    'result.why', 'result.unchanged', 'result.todo.money.1.job', 'result.fold.money']) assert.ok(words(root).includes(pack[key]), key);
  assert.ok(words(root).includes('27일은 신경 쓸 것이 가장 많고, 29일은 도움 되는 것이 가장 많아요.'));
  // Not drawn but not removed: the frame's tone choice and "read again"; no "will" row and no share.
  assert.ok(words(root).includes(frame.toneQuestion));
  assert.ok(act(root, 'again'));
  assert.equal(act(root, 'will'), undefined);
});

const order = root => find(root, 'data-talk-result')[0].children
  .filter(node => node.getAttribute('data-talk-fixed') == null)
  .map(node => node.getAttribute('data-talk-block') ?? (node.className === 'talk__last' ? 'last' : 'rest'));

test('a tone changes the last line only; no block moves and the fold stays last', async t => {
  const root = await result(t, 'money', 1);
  const drawn = ['answer', 'rest', 'rest', 'rest', 'why', 'todo', 'last', 'fold'];
  for (const tone of ['gentle', 'short', 'honest', 'gentle']) {
    if (tone !== 'gentle') press(root, `tone-${tone}`);
    assert.deepEqual(order(root), drawn, tone);
    const last = find(root, 'data-talk-result')[0].children.find(node => node.className === 'talk__last');
    assert.deepEqual(last.children.map(node => node.className), ['talk__plain'], 'plain centred line, no bubble');
  }
});

test('read again keeps the earlier result with its own card', async t => {
  const root = await result(t, 'money', 1);
  press(root, 'again', 'person', 'ok');
  const cards = find(root, 'data-talk-result');
  assert.equal(cards.length, 2);
  assert.ok(words(cards[0]).includes(pack['card.money.1']));
  assert.ok(words(cards[1]).includes(pack['card.person.1']));
});

test('number and star-sign days draw the titles and labels of the chart page', async t => {
  for (const id of ['numbers', 'star']) {
    const date = [...Array(14).keys()].map(i => `2026-12-${String(i + 10)}`).find(d => resultBasis(d, 'work') === id);
    const root = await result(t, 'money', 1, drawn, date);
    t.mock.timers.reset();
    const chart = find(root, 'data-chart', id)[0];
    assert.ok(chart, id);
    assert.ok(words(chart).includes(pack[`chart.${id}.title`]));
  }
});

test('every card has its check list, thing to try, reason and daily line', async t => {
  const root = await result(t, 'time', 2);
  for (const key of ['result.check.title', 'result.check.time.2.question', 'result.todo.title', 'result.todo.time.2.job',
    'result.fold.time', 'result.daily.time.0']) assert.ok(words(root).includes(pack[key]), key);
  assert.ok(!words(root).includes(pack['result.check.money.1.question']));
});

// Page 1 mock 2026-12-24 11:30: every day has its basis block, the week and the reason.
test('the next day draws the five elements in plain names with its own sentences', async t => {
  const root = await result(t, 'money', 1, drawn, '2026-12-25');
  assert.equal(resultBasis('2026-12-25', 'work'), 'elements');
  assert.deepEqual(find(root, 'data-chart').map(node => node.getAttribute('data-chart')), ['elements', 'week']);
  assert.ok(words(root).includes(pack['chart.elements.title']));
  assert.match(words(root), /오늘 날짜의 기운은 [^.]+\. 내가 타고난 기운에는 [^.]+\./);
  assert.ok(words(root).includes(pack['day.why.elements.0']));
  assert.ok(words(root).includes(pack['result.daily.money.1']));
});

test('a birth date without a saju verdict says so and draws no bars, face or week', async t => {
  const root = await result(t, 'money', 1, { birth: '1961-07-07' });
  assert.deepEqual(find(root, 'data-chart').map(node => node.getAttribute('data-chart')), ['saju']);
  assert.ok(words(root).includes(pack['day.unknown']));
  assert.match(words(root), /오늘 날짜의 기운은 /);
  assert.equal(find(root, 'data-face').length, 0);
});

test('the second half of ten days uses the other wording', async t => {
  const root = await result(t, 'money', 1, { birth: '1988-07-02' }, '2026-12-29');
  assert.equal(resultBasis('2026-12-29', 'work'), 'saju');
  assert.ok(words(root).includes(pack['day.why.saju.1']));
  assert.match(words(root), /하늘 글자와 땅 글자를 더하면 /);
});

test('without a birth date there is no face and no chart', async t => {
  const root = await result(t, 'money', 1, {});
  assert.equal(find(root, 'data-chart').length, 0);
  assert.equal(find(root, 'data-face').length, 0);
  assert.ok(words(root).includes(pack['result.check.money.1.question']));
});
