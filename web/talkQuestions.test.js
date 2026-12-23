// Question kinds of the shared chat frame and a play that stops at its finished tool. Layout is not checked here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { FakeNode, walk, byClass } from './boardQueueHarness.js';
import { initI18n } from './i18nClient.js';
import { _resetMemory, readAction } from './actionStore.js';
import { questionControls } from './ui/talkQuestions.js';
import { mountTalk } from './talkFrame.js';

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

const act = (root, id) => walk(root).find(node => node.getAttribute('data-talk-action') === id);
const words = root => walk(root).filter(node => node.tag !== 'style').map(node => node._text).join('\n');
const options = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];

async function env() {
  installEnv();
  document.createElement = tag => new Node(tag);
  document.createElementNS = (_, tag) => new Node(tag);
  _resetMemory();
  await initI18n('ko');
}
function ask(step) {
  const parent = new Node('div'), picks = [];
  questionControls(parent, step, 'q', value => picks.push(value));
  return { parent, picks };
}

test('row, two and objs pick on the first press', async () => {
  await env();
  for (const kind of ['row', 'two', 'objs']) {
    const art = () => new Node('svg');
    const { parent, picks } = ask({ kind, options: kind === 'objs' ? options.map(o => ({ ...o, art })) : options });
    assert.equal(byClass(parent, `talk__${kind}`).length, 1, kind);
    act(parent, 'b').click();
    assert.deepEqual(picks, ['b'], kind);
    assert.equal(walk(parent).filter(node => node.tag === 'svg').length, kind === 'objs' ? 2 : 0, kind);
  }
});

test('fill: OK waits for a word, and the word stands in the sentence', async () => {
  await env();
  const { parent, picks } = ask({ kind: 'fill', options, ok: 'ok', fill: word => `before ${word} after` });
  const ok = act(parent, 'ok'), blank = byClass(parent, 'talk__blank')[0];
  assert.equal(ok.disabled, true);
  act(parent, 'a').click(); act(parent, 'b').click();
  assert.equal(act(parent, 'a').getAttribute('aria-pressed'), 'false');
  assert.equal(act(parent, 'b').getAttribute('aria-pressed'), 'true');
  assert.equal(walk(blank).map(node => node._text).join(''), 'before B after');
  assert.deepEqual(picks, []);
  ok.click();
  assert.deepEqual(picks, ['b']);
});

test('dist: the other face moves with the slider', async () => {
  await env();
  const step = { kind: 'dist', min: 1, max: 5, initial: 3, ends: ['x', 'y', 'z'], who: ['me', 'you', 'cloud'], valueText: v => `v${v}`, ok: 'ok' };
  const { parent, picks } = ask(step);
  const gap = byClass(parent, 'talk__gap')[0], input = walk(parent).find(node => node.tag === 'input');
  assert.equal(gap.getAttribute('style'), '--p:0.5');
  input.value = '5';
  for (const handler of input.listeners.input) handler({ target: input });
  assert.equal(gap.getAttribute('style'), '--p:1');
  act(parent, 'ok').click();
  assert.deepEqual(picks, [5]);
});

test('a slider keeps its old shape: no faces', async () => {
  await env();
  const { parent } = ask({ kind: 'slider', min: 1, max: 5, initial: 3, ends: ['x', 'y', 'z'], valueText: v => `v${v}`, ok: 'ok' });
  assert.equal(byClass(parent, 'talk__gap').length, 0);
  assert.equal(byClass(parent, 'talk__lv').length, 0);
});

const frame = JSON.parse(readFileSync(new URL('../content/ko/_talk/frame-talk.json', import.meta.url), 'utf8'));
const play = () => ({
  id: 'open', title: 'title', asked: 'asked', skipReply: 'skipped', worry: 'why',
  steps: [{ id: 'why', kind: 'dist', question: 'q1', min: 1, max: 5, initial: 3, ends: ['x', 'y', 'z'], who: ['me', 'you', 'moon'],
    valueText: v => `v${v}`, ok: 'ok', say: v => `said ${v}`, reply: () => 'reply' }],
  tool: {
    values: [0, 1], question: 'tool question', auto: () => 0, art: () => new Node('div'),
    mount(parent, onPick) { const b = new Node('button'); b.setAttribute('data-talk-action', 'tool'); b.addEventListener('click', () => onPick(1)); parent.appendChild(b); },
    picked(pick) { const p = new Node('p'); p.textContent = `done ${pick}`; return p; },
  },
});
const mount = () => mountTalk({ body: new Node('div'), play: play(), frame, when: '2026-12-23', self: 'me' });
const saved = () => readAction('work', '2026-12-23', null, 'me').progress?.talk?.open;

test('without a result the chat ends at the finished tool, also after a resume', async () => {
  await env();
  const root = mount();
  assert.equal(act(root, 'seeNow').hidden, true);
  act(root, 'ok').click();
  act(root, 'tool').click();
  assert.equal(saved().pick, 1);
  for (const node of [root, mount()]) {
    assert.ok(words(node).includes('done 1'));
    assert.equal(act(node, 'meaning'), undefined);
    assert.equal(act(node, 'seeNow').hidden, true);
    assert.equal(node.getAttribute('data-talk-view'), 'chat');
    assert.ok(words(node).includes('said 3'));
  }
});
