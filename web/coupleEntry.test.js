import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FakeNode, walk, byClass, serialize } from './boardQueueHarness.js';
import { initI18n } from './i18nClient.js';
import { _setFlagsForTest, _resetFlags } from './flags.js';
import { _resetV2Cache } from './v2Pack.js';
import { _resetMemory } from './actionStore.js';
import { savePerson, clearPeople } from './savedPeople.js';
import { renderV2CoupleSteps, REVEAL_DWELL_MS } from './screens/v2-couple-steps.js';
import { beforeEntryScreensSource } from '../tools/measure/0495-entry-screens-copy.mjs';

// Node DOM contract only: CSS layout, browser focus and screen readers remain unverified.
class Node extends FakeNode {
  constructor(tag) { super(tag); this.value = ''; this.tagName = tag.toUpperCase(); }
  get parentElement() { return this.parentNode; }
  get nextSibling() { return this.parentNode?.children[this.parentNode.children.indexOf(this) + 1] || null; }
  get nextElementSibling() { return this.nextSibling; }
  hasAttribute(key) { return Object.hasOwn(this.attrs, key); }
  appendChild(node) { node.remove(); return super.appendChild(node); }
  append(...nodes) { for (const node of nodes) this.appendChild(node); }
  insertBefore(node, before) {
    node.remove();
    const index = before ? this.children.indexOf(before) : this.children.length;
    assert.ok(index >= 0); this.children.splice(index, 0, node); node.parentNode = this; return node;
  }
  remove() { if (this.parentNode) { this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1); this.parentNode = null; } }
  replaceChild(next, old) { this.insertBefore(next, old); old.remove(); return old; }
  replaceChildren(...nodes) { for (const child of [...this.children]) child.remove(); this.append(...nodes); }
  matches(selector) {
    if (selector.startsWith('.')) return this.className.split(' ').includes(selector.slice(1));
    if (selector.startsWith('[')) {
      const parts = selector.slice(1, -1).split('=');
      assert.ok(parts.length <= 2, 'unsupported attribute selector');
      const value = parts[0] === 'id' ? this.id : this.getAttribute(parts[0]);
      return parts.length === 1 ? value !== undefined : value === parts[1].slice(1, -1);
    }
    assert.doesNotMatch(selector, /[\s.#:[\]>+~*|(),=]/u, 'unsupported selector'); return this.tag === selector;
  }
  querySelectorAll(selector) {
    const direct = selector.startsWith(':scope > ');
    if (direct) selector = selector.slice(9);
    return (direct ? this.children : walk(this).slice(1)).filter(node => selector.split(', ').some(part => node.matches(part)));
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  closest(selector) { return this.matches(selector) ? this : this.parentNode?.closest(selector) || null; }
  dispatchEvent(event) { for (const listener of this.listeners[event.type] || []) listener(event); }
  scrollIntoView() {}
}
const rootUrl = new URL('../', import.meta.url);
const read = file => readFileSync(new URL(file, rootUrl), 'utf8');
const flush = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); };
const one = (root, cls) => { const found = byClass(root, cls); assert.equal(found.length, 1, cls); return found[0]; };
const visible = node => !node.hidden && (!node.parentNode || visible(node.parentNode));
async function env(on, locale = 'ko') {
  _resetFlags(); _resetV2Cache(); _resetMemory();
  _setFlagsForTest({ v2Category4: true, v2EntryScreens: on });
  const storage = new Map();
  globalThis.localStorage = { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, String(value)), removeItem: key => storage.delete(key) };
  globalThis.document = { activeElement: null, createElement: tag => new Node(tag), createTextNode: text => Object.assign(new Node('#text'), { _text: text }) };
  globalThis.location = { hash: '#/couple' };
  globalThis.matchMedia = () => ({ matches: true });
  globalThis.fetch = async url => {
    const file = new URL(url);
    assert.equal(file.protocol, 'file:');
    assert.ok(file.href.startsWith(rootUrl.href));
    return { ok: true, json: async () => JSON.parse(readFileSync(file, 'utf8')) };
  };
  await initI18n(locale);
  return storage;
}
const person = { id: 'entry-self', birth: '1990-05-17', hour: 10 };
const date = '2026-12-17';
function completeEntry(root, face = 'friend') {
  const tabs = byClass(root, 'entry-couple__tab');
  const tab = tabs.find(node => node.getAttribute('data-face') === face);
  if (tab && tab.getAttribute('aria-pressed') !== 'true') tab.click();
  one(root, 'entry-couple__dice').click();
  for (const card of byClass(root, 'entry-couple__card')) card.click();
  one(root, 'entry-couple__view').click();
}
function submitBirth(root, birth) {
  const input = one(root, 'v2-skeleton__target-input');
  input.value = birth;
  input.dispatchEvent(new Event('input'));
  one(root, 'v2-skeleton__go').click();
}

