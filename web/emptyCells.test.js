/* '' is a valid translated cell: the screens that read one, rendered in en.
 * Observes: en friend result charts, together reveal sentence and nunchi round; lover charts with the cell empty.
 * Does not observe: real layout, or the p1 tools (their '' particles are only string joins). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { FakeNode, walk } from './boardQueueHarness.js';
import { initI18n } from './i18nClient.js';
import { _resetMemory, setScene } from './actionStore.js';
import { stampOf } from './selfStamp.js';
import { pairDeckId } from '../engine/tarot2/spread.js';
import { judgeCouple } from './screens/v2-couple-steps.js';
import { mountFriendTalk } from './screens/v2-friend-talk.js';
import { mountLoverTalk } from './screens/v2-lover-talk.js';
import { resultBasis } from './resultBasis.js';
import { mountShell } from './play/shell.js';
import { openTogether } from './play/screens/together.js';
import { openNunchi } from './play/screens/nunchi.js';

class Node extends FakeNode {
  constructor(tag) { super(tag); this.value = ''; this.id = ''; }
  remove() {
    if (this.parentNode) this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1);
    this.parentNode = null;
  }
  appendChild(child) { child.remove?.(); return super.appendChild(child); }
  append(...children) { for (const child of children) this.appendChild(child); }
  insertBefore(child, reference) {
    child.remove?.();
    const index = this.children.indexOf(reference);
    this.children.splice(index < 0 ? this.children.length : index, 0, child);
    child.parentNode = this;
    return child;
  }
  replaceChild(child, old) { this.insertBefore(child, old); old.remove(); return old; }
  removeAttribute(key) { delete this.attrs[key]; }
  matches(selector) { return selector.startsWith('.') ? this.className.split(' ').includes(selector.slice(1)) : this.tag === selector; }
  querySelector(selector) { return walk(this).slice(1).find(node => node.matches?.(selector)) || null; }
}

const disk = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const person = { birth: '1990-05-17', hour: 10 }, partner = { birth: '1985-12-24' }, self = stampOf(person, person.cal);
const pairId = pairDeckId(`p:${person.birth}`, `p:${partner.birth}`);
const labels = { me: 'Me', them: 'Jun' };
const DAYS = Array.from({ length: 80 }, (_, i) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10));
const words = root => walk(root).filter(node => node.tag !== 'style').map(node => node._text).filter(Boolean).join('\n');
const marks = (root, attr) => walk(root).map(node => node.getAttribute(attr)).filter(Boolean);
const clean = said => assert.doesNotMatch(said, /[가-힣]|undefined|null|\{\w+\}/);

async function env(locale) {
  installEnv();
  document.createElement = tag => new Node(tag);
  document.createElementNS = (_, tag) => new Node(tag);
  document.createTextNode = value => Object.assign(new Node('#text'), { textContent: value });
  _resetMemory();
  await initI18n(locale);
}
const friendPack = l => ({ ...disk(`content/${l}/_talk/friend-result.json`), ...disk(`content/${l}/_talk/friend-talk.json`) });

async function friend(locale, date) {
  await env(locale);
  setScene('couple', date, { talk: { step: 'result' } }, pairId, self);
  const body = document.createElement('div');
  mountFriendTalk({ body, steps: [], paired: judgeCouple(person, partner, date), labels, pairId, when: date, self, onLegacy() {}, pack: friendPack(locale) });
  return body;
}

test('en friend result draws the same chart blocks as ko', async () => {
  const date = DAYS.find(day => resultBasis(day, 'friend') === 'elements');
  const ko = marks(await friend('ko', date), 'data-friend-block');
  const en = await friend('en', date);
  assert.deepEqual(marks(en, 'data-friend-block'), ko);
  for (const key of ['chart-elements', 'need', 'arrows']) assert.ok(ko.includes(key), key);
  clean(words(en));
});

// The lover play itself opens in Korean only (talkOffered), so the empty cell is put into the ko words.
async function lover(date, cells = {}) {
  await env('ko');
  const body = mountLoverTalk({ body: document.createElement('div'), person, when: date, pairId,
    paired: judgeCouple(person, partner, date), pack: disk('content/ko/_talk/lover-talk.json'),
    frame: disk('content/ko/_talk/frame-talk.json'), tarot: disk('content/ko/_v2/tarot.json'),
    labels, shared: { ...friendPack('ko'), ...cells } });
  assert.ok(body, 'lover talk mounts');
  for (const id of ['heart', 'skip', 'toolSkip', 'flip-me', 'flip-you', 'meaning']) {
    const node = walk(body).find(n => n.getAttribute('data-talk-action') === id);
    assert.ok(node, id);
    node.click();
  }
  return body;
}

test('lover result keeps its day charts when join.subject is empty', async () => {
  for (const date of DAYS.slice(23, 33)) {
    const full = marks(await lover(date), 'data-lover-block');
    assert.ok(full.length, date);
    assert.deepEqual(marks(await lover(date, { 'join.subject': '' }), 'data-lover-block'), full, date);
  }
});

/** One play game in en; `step` presses the current screen until it returns false. */
async function play(open, names, step) {
  await env('en');
  const doc = { createElement: tag => new Node(tag), createElementNS: (_, tag) => new Node(tag) };
  const shell = mountShell({ host: doc.createElement('div'), doc, backLabel: 'Back', onExit: () => {} });
  const json = name => disk(`content/en/_play/${name}.json`);
  open({ shell, doc, json, parts: json('parts'), players: names.map(name => ({ name })), random: () => 0 });
  const tagged = name => walk(shell.root).filter(n => n.className.split(' ').includes(name));
  const said = () => words(shell.root);
  for (let taps = 0; step({ tagged, said }); taps += 1) assert.ok(taps < 200, said());
  return said();
}
const NAMES = ['Ann', 'Ben', 'Cam', 'Dee'];

test('en together reveal says the chosen card, not the noun sentence', async () => {
  const said = await play(({ json, ...options }) => openTogether({ ...options,
    pack: json('together'), words: json('together-screens') }), NAMES, ({ tagged }) => {
    if (walk(tagged('duo')[0] ?? new Node('div')).some(n => n.className === 'won')) return false;
    const tiles = tagged('kindy')[0]?.children;
    if (tiles) { tiles[0].click(); tiles[1].click(); tagged('btn')[0].click(); }
    else (tagged('tile')[0] ?? tagged('btn')[0] ?? tagged('pick')[0].children[0]).click();
    return true;
  });
  assert.match(said, /".+" is your choice\./);
  assert.doesNotMatch(said, /You chose /);
  clean(said);
});

test('en nunchi shows a whole round with empty particle cells', async () => {
  let turned = 0;
  const said = await play(({ json, ...options }) => openNunchi({ ...options, pack: json('nunchi') }), NAMES, ({ tagged, said }) => {
    clean(said());
    const cards = tagged('body')[0] && walk(tagged('body')[0]).filter(n => n.tag === 'button' && n.getAttribute('aria-pressed') === 'false');
    if (cards?.length) cards[0].click();
    tagged('btn')[0].click();
    turned += 1;
    return turned < 12;
  });
  clean(said);
});
