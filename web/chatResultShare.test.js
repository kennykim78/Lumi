// Disk-only screen/event tests. No browser, network, server or real share sheet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { FakeNode, walk } from './boardQueueHarness.js';
import { initI18n, t } from './i18nClient.js';
import { _resetMemory } from './actionStore.js';
import { _setFlagsForTest } from './flags.js';
import { stampOf } from './selfStamp.js';
import { judgeCouple } from './screens/v2-couple-steps.js';
import { chartLines } from './coworkerTalk.js';
import { chatShareButton, chatShareSentence, _setV2ShareDepsForTest } from './screens/v2-share-button.js';
import { mountCollabTalk } from './screens/v2-collab-talk.js';
import { mountCoworkerTalk } from './screens/v2-coworker-talk.js';
import { mountDecideTalk } from './screens/v2-decide-talk.js';
import { mountFocusTalk } from './screens/v2-focus-talk.js';
import { mountPresentTalk } from './screens/v2-present-talk.js';
import { mountClassTalk } from './screens/v2-class-talk.js';
import { mountProjectTalk } from './screens/v2-project-talk.js';
import { mountSchoolmateTalk } from './screens/v2-schoolmate-talk.js';
import { mountExamTalk } from './screens/v2-exam-talk.js';
import { mountLoverTalk } from './screens/v2-lover-talk.js';
import { mountFriendTalk } from './screens/v2-friend-talk.js';
import { mountGroupTalk } from './screens/v2-group-talk.js';

