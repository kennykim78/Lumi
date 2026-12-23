// Real event handlers on a small DOM stand-in. Layout and animation are not checked here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { FakeNode, walk } from './boardQueueHarness.js';
import { initI18n, t } from './i18nClient.js';
import { _resetMemory, readAction, setScene } from './actionStore.js';
import { stampOf } from './selfStamp.js';
import { loverDeck } from './loverTalk.js';
import { mountLoverTalk } from './screens/v2-lover-talk.js';
import { judgeCouple } from './screens/v2-couple-steps.js';
import { dayIndex } from '../engine/element.js';
import { strictKeys } from '../tools/_strict-keys.mjs';

class Node extends FakeNode {
  constructor(tag) { super(tag); this.value = ''; }
  remove() {
    if (this.parentNode) this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1);
    this.parentNode = null;
  }
  appendChild(child) { child.remove?.(); return super.appendChild(child); }
  append(...children) { for (const child of children) this.appendChild(child); }
  removeAttribute(key) { delete this.attrs[key]; }
  matches(selector) { return selector.startsWith('.') ? this.className.split(' ').includes(selector.slice(1)) : this.tag === selector; }
  querySelector(selector) { return walk(this).slice(1).find(node => node.matches?.(selector)) || null; }
}

const disk = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const rawPack = disk('content/ko/_talk/lover-talk.json'), frame = disk('content/ko/_talk/frame-talk.json');
const pack = strictKeys(rawPack, Object.keys(rawPack), 'v2LoverTalk.pack');
const person = { birth: '1990-05-17', hour: 10 }, when = '2026-12-22', pairId = 'a|b';
const self = stampOf(person, person.cal);
const deck = loverDeck(pairId, when);
const saved = () => readAction('couple', when, pairId, self).progress?.talk?.lover;
const act = (root, id) => walk(root).find(node => node.getAttribute('data-talk-action') === id);
const words = root => walk(root).filter(node => node.tag !== 'style').map(node => node._text).join('\n');
const blocks = root => walk(root).map(node => node.getAttribute('data-talk-block')).filter(Boolean);
const images = root => walk(root).filter(node => node.tag === 'img' && node.className === 'rc41-card-image');

async function env(locale = 'ko') {
  installEnv();
  document.createElement = tag => new Node(tag);
  document.createElementNS = (_, tag) => new Node(tag);
  _resetMemory();
  await initI18n(locale);
}
const tarot = disk('content/ko/_v2/tarot.json');
const shared = { ...disk('content/ko/_talk/friend-result.json'), ...disk('content/ko/_talk/friend-talk.json') };
const labels = { me: '나', them: '준호' };
const extra = { tarot, labels, shared };
const mount = (more = {}) => mountLoverTalk({ body: new Node('div'), person, when, pairId, paired: null, pack, frame, ...extra, ...more });
const press = (root, ...ids) => { for (const id of ids) { const node = act(root, id); assert.ok(node, id); node.click(); } };

test('Vietnamese screens and incomplete packs get no play and save nothing', async () => {
  await env('vi'); assert.equal(mount(), null); assert.equal(saved(), undefined);
  await env(); assert.equal(mount({ pack: {} }), null);
});

// The approved sample: partner to me is good, me to partner is caution, and the step stays on caution.
const judged = date => judgeCouple({ birth: '1988-07-02' }, { birth: '1995-11-23' }, date);
const marked = (root, kind) => walk(root).filter(node => node.getAttribute('data-lover-block') === kind).length;
const toResult = root => press(root, 'heart', 'skip', 'toolSkip', 'flip-me', 'flip-you', 'meaning');

test('the month-and-year day draws arrows, the stair and the reason; other days draw none of them', async () => {
  const day = date => (((dayIndex(date) + 3) % 5) + 5) % 5;
  const chartDay = '2026-12-26';
  assert.equal(day(chartDay), 3);
  await env();
  const root = mount({ when: chartDay, paired: judged(chartDay) }); toResult(root);
  assert.deepEqual([marked(root, 'arrows'), marked(root, 'stair')], [1, 1]);
  assert.ok(words(root).includes(pack['why.first']));
  assert.ok(words(root).includes(pack['feel.myEasy'].replaceAll('{them}', labels.them)));
  assert.doesNotMatch(words(root), /\{\w+\}|v2\w+\./);
  _resetMemory();
  const other = mount({ when: '2026-12-27', paired: judged('2026-12-27') }); toResult(other);
  assert.deepEqual([marked(other, 'arrows'), marked(other, 'stair')], [0, 0]);
  assert.ok(!words(other).includes(pack['why.first']));
});

test('a step one up draws the stair with its date; any other move draws none', async () => {
  await env();
  const steps = ['hard', 'caution', 'neutral', 'smooth', 'good'];
  const paired = (from, to) => ({ ...judged('2026-12-26'), relation: { ...judged('2026-12-26').relation, flowStep: { from, to } } });
  const draw = (from, to) => { _resetMemory(); const root = mount({ when: '2026-12-26', paired: paired(from, to) }); toResult(root); return root; };
  const up = draw('caution', 'neutral');
  assert.equal(marked(up, 'stair'), 1);
  assert.ok(words(up).includes('12월 26일에는 주의에서 보통으로 한 칸 올라가요.'));
  assert.ok(words(draw('neutral', 'smooth')).includes('보통에서 순조로 한 칸'));
  for (const [from, to] of [['neutral', 'caution'], [steps[1], steps[3]]]) assert.equal(marked(draw(from, to), 'stair'), 0);
});