test('06 flag off matches the pre-change DOM and storage through form, relation, dice, cards, result and back', async () => {
  const file = 'web/screens/v2-couple-steps.js';
  const base = new URL(file, rootUrl);
  const original = beforeEntryScreensSource(file, read(file));
  let imports = 0;
  const source = original.replace(/\bfrom (['"])(\.{1,2}\/[^'"]+)\1/g, (_, quote, path) => {
    imports++; return 'from ' + quote + new URL(path, base).href + quote;
  }).replaceAll('import.meta.url', JSON.stringify(base.href));
  assert.ok(imports > 20, 'all relative imports converted for the historical module');
  assert.ok(!/\bfrom ['"]\./.test(source));
  const previous = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
  async function walkFlow(render) {
    const storage = await env(false);
    const root = render(person, date);
    const frames = [serialize(root)];
    assert.equal(byClass(root, 'entry-couple').length, 0);
    assert.ok(visible(one(root, 'v2-skeleton__target')));
    submitBirth(root, '1985.12.24'); await flush(); frames.push(serialize(root));
    byClass(root, 'v2-steps__face')[0].click();
    one(root, 'v2-steps__face-start').click(); frames.push(serialize(root));
    one(root, 'v2-step__act--dice').click(); frames.push(serialize(root));
    for (const cls of ['v2-step--1', 'v2-step--2', 'v2-step--3']) {
      one(one(root, cls), 'v2-step__next').click(); frames.push(serialize(root));
    }
    one(one(root, 'v2-step--4'), 'v2-step__act').click();
    await new Promise(resolve => setTimeout(resolve, REVEAL_DWELL_MS + 10));
    frames.push(serialize(root));
    one(root, 'v2-steps__back').click(); frames.push(serialize(root));
    return { frames, storage: [...storage] };
  }
  assert.deepEqual(await walkFlow(renderV2CoupleSteps), await walkFlow(previous.renderV2CoupleSteps));
});

test('the new couple start mounts in every other language with no Korean text', async () => {
  for (const lang of ['en', 'ja', 'ru', 'zh-Hans', 'vi']) {
    await env(true, lang);
    _setFlagsForTest({ v2Category4: true, v2EntryScreens: true, v2CoupleStart: true });
    const root = renderV2CoupleSteps(person, date);
    assert.equal(byClass(root, 'entry-couple__dice').length, 0, `${lang}: the old dice entry must not show`);
    const words = walk(root).filter(node => node.tag !== 'style' && node.tagName !== 'STYLE').map(node => node._text || '').join('\n');
    assert.doesNotMatch(words, /[가-힣]/u, lang);
  }
});

test('06 ko/vi entry renders together; roll and both slots precede required valid birth; back preserves choices', async () => {
  for (const locale of ['ko', 'vi']) {
    const storage = await env(true, locale);
    const root = renderV2CoupleSteps(person, date);
    assert.equal(byClass(root, 'entry-couple__tab').length, 3);
    assert.equal(byClass(root, 'entry-couple__card').length, 2);
    assert.ok(visible(one(root, 'entry-couple__dice')));
    assert.ok(byClass(root, 'entry-couple__card').every(visible));
    assert.ok(!visible(one(root, 'v2-skeleton__target')));
    assert.equal(one(root, 'entry-couple__view').disabled, true);
    for (const card of byClass(root, 'entry-couple__card')) { card.click(); assert.equal(card.getAttribute('aria-pressed'), 'false'); }
    completeEntry(root);
    assert.ok(visible(one(root, 'v2-skeleton__target')));
    submitBirth(root, '');
    assert.equal(one(root, 'v2-skeleton__target-input').getAttribute('aria-invalid'), 'true');
    assert.equal(byClass(root, 'v2-step--1').length, 0);
    assert.ok(![...storage.keys()].some(key => key.startsWith('lumi:action:couple:')));
    one(root, 'v2-steps__back').click();
    assert.ok(visible(one(root, 'entry-couple')));
    assert.equal(one(root, 'entry-couple__view').disabled, false);
    one(root, 'entry-couple__view').click();
    submitBirth(root, '1985.12.24');
    await flush();
    assert.equal(root.getAttribute('data-pair-result-screen'), 'true');
    assert.equal(one(root, 'v2-step--4').getAttribute('data-reveal'), 'done');
    assert.ok(visible(one(root, 'v2-step--4')));
    assert.equal(location.hash, '#/couple');
  }
});

test('06 final result equals the existing sequential flow for the same birth, date and relation', async () => {
  for (const face of ['friend', 'lover', 'work']) {
    const oldStorage = await env(true);
    const oldFlow = renderV2CoupleSteps(person, date, { room: { onLeave() {}, onPicker() {}, ttl: '' }, partner: { birth: '1985-12-24' } });
    await flush();
    const faceButton = byClass(oldFlow, 'v2-steps__face').find(node => node.getAttribute('data-face') === face);
    faceButton.click(); one(oldFlow, 'v2-steps__face-start').click();
    one(oldFlow, 'v2-step__act--dice').click();
    for (const step of ['v2-step--1', 'v2-step--2', 'v2-step--3']) one(one(oldFlow, step), 'v2-step__next').click();
    one(one(oldFlow, 'v2-step--4'), 'v2-step__act').click();
    await new Promise(resolve => setTimeout(resolve, REVEAL_DWELL_MS + 10));
    const expected = serialize(one(oldFlow, 'v2-step--4'));
    const actions = storage => [...storage].filter(([key]) => key.startsWith('lumi:action:couple:'));
    const expectedActions = actions(oldStorage);
    assert.equal(expectedActions.length, 1);
    const storage = await env(true);
    const entry = renderV2CoupleSteps(person, date);
    completeEntry(entry, face);
    submitBirth(entry, '1985.12.24');
    await flush();
    assert.deepEqual(serialize(one(entry, 'v2-step--4')), expected, face);
    assert.deepEqual(actions(storage), expectedActions, face + ' action keys, card picks and restored scene');
    assert.ok(![...storage.values()].some(value => value.includes('1985-12-24')));
  }
});


test('06 DOM harness accepts digit and custom tag names and rejects compound selectors', () => {
  for (const tag of ['h2', 'entry-card', '사용자-card']) assert.equal(new Node(tag).matches(tag), true);
  for (const selector of ['h2.title', 'div > p', 'h2:hover', 'h2, p']) {
    assert.throws(() => new Node('h2').matches(selector), /unsupported selector/);
  }
});


test('06 friend is chosen on arrival and gives the same result as tapping it', async () => {
  async function result(tap) {
    const storage = await env(true);
    const root = renderV2CoupleSteps(person, date);
    const tabs = byClass(root, 'entry-couple__tab');
    assert.deepEqual(tabs.map(node => node.getAttribute('aria-pressed')), ['true', 'false', 'false']);
    if (tap) {
      tabs[0].click();
      assert.deepEqual(tabs.map(node => node.getAttribute('aria-pressed')), ['false', 'false', 'false'], 'a second tap clears the relation');
      tabs[0].click();
    }
    assert.equal(tabs[0].getAttribute('aria-pressed'), 'true');
    one(root, 'entry-couple__dice').click();
    for (const card of byClass(root, 'entry-couple__card')) card.click();
    one(root, 'entry-couple__view').click();
    submitBirth(root, '1985.12.24');
    await flush();
    return { dom: serialize(one(root, 'v2-step--4')), storage: [...storage].filter(([key]) => key.startsWith('lumi:action:')) };
  }
  assert.deepEqual(await result(false), await result(true));
});

test('06 category flag off keeps the birth form even when the entry flag is on', async () => {
  await env(true);
  _setFlagsForTest({ v2Category4: false, v2EntryScreens: true });
  const root = renderV2CoupleSteps(person, date);
  assert.equal(byClass(root, 'entry-couple').length, 0);
  assert.ok(visible(one(root, 'v2-skeleton__target')));
});

const choiceOf = (root, face) => byClass(root, 'entry-couple__choice').find(node => node.getAttribute('data-face') === face);
test('new start stacks the choices over the form, and keeps each relation result and storage', async () => {
  const panels = {};
  async function result(plain, face) {
    const storage = await env(true);
    _setFlagsForTest({ v2Category4: true, v2EntryScreens: true, v2CoupleStart: plain });
    const root = renderV2CoupleSteps(person, date);
    if (plain) {
      await flush();
      for (const cls of ['entry-couple__dice', 'entry-couple__card', 'entry-couple__tab', 'entry-couple__view']) assert.equal(byClass(root, cls).length, 0, cls);
      assert.equal(byClass(root, 'entry-couple__choice').length, 3);
      assert.ok(!visible(one(root, 'v2-skeleton__target')));
      choiceOf(root, face).click();
      assert.ok(visible(one(root, 'entry-couple')) && visible(one(root, 'v2-skeleton__target')), 'choices and form together');
    } else completeEntry(root, face);
    submitBirth(root, '1985.12.24');
    await flush();
    // The new start adds one block of the chosen relation's own lines; the rest of the result is the old one.
    if (plain) {
      const [panel, extra] = byClass(root, 'entry-couple__face-result');
      assert.ok(panel && !extra, 'one relation block');
      panels[face] = JSON.stringify(serialize(panel));
      panel.remove();
    }
    const dom = serialize(one(root, 'v2-step--4'));
    if (plain) {
      assert.ok(!visible(one(root, 'entry-couple')), 'the result stands alone');
      one(root, 'v2-steps__back').click();
      assert.ok(visible(one(root, 'entry-couple')) && visible(one(root, 'v2-skeleton__target')), 'back returns to the start');
      assert.equal(one(root, 'v2-skeleton__target-input').value, '1985.12.24');
    }
    return { dom, storage: [...storage].filter(([key]) => key.startsWith('lumi:action:')) };
  }
  for (const face of ['friend', 'lover', 'work']) assert.deepEqual(await result(true, face), await result(false, face), face);
  assert.equal(new Set(Object.values(panels)).size, 3, 'each relation reads differently in the result');
});

test('new start opens the preselected form, keeps a chosen relation, and starts a saved partner from the record', async () => {
  await env(true);
  _setFlagsForTest({ v2Category4: true, v2EntryScreens: true, v2CoupleStart: true });
  let root = renderV2CoupleSteps(person, date, { face: 'lover' });
  await flush();
  assert.ok(visible(one(root, 'v2-skeleton__target')));
  choiceOf(root, 'lover').click();
  assert.equal(choiceOf(root, 'lover').getAttribute('aria-pressed'), 'true');
  assert.ok(visible(one(root, 'v2-skeleton__target')), 'a second tap keeps the relation and the form');
  root = renderV2CoupleSteps(person, date, { face: 'friend', partner: { birth: '1985-12-24', hour: 9 } });
  await flush();
  assert.ok(!visible(one(root, 'v2-skeleton__target')), 'a saved partner needs no form');
  choiceOf(root, 'friend').click();
  await flush();
  assert.equal(byClass(root, 'v2-step--4').length, 1);
  assert.ok(!visible(one(root, 'entry-couple')));
});

test('new start keeps the two-person invite and the calendar day grid', async () => {
  await env(true);
  _setFlagsForTest({ v2Category4: true, v2EntryScreens: true, v2CoupleStart: true, v2CoupleDoor: true });
  const root = renderV2CoupleSteps(person, date);
  await flush();
  choiceOf(root, 'friend').click();
  const invite = one(root, 'v2-steps__entry-link');
  assert.ok(visible(invite));
  assert.match(invite.getAttribute('href'), /^#\//);
  // The screen's style sheet must not hide the invite or the day grid (the grid itself is checked in a browser).
  const hidden = [...read('public/assets/entry-screens.css').matchAll(/([^{}]+)\{[^}]*display:\s*none[^}]*\}/g)].map(match => match[1]).join();
  assert.doesNotMatch(hidden, /birth-picker|v2-steps__entry/);
});

test('new start names the saved partner from the address, and drops the line once another birth is typed', async () => {
  await env(true);
  _setFlagsForTest({ v2Category4: true, v2EntryScreens: true, v2CoupleStart: true });
  clearPeople();
  const saved = savePerson({ nickname: '민지', birth: '1985-12-24' });
  globalThis.location = { hash: '#/v2/couple?p=' + encodeURIComponent(saved.id) };
  const root = renderV2CoupleSteps(person, date, { partner: { birth: '1985-12-24', name: '민지' } });
  await flush();
  const line = one(root, 'entry-couple__who');
  assert.equal(line.textContent, '이번에 함께 볼 사람은 민지님이에요.');
  assert.ok(!line.hidden);
  const input = one(root, 'v2-skeleton__target-input');
  input.value = '1990.01.02';
  input.dispatchEvent(new Event('input'));
  assert.ok(line.hidden);
  globalThis.location = { hash: '#/couple' };
  const plain = renderV2CoupleSteps(person, date);
  await flush();
  assert.equal(byClass(plain, 'entry-couple__who').length, 0);
  clearPeople();
});

test('new start shows one loading line until the start text settles', async () => {
  for (const loads of [true, false]) {
    await env(true);
    _setFlagsForTest({ v2Category4: true, v2EntryScreens: true, v2CoupleStart: true });
    const real = globalThis.fetch;
    let release;
    const gate = new Promise((resolve) => { release = resolve; });
    globalThis.fetch = async (url) => {
      if (!String(url).includes('couple-start')) return real(url);
      await gate;
      return loads ? real(url) : { ok: false, json: async () => null };
    };
    const root = renderV2CoupleSteps(person, date, { face: 'friend' });
    await flush();
    assert.equal(byClass(root, 'entry-couple__loading').length, 1);
    assert.equal(one(root, 'entry-couple__loading').getAttribute('role'), 'status');
    release();
    await flush();
    assert.equal(byClass(root, 'entry-couple__loading').length, 0, `loads=${loads}`);
  }
});