class Node extends FakeNode {
  remove() {
    if (this.parentNode) this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1);
    this.parentNode = null;
  }
  appendChild(child) { child.remove?.(); return super.appendChild(child); }
  append(...children) { children.forEach(child => this.appendChild(child)); }
  matches(selector) {
    const attr = [...selector.matchAll(/\[([^=\]]+)(?:="([^"]*)")?\]/g)];
    if (attr.some(([, key, value]) => value === undefined ? this.getAttribute(key) == null : this.getAttribute(key) !== value)) return false;
    const plain = selector.replace(/\[[^\]]*\]/g, '');
    if ([...plain.matchAll(/\.([\w-]+)/g)].some(([, cls]) => !this.className.split(' ').includes(cls))) return false;
    const tag = plain.split(/[.#\[:]/)[0];
    return !tag || this.tag === tag;
  }
  querySelectorAll(selector) {
    const parts = selector.split(' '), last = parts.pop();
    return walk(this).slice(1).filter(node => node.matches(last) && (!parts.length || (() => {
      let parent = node.parentNode;
      while (parent && parent !== this) { if (parent.matches(parts.join(' '))) return true; parent = parent.parentNode; }
      return false;
    })()));
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
}
const disk = file => JSON.parse(readFileSync(new URL(`../content/ko/${file}.json`, import.meta.url), 'utf8'));
const packOf = name => disk(`_talk/${name}`);
const frame = packOf('frame-talk'), shared = packOf('school-result'), chartPack = packOf('today-talk');
const friend = { ...packOf('friend-result'), ...packOf('friend-talk') };
const person = { birth: '1990-05-17', hour: 10, nickname: 'PRIVATE_SELF' };
const partner = { birth: '1985-12-24', nickname: 'PRIVATE_PARTNER' };
const when = '2026-12-24', pairId = 'a|b', self = stampOf(person, person.cal);
const labels = { me: person.nickname, them: partner.nickname };
const action = (root, id) => walk(root).find(node => ['data-talk-action', 'data-friend-action', 'data-group-action'].some(key => node.getAttribute(key) === id));
const press = (root, ...ids) => ids.forEach(id => { const node = action(root, id); assert.ok(node, id); node.click(); });
const first = value => value.trim().split(/(?<=[.!?])\s/u)[0];

async function env(context) {
  installEnv();
  document.createElement = tag => new Node(tag);
  document.createElementNS = (_, tag) => new Node(tag);
  delete globalThis.matchMedia;
  _resetMemory();
  await initI18n('ko');
  _setFlagsForTest({ v2Share: true, v2GroupPair: true });
  const captured = { cards: [], sends: [] };
  _setV2ShareDepsForTest({
    canvas: () => ({ testCanvas: true }),
    render: (_, built, labels) => captured.cards.push({ built, labels }),
    share: async (_, opts) => { captured.sends.push(opts); return 'cancelled'; },
    toast: () => assert.fail('sharing failed'),
  });
  context.after(() => _setV2ShareDepsForTest());
  return captured;
}

async function checkShare(root, captured, expected) {
  const buttons = walk(root).filter(node => node.getAttribute('data-role') === 'share');
  assert.equal(buttons.length, 1, 'exactly one share button');
  const [btn] = buttons;
  assert.equal(btn.parentNode.children.at(-1), btn, 'at the bottom of the result');
  assert.equal(btn.textContent, t('common.share'));
  assert.equal(btn.getAttribute('style'), undefined);
  assert.equal(btn.getAttribute('data-act'), 'share');
  await Promise.all(btn.listeners.click.map(fn => fn()));
  assert.equal(captured.cards.length, 1);
  assert.deepEqual(captured.cards[0].built.sentence, expected);
  assert.deepEqual(Object.keys(captured.cards[0].built).sort(), ['date', 'kind', 'labelKey', 'sentence']);
  const output = JSON.stringify(captured);
  for (const secret of [person.birth, partner.birth, person.nickname, partner.nickname, 'PRIVATE_ANSWER', 'PRIVATE_THIRD']) assert.ok(!output.includes(secret), secret);
  assert.deepEqual(Object.keys(captured.sends[0]), ['fileName'], 'the existing image-only share adds no text, URL or answers');
}

test('first sentence only, including punctuation, quotes and a following birth date', () => {
  for (const [input, expected] of [
    [' 첫 문장이에요. 생일은 1990-05-17이에요. PRIVATE_ANSWER', '첫 문장이에요.'],
    ['잘 될까요? 다음 문장입니다.', '잘 될까요?'],
    ['좋아요!\nPRIVATE_THIRD', '좋아요!'],
    ['“같이 해요.” 다음 문장입니다.', '“같이 해요.”'],
    ['지금 같이 시작해요', '지금 같이 시작해요'],
  ]) assert.equal(chatShareSentence(input), expected);
  for (const value of [null, {}, '', '{name}의 결과예요.', '1990-05-17에 태어났어요.', '1990년 5월 17일 생일이에요.']) assert.equal(chatShareSentence(value), '');
});

test('the shared card contains only the first sentence; unsafe input and disabled feature add no button', async context => {
  const captured = await env(context), root = new Node('div');
  root.appendChild(chatShareButton('today', '함께 시작해 보세요. 1990-05-17 PRIVATE_ANSWER PRIVATE_THIRD', when));
  await checkShare(root, captured, '함께 시작해 보세요.');
  assert.equal(chatShareButton('today', '1990-05-17 생일이에요.', when), null);
  _setFlagsForTest({ v2Share: false });
  assert.equal(chatShareButton('today', '함께 시작해 보세요.', when), null);
});

const cases = [
  ['collab', mountCollabTalk, ['ok', 'speed'], false],
  ['decide', mountDecideTalk, ['week', 'money', 'ok'], false],
  ['focus', mountFocusTalk, ['25', 'phone'], false],
  ['present', mountPresentTalk, ['boss', 'ask', 'am', 'skip'], false],
  ['class', mountClassTalk, ['sleepy', 'write'], true],
  ['project', mountProjectTalk, ['late', 'time', 'ok'], true],
  ['schoolmate', mountSchoolmateTalk, ['ok', 'wait'], true],
  ['exam', mountExamTalk, ['memo', 'today', 'skip'], true],
];
for (const [name, mount, actions, school] of cases) {
  test(`${name}: result bottom shares the displayed first sentence without birth dates`, async context => {
    const captured = await env(context);
    const pack = { ...packOf('work-days'), ...packOf(`${name}-talk`) };
    const root = mount({ body: new Node('div'), person, when, pack, frame, shared, chartPack });
    press(root, ...actions, 'seeNow');
    const answer = school ? root.querySelector('.school-big') : root.querySelector('[data-talk-block="answer"] h3');
    assert.ok(answer?.textContent, 'visible result sentence');
    await checkShare(root, captured, first(answer.textContent));
    if (action(root, 'tone-short')) {
      press(root, 'tone-short');
      assert.equal(walk(root).filter(node => node.getAttribute('data-role') === 'share').length, 1, 'tone change does not duplicate sharing');
    }
  });
}

test('coworker: uses the existing anonymous wording even when the result names the partner', async context => {
  const captured = await env(context);
  const pack = { ...chartLines(packOf('friend-talk'), packOf('friend-result')), ...packOf('coworker-talk') };
  for (const key of Object.keys(pack).filter(key => key.startsWith('big.'))) pack[key] = '{subject} 함께 시작해 보세요. PRIVATE_ANSWER 1985-12-24';
  const root = mountCoworkerTalk({ body: new Node('div'), person, when, pairId, paired: judgeCouple(person, partner, when), labels, pack, frame });
  press(root, 'boss', 'ok', 'seeNow');
  assert.ok(root.querySelector('[data-talk-block="answer"] h3').textContent.includes(partner.nickname));
  await checkShare(root, captured, `${pack['who.subject.none']} 함께 시작해 보세요.`);
});

test('lover: shares the displayed answer, not either card choice or chat answers', async context => {
  const captured = await env(context);
  const root = mountLoverTalk({ body: new Node('div'), person, when, pairId, paired: judgeCouple(person, partner, when), labels,
    pack: packOf('lover-talk'), frame, tarot: disk('_v2/tarot'), shared: friend });
  press(root, 'heart', 'skip', 'seeNow');
  await checkShare(root, captured, first(root.querySelector('[data-talk-block="answer"] h3').textContent));
});

test('friend: owns one share button using the chat result, with extras kept', async context => {
  const captured = await env(context);
  const root = mountFriendTalk({ body: new Node('div'), person, when, pairId, self, paired: judgeCouple(person, partner, when), labels,
    pack: friend, steps: [], onLegacy: () => assert.fail('unexpected legacy screen'), resultExtras: () => [new Node('aside')] });
  press(root, 'seeNow');
  const answer = root.querySelector('[data-friend-block="scene"] h3') || root.querySelector('.v2-friend-talk__verdict');
  await checkShare(root, captured, first(answer.textContent));
  const caller = readFileSync(new URL('./screens/v2-couple-steps.js', import.meta.url), 'utf8');
  const extras = caller.slice(caller.indexOf('resultExtras: () =>'), caller.indexOf("} else if (face === 'lover'"));
  assert.doesNotMatch(extras, /v2ShareButton/, 'caller cannot add a second legacy share');
});

const members = [
  { id: 'a', name: person.nickname, birth: person.birth, element: 'wood' },
  { id: 'b', name: partner.nickname, birth: partner.birth, element: 'fire' },
  { id: 'c', name: 'PRIVATE_THIRD', birth: '1970-03-02', element: 'water' },
];
for (const kind of ['same', 'praise']) {
  test(`group ${kind}: only the result sentence, no names, votes or third-party information`, async context => {
    const captured = await env(context);
    context.mock.timers.enable({ apis: ['setTimeout'] });
    const root = await mountGroupTalk({ host: new Node('div'), members, pack: packOf('group-talk'), when, onBack() {} });
    press(root, 'calm', kind, 'countStart');
    for (let n = 0; n < 3; n++) context.mock.timers.tick(700);
    press(root, kind === 'same' ? 'allDone' : 'member-2');
    await checkShare(root, captured, first(root.querySelector('.v2-group-talk__match').textContent));
  });
}

test('group pair closing also shares only its first sentence', async context => {
  const captured = await env(context), pack = packOf('group-talk');
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const root = await mountGroupTalk({ host: new Node('div'), members, pack, when, onBack() {} });
  press(root, 'calm', 'same', 'countStart');
  for (let n = 0; n < 3; n++) context.mock.timers.tick(700);
  press(root, 'allDone', 'nextGame', 'pair-member-0', 'pair-member-1', 'pair-start', 'pair-roll-0', 'pair-roll-1', 'pair-timer-start', 'pair-stop');
  await checkShare(root, captured, pack['pair.close.generate']);
});
