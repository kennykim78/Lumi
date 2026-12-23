// Real event handlers on a small DOM stand-in. Layout, dragging and animation are not checked here.
import { strictKeys } from '../tools/_strict-keys.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { FakeNode, walk } from './boardQueueHarness.js';
import { initI18n } from './i18nClient.js';
import { _resetMemory, readAction } from './actionStore.js';
import { stampOf } from './selfStamp.js';
import { mountCoworkerTalk } from './screens/v2-coworker-talk.js';
import { TIES, AUTO_TIE, coworkerPackReady } from './coworkerTalk.js';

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
const raw = disk('content/ko/_talk/coworker-talk.json');
// A renamed key has to throw here instead of reading as undefined (silent-read S6).
const pack = strictKeys(raw, Object.keys(raw), 'v2CoworkerTalk: coworker-talk.ko'), frame = disk('content/ko/_talk/frame-talk.json');
const person = { birth: '1990-05-17', hour: 10 }, when = '2026-12-24';
const saved = (pairId = null) => readAction(pairId ? 'couple' : 'work', when, pairId, stampOf(person, person.cal)).progress?.talk?.coworker;
const act = (root, id) => walk(root).find(node => node.getAttribute('data-talk-action') === id);
const words = root => walk(root).filter(node => node.tag !== 'style').map(node => node._text).join('\n');
const press = (root, ...ids) => { for (const id of ids) { const node = act(root, id); assert.ok(node, id); node.click(); } };

async function env(locale = 'ko') {
  installEnv();
  document.createElement = tag => new Node(tag);
  document.createElementNS = (_, tag) => new Node(tag);
  globalThis.matchMedia = () => ({ matches: true });
  _resetMemory();
  await initI18n(locale);
}
const mount = pairId => mountCoworkerTalk({ body: new Node('div'), person, when, pairId, pack, frame });

test('the pack is complete and a missing line is noticed', () => {
  assert.equal(coworkerPackReady(pack), true);
  assert.equal(coworkerPackReady({ ...pack, 'diff.reply.half': '' }), false);
  assert.equal(TIES.length, 9);
  assert.ok(TIES.includes(AUTO_TIE));
});

test('Vietnamese screens get no play', async () => {
  await env('vi');
  assert.equal(mount(), null);
});

test('two questions, a knot on each thread, then the tie stays and there is no result', async () => {
  await env(); const root = mount();
  press(root, 'boss', 'ok');
  assert.ok(words(root).includes(pack['diff.reply.half']));
  press(root, 'yours-time');
  assert.ok(words(root).includes(pack['tool.first']));
  assert.equal(saved().pick, null);
  press(root, 'mine-talk');
  assert.ok(words(root).includes(pack['tool.next']));
  press(root, 'yours-time');
  await Promise.resolve();
  assert.equal(saved().pick, 'talk-time');
  for (const node of [root, mount()]) {
    assert.ok(words(node).includes('내 실의 「말」 매듭과 상대 실의 「시간」 매듭을 이었어요.'));
    assert.equal(act(node, 'mine-talk').getAttribute('aria-pressed'), 'true');
    assert.equal(act(node, 'mine-work').disabled, true);
    assert.equal(act(node, 'meaning'), undefined);
    assert.equal(act(node, 'toolSkip'), undefined);
  }
});

test('"tie it for me" ties the drawn pair, kept for that pair only', async () => {
  await env(); const root = mount('a|b');
  press(root, 'junior', 'ok', 'toolSkip');
  await Promise.resolve();
  assert.equal(saved('a|b').pick, AUTO_TIE);
  assert.equal(saved('c|d'), undefined);
  assert.equal(saved(), undefined);
});