test('a nameless partner gets no sentence with a name in it', async () => {
  await env();
  const root = mount({ when: '2026-12-26', paired: judged('2026-12-26'), labels: { me: '나', them: t('v2steps.namePlaceholder') } });
  toResult(root);
  assert.deepEqual([marked(root, 'arrows'), marked(root, 'stair')], [0, 0]);
});

test('tone changes only the last line, and the will button stays pressed after a reload', async () => {
  await env(); const root = mount(); toResult(root);
  press(root, 'tone-short');
  assert.ok(words(root).includes(frame['tone.short.last']));
  assert.ok(!words(root).includes(frame['tone.gentle.last']));
  press(root, 'will');
  assert.equal(act(root, 'will').disabled, true);
  const again = mount();
  assert.equal(act(again, 'will').disabled, true);
  assert.ok(words(again).includes(frame.willDone));
});

test('two questions, two cards out of seven, flipped in order, then the result', async () => {
  await env(); const root = mount();
  press(root, 'heart');
  press(root, 'skip');
  assert.ok(words(root).includes(pack.skipReply));
  assert.equal(walk(root).filter(node => /^card-\d$/.test(node.getAttribute('data-talk-action') || '')).length, 7);
  assert.equal(images(root).length, 0, 'no face is in the page before a flip');
  press(root, 'card-3');
  assert.ok(words(root).includes(pack['tool.pickYou']));
  press(root, 'card-3');
  assert.equal(act(root, 'flip-me'), undefined, 'the same card cannot fill both seats');
  press(root, 'card-5');
  assert.equal(act(root, 'toolSkip'), undefined);
  assert.equal(act(root, 'flip-you').disabled, true);
  press(root, 'flip-me');
  assert.equal(images(root).length, 1);
  press(root, 'flip-you');
  assert.equal(saved().pick, `${deck[3]}-${deck[5]}`);
  assert.equal(images(root).length, 2);
  assert.ok(words(root).includes(pack['tool.done']));
  press(root, 'meaning');
  assert.equal(root.getAttribute('data-talk-view'), 'result');
  assert.deepEqual(blocks(root), ['answer', 'pair', 'todo']);
  for (const key of [`card.${deck[3]}.me`, `card.${deck[5]}.you`, 'why.heart', 'fixed']) assert.ok(words(root).includes(pack[key]), key);
  assert.doesNotMatch(words(root), /\{\w+\}|v2\w+\./);
});

test('focus goes to the next card still in the deck after the first pick', async () => {
  await env(); const root = mount();
  let focused = null;
  const spy = () => walk(root).forEach(node => { node.focus = () => { focused = node.getAttribute('data-talk-action'); }; });
  press(root, 'heart', 'skip');
  spy();
  press(root, 'card-6');
  assert.equal(focused, 'card-0', 'wraps past the last card');
});

test('asking for the result early keeps the card already chosen', async () => {
  await env(); const root = mount();
  press(root, 'future', 'yes', 'card-4', 'seeNow');
  assert.equal(saved().pick, `${deck[4]}-${deck[0]}`);
});

test('reading again changes only the worry, and coming back shows the same cards', async () => {
  await env(); const root = mount();
  press(root, 'quarrel', 'no', 'toolSkip', 'flip-me', 'flip-you', 'meaning');
  const pick = saved().pick;
  assert.equal(pick, `${deck[0]}-${deck[1]}`);
  assert.ok(words(root).includes(pack['todo.lowContact']));
  press(root, 'again', 'future');
  assert.deepEqual([saved().pick, saved().answers.want, saved().answers.often], [pick, 'future', 'no']);
  assert.equal(mount().getAttribute('data-talk-view'), 'result');
});

test('the talk record keeps the other couple records of the day', async () => {
  await env();
  setScene('couple', when, { tool: { rolled: true }, talk: { step: 'kind' }, progress: { step: 2 } }, pairId, self);
  press(mount(), 'heart');
  const record = readAction('couple', when, pairId, self);
  assert.deepEqual([record.tool.rolled, record.talk.step, record.progress.step], [true, 'kind', 2]);
  assert.equal(record.progress.talk.lover.answers.want, 'heart');
});

test('the conversation and the two cards stay above the result after a reload', async () => {
  await env(); const byCls = (root, cls) => walk(root).filter(node => String(node.className).split(' ').includes(cls));
  press(mount(), 'heart', 'skip', 'toolSkip', 'flip-me', 'flip-you', 'meaning');
  const root = mount(); const [log] = byCls(root, 'talk__log');
  assert.deepEqual(byCls(log, 'talk__me').map(node => node._text).slice(-2), [t('v2friendtalk.skip'), frame.meaning]);
  assert.equal(images(log).length, 2);
});
